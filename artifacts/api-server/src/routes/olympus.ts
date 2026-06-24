import { Router, type IRouter } from "express";
import { eq, desc, and } from "drizzle-orm";
import { db, godsTable, decreesTable, eventsTable, dreamEntriesTable } from "@workspace/db";
import {
  GetBootStateResponse,
  ListGodsResponse,
  ListEventsResponse,
  ListDecreesResponse,
  GetMorningBriefResponse,
  SubmitPrayerResponse,
  GetDreamLogResponse,
  GetOlympusSummaryResponse,
  ListEventsQueryParams,
  ListDecreesQueryParams,
  EmitEventBody,
  CreateDecreeBody,
  UpdateDecreeBody,
  GodStatus,
  UpdateDecreeParams,
  GetGodParams,
  GetDecreeParams,
  GetAuditLogQueryParams,
  ResetGodEmphasisParams,
} from "@workspace/api-zod";
import { emitNotification } from "../lib/notifications";
import { pantheonFetchRaw } from "../lib/pantheon";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// ── In-memory boot state (advances on /boot-advance calls) ──────────────────
const STAGE_ORDER = ["WAKE", "SUMMON", "ORIENT", "RECALL", "BRIEF", "READY"] as const;
const STAGE_MESSAGES: Record<string, string> = {
  WAKE:   "System kernel initializing. Memory subsystems online.",
  SUMMON: "Calling gods to council. Pantheon assembling.",
  ORIENT: "Gods loading domain state and last-cycle context.",
  RECALL: "Morpheus surfacing dream candidates. Memory sync.",
  BRIEF:  "Morning Brief generating. Zeus reviewing overnight decrees.",
  READY:  "Olympus is live. All systems operational.",
};

let bootStageIndex = 5; // start READY for immediate use
let bootCompletedAt: string | null = new Date().toISOString();

// ── GET /olympus/boot-state ─────────────────────────────────────────────────
router.get("/olympus/boot-state", async (_req, res) => {
  const gods = await db.select().from(godsTable);
  const onlineCount = gods.filter(g => g.status !== "blocked").length;
  const stage = STAGE_ORDER[bootStageIndex];
  const data = GetBootStateResponse.parse({
    stage,
    stageIndex: bootStageIndex,
    progress: (bootStageIndex + 1) / STAGE_ORDER.length,
    message: STAGE_MESSAGES[stage],
    completedAt: bootCompletedAt,
    godsOnline: onlineCount,
    workersActive: 23,
  });
  res.json(data);
});

// ── GET /olympus/gods ───────────────────────────────────────────────────────
router.get("/olympus/gods", async (_req, res) => {
  const gods = await db.select().from(godsTable);
  const data = gods.map(g => ({
    ...g,
    lastDecision: g.lastDecision ?? null,
    lastDecisionTime: g.lastDecisionTime ?? null,
  }));
  res.json(data);
});

// ── GET /olympus/gods/:id ───────────────────────────────────────────────────
router.get("/olympus/gods/:id", async (req, res) => {
  const { id } = GetGodParams.parse(req.params);
  const [god] = await db.select().from(godsTable).where(eq(godsTable.id, id));
  if (!god) { res.status(404).json({ error: "God not found" }); return; }

  const data = {
    ...god,
    lastDecision: god.lastDecision ?? null,
    lastDecisionTime: god.lastDecisionTime ?? null,
  };
  res.json(data);
});

// ── GET /olympus/events ─────────────────────────────────────────────────────
router.get("/olympus/events", async (req, res) => {
  const query = ListEventsQueryParams.parse(req.query);
  const limit = query.limit ?? 50;

  let rows;
  if (query.surface) {
    rows = await db.select().from(eventsTable)
      .where(eq(eventsTable.surface, query.surface))
      .orderBy(desc(eventsTable.timestamp))
      .limit(limit);
  } else {
    rows = await db.select().from(eventsTable)
      .orderBy(desc(eventsTable.timestamp))
      .limit(limit);
  }
  const data = ListEventsResponse.parse(rows.map(r => ({ ...r, god: r.god ?? null })));
  res.json(data);
});

