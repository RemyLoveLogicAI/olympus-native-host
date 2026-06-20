import { useState, useEffect, useCallback, useRef } from "react";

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

type DecreeState =
  | "PROPOSED"
  | "DOMAIN_REVIEW"
  | "HERA_GATE"
  | "ZEUS_ESCALATION"
  | "SIGNED"
  | "AUDITED"
  | "DEFERRED"
  | "TOMBSTONED";

type HeraStamp = "APPROVED" | "VETOED" | "CONDITIONAL" | null;
type RevocationType = "PURGE" | "REDACT" | "LOCK";
type ConsentScope = "session" | "cycle" | "persistent" | "eternal";

interface RevocationEvent {
  type: RevocationType;
  at: Date;
  proof: string;
}

interface Decree {
  id: string;
  number: number;
  title: string;
  state: DecreeState;
  god: GodId;
  content: string;
  heraStamp: HeraStamp;
  consentScope: ConsentScope | null;
  zeusEscalation: boolean;
  signedAt: Date | null;
  proposedAt: Date;
  hadesTrailId: string | null;
  dissentLog: string | null;
  dissentingGod: GodId | null;
  revocations: RevocationEvent[];
}

interface GodDef {
  id: GodId;
  name: string;
  symbol: string;
  domain: string;
  colorClass: string;
  borderClass: string;
  bgClass: string;
  badgeClass: string;
  defaultWeight: number;
  stance: string;
}

interface GodEmphasis {
  weight: number;
}

interface PrayerResponse {
  god: string;
  message: string;
  at: Date;
}

interface RevocationReceipt {
  decreeId: string;
  decreeTitle: string;
  receipts: RevocationEvent[];
}

const GODS: GodDef[] = [
  {
    id: "zeus",
    name: "Zeus",
    symbol: "⚡",
    domain: "Orchestration & Fate",
    colorClass: "text-amber-400",
    borderClass: "border-amber-500/30",
    bgClass: "bg-amber-500/5",
    badgeClass: "bg-amber-500/20 text-amber-300",
    defaultWeight: 80,
    stance: "Fit and timing",
  },
  {
    id: "athena",
    name: "Athena",
    symbol: "🦉",
    domain: "Strategy & Architecture",
    colorClass: "text-blue-400",
    borderClass: "border-blue-500/30",
    bgClass: "bg-blue-500/5",
    badgeClass: "bg-blue-500/20 text-blue-300",
    defaultWeight: 70,
    stance: "Elegant minimalism",
  },
  {
    id: "hermes",
    name: "Hermes",
    symbol: "🌿",
    domain: "Protocols & Integration",
    colorClass: "text-purple-400",
    borderClass: "border-purple-500/30",
    bgClass: "bg-purple-500/5",
    badgeClass: "bg-purple-500/20 text-purple-300",
    defaultWeight: 60,
    stance: "Interoperability",
  },
  {
    id: "apollo",
    name: "Apollo",
    symbol: "☀️",
    domain: "Truth & Evaluation",
    colorClass: "text-yellow-400",
    borderClass: "border-yellow-500/30",
    bgClass: "bg-yellow-500/5",
    badgeClass: "bg-yellow-500/20 text-yellow-300",
    defaultWeight: 65,
    stance: "Factual integrity",
  },
  {
    id: "hera",
    name: "Hera",
    symbol: "👑",
    domain: "Consent & Governance",
    colorClass: "text-rose-400",
    borderClass: "border-rose-500/30",
    bgClass: "bg-rose-500/5",
    badgeClass: "bg-rose-500/20 text-rose-300",
    defaultWeight: 90,
    stance: "Consent scope",
  },
  {
    id: "hades",
    name: "Hades",
    symbol: "⚰️",
    domain: "Memory & Audit Trail",
    colorClass: "text-slate-300",
    borderClass: "border-slate-500/30",
    bgClass: "bg-slate-500/5",
    badgeClass: "bg-slate-500/20 text-slate-300",
    defaultWeight: 75,
    stance: "Audit completeness",
  },
  {
    id: "hypnos",
    name: "Hypnos · Morpheus",
    symbol: "🌙",
    domain: "Dreams & Rehearsal",
    colorClass: "text-indigo-400",
    borderClass: "border-indigo-500/30",
    bgClass: "bg-indigo-500/5",
    badgeClass: "bg-indigo-500/20 text-indigo-300",
    defaultWeight: 65,
    stance: "Dream value",
  },
  {
    id: "hephaestus",
    name: "Hephaestus",
    symbol: "🔨",
    domain: "Code & Tool Genesis",
    colorClass: "text-orange-400",
    borderClass: "border-orange-500/30",
    bgClass: "bg-orange-500/5",
    badgeClass: "bg-orange-500/20 text-orange-300",
    defaultWeight: 55,
    stance: "Necessity & quality",
  },
  {
    id: "ares",
    name: "Ares",
    symbol: "⚔️",
    domain: "Red-Team & Defense",
    colorClass: "text-red-400",
    borderClass: "border-red-500/30",
    bgClass: "bg-red-500/5",
    badgeClass: "bg-red-500/20 text-red-300",
    defaultWeight: 50,
    stance: "Adversarial risk",
  },
];

