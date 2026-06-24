/**
 * Pantheon Bridge Routes
 * ======================
 * Proxies to the Python FastAPI Pantheon service so the Terminal UI gets
 * real god-graph deliberations instead of mocked data.
 *
 * Python service: PANTHEON_URL (default http://localhost:8008)
 *
 * Routes added here:
 *   GET  /api/pantheon/state
 *   POST /api/pantheon/prayer        → zeus.route_prayer()
 *   GET  /api/pantheon/emphasis      → all god weights
 *   PATCH /api/pantheon/gods/:id/emphasis
 *   DELETE /api/pantheon/gods/:id/emphasis
 *   POST /api/pantheon/decrees       → full pipeline
 *   GET  /api/pantheon/decrees
 *   GET  /api/pantheon/decrees/:id
 *   POST /api/pantheon/decrees/:id/revoke
 *   GET  /api/pantheon/audit
 *   GET  /api/pantheon/audit/:decree_id
 */

import {
  Router,
  type IRouter,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { timingSafeEqual } from "node:crypto";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import { db, godsTable, decreesTable, eventsTable } from "@workspace/db";
import { CreateDecreeBody, SubmitPrayerBody } from "@workspace/api-zod";
import { pantheonFetch } from "../lib/pantheon";

const router: IRouter = Router();

// ── Authn/z for mutating endpoints ───────────────────────────────────────────
//
// Read-only endpoints (GET /state, /emphasis, /decrees, /audit) stay open so the
// Terminal UI can render without a credential. Every *mutating* endpoint below
// (POST/PATCH/DELETE) is gated by `requireWriteAuth`:
//
//   - If PANTHEON_WRITE_TOKEN is set, callers must present a matching token via
//     the `X-Pantheon-Token` header (constant-time compared).
//   - If it is NOT set, mutations are refused in production (fail closed) and
//     allowed only outside production as a local-dev convenience.
const PANTHEON_WRITE_TOKEN = process.env["PANTHEON_WRITE_TOKEN"];

function tokensMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  // Length check first: timingSafeEqual throws when buffer lengths differ.
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function requireWriteAuth(req: Request, res: Response, next: NextFunction): void {
  if (!PANTHEON_WRITE_TOKEN) {
    if (process.env["NODE_ENV"] === "production") {
      res.status(503).json({
        error:
          "Pantheon mutations are disabled. Set PANTHEON_WRITE_TOKEN to enable write access.",
      });
      return;
    }
    next();
    return;
  }
  const provided = req.header("x-pantheon-token") ?? "";
  if (!provided || !tokensMatch(provided, PANTHEON_WRITE_TOKEN)) {
    res.status(401).json({ error: "Invalid or missing X-Pantheon-Token." });
    return;
  }
  next();
}

// ── Input validation ─────────────────────────────────────────────────────────
//
// Path identifiers are interpolated into the upstream Pantheon URL, so they are
// constrained to a safe charset (no slashes, dots, or query chars) to prevent
// path traversal / SSRF into the internal service, then encoded when proxied.
const idSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,64}$/, "Identifier must be 1-64 chars of [A-Za-z0-9_-]");

// Prayer + decree bodies reuse the generated API contract, with explicit length
// caps added so a caller can't push unbounded payloads through the proxy.
const prayerBodySchema = SubmitPrayerBody.extend({
  text: z.string().trim().min(1).max(4000),
});

const decreeBodySchema = CreateDecreeBody.extend({
  god: z.string().trim().min(1).max(64),
  domain: z.string().trim().min(1).max(64),
  content: z.string().trim().min(1).max(8000),
});

const emphasisPatchSchema = z
  .object({
    weight: z.number().min(0).max(100).optional(),
    temperature: z.number().min(0).max(2).optional(),
  })
  .strict()
  .refine((b) => b.weight !== undefined || b.temperature !== undefined, {
    message: "At least one of `weight` or `temperature` is required",
  });

/** Parse `data` with `schema`; on failure write a 400 response and return null. */
function parseOr400<T>(
  schema: z.ZodType<T>,
  data: unknown,
  res: Response,
  what: string,
): T | null {
  const result = schema.safeParse(data);
  if (!result.success) {
    res.status(400).json({ error: `Invalid ${what}`, details: result.error.flatten() });
    return null;
  }
  return result.data;
}

// ── GET /pantheon/state ─────────────────────────────────────────────────────
router.get("/pantheon/state", async (_req: Request, res: Response) => {
  const { ok, status, data } = await pantheonFetch("/pantheon/state");
  res.status(ok ? 200 : status).json(data);
});

