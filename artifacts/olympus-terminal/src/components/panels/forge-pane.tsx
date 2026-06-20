import { useListGods, getListGodsQueryKey } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { useSettings } from "@/contexts/settings-context";

const GOD_SIGILS: Record<string, string> = {
  Zeus: "⚡", Hera: "⚖", Athena: "🦉", Hephaestus: "⚙",
  Hermes: "☿", Apollo: "☼", Morpheus: "✧", Hades: "⚰", Ares: "⚔",
};

const STATUS_CONFIG = {
  active:       { color: "#A3BE8C", label: "ACTIVE",       dot: "#A3BE8C" },
  deliberating: { color: "#EBCB8B", label: "DELIBERATING", dot: "#EBCB8B" },
  blocked:      { color: "#BF616A", label: "BLOCKED",       dot: "#BF616A" },
  idle:         { color: "#4C566A", label: "IDLE",          dot: "#4C566A" },
};

function TempBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="flex-1 h-[3px] bg-[#3B4252] relative overflow-hidden">
      <motion.div
        className="absolute top-0 left-0 h-full"
        initial={{ width: 0 }}
        animate={{ width: `${(value / 2) * 100}%` }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

export function ForgePane() {
  const { settings } = useSettings();
  const { data: gods } = useListGods({
    query: {
      queryKey: getListGodsQueryKey(),
      refetchInterval: settings.pollingInterval,
    }
  });

  return (
    <div className="h-full flex flex-col overflow-hidden font-mono border-l" style={{ backgroundColor: "#272c38", borderColor: "#3B4252" }}>
      {/* Header */}
      <div
        className="h-8 flex items-center px-3 shrink-0 panel-header-hephaestus"
        style={{ backgroundColor: "#222730" }}
      >
        <div className="flex items-center gap-2 flex-1">
          <span style={{ color: "#D08770", fontSize: "12px" }}>⚙</span>
          <span style={{ color: "#D08770", fontSize: "10px", letterSpacing: "0.12em" }}>HEPHAESTUS</span>
          <span style={{ color: "#4C566A", fontSize: "10px" }}>/</span>
          <span style={{ color: "#81A1C1", fontSize: "10px", letterSpacing: "0.08em" }}>FORGE</span>
        </div>
        <span style={{ color: "#4C566A", fontSize: "9px", letterSpacing: "0.15em" }}>
          {gods?.length ?? 0}/9 gods
        </span>
      </div>

      {/* God list */}
      <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5">
        {gods?.map(god => {
          const sigil = GOD_SIGILS[god.name] ?? "◈";
          const statusCfg = STATUS_CONFIG[god.status as keyof typeof STATUS_CONFIG] ?? STATUS_CONFIG.idle;
          const emphasis = settings.godEmphasis[god.name.toUpperCase()] ?? 70;

          return (
            <div
              key={god.id}
              className="flex flex-col gap-1.5 p-2 border"
              style={{
                backgroundColor: "#2E3440",
                borderColor: "#3B4252",
                ...(settings.glowEffects ? { boxShadow: `0 0 6px ${god.color}10` } : {}),
              }}
            >
              {/* God name + status */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span style={{ color: god.color, fontSize: "12px" }}>{sigil}</span>
                  <span style={{ color: god.color, fontSize: "10px", letterSpacing: "0.1em", fontWeight: 700 }}>
                    {god.name.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={statusCfg.dot === "#A3BE8C" ? "status-dot-pulse" : ""}
                    style={{
                      display: "inline-block",
                      width: 5,
                      height: 5,
                      borderRadius: "50%",
                      backgroundColor: statusCfg.dot,
                    }}
                  />
                  <span style={{ color: statusCfg.color, fontSize: "9px", letterSpacing: "0.12em" }}>
                    {statusCfg.label}
                  </span>
                </div>
              </div>

              {/* Domain */}
              <div className="flex items-center justify-between">
                <span style={{ color: "#4C566A", fontSize: "9px", letterSpacing: "0.08em" }}>domain</span>
                <span style={{ color: "#81A1C1", fontSize: "9px", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                  {god.domain}
                </span>
              </div>

              {/* Temperature bar */}
              <div className="flex items-center gap-2">
                <span style={{ color: "#4C566A", fontSize: "9px", letterSpacing: "0.08em", width: "28px" }}>temp</span>
                <TempBar value={god.temperature} color={god.color} />
                <span style={{ color: god.color, fontSize: "9px", fontVariantNumeric: "tabular-nums" }}>
                  {god.temperature.toFixed(2)}
                </span>
              </div>

              {/* Emphasis bar */}
              <div className="flex items-center gap-2">
                <span style={{ color: "#4C566A", fontSize: "9px", letterSpacing: "0.08em", width: "28px" }}>emph</span>
                <div className="flex-1 h-[3px] bg-[#3B4252] relative overflow-hidden">
                  <motion.div
                    className="absolute top-0 left-0 h-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${emphasis}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    style={{ backgroundColor: god.color, opacity: 0.6 }}
                  />
                </div>
                <span style={{ color: "#4C566A", fontSize: "9px" }}>{emphasis}</span>
              </div>

              {/* Decrees */}
              {god.activeDecrees > 0 && (
                <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: "#3B4252" }}>
                  <span style={{ color: "#4C566A", fontSize: "9px" }}>active decrees</span>
                  <span
                    style={{
                      color: god.color,
                      fontSize: "9px",
                      backgroundColor: `${god.color}15`,
                      padding: "0 4px",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {god.activeDecrees}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
