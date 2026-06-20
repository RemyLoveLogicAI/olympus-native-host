import { useListEvents, getListEventsQueryKey } from "@workspace/api-client-react";
import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings } from "@/contexts/settings-context";

const GOD_MAP: Record<string, { sigil: string; short: string; color: string }> = {
  ZEUS:       { sigil: "⚡", short: "ZEUS", color: "#EBCB8B" },
  HERA:       { sigil: "⚖", short: "HERA", color: "#D08770" },
  ATHENA:     { sigil: "🦉", short: "ATHN", color: "#A3BE8C" },
  HEPHAESTUS: { sigil: "⚙", short: "HEPH", color: "#D08770" },
  HERMES:     { sigil: "☿", short: "HERM", color: "#88C0D0" },
  APOLLO:     { sigil: "☼", short: "APOL", color: "#EBCB8B" },
  MORPHEUS:   { sigil: "✧", short: "MORP", color: "#B48EAD" },
  HADES:      { sigil: "⚰", short: "HADS", color: "#4C566A" },
  ARES:       { sigil: "⚔", short: "ARES", color: "#BF616A" },
};

export function HermesBusPane() {
  const { settings } = useSettings();
  const { data: events } = useListEvents({ limit: settings.hermesMaxEvents }, {
    query: {
      queryKey: getListEventsQueryKey({ limit: settings.hermesMaxEvents }),
      refetchInterval: settings.hermesRefreshInterval,
    }
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState<string | null>(null);
  const prevCountRef = useRef(0);
  const [newCount, setNewCount] = useState(0);

  useEffect(() => {
    if (!settings.hermesAutoScroll || paused) return;
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events, settings.hermesAutoScroll, paused]);

  useEffect(() => {
    const current = events?.length ?? 0;
    if (current > prevCountRef.current) {
      setNewCount(current - prevCountRef.current);
      prevCountRef.current = current;
      const t = setTimeout(() => setNewCount(0), 1500);
      return () => clearTimeout(t);
    }
    prevCountRef.current = current;
    return;
  }, [events?.length]);

  const displayed = (events ?? []).slice().reverse().filter(evt =>
    !filter || evt.god === filter
  );

  const gods = Object.keys(GOD_MAP);

  return (
    <div
      className="h-full flex flex-col overflow-hidden font-mono border-t"
      style={{ backgroundColor: "#1e2330", borderColor: "#3B4252" }}
    >
      {/* Header */}
      <div
        className="h-8 flex items-center px-3 shrink-0 panel-header-hermes gap-3"
        style={{ backgroundColor: "#1a1f2a" }}
      >
        <div className="flex items-center gap-2">
          <span style={{ color: "#88C0D0", fontSize: "12px" }}>☿</span>
          <span style={{ color: "#88C0D0", fontSize: "10px", letterSpacing: "0.12em" }}>HERMES</span>
          <span style={{ color: "#4C566A", fontSize: "10px" }}>/</span>
          <span style={{ color: "#81A1C1", fontSize: "10px", letterSpacing: "0.08em" }}>BUS</span>
        </div>

        {/* God filter chips */}
        <div className="flex gap-1 flex-1 overflow-x-auto">
          {gods.map(g => {
            const info = GOD_MAP[g];
            const active = filter === g;
            return (
              <button
                key={g}
                onClick={() => setFilter(active ? null : g)}
                className="shrink-0 text-[8px] px-1.5 py-0.5 tracking-wide transition-colors"
                style={{
                  color: active ? info.color : "#4C566A",
                  borderBottom: active ? `1px solid ${info.color}` : "1px solid transparent",
                  backgroundColor: active ? `${info.color}12` : "transparent",
                }}
              >
                {info.sigil}
              </button>
            );
          })}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <AnimatePresence>
            {newCount > 0 && (
              <motion.span
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                style={{ color: "#88C0D0", fontSize: "9px", letterSpacing: "0.1em" }}
              >
                +{newCount}
              </motion.span>
            )}
          </AnimatePresence>
          <button
            onClick={() => setPaused(p => !p)}
            className="text-[9px] tracking-widest transition-colors"
            style={{ color: paused ? "#EBCB8B" : "#4C566A" }}
          >
            {paused ? "▶ LIVE" : "⏸ PAUSE"}
          </button>
          <span
            className={paused ? "" : "status-dot-pulse"}
            style={{
              display: "inline-block",
              width: 5,
              height: 5,
              borderRadius: "50%",
              backgroundColor: paused ? "#EBCB8B" : "#88C0D0",
            }}
          />
        </div>
      </div>

      {/* Event stream */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto"
        style={{ padding: "4px 0" }}
      >
        <AnimatePresence initial={false}>
          {displayed.map((evt, idx) => {
            const godInfo = evt.god ? GOD_MAP[evt.god] : null;
            const isAnomaly = evt.isAnomaly && settings.hermesAnomalyHighlight;

            return (
              <motion.div
                key={evt.id}
                initial={idx === 0 ? { opacity: 0, x: -8 } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15 }}
                className="flex gap-0 items-baseline hover:bg-[#2E3440] transition-colors"
                style={{
                  backgroundColor: isAnomaly ? "rgba(191,97,106,0.07)" : "transparent",
                  borderLeft: isAnomaly ? "2px solid rgba(191,97,106,0.5)" : "2px solid transparent",
                  padding: "1px 8px",
                }}
              >
                {/* Timestamp */}
                <span
                  className="shrink-0 tabular-nums"
                  style={{ color: "#3B4252", fontSize: "10px", width: "76px", fontFamily: "'JetBrains Mono', monospace" }}
                >
                  {format(new Date(evt.timestamp), "HH:mm:ss.SSS")}
                </span>

                {/* God sigil + short */}
                <span
                  className="shrink-0"
                  style={{
                    color: godInfo?.color ?? "#4C566A",
                    fontSize: "10px",
                    width: "52px",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  {godInfo ? `${godInfo.sigil} ${godInfo.short}` : " SYS"}
                </span>

                {/* Event type */}
                <span
                  className="shrink-0"
                  style={{
                    color: isAnomaly ? "#BF616A" : "#4C566A",
                    fontSize: "10px",
                    width: "110px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  [{evt.type}]
                </span>

                {/* Content */}
                <span
                  className="flex-1 min-w-0 truncate"
                  style={{
                    color: isAnomaly ? "#D8DEE9" : "#81A1C1",
                    fontSize: "10px",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  {evt.content}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {displayed.length === 0 && (
          <div className="flex items-center justify-center h-full" style={{ color: "#3B4252", fontSize: "10px", letterSpacing: "0.15em" }}>
            {filter ? `NO EVENTS FROM ${filter}` : "NO EVENTS"}
          </div>
        )}
      </div>
    </div>
  );
}