// ── GET /pantheon/emphasis ──────────────────────────────────────────────────
router.get("/pantheon/emphasis", async (_req: Request, res: Response) => {
  const { ok, status, data } = await pantheonFetch("/pantheon/emphasis");
  res.status(ok ? 200 : status).json(data);
});

// ── PATCH /pantheon/gods/:id/emphasis ───────────────────────────────────────
router.patch("/pantheon/gods/:id/emphasis", requireWriteAuth, async (req: Request, res: Response) => {
  const id = parseOr400(idSchema, req.params.id, res, "god id");
  if (id === null) return;
  const body = parseOr400(emphasisPatchSchema, req.body, res, "emphasis body");
  if (body === null) return;

  const { ok, status, data } = await pantheonFetch(
    `/pantheon/gods/${encodeURIComponent(id)}/emphasis`,
    { method: "PATCH", body: JSON.stringify(body) }
  );

  if (ok) {
    // Reflect the new emphasis into the DB so the gods panel updates
    const patch = data as { weight?: number; temperature?: number };
    if (patch.weight !== undefined || patch.temperature !== undefined) {
      await db
        .update(godsTable)
        .set({
          ...(patch.weight !== undefined ? { emphasis: Math.round(patch.weight) } : {}),
          ...(patch.temperature !== undefined ? { temperature: patch.temperature } : {}),
        })
        .where(eq(godsTable.id, id as string))
        .catch(() => {/* ignore if god row missing */});
    }
  }

  res.status(ok ? 200 : status).json(data);
});

// ── DELETE /pantheon/gods/:id/emphasis ──────────────────────────────────────
router.delete("/pantheon/gods/:id/emphasis", requireWriteAuth, async (req: Request, res: Response) => {
  const id = parseOr400(idSchema, req.params.id, res, "god id");
  if (id === null) return;

  const { ok, status, data } = await pantheonFetch(
    `/pantheon/gods/${encodeURIComponent(id)}/emphasis`,
    { method: "DELETE" }
  );

  if (ok) {
    const patch = data as { weight?: number; temperature?: number };
    if (patch.weight !== undefined || patch.temperature !== undefined) {
      await db
        .update(godsTable)
        .set({
          ...(patch.weight !== undefined ? { emphasis: Math.round(patch.weight) } : {}),
          ...(patch.temperature !== undefined ? { temperature: patch.temperature } : {}),
        })
        .where(eq(godsTable.id, id as string))
        .catch(() => {});
    }
  }

  res.status(ok ? 200 : status).json(data);
});

