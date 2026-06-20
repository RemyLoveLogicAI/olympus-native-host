import { useGetDreamLog, getGetDreamLogQueryKey } from "@workspace/api-client-react";
import { format, formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "@/contexts/settings-context";

function ConfidenceArc({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.75 ? "#A3BE8C" : value >= 0.5 ? "#EBCB8B" : "#D08770";
  return (
    <div className="flex items-center gap-1.5">
      <div className="relative" style={{ width: 28, height: 28 }}>
        <svg width="28" height="28" viewBox="0 0 28 28">
          <circle cx="14" cy="14" r="11" fill="none" stroke="#3B4252" strokeWidth="2" />
          <circle
            cx="14"
            cy="14"
            r="11"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeDasharray={`${2 * Math.PI * 11}`}
            strokeDashoffset={`${2 * Math.PI * 11 * (1 - value)}`}
            strokeLinecap="square"
            transform="rotate(-90 14 14)"
            style={{ transition: "stroke-dashoffset 0.6s ease" }}
          />
        </svg>
        <span
          className="absolute inset-0 flex items-center justify-center"
          style={{ color, fontSize: "7px", fontFamily: "'JetBrains Mono', monospace" }}
        >
          {pct}
        </span>
      </div>
    </div>
  );
}

export function OracleFeedPane() {
  const { settings } = useSettings();
  const { data: dreams } = useGetDreamLog({
    query: {
      queryKey: getGetDreamLogQueryKey(),
      refetchInterval: settings.pollingInterval * 1.5,
    }
  });

  const filtered = (dreams ?? []).filter(d =>
    d.confidence >= settings.dreamConfidenceThreshold
  );

  return (
    <div
      className="h-full flex flex-col overflow-hidden font-mono border-l border-t"
      style={{ backgroundColor: "#252031", borderColor: "#3B4252" }}
    >
      {/* Header */}
      <div
        className="h-8 flex items-center px-3 shrink-0 panel-header-morpheus"
        style={{ backgroundColor: "#1e1a29" }}
      >
        <div className="flex items-center gap-2 flex-1">
          <span style={{ color: "#B48EAD", fontSize: "12px" }}>✧</span>
          <span style={{ color: "#B48EAD", fontSize: "10px", letterSpacing: "0.12em" }}>MORPHEUS</span>
          <span style={{ color: "#4C566A", fontSize: "10px" }}>/</span>
          <span style={{ color: "#81A1C1", fontSize: "10px", letterSpacing: "0.08em" }}>ORACLE</span>
        </div>
        <div className="flex items-center gap-2">
          <span style={{ color: "#4C566A", fontSize: "9px", letterSpacing: "0.12em" }}>
            conf ≥ {(settings.dreamConfidenceThreshold * 100).toFixed(0)}%
          </span>
          <span
            className="status-dot-pulse"
            style={{ display: "inline-block", width: 5, height: 5, borderRadius: "50%", backgroundColor: "#B48EAD" }}
          />
        </div>
      </div>

      {/* Dream entries */}
      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {filtered.map(dream => {
            const speculative = dream.speculative;
            const conf = dream.confidence;
            const confColor = conf >= 0.75 ? "#A3BE8C" : conf >= 0.5 ? "#EBCB8B" : "#D08770";

            return (
              <motion.div
                key={dream.id}
                layout
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col gap-2 p-2.5 border"
                style={{
                  backgroundColor: speculative ? "rgba(180,142,173,0.04)" : "rgba(136,192,208,0.03)",
                  borderColor: speculative ? "rgba(180,142,173,0.25)" : "#3B4252",
                  ...(settings.glowEffects && speculative
                    ? { boxShadow: "0 0 8px rgba(180,142,173,0.08)" }
                    : {}),
                }}
              >
                {/* Dream header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <ConfidenceArc value={conf} />
                    <div className="flex flex-col min-w-0">
                      <span
                        style={{ color: speculative ? "#B48EAD" : "#88C0D0", fontSize: "10px", letterSpacing: "0.1em" }}
                        className="truncate"
                      >
                        [{dream.scenario}]
                      </span>
                      <span style={{ color: "#4C566A", fontSize: "8px", letterSpacing: "0.08em" }}>
                        {dream.dreamedAt
                          ? formatDistanceToNow(new Date(dream.dreamedAt), { addSuffix: true })
                          : ""}
                      </span>
                    </div>
                  </div>
                  <span
                    className="decree-badge shrink-0"
                    style={{
                      color: speculative ? "#B48EAD" : "#88C0D0",
                      backgroundColor: speculative ? "rgba(180,142,173,0.12)" : "rgba(136,192,208,0.08)",
                      border: `1px solid ${speculative ? "#B48EAD40" : "#88C0D040"}`,
                    }}
                  >
                    {speculative ? "SPECULATIVE" : "CONVERGED"}
                  </span>
                </div>

                {/* Narrative */}
                <div
                  className="leading-relaxed italic"
                  style={{ color: "#81A1C1", fontSize: "10px", letterSpacing: "0.03em" }}
                >
                  "{dream.narrative}"
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {filtered.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-2" style={{ color: "#3B4252" }}>
            <span style={{ fontSize: "18px" }}>✧</span>
            <span style={{ fontSize: "10px", letterSpacing: "0.15em" }}>MORPHEUS IS DREAMING</span>
            <span style={{ fontSize: "9px", letterSpacing: "0.1em" }}>
              threshold: {(settings.dreamConfidenceThreshold * 100).toFixed(0)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
