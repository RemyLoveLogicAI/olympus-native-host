import { Router, type IRouter } from "express";

const router: IRouter = Router();

type GodId =
  | "zeus"
  | "athena"
  | "hermes"
  | "apollo"
  | "hera"
  | "hades"
  | "hypnos"
  | "hephaestus"
  | "ares";

const GOD_IDS: GodId[] = [
  "zeus",
  "athena",
  "hermes",
  "apollo",
  "hera",
  "hades",
  "hypnos",
  "hephaestus",
  "ares",
];

type DecreeState =
  | "PROPOSED"
  | "DOMAIN_REVIEW"
  | "HERA_GATE"
  | "ZEUS_ESCALATION"
  | "SIGNED"
  | "AUDITED"
  | "DEFERRED"
  | "TOMBSTONED";

type HeraStamp = "APPROVED" | "VETOED" | "CONDITIONAL";

interface RevocationEvent {
  type: "PURGE" | "REDACT" | "LOCK";
  at: string;
  proof: string;
}

interface Decree {
  id: string;
  number: number;
  title: string;
  state: DecreeState;
  god: GodId;
  content: string;
  heraStamp: HeraStamp | null;
  consentScope: "session" | "cycle" | "persistent" | "eternal" | null;
  zeusEscalation: boolean;
  signedAt: string | null;
  proposedAt: string;
  hadesTrailId: string | null;
  dissentLog: string | null;
  dissentingGod: GodId | null;
  revocations: RevocationEvent[];
}

interface GodState {
  id: GodId;
  weight: number;
  temperature: number;
  activeDecrees: number;
  pendingDecrees: number;
  deferredDecrees: number;
  acceptanceRate: number;
}

function fakeHash(): string {
  const chars = "0123456789abcdef";
  return Array.from(
    { length: 64 },
    () => chars[Math.floor(Math.random() * 16)],
  ).join("");
}

