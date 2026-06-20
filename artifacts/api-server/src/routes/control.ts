import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import type { IncomingMessage, Server as HttpServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { eq } from "drizzle-orm";
import { db, decreesTable } from "@workspace/db";
import { logger } from "../lib/logger";
import { emitNotification } from "../lib/notifications";
import {
  listSessions,
  focusSession,
  writeToSession,
  sendKeyToSession,
} from "../lib/pty";

/**
 * Scriptable control channel.
 * ===========================
 * REST under `/api/olympus/control/*` plus a JSON-RPC WebSocket at
 * `/api/olympus/control`. Lets the `olympus` CLI and agents list/focus PTY
 * sessions, inject text/keys, fire notifications, and trigger Olympian actions.
 *
 * SECURITY — these endpoints write into a LIVE shell (remote code execution if
 * exposed). They are therefore gated:
 *   - Disabled unless NODE_ENV !== "production" OR OLYMPUS_CONTROL_ENABLED=true.
 *   - If OLYMPUS_CONTROL_TOKEN is set, callers must present it via the
 *     `X-Olympus-Token` header (REST) or `?token=` query param (WebSocket).
 */

const router: IRouter = Router();

export function controlEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.OLYMPUS_CONTROL_ENABLED === "true"
  );
}

function tokenOk(provided: string | undefined): boolean {
  const required = process.env.OLYMPUS_CONTROL_TOKEN;
  if (!required) return true;
  return provided === required;
}

/** Authorize a request; returns an HTTP-ish status + error when denied. */
function authorize(token: string | undefined): { ok: boolean; status: number; error?: string } {
  if (!controlEnabled()) {
    return {
      ok: false,
      status: 403,
      error: "Control channel disabled. Set OLYMPUS_CONTROL_ENABLED=true (non-production only).",
    };
  }
  if (!tokenOk(token)) {
    return { ok: false, status: 401, error: "Invalid or missing X-Olympus-Token." };
  }
  return { ok: true, status: 200 };
}

function gate(req: Request, res: Response, next: NextFunction): void {
  const auth = authorize(req.header("x-olympus-token") ?? undefined);
  if (!auth.ok) {
    res.status(auth.status).json({ error: auth.error });
    return;
  }
  next();
}

router.use("/olympus/control", gate);

// ── Shared command core (used by both REST and WebSocket) ────────────────────

interface ControlResult {
  ok: boolean;
  result?: unknown;
  error?: string;
}

async function runControlMethod(method: string, params: Record<string, unknown>): Promise<ControlResult> {
  switch (method) {
    case "session.list":
      return { ok: true, result: listSessions() };

    case "session.focus": {
      const id = String(params.id ?? "");
      if (!id) return { ok: false, error: "id required" };
      return focusSession(id)
        ? { ok: true, result: { focused: id } }
        : { ok: false, error: `No session ${id}` };
    }

    case "session.send_text": {
      const id = String(params.id ?? "");
      const text = String(params.text ?? "");
      if (!id || !text) return { ok: false, error: "id and text required" };
      return writeToSession(id, text)
        ? { ok: true, result: { id, bytes: text.length } }
        : { ok: false, error: `No session ${id}` };
    }

    case "session.send_key": {
      const id = String(params.id ?? "");
      const key = String(params.key ?? "");
      if (!id || !key) return { ok: false, error: "id and key required" };
      return sendKeyToSession(id, key)
        ? { ok: true, result: { id, key } }
        : { ok: false, error: `No session ${id}` };
    }

    case "notify": {
      const title = String(params.title ?? "");
      const body = String(params.body ?? "");
      if (!title && !body) return { ok: false, error: "title or body required" };
      const n = emitNotification({
        category: "olympian",
        type: "custom",
        title: title || "Notification",
        body,
        god: (params.god as string) ?? null,
        severity: (params.severity as "info" | "high" | "critical") ?? "info",
        sessionId: (params.sessionId as string) ?? null,
      });
      return { ok: true, result: n };
    }

    case "council": {
      const topic = String(params.topic ?? "");
      const n = emitNotification({
        category: "olympian",
        type: "council_convening",
        title: "Council convening",
        body: topic || "The Olympian council is convening.",
        god: "zeus",
        severity: "high",
        data: params.gods ? { gods: params.gods } : undefined,
      });
      return { ok: true, result: n };
    }

    case "dream": {
      const scenario = String(params.scenario ?? "");
      const n = emitNotification({
        category: "olympian",
        type: "dream_invoked",
        title: "Dream invoked",
        body: scenario || "Morpheus will dream this scenario.",
        god: "morpheus",
        severity: "info",
      });
      return { ok: true, result: n };
    }

    case "memory.forget": {
      const decreeId = String(params.decreeId ?? params.id ?? "");
      if (!decreeId) return { ok: false, error: "decreeId required" };
      const [row] = await db.select().from(decreesTable).where(eq(decreesTable.id, decreeId));
      if (!row) return { ok: false, error: `No decree ${decreeId}` };
      await db.update(decreesTable).set({ revocationColor: "RED" }).where(eq(decreesTable.id, decreeId));
      const receipt = emitNotification({
        category: "olympian",
        type: "forget_receipt",
        title: "Forget receipt",
        body: `Decree ${decreeId} revoked and stricken from active memory.`,
        god: "hera",
        severity: "high",
        data: { decreeId },
      });
      return { ok: true, result: { decreeId, receipt: receipt.id } };
    }

    default:
      return { ok: false, error: `Unknown method: ${method}` };
  }
}

