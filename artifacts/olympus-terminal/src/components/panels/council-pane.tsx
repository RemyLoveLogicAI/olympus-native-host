import { useListDecrees, getListDecreesQueryKey, useUpdateDecree } from "@workspace/api-client-react";
import { format, formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "@/contexts/settings-context";

const STATE_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  SIGNED:        { color: "#A3BE8C", bg: "rgba(163,190,140,0.08)", label: "SIGNED" },
  PROPOSED:      { color: "#EBCB8B", bg: "rgba(235,203,139,0.08)", label: "PROPOSED" },
  DOMAIN_REVIEW: { color: "#88C0D0", bg: "rgba(136,192,208,0.08)", label: "DOMAIN_REVIEW" },
  HERA_GATE:     { color: "#B48EAD", bg: "rgba(180,142,173,0.1)",  label: "HERA_GATE" },
  VETOED:        { color: "#BF616A", bg: "rgba(191,97,106,0.08)",  label: "VETOED" },
  REJECTED:      { color: "#BF616A", bg: "rgba(191,97,106,0.08)",  label: "REJECTED" },
  TOMBSTONED:    { color: "#4C566A", bg: "transparent",            label: "TOMBSTONED" },
};

export function CouncilPane() {
  const { settings } = useSettings();
  const { data: decrees } = useListDecrees({ limit: 20 }, {
    query: {
      queryKey: getListDecreesQueryKey({ limit: 20 }),
      refetchInterval: settings.pollingInterval,
    }
  });

  const updateDecree = useUpdateDecree();

  return (
    <div className="h-full flex flex-col overflow-hidden font-mono" style={{ backgroundColor: "#2a2f3b" }}>
      {/* Header */}
      <div
        className="h-8 flex items-center px-3 shrink-0 panel-header-zeus"
        style={{ backgroundColor: "#252a35" }}
      >
        <div className="flex items-center gap-2 flex-1">
          <span style={{ color: "#EBCB8B", fontSize: "12px" }}>⚡</span>
          <span style={{ color: "#EBCB8B", fontSize: "10px", letterSpacing: "0.12em" }}>ZEUS</span>
          <span style={{ color: "#4C566A", fontSize: "10px" }}>/</span>
          <span style={{ color: "#81A1C1", fontSize: "10px", letterSpacing: "0.08em" }}>COUNCIL</span>
        </div>
        <div className="flex items-center gap-3">
          <span style={{ color: "#4C566A", fontSize: "9px", letterSpacing: "0.15em" }}>
            {decrees?.length ?? 0} decrees
          </span>
          <span
            className="status-dot-pulse"
            style={{ display: "inline-block", width: 5, height: 5, borderRadius: "50%", backgroundColor: "#EBCB8B" }}
          />
        </div>
      </div>

      {/* Decree feed */}
      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {decrees?.map((decree) => {
            const cfg = STATE_CONFIG[decree.state] ?? STATE_CONFIG.PROPOSED;
            const isActionable = ["PROPOSED", "DOMAIN_REVIEW", "HERA_GATE"].includes(decree.state);
            const isHeraGate = decree.state === "HERA_GATE";

            return (
              <motion.div
                key={decree.id}
                layout
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
                className={`flex flex-col gap-1.5 p-2.5 border ${isHeraGate ? "hera-gate-pulse" : ""}`}
                style={{
                  backgroundColor: cfg.bg,
                  borderColor: isHeraGate ? "#B48EAD" : "#3B4252",
                  ...(settings.glowEffects && isHeraGate ? { boxShadow: "0 0 10px rgba(180,142,173,0.15)" } : {}),
                }}
              >
                {/* Decree header row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span style={{ color: "#EBCB8B", fontSize: "10px" }}>⚡</span>
                    <span style={{ color: "#EBCB8B", fontSize: "10px", letterSpacing: "0.08em" }}>
                      {decree.god}
                    </span>
                    <span style={{ color: "#4C566A", fontSize: "9px" }}>//</span>
                    <span style={{ color: "#81A1C1", fontSize: "10px", letterSpacing: "0.06em" }} className="truncate">
                      {decree.domain}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className="decree-badge"
                      style={{
                        color: cfg.color,
                        backgroundColor: `${cfg.color}18`,
                        border: `1px solid ${cfg.color}40`,
                      }}
                    >
                      {cfg.label}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div
                  className="leading-relaxed"
                  style={{
                    color: decree.state === "TOMBSTONED" ? "#4C566A" : "#D8DEE9",
                    fontSize: "11px",
                    textDecoration: decree.state === "VETOED" ? "line-through" : "none",
                    opacity: decree.state === "TOMBSTONED" ? 0.5 : 1,
                  }}
                >
                  {decree.content}
                </div>

                {/* Meta */}
                <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: "#3B4252" }}>
                  <span style={{ color: "#4C566A", fontSize: "9px", letterSpacing: "0.06em" }}>
                    {decree.proposedAt
                      ? formatDistanceToNow(new Date(decree.proposedAt), { addSuffix: true })
                      : ""}
                  </span>
                  {isActionable && (
                    <div className="flex gap-3">
                      <button
                        onClick={() => updateDecree.mutate({ id: decree.id, data: { state: "SIGNED" } })}
                        disabled={updateDecree.isPending}
                        style={{ color: "#A3BE8C", fontSize: "10px", letterSpacing: "0.1em" }}
                        className="hover:text-white transition-colors disabled:opacity-40"
                      >
                        [APPROVE]
                      </button>
                      <button
                        onClick={() => updateDecree.mutate({ id: decree.id, data: { state: "VETOED" } })}
                        disabled={updateDecree.isPending}
                        style={{ color: "#BF616A", fontSize: "10px", letterSpacing: "0.1em" }}
                        className="hover:text-white transition-colors disabled:opacity-40"
                      >
                        [VETO]
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {(!decrees || decrees.length === 0) && (
          <div className="flex items-center justify-center h-full" style={{ color: "#3B4252", fontSize: "11px", letterSpacing: "0.12em" }}>
            NO ACTIVE DECREES
          </div>
        )}
      </div>
    </div>
  );
}