const GOD_MAP = Object.fromEntries(GODS.map((g) => [g.id, g])) as Record<
  GodId,
  GodDef
>;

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

function makeDecree(
  partial: Partial<Decree> & {
    id: string;
    number: number;
    title: string;
    god: GodId;
    content: string;
    proposedAt: Date;
  },
): Decree {
  return {
    state: "SIGNED",
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: false,
    signedAt: new Date(partial.proposedAt.getTime() + 4 * 3600 * 1000),
    hadesTrailId: fakeTrailId(),
    dissentLog: null,
    dissentingGod: null,
    revocations: [],
    ...partial,
  };
}

const now = new Date();
const h = (hrs: number) => new Date(now.getTime() - hrs * 3600 * 1000);

const INITIAL_DECREES: Decree[] = [
  makeDecree({
    id: "d001",
    number: 1,
    title: "Profile Consolidation — Research + Default Unified",
    god: "hermes",
    content:
      "Morpheus discovered structural redundancy in MCP profiles during last night's dream cycle. Two profiles consolidated into unified adaptive profile. Estimated: -1 MCP server, -40% config surface, +30% reliability.",
    proposedAt: h(14),
    signedAt: h(9),
    heraStamp: "CONDITIONAL",
    consentScope: "persistent",
    zeusEscalation: true,
    hadesTrailId: fakeTrailId(),
    dissentLog:
      "Hephaestus objected: 'This reduces tool surface available per profile. Recommend keeping profiles separate with shared tool library instead.' Zeus arbitrated in favor of Athena + Hermes. Dissent logged as minority opinion.",
    dissentingGod: "hephaestus",
    revocations: [],
  }),
  makeDecree({
    id: "d002",
    number: 2,
    title: "Procedural Memory Principle Added — Elegant Minimalism",
    god: "athena",
    content:
      "New constitutional principle: 'Complexity is a failure mode, not a feature. Every added abstraction must demonstrably reduce net system complexity.' Added to procedural store with persistent scope.",
    proposedAt: h(12),
    signedAt: h(8),
    heraStamp: "APPROVED",
    consentScope: "persistent",
  }),
  makeDecree({
    id: "d003",
    number: 3,
    title: "Hallucination Rubric v2 — Temporal Claims",
    god: "apollo",
    content:
      "Updated evaluation rubric to include temporal consistency checking. Agents must now cite timestamps for all factual claims with confidence < 0.95. Rubric version incremented to v2.1.4.",
    proposedAt: h(10),
    signedAt: h(6),
    heraStamp: "APPROVED",
    consentScope: "cycle",
  }),
  makeDecree({
    id: "d004",
    number: 4,
    title: "MCP Gateway Auth Token Rotation",
    god: "hermes",
    content:
      "Automated 30-day auth token rotation enabled for all external API connections. ProtocolNegotiator will handle handshake. APIGatewayAgent scheduled for token refresh at next idle window.",
    proposedAt: h(8),
    signedAt: h(4),
    heraStamp: "APPROVED",
    consentScope: "persistent",
  }),
  makeDecree({
    id: "d005",
    number: 5,
    title: "Dream Cycle Frequency Raised — 2x Nightly",
    god: "hypnos",
    content:
      "Hypnos cycle scheduler updated: two dream cycles per night (23:00 + 03:00) instead of one. Morpheus temperature raised to 1.3 for second cycle. Expected output: +60% novel abstraction yield.",
    proposedAt: h(7),
    signedAt: h(3),
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: true,
  }),
  makeDecree({
    id: "d006",
    number: 6,
    title: "Input Validation Layer — MCP Gateway",
    god: "ares",
    content:
      "Minimum viable defense identified: one input validation layer at MCP gateway boundary. Addresses cross-site injection vectors discovered in red-team sim #12. Athena approved: architecturally minimal.",
    proposedAt: h(6),
    signedAt: h(2),
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: false,
    dissentLog: null,
    dissentingGod: null,
  }),
  makeDecree({
    id: "d007",
    number: 7,
    title: "Cross-Domain Arbitration — Ares vs. Athena Resolved",
    god: "zeus",
    content:
      "Zeus arbitration: Ares' defensive complexity proposal (3 layers) reduced to minimum viable defense (1 layer at MCP gateway). User Prayer directed the resolution. Both gods acknowledged via Dashboard.",
    proposedAt: h(6.5),
    signedAt: h(2.5),
    heraStamp: "APPROVED",
    consentScope: "persistent",
    zeusEscalation: false,
  }),
  makeDecree({
    id: "d008",
    number: 8,
    title: "Playbook Consolidation — DEFERRED",
    god: "athena",
    content:
      "Proposed consolidation of Project Alpha + Beta research synthesis playbooks. Cross-project data boundary detected by Hera gate. Requires explicit user authorization before proceeding.",
    proposedAt: h(3),
    signedAt: null,
    state: "DEFERRED",
    heraStamp: "VETOED",
    consentScope: null,
    hadesTrailId: fakeTrailId(),
    dissentLog:
      "Hera veto: 'Cross-project data boundary violation. Current consent scope does not permit. Escalating to Zeus.' Zeus concurred with Hera. Hephaestus registered support for consolidation on efficiency grounds — logged as minority dissent. Decree deferred pending explicit user authorization.",
    dissentingGod: "hera",
  }),
  makeDecree({
    id: "d009",
    number: 9,
    title: "Semantic Store — Dream Output Published",
    god: "hades",
    content:
      "Morpheus simulation results from cycle 2 published to semantic store: 3 novel architectural abstractions. Hades audit chain updated. SHA-256 proof attached. Taint log clean.",
    proposedAt: h(1.5),
    signedAt: h(0.5),
    heraStamp: "APPROVED",
    consentScope: "persistent",
  }),
  makeDecree({
    id: "d010",
    number: 10,
    title: "Threat Model Update — Prompt Injection Vectors",
    god: "ares",
    content:
      "Three new prompt injection vectors discovered via adversarial simulation. Threat model v3.2 drafted. Patches routed to Hephaestus for tool hardening. Athena co-signing required for architecture implications.",
    proposedAt: h(0.75),
    signedAt: null,
    state: "HERA_GATE",
    heraStamp: null,
    consentScope: null,
    hadesTrailId: null,
    zeusEscalation: false,
  }),
];

