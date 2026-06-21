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

import { Router, type IRouter, type Request, type Response } from "express";
import { eq, desc } from "drizzle-orm";
import { db, godsTable, decreesTable, eventsTable } from "@workspace/db";

const router: IRouter = Router();

const PANTHEON_URL = process.env["PANTHEON_URL"] ?? "http://localhost:8008";

// ── Proxy helper ────────────────────────────────────────────────────────────

async function pantheonFetch(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: unknown }> {
  try {
    const url = `${PANTHEON_URL}${path}`;
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
      ...options,
    });
    const data = await res.json().catch(() => ({ error: "Invalid JSON from Pantheon" }));
    return { ok: res.ok, status: res.status, data };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 503,
      data: { error: `Pantheon service unavailable: ${msg}` },
    };
  }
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
router.patch("/pantheon/gods/:id/emphasis", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { ok, status, data } = await pantheonFetch(
    `/pantheon/gods/${id}/emphasis`,
    { method: "PATCH", body: JSON.stringify(req.body) }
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
router.delete("/pantheon/gods/:id/emphasis", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { ok, status, data } = await pantheonFetch(
    `/pantheon/gods/${id}/emphasis`,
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
router.post("/pantheon/prayer", async (req: Request, res: Response) => {
  const { ok, status, data } = await pantheonFetch("/pantheon/prayer", {
    method: "POST",
    body: JSON.stringify(req.body),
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
          content: d.title ?? "",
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