// ── POST /pantheon/prayer ────────────────────────────────────────────────────
router.post("/pantheon/prayer", requireWriteAuth, async (req: Request, res: Response) => {
  const body = parseOr400(prayerBodySchema, req.body, res, "prayer body");
  if (body === null) return;

  const { ok, status, data } = await pantheonFetch("/pantheon/prayer", {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (ok) {
    // Persist prayer as an event so the Oracle Feed pane sees it
    const result = data as {
      routing?: { routing?: Array<{ god?: string; realloc?: { new_weight?: number } }> };
    };
    const routing = result?.routing?.routing ?? [];
    const routedTo = routing.map((r) => r.god).filter(Boolean).join(", ") || "hermes";
    const eventId = `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    await db
      .insert(eventsTable)
      .values({
        id: eventId,
        type: "PRAYER",
        surface: "ORACLE",
        content: `Prayer routed → ${routedTo}: "${(req.body as { text?: string }).text?.slice(0, 80) ?? ""}"`,
        god: routing[0]?.god ?? null,
        color: "#88C0D0",
        timestamp: new Date().toISOString(),
        isAnomaly: false,
      })
      .catch(() => {});

    // Sync updated emphasis weights back to the DB
    for (const route of routing) {
      const godId = route.god;
      const newWeight = route.realloc?.new_weight;
      if (godId && newWeight !== undefined) {
        await db
          .update(godsTable)
          .set({ emphasis: Math.round(newWeight) })
          .where(eq(godsTable.id, godId))
          .catch(() => {});
      }
    }
  }

  res.status(ok ? 200 : status).json(data);
});

// ── POST /pantheon/decrees ───────────────────────────────────────────────────
router.post("/pantheon/decrees", async (req: Request, res: Response) => {
  const { ok, status, data } = await pantheonFetch("/pantheon/decrees", {
    method: "POST",
    body: JSON.stringify(req.body),
  });

  if (ok) {
    const result = data as {
      decree?: {
        id?: string;
        state?: string;
        godDomain?: string;
        title?: string;
        body?: string;
        proposedAt?: string;
        signedAt?: string | null;
        heraStamp?: { decision?: string } | null;
        dissentLog?: string | null;
        revocations?: unknown[];
      };
      pipelineLog?: string[];
    };
    const d = result.decree;
    if (d?.id) {
      const heraStamp = d.heraStamp?.decision ?? null;
      const GOD_COLORS: Record<string, string> = {
        zeus: "#EBCB8B", hera: "#D08770", athena: "#A3BE8C",
        hephaestus: "#D08770", hermes: "#88C0D0", apollo: "#EBCB8B",
        morpheus: "#B48EAD", hades: "#4C566A", ares: "#BF616A",
      };

      // Upsert the Decree into the DB so all existing list/read routes work
      await db
        .insert(decreesTable)
        .values({
          id: d.id,
          god: d.godDomain ?? "zeus",
          domain: d.godDomain ?? "zeus",
          content: d.body ?? d.title ?? "",
          state: d.state ?? "PROPOSED",
          heraStamp: heraStamp,
          dissent: d.dissentLog ?? null,
          consentScope: (req.body as { consentScope?: string }).consentScope ?? "session",
          proposedAt: d.proposedAt ?? new Date().toISOString(),
          signedAt: d.signedAt ?? null,
          revocationColor: null,
        })
        .onConflictDoUpdate({
          target: decreesTable.id,
          set: {
            state: d.state ?? "PROPOSED",
            heraStamp: heraStamp,
            dissent: d.dissentLog ?? null,
            signedAt: d.signedAt ?? null,
          },
        })
        .catch(() => {});

      // Emit the key pipeline state as an event for the Oracle Feed
      const lastLog = result.pipelineLog?.at(-1) ?? "";
      const eventId = `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await db
        .insert(eventsTable)
        .values({
          id: eventId,
          type: "DECREE",
          surface: "PANTHEON",
          content: lastLog || `Decree "${d.title}" → ${d.state}`,
          god: d.godDomain ?? null,
          color: GOD_COLORS[d.godDomain ?? ""] ?? "#88C0D0",
          timestamp: new Date().toISOString(),
          isAnomaly: d.state === "VETOED" || d.state === "REJECTED",
        })
        .catch(() => {});

      // Update the god's lastDecision in the DB
      if (d.godDomain) {
        await db
          .update(godsTable)
          .set({
            lastDecision: d.state ?? "PROPOSED",
            lastDecisionTime: new Date().toISOString(),
          })
          .where(eq(godsTable.id, d.godDomain))
          .catch(() => {});
      }
    }
  }

  res.status(ok ? 201 : status).json(data);
});

// ── GET /pantheon/decrees ────────────────────────────────────────────────────
router.get("/pantheon/decrees", async (req: Request, res: Response) => {
  const params = new URLSearchParams();
  if (req.query["state"]) params.set("state", String(req.query["state"]));
  if (req.query["god"]) params.set("god", String(req.query["god"]));
  const qs = params.toString() ? `?${params}` : "";
  const { ok, status, data } = await pantheonFetch(`/pantheon/decrees${qs}`);
  res.status(ok ? 200 : status).json(data);
});

// ── GET /pantheon/decrees/:id ────────────────────────────────────────────────
router.get("/pantheon/decrees/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { ok, status, data } = await pantheonFetch(`/pantheon/decrees/${id}`);
  res.status(ok ? 200 : status).json(data);
});

// ── POST /pantheon/decrees/:id/revoke ───────────────────────────────────────
router.post("/pantheon/decrees/:id/revoke", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { ok, status, data } = await pantheonFetch(`/pantheon/decrees/${id}/revoke`, {
    method: "POST",
  });

  if (ok) {
    // Mark TOMBSTONED in DB
    await db
      .update(decreesTable)
      .set({
        state: "TOMBSTONED",
        revocationColor: "RED",
      })
      .where(eq(decreesTable.id, id as string))
      .catch(() => {});
  }

  res.status(ok ? 200 : status).json(data);
});

// ── GET /pantheon/audit ──────────────────────────────────────────────────────
router.get("/pantheon/audit", async (_req: Request, res: Response) => {
  const { ok, status, data } = await pantheonFetch("/pantheon/audit");
  res.status(ok ? 200 : status).json(data);
});

// ── GET /pantheon/audit/:decree_id ──────────────────────────────────────────
router.get("/pantheon/audit/:decree_id", async (req: Request, res: Response) => {
  const { decree_id } = req.params;
  const { ok, status, data } = await pantheonFetch(`/pantheon/audit/${decree_id}`);
  res.status(ok ? 200 : status).json(data);
});

export default router;