function moodFromRate(rate: number): {
  label: string;
  dotColor: string;
} {
  if (rate >= 0.8)
    return { label: "Favorable", dotColor: "bg-emerald-400" };
  if (rate >= 0.6)
    return { label: "Deliberate", dotColor: "bg-blue-400" };
  if (rate >= 0.4)
    return { label: "Watchful", dotColor: "bg-yellow-400" };
  return { label: "Restless", dotColor: "bg-red-400" };
}

function stateColor(state: DecreeState): string {
  switch (state) {
    case "SIGNED":
    case "AUDITED":
      return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30";
    case "PROPOSED":
    case "DOMAIN_REVIEW":
    case "HERA_GATE":
    case "ZEUS_ESCALATION":
      return "bg-blue-500/20 text-blue-300 border border-blue-500/30";
    case "DEFERRED":
      return "bg-yellow-500/20 text-yellow-300 border border-yellow-500/30";
    case "TOMBSTONED":
      return "bg-slate-500/20 text-slate-400 border border-slate-500/30";
  }
}

function heraStampColor(stamp: HeraStamp): string {
  switch (stamp) {
    case "APPROVED":
      return "text-emerald-400";
    case "VETOED":
      return "text-red-400";
    case "CONDITIONAL":
      return "text-yellow-400";
    default:
      return "text-slate-500";
  }
}

