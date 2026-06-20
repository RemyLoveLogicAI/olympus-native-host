import { useState, useRef, useEffect } from "react";
import { useSubmitPrayer } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "@/contexts/settings-context";

const GOD_SIGILS: Record<string, { sigil: string; color: string; name: string }> = {
  ZEUS:       { sigil: "⚡", color: "#EBCB8B", name: "ZEUS" },
  HERA:       { sigil: "⚖", color: "#D08770", name: "HERA" },
  ATHENA:     { sigil: "🦉", color: "#A3BE8C", name: "ATHENA" },
  HEPHAESTUS: { sigil: "⚙", color: "#D08770", name: "HEPH" },
  HERMES:     { sigil: "☿", color: "#88C0D0", name: "HERM" },
  APOLLO:     { sigil: "☼", color: "#EBCB8B", name: "APOL" },
  MORPHEUS:   { sigil: "✧", color: "#B48EAD", name: "MORP" },
};

function inferRouting(text: string): keyof typeof GOD_SIGILS {
  const t = text.toLowerCase();
  if (t.includes("dream") || t.includes("simulat") || t.includes("imagine")) return "MORPHEUS";
  if (t.includes("audit") || t.includes("history") || t.includes("log")) return "HADES";
  if (t.includes("approve") || t.includes("consent") || t.includes("permit")) return "HERA";
  if (t.includes("plan") || t.includes("strateg") || t.includes("memory")) return "ATHENA";
  if (t.includes("build") || t.includes("forge") || t.includes("creat")) return "HEPHAESTUS";
  if (t.includes("send") || t.includes("route") || t.includes("message")) return "HERMES";
  if (t.includes("predict") || t.includes("oracle") || t.includes("eval")) return "APOLLO";
  return "ZEUS";
}

export function PrayerInput({ focused }: { focused: boolean }) {
  const [text, setText] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [ack, setAck] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const submitPrayer = useSubmitPrayer();
  const { settings } = useSettings();

  const routing = text.trim().length > 1 ? inferRouting(text) : "ZEUS";
  const routeInfo = GOD_SIGILS[routing];

  useEffect(() => {
    if (focused) inputRef.current?.focus();
  }, [focused]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const idx = Math.min(historyIdx + 1, history.length - 1);
      setHistoryIdx(idx);
      if (history[idx] !== undefined) setText(history[idx]);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const idx = Math.max(historyIdx - 1, -1);
      setHistoryIdx(idx);
      setText(idx === -1 ? "" : history[idx]);
      return;
    }
    if (e.key === "Enter" && text.trim()) {
      const payload = text.trim();
      setHistory(prev => [payload, ...prev.slice(0, 49)]);
      setHistoryIdx(-1);
      submitPrayer.mutate(
        { data: { text: payload } },
        {
          onSuccess: () => {
            setText("");
            setAck(`↳ routed to ${routing}`);
            setTimeout(() => setAck(null), 2500);
          },
          onError: () => {
            setAck("✕ prayer failed");
            setTimeout(() => setAck(null), 2500);
          }
        }
      );
    }
  };

  return (
    <div
      className="flex-shrink-0 border-t relative"
      style={{ borderColor: "#3B4252", backgroundColor: "#22272e" }}
    >
      <div className="h-8 flex items-center px-3 gap-2">
        {/* Routing indicator */}
        <AnimatePresence mode="wait">
          {text.trim().length > 1 ? (
            <motion.span
              key={routing}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.12 }}
              style={{ color: routeInfo.color, fontSize: "12px", minWidth: "16px" }}
            >
              {routeInfo.sigil}
            </motion.span>
          ) : (
            <motion.span
              key="default"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ color: "#EBCB8B", fontSize: "12px", minWidth: "16px" }}
            >
              ⚡
            </motion.span>
          )}
        </AnimatePresence>

        <span style={{ color: "#4C566A", fontSize: "10px", letterSpacing: "0.1em" }}>pray:</span>

        <input
          ref={inputRef}
          type="text"
          value={text}
          onChange={e => { setText(e.target.value); setHistoryIdx(-1); }}
          onKeyDown={handleKeyDown}
          className="flex-1 bg-transparent outline-none text-[#D8DEE9]"
          style={{ fontSize: "11px", letterSpacing: "0.03em", fontFamily: "'JetBrains Mono', monospace" }}
          placeholder="Natural language command — ↑↓ for history..."
          spellCheck={false}
          autoComplete="off"
        />

        {/* Ack / pending state */}
        <AnimatePresence>
          {submitPrayer.isPending && (
            <motion.span
              key="pending"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              style={{ color: "#88C0D0", fontSize: "10px", letterSpacing: "0.08em" }}
              className="animate-pulse"
            >
              routing...
            </motion.span>
          )}
          {ack && !submitPrayer.isPending && (
            <motion.span
              key="ack"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              style={{
                color: ack.startsWith("✕") ? "#BF616A" : (routeInfo?.color ?? "#A3BE8C"),
                fontSize: "10px",
                letterSpacing: "0.08em",
              }}
            >
              {ack}
            </motion.span>
          )}
        </AnimatePresence>

        {/* Routing label */}
        {text.trim().length > 1 && (
          <span style={{ color: "#4C566A", fontSize: "9px", letterSpacing: "0.12em" }}>
            → <span style={{ color: routeInfo.color }}>{routeInfo.name}</span>
          </span>
        )}
      </div>

      {/* Focus glow line */}
      <motion.div
        className="absolute bottom-0 left-0 h-[1px] bg-gradient-to-r from-transparent via-[#88C0D0] to-transparent"
        animate={{ opacity: focused ? 0.6 : 0, scaleX: focused ? 1 : 0.3 }}
        transition={{ duration: 0.2 }}
        style={{ width: "100%", transformOrigin: "center" }}
      />
    </div>
  );
}
