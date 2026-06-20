import { useGetOlympusSummary, getGetOlympusSummaryQueryKey } from "@workspace/api-client-react";
import { useSettings } from "@/contexts/settings-context";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";

function LiveClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  return (
    <span className="tabular-nums">
      {time.toTimeString().slice(0, 8)}
    </span>
  );
}

function StatusDot({ active, color }: { active: boolean; color: string }) {
  return (
    <span
      className={active ? "status-dot-pulse" : ""}
      style={{
        display: "inline-block",
        width: 5,
        height: 5,
        borderRadius: "50%",
        backgroundColor: active ? color : "#4C566A",
        verticalAlign: "middle",
      }}
    />
  );
}

interface StatusBarProps {
  onOpenSettings: () => void;
}

const CYCLE_COLORS: Record<string, string> = {
  MORNING: "#A3BE8C",
  AFTERNOON: "#EBCB8B",
  EVENING: "#D08770",
  NIGHT: "#B48EAD",
};

export function StatusBar({ onOpenSettings }: StatusBarProps) {
  const { settings } = useSettings();
  const [_, setLocation] = useLocation();
  const { data: summary } = useGetOlympusSummary({
    query: {
      queryKey: getGetOlympusSummaryQueryKey(),
      refetchInterval: settings.pollingInterval,
    }
  });

  const cycleColor = CYCLE_COLORS["MORNING"];
  const godsOnline = summary?.godsOnline ?? 9;
  const godsTotal = 9;
  const hasAnomaly = (summary?.memoryDriftWarnings ?? 0) > 0;

  return (
    <div
      className="h-7 flex-shrink-0 border-b flex items-center px-3 select-none overflow-hidden"
      style={{
        backgroundColor: "#22272e",
        borderColor: "#3B4252",
        fontSize: "10px",
        letterSpacing: "0.08em",
        fontFamily: "'JetBrains Mono', monospace",
      }}
    >
      {/* Left — identity */}
      <div className="flex items-center gap-3 text-[#4C566A]">
        <button 
          onClick={() => setLocation("/")}
          className="text-[#88C0D0] font-bold tracking-widest hover:text-[#D8DEE9] transition-colors"
        >
          OLYMPUS
        </button>
        <span className="text-[#3B4252]">|</span>
        <span className="text-[#D8DEE9]">v0.1</span>
        <span className="text-[#3B4252]">|</span>
        <span style={{ color: cycleColor }}>● MORNING</span>
        <span className="text-[#3B4252]">|</span>
        <LiveClock />
      </div>

      {/* Center — system status */}
      <div className="flex-1 flex items-center justify-center gap-4 text-[#4C566A]">
        <button 
          onClick={() => setLocation("/gods")}
          className="flex items-center gap-1.5 hover:bg-[#3B4252] px-2 py-0.5 transition-colors"
        >
          <StatusDot active={godsOnline === godsTotal} color="#A3BE8C" />
          <span>
            gods: <span className={godsOnline === godsTotal ? "text-[#A3BE8C]" : "text-[#EBCB8B]"}>
              {godsOnline}/{godsTotal}
            </span>
          </span>
        </button>

        <span className="text-[#3B4252]">·</span>

        <div className="flex items-center gap-1.5">
          <StatusDot active color="#88C0D0" />
          <span>workers: <span className="text-[#88C0D0]">{summary?.workersActive ?? 23}</span></span>
        </div>

        <span className="text-[#3B4252]">·</span>

        <span>uptime: <span className="text-[#D8DEE9]">{summary?.uptime ?? "0h 0m"}</span></span>

        <AnimatePresence>
          {summary?.morpheusDreaming && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex items-center gap-1"
            >
              <span className="text-[#3B4252]">·</span>
              <StatusDot active color="#B48EAD" />
              <span className="text-[#B48EAD]">DREAMING</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {hasAnomaly && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-1"
            >
              <span className="text-[#3B4252]">·</span>
              <StatusDot active color="#BF616A" />
              <span className="text-[#BF616A]">
                DRIFT ×{summary?.memoryDriftWarnings}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right — shortcuts + settings */}
      <div className="flex items-center gap-3 text-[#3B4252]">
        <span>^G</span>
        <span>^D</span>
        <span>^B</span>
        <span>^P</span>
        <span className="text-[#3B4252]">|</span>
        <button
          onClick={onOpenSettings}
          className="text-[#4C566A] hover:text-[#88C0D0] transition-colors tracking-widest"
          title="Settings (Ctrl+,)"
        >
          ⚙ ^,
        </button>
      </div>
    </div>
  );
}