function relativeTime(date: Date | null): string {
  if (!date) return "—";
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(diff / 3600000);
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function godAcceptanceRate(godId: GodId, decrees: Decree[]): number {
  const godDecrees = decrees.filter((d) => d.god === godId);
  if (godDecrees.length === 0) return 0.75;
  const signed = godDecrees.filter(
    (d) => d.state === "SIGNED" || d.state === "AUDITED",
  ).length;
  return signed / godDecrees.length;
}

function GodPanel({
  god,
  emphasis,
  decrees,
  onEmphasisChange,
  onSelectDecree,
}: {
  god: GodDef;
  emphasis: GodEmphasis;
  decrees: Decree[];
  onEmphasisChange: (id: GodId, value: number) => void;
  onSelectDecree: (d: Decree) => void;
}) {
  const activeDecrees = decrees.filter(
    (d) =>
      d.god === god.id &&
      (d.state === "SIGNED" || d.state === "AUDITED"),
  );
  const pendingDecrees = decrees.filter(
    (d) =>
      d.god === god.id &&
      !["SIGNED", "AUDITED", "DEFERRED", "TOMBSTONED"].includes(d.state),
  );
  const deferredDecrees = decrees.filter(
    (d) => d.god === god.id && d.state === "DEFERRED",
  );
  const rate = godAcceptanceRate(god.id, decrees);
  const mood = moodFromRate(rate);
  const recentDecrees = [...activeDecrees]
    .sort((a, b) => (b.signedAt?.getTime() ?? 0) - (a.signedAt?.getTime() ?? 0))
    .slice(0, 2);

  return (
    <div
      className={`relative flex flex-col rounded-lg border ${god.borderClass} ${god.bgClass} p-3 gap-2 min-h-0`}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-base leading-none">{god.symbol}</span>
            <span className={`font-semibold text-sm leading-tight ${god.colorClass}`}>
              {god.name}
            </span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5 leading-tight truncate">
            {god.domain}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={`text-xs font-mono px-1.5 py-0.5 rounded ${god.badgeClass}`}>
            {emphasis.weight}
          </span>
          <div className="flex items-center gap-1">
            <div className={`w-1.5 h-1.5 rounded-full ${mood.dotColor}`} />
            <span className="text-xs text-slate-400">{mood.label}</span>
          </div>
        </div>
      </div>

      <div className="flex gap-2 text-xs">
        <div className="flex flex-col items-center bg-slate-800/40 rounded px-2 py-1 flex-1">
          <span className="text-slate-300 font-semibold">{activeDecrees.length}</span>
          <span className="text-slate-500">Active</span>
        </div>
        <div className="flex flex-col items-center bg-slate-800/40 rounded px-2 py-1 flex-1">
          <span className="text-blue-300 font-semibold">{pendingDecrees.length}</span>
          <span className="text-slate-500">Pending</span>
        </div>
        <div className="flex flex-col items-center bg-slate-800/40 rounded px-2 py-1 flex-1">
          <span className={`font-semibold ${deferredDecrees.length > 0 ? "text-yellow-300" : "text-slate-400"}`}>
            {deferredDecrees.length}
          </span>
          <span className="text-slate-500">Dissent</span>
        </div>
      </div>

      <div className="space-y-1">
        {recentDecrees.map((d) => (
          <button
            key={d.id}
            onClick={() => onSelectDecree(d)}
            className="w-full text-left text-xs text-slate-400 hover:text-slate-200 truncate leading-tight transition-colors"
          >
            <span className="text-slate-600">#{d.number}</span>{" "}
            {d.title}
          </button>
        ))}
        {recentDecrees.length === 0 && (
          <div className="text-xs text-slate-600 italic">No signed decrees</div>
        )}
      </div>

      <div className="mt-auto pt-1">
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={100}
            value={emphasis.weight}
            onChange={(e) =>
              onEmphasisChange(god.id, parseInt(e.target.value))
            }
            className="flex-1 h-1 accent-current cursor-pointer"
            style={{ accentColor: "currentColor" }}
          />
        </div>
      </div>
    </div>
  );
}

function DecreeCard({
  decree,
  onSelectDecree,
  onRevoke,
}: {
  decree: Decree;
  onSelectDecree: (d: Decree) => void;
  onRevoke: (d: Decree) => void;
}) {
  const god = GOD_MAP[decree.god];
  return (
    <div className="border border-slate-700/50 rounded-lg p-3 bg-slate-800/20 hover:bg-slate-800/40 transition-colors">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className={`text-xs font-mono ${stateColor(decree.state)} px-1.5 py-0.5 rounded`}>
              {decree.state}
            </span>
            {decree.heraStamp && (
              <span className={`text-xs font-mono ${heraStampColor(decree.heraStamp)}`}>
                Hera: {decree.heraStamp}
              </span>
            )}
            {decree.zeusEscalation && (
              <span className="text-xs text-amber-400">⚡ Zeus</span>
            )}
          </div>
          <div className="text-sm text-slate-200 font-medium mt-1 leading-tight">
            <span className="text-slate-500 font-mono text-xs">#{decree.number}</span>{" "}
            {decree.title}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
        <span className={`${god.colorClass} font-medium`}>
          {god.symbol} {god.name}
        </span>
        <span>·</span>
        <span>{relativeTime(decree.proposedAt)}</span>
        {decree.hadesTrailId && (
          <>
            <span>·</span>
            <span className="font-mono text-slate-600">{decree.hadesTrailId}</span>
          </>
        )}
      </div>

      <p className="text-xs text-slate-400 leading-relaxed line-clamp-2 mb-2">
        {decree.content}
      </p>

      <div className="flex items-center gap-2">
        {decree.dissentLog && (
          <button
            onClick={() => onSelectDecree(decree)}
            className="text-xs text-yellow-400 hover:text-yellow-300 border border-yellow-500/30 rounded px-2 py-0.5 transition-colors"
          >
            View Dissent Log
          </button>
        )}
        {(decree.state === "SIGNED" || decree.state === "AUDITED") &&
          decree.revocations.length === 0 && (
            <button
              onClick={() => onRevoke(decree)}
              className="text-xs text-slate-400 hover:text-red-400 border border-slate-600/50 hover:border-red-500/30 rounded px-2 py-0.5 transition-colors ml-auto"
            >
              Revoke
            </button>
          )}
        {decree.revocations.length > 0 && (
          <span className="text-xs text-slate-500 ml-auto">Revoked</span>
        )}
      </div>
    </div>
  );
}

function DissentModal({
  decree,
  onClose,
}: {
  decree: Decree;
  onClose: () => void;
}) {
  const god = GOD_MAP[decree.god];
  const dissentGod = decree.dissentingGod ? GOD_MAP[decree.dissentingGod] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 max-w-lg w-full mx-4 shadow-2xl">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="text-xs text-slate-500 font-mono mb-1">
              DISSENT LOG — DECREE #{decree.number}
            </div>
            <h2 className="text-slate-200 font-semibold text-lg leading-tight">
              {decree.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-500 hover:text-slate-300 text-xl leading-none ml-4 mt-1"
          >
            ×
          </button>
        </div>

        <div className="space-y-3 mb-4">
          <div className="bg-slate-800/50 rounded-lg p-3">
            <div className={`text-xs font-semibold ${god.colorClass} mb-1`}>
              {god.symbol} {god.name} — Domain Review
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{decree.content}</p>
          </div>

          <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-3">
            <div className="text-xs font-semibold text-yellow-400 mb-1 flex items-center gap-1.5">
              {dissentGod && (
                <>
                  <span>{dissentGod.symbol}</span>
                  <span>{dissentGod.name} — Dissent</span>
                </>
              )}
              {!dissentGod && "Dissent Record"}
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">{decree.dissentLog}</p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span
              className={`px-2 py-0.5 rounded font-mono ${stateColor(decree.state)}`}
            >
              {decree.state}
            </span>
            {decree.heraStamp && (
              <span className={heraStampColor(decree.heraStamp)}>
                Hera: {decree.heraStamp}
              </span>
            )}
            {decree.hadesTrailId && (
              <span className="font-mono text-slate-600">
                {decree.hadesTrailId}
              </span>
            )}
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg px-4 py-2 text-sm transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  );
}

function RevocationModal({
  receipt,
  onClose,
}: {
  receipt: RevocationReceipt;
  onClose: () => void;
}) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setStep(1), 400),
      setTimeout(() => setStep(2), 900),
      setTimeout(() => setStep(3), 1400),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const revocationItems = [
    {
      type: "PURGE" as RevocationType,
      emoji: "🔴",
      label: "PURGE",
      desc: "Content removed from all memory stores",
      color: "border-red-500/30 bg-red-500/5",
      textColor: "text-red-400",
    },
    {
      type: "REDACT" as RevocationType,
      emoji: "🟡",
      label: "REDACT",
      desc: "Tombstone marker placed in episodic store",
      color: "border-yellow-500/30 bg-yellow-500/5",
      textColor: "text-yellow-400",
    },
    {
      type: "LOCK" as RevocationType,
      emoji: "🟢",
      label: "FORWARD-LOCK",
      desc: "Retained in Hades audit trail only",
      color: "border-emerald-500/30 bg-emerald-500/5",
      textColor: "text-emerald-400",
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl">
        <div className="text-center mb-5">
          <div className="text-xs text-slate-500 font-mono mb-1">
            REVOCATION RECEIPT — DECREE #{receipt.decreeTitle}
          </div>
          <h2 className="text-slate-200 font-semibold text-lg">
            Hades &amp; Hera Processing
          </h2>
        </div>

        <div className="space-y-2 mb-5">
          {revocationItems.map((item, i) => {
            const visible = step > i;
            const r = receipt.receipts[i];
            return (
              <div
                key={item.type}
                className={`border rounded-lg p-3 transition-all duration-300 ${item.color} ${
                  visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                }`}
                style={{
                  transitionDelay: `${i * 100}ms`,
                }}
              >
                <div className="flex items-start gap-2">
                  <span className="text-lg leading-none">{item.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className={`text-xs font-bold font-mono ${item.textColor}`}>
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{item.desc}</div>
                    {visible && r && (
                      <div className="text-xs font-mono text-slate-600 mt-1 truncate">
                        SHA-256: {r.proof.slice(0, 24)}…
                      </div>
                    )}
                  </div>
                  {visible && (
                    <span className={`text-xs font-mono ${item.textColor}`}>✓</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {step >= 3 && (
          <div className="text-center text-xs text-slate-500 mb-4">
            Revocation complete in &lt;3 seconds. Cryptographically verifiable.
          </div>
        )}

        <button
          onClick={onClose}
          disabled={step < 3}
          className="w-full bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 rounded-lg px-4 py-2 text-sm transition-colors"
        >
          {step < 3 ? "Processing…" : "Close Receipt"}
        </button>
      </div>
    </div>
  );
}

const PRAYER_RESPONSES: Record<
  string,
  { god: GodId; message: string }[]
> = {
  athena: [
    {
      god: "athena",
      message:
        "Prayer received. Elegance weight raised. Complexity as a failure mode is now a principle in my playbook.",
    },
  ],
  hephaestus: [
    {
      god: "hephaestus",
      message:
        "Noted. Tool genesis threshold raised. I'll wait for Athena's approval before forging new instruments.",
    },
  ],
  morpheus: [
    {
      god: "hypnos",
      message:
        "Dream schedule acknowledged. Cycle intensity will be raised for the next window.",
    },
    {
      god: "hypnos",
      message: "Dream temperature raised for next cycle. Bringing you things you haven't asked for.",
    },
  ],
  ares: [
    {
      god: "ares",
      message:
        "Acknowledged. Monitoring mode only. Critical threats will still surface. Non-critical assessments paused.",
    },
  ],
  zeus: [
    {
      god: "zeus",
      message: "Prayer received. Routing intent to relevant gods.",
    },
    {
      god: "zeus",
      message:
        "Cross-domain arbitration queued. Relevant gods will receive updated priority weights.",
    },
  ],
  hera: [
    {
      god: "hera",
      message:
        "Prayer received. Consent scope updated. All proposals in this domain flagged for review before persistence.",
    },
  ],
  default: [
    {
      god: "zeus",
      message: "Prayer received. Routing to relevant domain gods.",
    },
    {
      god: "zeus",
      message:
        "Intent parsed. Emphasis weights adjusted. Next cycle will reflect your direction.",
    },
  ],
};

function matchPrayerKey(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("athena")) return "athena";
  if (lower.includes("hephaestus") || lower.includes("forge")) return "hephaestus";
  if (lower.includes("morpheus") || lower.includes("dream") || lower.includes("hypnos")) return "morpheus";
  if (lower.includes("ares") || lower.includes("red-team") || lower.includes("security")) return "ares";
  if (lower.includes("hera") || lower.includes("consent")) return "hera";
  if (lower.includes("zeus")) return "zeus";
  return "default";
}

export default function PantheonDashboard() {
  const [decrees, setDecrees] = useState<Decree[]>(INITIAL_DECREES);
  const [emphasis, setEmphasis] = useState<Record<GodId, GodEmphasis>>(
    Object.fromEntries(
      GODS.map((g) => [g.id, { weight: g.defaultWeight }]),
    ) as Record<GodId, GodEmphasis>,
  );
  const [filterGod, setFilterGod] = useState<GodId | "all">("all");
  const [prayerText, setPrayerText] = useState("");
  const [prayerResponses, setPrayerResponses] = useState<PrayerResponse[]>([]);
  const [prayerLoading, setPrayerLoading] = useState(false);
  const [selectedDecree, setSelectedDecree] = useState<Decree | null>(null);
  const [revocationReceipt, setRevocationReceipt] =
    useState<RevocationReceipt | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [dreamActive, setDreamActive] = useState(false);
  const prayerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setDreamActive(true);
      setTimeout(() => setDreamActive(false), 4000);
    }, 8000);
    return () => clearTimeout(t);
  }, []);

  const handlePrayer = useCallback(() => {
    if (!prayerText.trim()) return;
    const text = prayerText.trim();
    setPrayerLoading(true);
    setPrayerText("");

    setTimeout(() => {
      const key = matchPrayerKey(text);
      const responses = PRAYER_RESPONSES[key] ?? PRAYER_RESPONSES.default;

      const newResponses = responses.map((r) => ({
        god: GOD_MAP[r.god].name,
        message: r.message,
        at: new Date(),
      }));
      setPrayerResponses((prev) => [...newResponses, ...prev].slice(0, 6));
      setPrayerLoading(false);

      const godId = responses[0].god;
      const godKey = matchPrayerKey(text);
      if (
        godKey !== "default" &&
        ["athena", "hephaestus", "morpheus", "ares", "hera", "zeus"].includes(
          godKey,
        )
      ) {
        const targetId =
          godKey === "morpheus" ? "hypnos" : (godKey as GodId);
        setEmphasis((prev) => ({
          ...prev,
          [targetId]: {
            ...prev[targetId],
            weight: Math.min(
              100,
              prev[targetId].weight + (godKey === "ares" ? -10 : 10),
            ),
          },
        }));
      }
      void godId;
    }, 1200);
  }, [prayerText]);

  const handleRevoke = useCallback((decree: Decree) => {
    const receipts: RevocationEvent[] = [
      { type: "PURGE", at: new Date(), proof: fakeHash() },
      { type: "REDACT", at: new Date(), proof: fakeHash() },
      { type: "LOCK", at: new Date(), proof: fakeHash() },
    ];
    setDecrees((prev) =>
      prev.map((d) =>
        d.id === decree.id ? { ...d, revocations: receipts } : d,
      ),
    );
    setRevocationReceipt({
      decreeId: decree.id,
      decreeTitle: `#${decree.number} ${decree.title}`,
      receipts,
    });
  }, []);

  const handleEmphasisChange = useCallback((id: GodId, value: number) => {
    setEmphasis((prev) => ({
      ...prev,
      [id]: { ...prev[id], weight: value },
    }));
  }, []);

  const handleResetEmphasis = useCallback(() => {
    setEmphasis(
      Object.fromEntries(
        GODS.map((g) => [g.id, { weight: g.defaultWeight }]),
      ) as Record<GodId, GodEmphasis>,
    );
  }, []);

  const filteredDecrees = decrees
    .filter((d) => filterGod === "all" || d.god === filterGod)
    .sort((a, b) => b.proposedAt.getTime() - a.proposedAt.getTime());

  const activeDecreeCount = decrees.filter(
    (d) => d.state === "SIGNED" || d.state === "AUDITED",
  ).length;
  const pendingCount = decrees.filter(
    (d) =>
      !["SIGNED", "AUDITED", "DEFERRED", "TOMBSTONED"].includes(d.state),
  ).length;
  const dissentCount = decrees.filter((d) => d.state === "DEFERRED").length;

  return (
    <div className="h-screen bg-slate-950 text-slate-100 flex flex-col font-mono overflow-hidden">
      <header className="border-b border-slate-800 px-4 py-3 flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-lg">⛩️</span>
          <div>
            <div className="text-sm font-bold text-amber-400 tracking-widest uppercase">
              Pantheon Dashboard
            </div>
            <div className="text-xs text-slate-500">
              HeartMesh Olympus — Phase 1
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 ml-4 text-xs text-slate-500 border-l border-slate-800 pl-4">
          <span className="text-emerald-400 font-semibold">{activeDecreeCount} Active</span>
          <span>·</span>
          <span className="text-blue-400">{pendingCount} Pending</span>
          <span>·</span>
          <span className={dissentCount > 0 ? "text-yellow-400" : "text-slate-600"}>
            {dissentCount} Dissent
          </span>
          {dreamActive && (
            <>
              <span>·</span>
              <span className="text-indigo-400 animate-pulse">🌙 Dream cycle active</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5">
            <span className="text-slate-500 text-xs">⚡ Prayer to Zeus:</span>
            <input
              ref={prayerInputRef}
              type="text"
              value={prayerText}
              onChange={(e) => setPrayerText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handlePrayer()}
              placeholder="Athena, prioritize elegant abstraction…"
              className="bg-transparent text-xs text-slate-200 placeholder-slate-600 outline-none w-64"
            />
            <button
              onClick={handlePrayer}
              disabled={prayerLoading || !prayerText.trim()}
              className="text-xs text-amber-400 hover:text-amber-300 disabled:text-slate-600 transition-colors"
            >
              {prayerLoading ? "…" : "Send"}
            </button>
          </div>
          <div className="text-xs text-slate-600 tabular-nums">
            {currentTime.toLocaleTimeString()}
          </div>
        </div>
      </header>

      {prayerResponses.length > 0 && (
        <div className="border-b border-slate-800 bg-slate-900/50 px-4 py-2 space-y-1">
          {prayerResponses.slice(0, 3).map((r, i) => {
            const god = GODS.find((g) => g.name === r.god);
            return (
              <div key={i} className="flex items-start gap-2 text-xs">
                <span className={`shrink-0 font-semibold ${god?.colorClass ?? "text-slate-400"}`}>
                  {god?.symbol} {r.god}:
                </span>
                <span className="text-slate-300">{r.message}</span>
                <span className="text-slate-600 ml-auto shrink-0">
                  {relativeTime(r.at)}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <div className="flex-1 p-3 overflow-auto">
          <div className="grid grid-cols-3 gap-2 h-full" style={{ gridTemplateRows: "repeat(3, 1fr)" }}>
            {GODS.map((god) => (
              <GodPanel
                key={god.id}
                god={god}
                emphasis={emphasis[god.id]}
                decrees={decrees}
                onEmphasisChange={handleEmphasisChange}
                onSelectDecree={setSelectedDecree}
              />
            ))}
          </div>
        </div>

        <aside className="w-80 border-l border-slate-800 flex flex-col shrink-0">
          <div className="border-b border-slate-800 p-3">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Decree Feed
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => setFilterGod("all")}
                className={`text-xs px-2 py-0.5 rounded transition-colors ${
                  filterGod === "all"
                    ? "bg-slate-600 text-slate-200"
                    : "text-slate-500 hover:text-slate-300"
                }`}
              >
                All
              </button>
              {GODS.map((g) => (
                <button
                  key={g.id}
                  onClick={() =>
                    setFilterGod(filterGod === g.id ? "all" : g.id)
                  }
                  className={`text-xs px-1.5 py-0.5 rounded transition-colors ${
                    filterGod === g.id
                      ? `${g.badgeClass}`
                      : "text-slate-600 hover:text-slate-400"
                  }`}
                >
                  {g.symbol}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {filteredDecrees.map((d) => (
              <DecreeCard
                key={d.id}
                decree={d}
                onSelectDecree={setSelectedDecree}
                onRevoke={handleRevoke}
              />
            ))}
          </div>
        </aside>
      </div>

      <div className="border-t border-slate-800 px-4 py-2 shrink-0">
        <div className="flex items-center gap-3">
          <div className="text-xs text-slate-500 uppercase tracking-wider shrink-0">
            Divine Emphasis
          </div>
          <div className="flex-1 grid grid-cols-9 gap-2">
            {GODS.map((god) => (
              <div key={god.id} className="flex flex-col items-center gap-0.5">
                <span className="text-xs tabular-nums text-slate-400">
                  {emphasis[god.id].weight}
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={emphasis[god.id].weight}
                  onChange={(e) =>
                    handleEmphasisChange(god.id, parseInt(e.target.value))
                  }
                  className="w-full h-1 cursor-pointer"
                  style={{ accentColor: "currentColor" }}
                  title={god.name}
                />
                <span
                  className={`text-xs leading-tight ${god.colorClass} truncate text-center`}
                  style={{ fontSize: "0.6rem" }}
                >
                  {god.symbol}
                </span>
              </div>
            ))}
          </div>
          <button
            onClick={handleResetEmphasis}
            className="text-xs text-slate-500 hover:text-slate-300 border border-slate-700 rounded px-2 py-0.5 transition-colors shrink-0"
          >
            Reset
          </button>
        </div>
      </div>

      {selectedDecree && selectedDecree.dissentLog && (
        <DissentModal
          decree={selectedDecree}
          onClose={() => setSelectedDecree(null)}
        />
      )}

      {revocationReceipt && (
        <RevocationModal
          receipt={revocationReceipt}
          onClose={() => setRevocationReceipt(null)}
        />
      )}
    </div>
  );
}