// ── GET /olympus/events/audit ───────────────────────────────────────────────
router.get("/olympus/events/audit", async (req, res) => {
  const query = GetAuditLogQueryParams.parse(req.query);
  const rows = await db.select().from(eventsTable).orderBy(desc(eventsTable.timestamp));
  const data = ListEventsResponse.parse(rows.map(r => ({ ...r, god: r.god ?? null })));
  res.json(data);
});

// ── POST /olympus/events ────────────────────────────────────────────────────
router.post("/olympus/events", async (req, res) => {
  const body = EmitEventBody.parse(req.body);
  const GOD_COLORS: Record<string, string> = {
    zeus: "#EBCB8B", hera: "#D08770", athena: "#A3BE8C",
    hephaestus: "#D08770", hermes: "#88C0D0", apollo: "#EBCB8B",
    morpheus: "#B48EAD", hades: "#4C566A", ares: "#BF616A",
  };
  const id = `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  const color = (body.god && GOD_COLORS[body.god]) ?? "#88C0D0";

  try {
    await db.insert(eventsTable).values({
      id, type: body.type, surface: body.surface, content: body.content,
      god: body.god ?? null, color, timestamp: now, isAnomaly: false,
    });

    const [row] = await db.select().from(eventsTable).where(eq(eventsTable.id, id));
    res.status(201).json({ ...row, god: row.god ?? null });
  } catch (err) {
    logger.error({ err, eventId: id }, "Failed to persist Olympus event");
    res.status(500).json({ error: "Failed to persist event" });
  }
});

// ── GET /olympus/decrees ────────────────────────────────────────────────────
router.get("/olympus/decrees", async (req, res) => {
  const query = ListDecreesQueryParams.parse(req.query);
  const limit = query.limit ?? 20;

  const conditions = [];
  if (query.god) conditions.push(eq(decreesTable.god, query.god));
  if (query.state) conditions.push(eq(decreesTable.state, query.state));

  const rows = conditions.length > 0
    ? await db.select().from(decreesTable).where(and(...conditions)).orderBy(desc(decreesTable.proposedAt)).limit(limit)
    : await db.select().from(decreesTable).orderBy(desc(decreesTable.proposedAt)).limit(limit);

  const data = ListDecreesResponse.parse(rows.map(r => ({
    ...r,
    heraStamp: r.heraStamp ?? null,
    dissent: r.dissent ?? null,
    signedAt: r.signedAt ?? null,
    revocationColor: r.revocationColor ?? null,
  })));
  res.json(data);
});

// ── POST /olympus/decrees ───────────────────────────────────────────────────
// Runs through the full Python Pantheon pipeline (PROPOSED → HERA_GATE → SIGNED → AUDITED).
// Falls back to a direct DB insert if the Pantheon service is unavailable.
router.post("/olympus/decrees", async (req, res) => {
  const body = CreateDecreeBody.parse(req.body);

  // ── Try the Python Pantheon pipeline first ─────────────────────────────────
  try {
    const pyRes = await pantheonFetchRaw("/pantheon/decrees", {
      method: "POST",
      body: JSON.stringify({
        mortalAgentId: "terminal-ui",
        godDomain: body.god,
        proposalType: "MEMORY_MUTATION",
        title: body.content.slice(0, 120),
        body: body.content,
        affectsMemory: true,
        confidence: 0.75,
        consentScope: body.consentScope,
      }),
    });

    if (!pyRes.ok) {
      // Propagate real Python errors (4xx/5xx) — only fall back on network errors
      const errData = await pyRes.json().catch(() => ({ error: "Pantheon error" }));
      return res.status(pyRes.status).json(errData);
    }

    if (pyRes.ok) {
      const pyData = await pyRes.json() as {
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
        };
        pipelineLog?: string[];
      };
      const d = pyData.decree;
      if (d?.id) {
        const heraStamp = d.heraStamp?.decision ?? null;

        // Upsert into DB so all read routes work
        await db.insert(decreesTable).values({
          id: d.id,
          god: body.god,
          domain: body.domain,
          content: body.content,
          state: d.state ?? "PROPOSED",
          heraStamp,
          dissent: d.dissentLog ?? null,
          consentScope: body.consentScope,
          proposedAt: d.proposedAt ?? new Date().toISOString(),
          signedAt: d.signedAt ?? null,
          revocationColor: null,
        }).catch(() => {});

        // Emit pipeline event
        const GOD_COLORS: Record<string, string> = {
          zeus: "#EBCB8B", hera: "#D08770", athena: "#A3BE8C",
          hephaestus: "#D08770", hermes: "#88C0D0", apollo: "#EBCB8B",
          morpheus: "#B48EAD", hades: "#4C566A", ares: "#BF616A",
        };
        const evtId = `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        await db.insert(eventsTable).values({
          id: evtId,
          type: "DECREE",
          surface: "PANTHEON",
          content: pyData.pipelineLog?.at(-1) ?? `Decree "${d.title}" → ${d.state}`,
          god: body.god ?? null,
          color: GOD_COLORS[body.god ?? ""] ?? "#88C0D0",
          timestamp: new Date().toISOString(),
          isAnomaly: d.state === "VETOED" || d.state === "REJECTED",
        }).catch(() => {});

        // Update god's last decision
        await db.update(godsTable).set({
          lastDecision: d.state ?? "PROPOSED",
          lastDecisionTime: new Date().toISOString(),
        }).where(eq(godsTable.id, body.god)).catch(() => {});

        // Return in the shape the frontend expects
        return res.status(201).json({
          id: d.id,
          god: body.god,
          domain: body.domain,
          content: body.content,
          state: d.state ?? "PROPOSED",
          heraStamp,
          dissent: d.dissentLog ?? null,
          signedAt: d.signedAt ?? null,
          revocationColor: null,
          consentScope: body.consentScope,
          proposedAt: d.proposedAt ?? new Date().toISOString(),
        });
      }
    }
  } catch {
    // Pantheon service offline — fall through to direct DB insert
  }

  // ── Direct DB insert fallback ──────────────────────────────────────────────
  const id = `dcr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date().toISOString();
  await db.insert(decreesTable).values({
    id, god: body.god, domain: body.domain, content: body.content,
    state: "PROPOSED", heraStamp: null, dissent: null,
    consentScope: body.consentScope, proposedAt: now,
    signedAt: null, revocationColor: null,
  });

  const [row] = await db.select().from(decreesTable).where(eq(decreesTable.id, id));

  emitNotification({
    category: "olympian",
    type: "decree_issued",
    title: "Decree proposed",
    body: `${body.god} proposed a decree in ${body.domain}.`,
    god: body.god,
    severity: "high",
    data: { decreeId: id, state: "PROPOSED" },
  });

  return res.status(201).json({
    ...row,
    heraStamp: row.heraStamp ?? null,
    dissent: row.dissent ?? null,
    signedAt: row.signedAt ?? null,
    revocationColor: row.revocationColor ?? null,
  });
});

// ── GET /olympus/decrees/:id ───────────────────────────────────────────────
router.get("/olympus/decrees/:id", async (req, res) => {
  const { id } = GetDecreeParams.parse(req.params);
  const [row] = await db.select().from(decreesTable).where(eq(decreesTable.id, id));
  if (!row) { res.status(404).json({ error: "Decree not found" }); return; }

  res.json({
    ...row,
    heraStamp: row.heraStamp ?? null,
    dissent: row.dissent ?? null,
    signedAt: row.signedAt ?? null,
    revocationColor: row.revocationColor ?? null,
  });
});

// ── PATCH /olympus/decrees/:id ──────────────────────────────────────────────
router.patch("/olympus/decrees/:id", async (req, res) => {
  const { id } = UpdateDecreeParams.parse(req.params);
  const body = UpdateDecreeBody.parse(req.body);

  const updates: Partial<typeof decreesTable.$inferInsert> = {};
  if (body.state !== undefined) updates.state = body.state;
  if (body.heraStamp !== undefined) updates.heraStamp = body.heraStamp;
  if (body.dissent !== undefined) updates.dissent = body.dissent;
  if (body.revocationColor !== undefined) updates.revocationColor = body.revocationColor;
  if (body.state === "SIGNED") updates.signedAt = new Date().toISOString();

  await db.update(decreesTable).set(updates).where(eq(decreesTable.id, id));
  const [row] = await db.select().from(decreesTable).where(eq(decreesTable.id, id));
  if (!row) { res.status(404).json({ error: "Decree not found" }); return; }

  if (body.state === "SIGNED") {
    emitNotification({
      category: "olympian",
      type: "decree_issued",
      title: "Decree signed",
      body: `Decree ${id} signed${row.god ? ` by ${row.god}` : ""}.`,
      god: row.god ?? null,
      severity: "high",
      data: { decreeId: id, state: "SIGNED" },
    });
  }

  res.json({
    ...row,
    heraStamp: row.heraStamp ?? null,
    dissent: row.dissent ?? null,
    signedAt: row.signedAt ?? null,
    revocationColor: row.revocationColor ?? null,
  });
});

// ── POST /olympus/boot-advance ──────────────────────────────────────────────
router.post("/olympus/boot-advance", async (_req, res) => {
  if (bootStageIndex < STAGE_ORDER.length - 1) {
    bootStageIndex++;
    if (STAGE_ORDER[bootStageIndex] === "READY") {
      bootCompletedAt = new Date().toISOString();
    }
  }
  const gods = await db.select().from(godsTable);
  const onlineCount = gods.filter(g => g.status !== "blocked").length;
  const stage = STAGE_ORDER[bootStageIndex];
  const data = GetBootStateResponse.parse({
    stage,
    stageIndex: bootStageIndex,
    progress: (bootStageIndex + 1) / STAGE_ORDER.length,
    message: STAGE_MESSAGES[stage],
    completedAt: bootCompletedAt,
    godsOnline: onlineCount,
    workersActive: 23,
  });
  res.json(data);
});

// ── DELETE /olympus/gods/:id/reset-emphasis ─────────────────────────────────
router.delete("/olympus/gods/:id/reset-emphasis", async (req, res) => {
  const { id } = ResetGodEmphasisParams.parse(req.params);
  const DEFAULT_EMPHASIS: Record<string, { emphasis: number; temperature: number }> = {
    zeus: { emphasis: 80, temperature: 0.3 },
    athena: { emphasis: 70, temperature: 0.6 },
    hermes: { emphasis: 60, temperature: 0.4 },
    apollo: { emphasis: 65, temperature: 0.3 },
    hera: { emphasis: 90, temperature: 0.2 },
    hades: { emphasis: 75, temperature: 0.2 },
    morpheus: { emphasis: 65, temperature: 1.2 },
    hephaestus: { emphasis: 55, temperature: 0.8 },
    ares: { emphasis: 50, temperature: 1.0 },
  };

  const defaults = DEFAULT_EMPHASIS[id] ?? { emphasis: 50, temperature: 0.5 };
  await db.update(godsTable).set(defaults).where(eq(godsTable.id, id));

  const [god] = await db.select().from(godsTable).where(eq(godsTable.id, id));
  if (!god) { res.status(404).json({ error: "God not found" }); return; }

  const data = {
    ...god,
    lastDecision: god.lastDecision ?? null,
    lastDecisionTime: god.lastDecisionTime ?? null,
  };
  res.json(data);
});

// ── GET /olympus/morning-brief ──────────────────────────────────────────────
router.get("/olympus/morning-brief", async (_req, res) => {
  const decrees = await db.select().from(decreesTable).orderBy(desc(decreesTable.proposedAt));
  const signed = decrees.filter(d => d.state === "SIGNED");
  const blocked = decrees.filter(d => d.state === "VETOED" || d.state === "REJECTED");
  const pending = decrees.filter(d => ["PROPOSED", "DOMAIN_REVIEW", "HERA_GATE"].includes(d.state));
  const heraBlocked = decrees.filter(d => d.state === "HERA_GATE").length;

  const dreams = await db.select().from(dreamEntriesTable).orderBy(desc(dreamEntriesTable.dreamedAt)).limit(5);

  const data = GetMorningBriefResponse.parse({
    cycleId: `cycle-${new Date().toISOString().slice(0, 10)}`,
    dreamDuration: "6h 42m",
    dreamsRun: dreams.length,
    dreamsConverged: dreams.filter(d => d.confidence > 0.7).length,
    proposed: decrees.length,
    signed: signed.length,
    blocked: blocked.length,
    pendingReview: pending.length,
    signedDecrees: signed.slice(0, 5).map(r => ({
      ...r,
      heraStamp: r.heraStamp ?? null,
      dissent: r.dissent ?? null,
      signedAt: r.signedAt ?? null,
      revocationColor: r.revocationColor ?? null,
    })),
    pendingItems: pending.slice(0, 3).map(d => ({
      id: d.id,
      description: d.content.slice(0, 80),
      type: "decree",
    })),
    heraBlocked,
    oraclePulse: "Elevated creative signal. Sub-agent coalition forming.",
    generatedAt: new Date().toISOString(),
  });
  res.json(data);
});

// ── POST /olympus/prayer ────────────────────────────────────────────────────
// Forwards through the Python Pantheon (zeus.route_prayer) for real deliberation.
// Falls back to keyword routing if the Pantheon service is unavailable.
router.post("/olympus/prayer", async (req, res) => {
  const body = req.body as { text: string; targetGod?: string };

  try {
    const pyRes = await pantheonFetchRaw("/pantheon/prayer", {
      method: "POST",
      body: JSON.stringify({ text: body.text, targetGod: body.targetGod }),
    });

    if (!pyRes.ok) {
      // Propagate real Python errors (4xx/5xx) — don't silently mock
      const errData = await pyRes.json().catch(() => ({ error: "Pantheon error" }));
      return res.status(pyRes.status).json(errData);
    }

    if (pyRes.ok) {
      const pyData = await pyRes.json() as {
        routing?: { routing?: Array<{ god?: string; realloc?: { new_weight?: number } }> };
      };
      const routing = pyData?.routing?.routing ?? [];
      const routedTo = routing.map((r) => r.god).filter(Boolean).join(", ") || "hermes";
      const firstGod = routing[0]?.god ?? null;

      // Persist prayer as an event for the Oracle Feed
      const eventId = `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await db.insert(eventsTable).values({
        id: eventId,
        type: "PRAYER",
        surface: "ORACLE",
        content: `Prayer → ${routedTo}: "${body.text.slice(0, 80)}"`,
        god: firstGod,
        color: "#88C0D0",
        timestamp: new Date().toISOString(),
        isAnomaly: false,
      }).catch(() => {});

      // Sync updated emphasis weights to DB
      for (const route of routing) {
        const godId = route.god;
        const newWeight = route.realloc?.new_weight;
        if (godId && newWeight !== undefined) {
          await db.update(godsTable)
            .set({ emphasis: Math.round(newWeight) })
            .where(eq(godsTable.id, godId))
            .catch(() => {});
        }
      }

      return res.json(SubmitPrayerResponse.parse({
        acknowledged: true,
        routedTo,
        message: `Routed via Zeus → ${routedTo}.`,
        decreePending: routing.some((r) => ["zeus", "morpheus"].includes(r.god ?? "")),
      }));
    }
  } catch {
    // Pantheon service offline — fall through to keyword fallback
  }

  // ── Keyword fallback (Pantheon service not available) ──────────────────────
  const text = body.text.toLowerCase();
  let routedTo = "hermes";
  let message = "Prayer received and routed via Hermes.";
  let decreePending = false;

  if (text.includes("decree") || text.includes("approve") || text.includes("sign")) {
    routedTo = "zeus"; message = "Routed to Zeus for council deliberation."; decreePending = true;
  } else if (text.includes("ethic") || text.includes("consent") || text.includes("scope")) {
    routedTo = "hera"; message = "Hera is reviewing the ethical dimensions.";
  } else if (text.includes("worker") || text.includes("forge") || text.includes("task")) {
    routedTo = "hephaestus"; message = "Hephaestus is dispatching to the forge.";
  } else if (text.includes("dream") || text.includes("simulate") || text.includes("scenario")) {
    routedTo = "morpheus"; message = "Morpheus will dream this scenario tonight."; decreePending = true;
  } else if (text.includes("oracle") || text.includes("predict") || text.includes("signal")) {
    routedTo = "apollo"; message = "Apollo reads the auguries. Signal pending.";
  } else if (body.targetGod) {
    routedTo = body.targetGod;
    message = `Prayer delivered to ${body.targetGod}.`;
  }

  const data = SubmitPrayerResponse.parse({
    acknowledged: true,
    routedTo,
    message,
    decreePending,
  });

  emitNotification({
    category: "olympian",
    type: "prayer_received",
    title: "Prayer received",
    body: message,
    god: routedTo,
    severity: "info",
    data: { routedTo, decreePending },
  });

  return res.json(data);
});