// ── REST surface ─────────────────────────────────────────────────────────────

router.get("/olympus/control/sessions", async (_req, res) => {
  const r = await runControlMethod("session.list", {});
  res.json(r);
});

router.post("/olympus/control/sessions/:id/focus", async (req, res) => {
  const r = await runControlMethod("session.focus", { id: req.params.id });
  res.status(r.ok ? 200 : 404).json(r);
});

router.post("/olympus/control/sessions/:id/send-text", async (req, res) => {
  const r = await runControlMethod("session.send_text", { id: req.params.id, text: req.body?.text });
  res.status(r.ok ? 200 : 400).json(r);
});

router.post("/olympus/control/sessions/:id/send-key", async (req, res) => {
  const r = await runControlMethod("session.send_key", { id: req.params.id, key: req.body?.key });
  res.status(r.ok ? 200 : 400).json(r);
});

router.post("/olympus/control/notify", async (req, res) => {
  const r = await runControlMethod("notify", req.body ?? {});
  res.status(r.ok ? 201 : 400).json(r);
});

router.post("/olympus/control/council", async (req, res) => {
  const r = await runControlMethod("council", req.body ?? {});
  res.status(r.ok ? 201 : 400).json(r);
});

router.post("/olympus/control/dream", async (req, res) => {
  const r = await runControlMethod("dream", req.body ?? {});
  res.status(r.ok ? 201 : 400).json(r);
});

router.post("/olympus/control/memory/forget", async (req, res) => {
  const r = await runControlMethod("memory.forget", req.body ?? {});
  res.status(r.ok ? 200 : 404).json(r);
});

// ── WebSocket JSON-RPC surface ───────────────────────────────────────────────

let wss: WebSocketServer | null = null;

export function installControlWS(server: HttpServer): void {
  if (wss) return;
  wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req: IncomingMessage, socket, head) => {
    const url = new URL(req.url ?? "", "http://localhost");
    if (!url.pathname.endsWith("/olympus/control")) return;

    const token = url.searchParams.get("token") ?? req.headers["x-olympus-token"]?.toString();
    const auth = authorize(token ?? undefined);
    if (!auth.ok) {
      socket.write(`HTTP/1.1 ${auth.status} ${auth.error}\r\n\r\n`);
      socket.destroy();
      return;
    }

    wss!.handleUpgrade(req, socket, head, (ws) => {
      wss!.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws: WebSocket) => {
    logger.info("Control client connected");
    ws.send(JSON.stringify({ type: "hello", protocol: "olympus-control/1", methods: [
      "session.list", "session.focus", "session.send_text", "session.send_key",
      "notify", "council", "dream", "memory.forget",
    ] }));

    ws.on("message", async (data) => {
      let req: { id?: string | number; method?: string; params?: Record<string, unknown> };
      try {
        req = JSON.parse(data.toString());
      } catch {
        ws.send(JSON.stringify({ ok: false, error: "Invalid JSON" }));
        return;
      }
      if (!req.method) {
        ws.send(JSON.stringify({ id: req.id, ok: false, error: "method required" }));
        return;
      }
      try {
        const r = await runControlMethod(req.method, req.params ?? {});
        ws.send(JSON.stringify({ id: req.id, ...r }));
      } catch (err) {
        ws.send(JSON.stringify({ id: req.id, ok: false, error: (err as Error).message }));
      }
    });

    ws.on("error", () => ws.close());
  });

  logger.info("Olympus control WebSocket installed");
}

export default router;