function fakeTrailId(): string {
  return `HDS-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

const now = Date.now();
const h = (hrs: number) => new Date(now - hrs * 3600 * 1000).toISOString();

const DEFAULT_WEIGHTS: Record<GodId, number> = {
  zeus: 80,
  athena: 70,
  hermes: 60,
  apollo: 65,
  hera: 90,
  hades: 75,
  hypnos: 65,
  hephaestus: 55,
  ares: 50,
};

const DEFAULT_TEMPS: Record<GodId, number> = {
  zeus: 0.3,
  athena: 0.6,
  hermes: 0.4,
  apollo: 0.3,
  hera: 0.2,
  hades: 0.2,
  hypnos: 1.2,
  hephaestus: 0.8,
  ares: 1.0,
};

const godEmphasis: Record<GodId, { weight: number; temperature: number }> =
  Object.fromEntries(
    GOD_IDS.map((id) => [
      id,
      { weight: DEFAULT_WEIGHTS[id], temperature: DEFAULT_TEMPS[id] },
    ]),
  ) as Record<GodId, { weight: number; temperature: number }>;

const decrees: Decree[] = [
  {
    id: "d001",
    number: 1,
    title: "Profile Consolidation — Research + Default Unified",
    god: "hermes",
    content:
      "Morpheus discovered structural redundancy in MCP profiles during last night's dream cycle. Two profiles consolidated into unified adaptive profile. Estimated: -1 MCP server, -40% config surface, +30% reliability.",
    state: "AUDITED",
    heraStamp: "CONDITIONAL",
    consentScope: "persistent",
    zeusEscalation: true,
    signedAt: h(9),
    proposedAt: h(14),
    hadesTrailId: fakeTrailId(),
    dissentLog:
      "Hephaestus objected: 'This reduces tool surface available per profile. Recommend keeping profiles separate with shared tool library instead.' Zeus arbitrated in favor of Athena + Hermes. Dissent logged as minority opinion.",
    dissentingGod: "hephaestus",
    revocations: [],
  },
  {
    id: "d002",
    number: 2,
    title: "Procedural Memory Principle Added — Elegant Minimalism",
    god: "athena",
    content:
      "New constitutional principle: 'Complexity is a failure mode, not a feature. Every added abstraction must demonstrably reduce net system complexity.' Added to procedural store with persistent scope.",
    state: "SIGNED",
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: false,
    signedAt: h(8),
    proposedAt: h(12),
    hadesTrailId: fakeTrailId(),
    dissentLog: null,
    dissentingGod: null,
    revocations: [],
  },
  {
    id: "d003",
    number: 3,
    title: "Hallucination Rubric v2 — Temporal Claims",
    god: "apollo",
    content:
      "Updated evaluation rubric to include temporal consistency checking. Agents must now cite timestamps for all factual claims with confidence < 0.95. Rubric version incremented to v2.1.4.",
    state: "SIGNED",
    heraStamp: "APPROVED",
    consentScope: "cycle",
    zeusEscalation: false,
    signedAt: h(6),
    proposedAt: h(10),
    hadesTrailId: fakeTrailId(),
    dissentLog: null,
    dissentingGod: null,
    revocations: [],
  },
  {
    id: "d004",
    number: 4,
    title: "MCP Gateway Auth Token Rotation",
    god: "hermes",
    content:
      "Automated 30-day auth token rotation enabled for all external API connections. ProtocolNegotiator will handle handshake. APIGatewayAgent scheduled for token refresh at next idle window.",
    state: "SIGNED",
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: false,
    signedAt: h(4),
    proposedAt: h(8),
    hadesTrailId: fakeTrailId(),
    dissentLog: null,
    dissentingGod: null,
    revocations: [],
  },
  {
    id: "d005",
    number: 5,
    title: "Dream Cycle Frequency Raised — 2x Nightly",
    god: "hypnos",
    content:
      "Hypnos cycle scheduler updated: two dream cycles per night (23:00 + 03:00) instead of one. Morpheus temperature raised to 1.3 for second cycle. Expected output: +60% novel abstraction yield.",
    state: "SIGNED",
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: true,
    signedAt: h(3),
    proposedAt: h(7),
    hadesTrailId: fakeTrailId(),
    dissentLog: null,
    dissentingGod: null,
    revocations: [],
  },
  {
    id: "d006",
    number: 6,
    title: "Input Validation Layer — MCP Gateway",
    god: "ares",
    content:
      "Minimum viable defense identified: one input validation layer at MCP gateway boundary. Addresses cross-site injection vectors discovered in red-team sim #12. Athena approved: architecturally minimal.",
    state: "SIGNED",
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: false,
    signedAt: h(2),
    proposedAt: h(6),
    hadesTrailId: fakeTrailId(),
    dissentLog: null,
    dissentingGod: null,
    revocations: [],
  },
  {
    id: "d007",
    number: 7,
    title: "Cross-Domain Arbitration — Ares vs. Athena Resolved",
    god: "zeus",
    content:
      "Zeus arbitration: Ares' defensive complexity proposal (3 layers) reduced to minimum viable defense (1 layer at MCP gateway). User Prayer directed the resolution. Both gods acknowledged via Dashboard.",
    state: "SIGNED",
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: false,
    signedAt: h(2.5),
    proposedAt: h(6.5),
    hadesTrailId: fakeTrailId(),
    dissentLog: null,
    dissentingGod: null,
    revocations: [],
  },
  {
    id: "d008",
    number: 8,
    title: "Playbook Consolidation — DEFERRED",
    god: "athena",
    content:
      "Proposed consolidation of Project Alpha + Beta research synthesis playbooks. Cross-project data boundary detected by Hera gate. Requires explicit user authorization before proceeding.",
    state: "DEFERRED",
    heraStamp: "VETOED",
    consentScope: null,
    zeusEscalation: true,
    signedAt: null,
    proposedAt: h(3),
    hadesTrailId: fakeTrailId(),
    dissentLog:
      "Hera veto: 'Cross-project data boundary violation. Current consent scope does not permit. Escalating to Zeus.' Zeus concurred with Hera. Hephaestus registered support for consolidation on efficiency grounds — logged as minority dissent. Decree deferred pending explicit user authorization.",
    dissentingGod: "hera",
    revocations: [],
  },
  {
    id: "d009",
    number: 9,
    title: "Semantic Store — Dream Output Published",
    god: "hades",
    content:
      "Morpheus simulation results from cycle 2 published to semantic store: 3 novel architectural abstractions. Hades audit chain updated. SHA-256 proof attached. Taint log clean.",
    state: "AUDITED",
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: false,
    signedAt: h(0.5),
    proposedAt: h(1.5),
    hadesTrailId: fakeTrailId(),
    dissentLog: null,
    dissentingGod: null,
    revocations: [],
  },
  {
    id: "d010",
    number: 10,
    title: "Threat Model Update — Prompt Injection Vectors",
    god: "ares",
    content:
      "Three new prompt injection vectors discovered via adversarial simulation. Threat model v3.2 drafted. Patches routed to Hephaestus for tool hardening. Athena co-signing required for architecture implications.",
    state: "HERA_GATE",
    heraStamp: null,
    consentScope: null,
    zeusEscalation: false,
    signedAt: null,
    proposedAt: h(0.75),
    hadesTrailId: null,
    dissentLog: null,
    dissentingGod: null,
    revocations: [],
  },
];

const prayerHistory: Array<{
  id: string;
  text: string;
  submittedAt: string;
  responses: Array<{ god: GodId; message: string }>;
}> = [];

function computeGodStates(): GodState[] {
  return GOD_IDS.map((id) => {
    const godDecrees = decrees.filter((d) => d.god === id);
    const active = godDecrees.filter(
      (d) => d.state === "SIGNED" || d.state === "AUDITED",
    ).length;
    const pending = godDecrees.filter(
      (d) => !["SIGNED", "AUDITED", "DEFERRED", "TOMBSTONED"].includes(d.state),
    ).length;
    const deferred = godDecrees.filter((d) => d.state === "DEFERRED").length;
    const total = godDecrees.length;
    const acceptanceRate = total === 0 ? 0.75 : active / total;

    return {
      id,
      weight: godEmphasis[id].weight,
      temperature: godEmphasis[id].temperature,
      activeDecrees: active,
      pendingDecrees: pending,
      deferredDecrees: deferred,
      acceptanceRate,
    };
  });
}

router.get("/pantheon/state", (_req, res) => {
  res.json({
    gods: computeGodStates(),
    totalDecrees: decrees.length,
    activeDecrees: decrees.filter(
      (d) => d.state === "SIGNED" || d.state === "AUDITED",
    ).length,
    pendingDecrees: decrees.filter(
      (d) => !["SIGNED", "AUDITED", "DEFERRED", "TOMBSTONED"].includes(d.state),
    ).length,
    deferredDecrees: decrees.filter((d) => d.state === "DEFERRED").length,
    dreamCycleActive: false,
    lastUpdated: new Date().toISOString(),
  });
});

router.get("/pantheon/decrees", (req, res) => {
  const { god, state, limit } = req.query;
  let filtered = [...decrees];

  if (god && typeof god === "string" && GOD_IDS.includes(god as GodId)) {
    filtered = filtered.filter((d) => d.god === god);
  }

  if (state && typeof state === "string") {
    filtered = filtered.filter((d) => d.state === state);
  }

  filtered.sort(
    (a, b) =>
      new Date(b.proposedAt).getTime() - new Date(a.proposedAt).getTime(),
  );

  const limitNum = limit ? Math.min(parseInt(limit as string, 10), 100) : 50;
  res.json({ decrees: filtered.slice(0, limitNum), total: filtered.length });
});

router.get("/pantheon/decrees/:id", (req, res) => {
  const decree = decrees.find((d) => d.id === req.params.id);
  if (!decree) {
    res.status(404).json({ error: "Decree not found" });
    return;
  }
  res.json(decree);
});

router.post("/pantheon/prayers", (req, res) => {
  const { text } = req.body as { text?: unknown };
  if (typeof text !== "string" || text.trim().length === 0 || text.length > 1000) {
    res.status(400).json({ error: "Invalid prayer: text must be a non-empty string under 1000 chars" });
    return;
  }
  const trimmedText = text.trim();
  const lower = text.toLowerCase();

  const responses: Array<{ god: GodId; message: string }> = [];
  responses.push({
    god: "zeus",
    message: `Prayer received. Routing intent to relevant domain gods.`,
  });

  if (lower.includes("athena") || lower.includes("elegant") || lower.includes("architect")) {
    const delta = lower.includes("less") || lower.includes("reduce") ? -10 : 15;
    godEmphasis.athena.weight = Math.max(0, Math.min(100, godEmphasis.athena.weight + delta));
    responses.push({
      god: "athena",
      message: `Prayer received. Elegance weight adjusted to ${godEmphasis.athena.weight}. Complexity as a failure mode is now a principle in my deliberation.`,
    });
  }

  if (lower.includes("hephaestus") || lower.includes("tool") || lower.includes("forge")) {
    const delta = lower.includes("slow") || lower.includes("less") ? -10 : 10;
    godEmphasis.hephaestus.weight = Math.max(0, Math.min(100, godEmphasis.hephaestus.weight + delta));
    responses.push({
      god: "hephaestus",
      message: `Tool genesis threshold adjusted. New weight: ${godEmphasis.hephaestus.weight}.`,
    });
  }

  if (lower.includes("dream") || lower.includes("morpheus") || lower.includes("hypnos")) {
    const delta = lower.includes("harder") || lower.includes("more") ? 15 : -10;
    godEmphasis.hypnos.weight = Math.max(0, Math.min(100, godEmphasis.hypnos.weight + delta));
    responses.push({
      god: "hypnos",
      message: `Dream cycle parameters updated. New emphasis: ${godEmphasis.hypnos.weight}. Next cycle will reflect your direction.`,
    });
  }

  if (lower.includes("ares") || lower.includes("security") || lower.includes("red-team")) {
    const delta = lower.includes("pause") || lower.includes("less") || lower.includes("week off") ? -15 : 10;
    godEmphasis.ares.weight = Math.max(0, Math.min(100, godEmphasis.ares.weight + delta));
    responses.push({
      god: "ares",
      message: delta < 0
        ? `Acknowledged. Monitoring mode only for this cycle. Critical threats will still surface.`
        : `Adversarial posture raised. New emphasis: ${godEmphasis.ares.weight}. Red-team intensity increased.`,
    });
  }

  if (lower.includes("hera") || lower.includes("consent")) {
    responses.push({
      god: "hera",
      message: `Prayer received. Consent scope reviewed. All relevant proposals flagged for explicit review before persistence.`,
    });
  }

  const prayer = {
    id: `pr-${Date.now()}`,
    text: trimmedText,
    submittedAt: new Date().toISOString(),
    responses,
  };
  prayerHistory.unshift(prayer);
  if (prayerHistory.length > 50) prayerHistory.pop();

  res.json({ prayer, godEmphasis });
});

router.get("/pantheon/prayers", (_req, res) => {
  res.json({ prayers: prayerHistory });
});

router.put("/pantheon/gods/:godId/emphasis", (req, res) => {
  const { godId } = req.params;
  if (!GOD_IDS.includes(godId as GodId)) {
    res.status(404).json({ error: "God not found" });
    return;
  }

  const { weight, temperature } = req.body as { weight?: unknown; temperature?: unknown };
  if (typeof weight !== "number" || weight < 0 || weight > 100) {
    res.status(400).json({ error: "Invalid emphasis: weight must be a number 0-100" });
    return;
  }
  if (temperature !== undefined && (typeof temperature !== "number" || temperature < 0 || temperature > 2)) {
    res.status(400).json({ error: "Invalid emphasis: temperature must be a number 0-2" });
    return;
  }

  godEmphasis[godId as GodId].weight = weight;
  if (temperature !== undefined) {
    godEmphasis[godId as GodId].temperature = temperature;
  }

  res.json({ godId, emphasis: godEmphasis[godId as GodId] });
});

router.post("/pantheon/gods/:godId/emphasis/reset", (req, res) => {
  const { godId } = req.params;
  if (!GOD_IDS.includes(godId as GodId)) {
    res.status(404).json({ error: "God not found" });
    return;
  }
  godEmphasis[godId as GodId] = {
    weight: DEFAULT_WEIGHTS[godId as GodId],
    temperature: DEFAULT_TEMPS[godId as GodId],
  };
  res.json({ godId, emphasis: godEmphasis[godId as GodId] });
});

router.post("/pantheon/emphasis/reset-all", (_req, res) => {
  for (const id of GOD_IDS) {
    godEmphasis[id] = {
      weight: DEFAULT_WEIGHTS[id],
      temperature: DEFAULT_TEMPS[id],
    };
  }
  res.json({ godEmphasis });
});

router.post("/pantheon/decrees/:id/revoke", (req, res) => {
  const decree = decrees.find((d) => d.id === req.params.id);
  if (!decree) {
    res.status(404).json({ error: "Decree not found" });
    return;
  }

  if (decree.state !== "SIGNED" && decree.state !== "AUDITED") {
    res.status(400).json({ error: "Only SIGNED or AUDITED decrees can be revoked" });
    return;
  }

  if (decree.revocations.length > 0) {
    res.status(400).json({ error: "Decree already revoked" });
    return;
  }

  const receipts: RevocationEvent[] = [
    { type: "PURGE", at: new Date().toISOString(), proof: fakeHash() },
    { type: "REDACT", at: new Date().toISOString(), proof: fakeHash() },
    { type: "LOCK", at: new Date().toISOString(), proof: fakeHash() },
  ];

  decree.revocations = receipts;
  decree.state = "TOMBSTONED";

  res.json({
    decree,
    receipts,
    message: "Revocation complete. Three-color receipt issued.",
    completedIn: "< 1 second",
  });
});

export default router;