// ── GET /olympus/dream-log ──────────────────────────────────────────────────
router.get("/olympus/dream-log", async (_req, res) => {
  const rows = await db.select().from(dreamEntriesTable).orderBy(desc(dreamEntriesTable.dreamedAt)).limit(20);
  const data = GetDreamLogResponse.parse(rows);
  res.json(data);
});

// ── GET /olympus/summary ────────────────────────────────────────────────────
router.get("/olympus/summary", async (_req, res) => {
  const gods = await db.select().from(godsTable);
  const decrees = await db.select().from(decreesTable);
  const dreams = await db.select().from(dreamEntriesTable).limit(1);

  const onlineGods = gods.filter(g => g.status !== "blocked").length;
  const pendingDecrees = decrees.filter(d => ["PROPOSED", "DOMAIN_REVIEW", "HERA_GATE"].includes(d.state)).length;
  const signedToday = decrees.filter(d => {
    if (d.state !== "SIGNED" || !d.signedAt) return false;
    return d.signedAt.startsWith(new Date().toISOString().slice(0, 10));
  }).length;
  const heraQueue = decrees.filter(d => d.state === "HERA_GATE").length;

  const startTime = Date.now() - 4 * 60 * 60 * 1000 - 12 * 60 * 1000;
  const uptimeSecs = Math.floor((Date.now() - startTime) / 1000);
  const h = Math.floor(uptimeSecs / 3600);
  const m = Math.floor((uptimeSecs % 3600) / 60);

  const data = GetOlympusSummaryResponse.parse({
    godsOnline: onlineGods,
    workersActive: 23,
    pendingDecrees,
    signedToday,
    memoryDriftWarnings: 1,
    heraQueueDepth: heraQueue,
    morpheusDreaming: dreams.length > 0,
    oraclePulse: "Elevated creative signal. Sub-agent coalition forming.",
    uptime: `${h}h ${m}m`,
  });
  res.json(data);
});

export default router;
