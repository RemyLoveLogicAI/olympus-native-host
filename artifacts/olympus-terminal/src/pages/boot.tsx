import { useEffect, useState, useRef } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useGetBootState, getGetBootStateQueryKey } from "@workspace/api-client-react";
import { useSettings } from "@/contexts/settings-context";

const GOD_SEQUENCE = [
  { name: "ZEUS",       sigil: "⚡", color: "#EBCB8B", domain: "GOVERNANCE" },
  { name: "HERA",       sigil: "⚖", color: "#D08770", domain: "CONSENT KERNEL" },
  { name: "ATHENA",     sigil: "🦉", color: "#A3BE8C", domain: "MEMORY & STRATEGY" },
  { name: "HEPHAESTUS", sigil: "⚙", color: "#D08770", domain: "FORGE & EXECUTION" },
  { name: "HERMES",     sigil: "☿", color: "#88C0D0", domain: "MESSAGE BUS" },
  { name: "APOLLO",     sigil: "☼", color: "#EBCB8B", domain: "ORACLE & EVAL" },
  { name: "MORPHEUS",   sigil: "✧", color: "#B48EAD", domain: "DREAM ENGINE" },
  { name: "HADES",      sigil: "⚰", color: "#4C566A", domain: "AUDIT CHAIN" },
  { name: "ARES",       sigil: "⚔", color: "#BF616A", domain: "RED TEAM" },
];

const BOOT_STAGES = [
  { id: "WAKE",   label: "WAKE",   pct: 0,   msg: "Initializing cognitive substrate..." },
  { id: "SUMMON", label: "SUMMON", pct: 20,  msg: "Summoning divine council..." },
  { id: "ORIENT", label: "ORIENT", pct: 45,  msg: "Orienting spatial memory matrices..." },
  { id: "RECALL", label: "RECALL", pct: 65,  msg: "Rehydrating long-term memory palace..." },
  { id: "BRIEF",  label: "BRIEF",  pct: 82,  msg: "Compiling morning intelligence brief..." },
  { id: "READY",  label: "READY",  pct: 100, msg: "All systems nominal." },
];

function useTypewriter(text: string, speed = 28, trigger = true) {
  const [displayed, setDisplayed] = useState("");
  useEffect(() => {
    if (!trigger) { setDisplayed(text); return; }
    setDisplayed("");
    let i = 0;
    const iv = setInterval(() => {
      setDisplayed(text.slice(0, i + 1));
      i++;
      if (i >= text.length) clearInterval(iv);
    }, speed);
    return () => clearInterval(iv);
  }, [text, trigger]);
  return displayed;
}

function SystemLine({ text, delay, color = "#D8DEE9" }: { text: string; delay: number; color?: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), delay);
    return () => clearTimeout(t);
  }, [delay]);
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.2 }}
          className="text-[11px] tracking-wide"
          style={{ color, fontFamily: "'JetBrains Mono', monospace" }}
        >
          {text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Boot() {
  const [_, setLocation] = useLocation();
  const { settings, update } = useSettings();
  const [visibleGods, setVisibleGods] = useState<number[]>([]);
  const [localProgress, setLocalProgress] = useState(0);
  const [localStage, setLocalStage] = useState(0);
  const [done, setDone] = useState(false);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animating = settings.animations;
  const speed = settings.bootAnimationSpeed;

  const { data: bootState } = useGetBootState({
    query: {
      queryKey: getGetBootStateQueryKey(),
      refetchInterval: 800,
    },
  });

  const titleTyped = useTypewriter("HEARTMESH // OLYMPUS v0.1", 35, true);

  useEffect(() => {
    if (!settings.bootAnimationEnabled) {
      setLocation("/");
      return;
    }

    const stageMs = animating ? Math.round(900 / speed) : 100;
    const godMs   = animating ? Math.round(160 / speed) : 20;

    let currentStage = 0;
    const advanceStage = () => {
      currentStage++;
      if (currentStage >= BOOT_STAGES.length) {
        setLocalStage(BOOT_STAGES.length - 1);
        setLocalProgress(100);
        setTimeout(() => {
          setDone(true);
          setTimeout(() => setLocation("/"), animating ? 800 : 0);
        }, animating ? 600 : 0);
        return;
      }
      setLocalStage(currentStage);
      animateProgress(BOOT_STAGES[currentStage - 1].pct, BOOT_STAGES[currentStage].pct, stageMs * 0.8);
      if (currentStage === 1) {
        GOD_SEQUENCE.forEach((_, i) => {
          setTimeout(() => setVisibleGods(prev => [...prev, i]), i * godMs);
        });
      }
      setTimeout(advanceStage, stageMs);
    };

    const animateProgress = (from: number, to: number, dur: number) => {
      if (progressRef.current) clearInterval(progressRef.current);
      const steps = 30;
      const inc = (to - from) / steps;
      let cur = from;
      progressRef.current = setInterval(() => {
        cur += inc;
        if (cur >= to) { cur = to; if (progressRef.current) clearInterval(progressRef.current); }
        setLocalProgress(Math.round(cur));
      }, dur / steps);
    };

    setTimeout(advanceStage, stageMs * 0.5);
    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, [settings.bootAnimationEnabled, animating, speed]);

  useEffect(() => {
    if (bootState?.stage === "READY" && !settings.bootAnimationEnabled) {
      setLocation("/");
    }
  }, [bootState?.stage, settings.bootAnimationEnabled]);

  const stage = BOOT_STAGES[localStage] || BOOT_STAGES[0];

  return (
    <div
      className={`min-h-screen w-full flex flex-col items-center justify-center bg-[#1a1f2e] text-foreground overflow-hidden relative select-none ${settings.scanlines ? 'scanlines' : ''} ${settings.gridBackground ? 'grid-bg' : ''}`}
    >
      {/* Aurora background blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="aurora-drift absolute -top-1/4 -left-1/4 w-2/3 h-2/3 rounded-full"
          style={{ background: "radial-gradient(ellipse, rgba(235,203,139,0.08) 0%, transparent 70%)" }}
        />
        <div
          className="aurora-drift absolute -bottom-1/4 -right-1/4 w-2/3 h-2/3 rounded-full"
          style={{ background: "radial-gradient(ellipse, rgba(136,192,208,0.07) 0%, transparent 70%)", animationDelay: "4s" }}
        />
        <div
          className="aurora-drift absolute top-1/3 right-1/3 w-1/2 h-1/2 rounded-full"
          style={{ background: "radial-gradient(ellipse, rgba(180,142,173,0.05) 0%, transparent 70%)", animationDelay: "8s" }}
        />
      </div>

      {/* Skip button */}
      <div className="absolute top-4 right-4 flex gap-3 z-20">
        <button
          onClick={() => { update("bootAnimationEnabled", false); setLocation("/"); }}
          className="text-[10px] text-[#4C566A] hover:text-[#D8DEE9] tracking-widest transition-colors uppercase px-2 py-1 border border-[#3B4252] hover:border-[#4C566A]"
        >
          [DISABLE ANIMATION]
        </button>
        <button
          onClick={() => setLocation("/")}
          className="text-[10px] text-[#4C566A] hover:text-[#88C0D0] tracking-widest transition-colors uppercase px-2 py-1 border border-[#3B4252] hover:border-[#88C0D0]"
        >
          [SKIP →]
        </button>
      </div>

      <AnimatePresence>
        {!done && (
          <motion.div
            key="boot-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.6 }}
            className="w-full max-w-2xl px-8 flex flex-col gap-6 relative z-10"
          >
            {/* Title */}
            <div className="flex flex-col gap-1">
              <div className="text-[10px] tracking-[0.25em] uppercase text-[#4C566A]">
                LOVELOGIC.AI // COGNITIVE ARCHITECTURE RUNTIME
              </div>
              <div
                className="text-[26px] font-bold tracking-[-0.02em] text-[#D8DEE9]"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
              >
                {titleTyped}
                <span className="caret-blink text-[#88C0D0]">_</span>
              </div>
            </div>

            {/* Stage label + progress */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between text-[10px] tracking-[0.2em] uppercase">
                <span className="text-[#88C0D0]">{stage.label}</span>
                <span className="text-[#4C566A]">{localProgress}%</span>
              </div>
              <div className="w-full h-[2px] bg-[#3B4252] relative overflow-hidden">
                <motion.div
                  className="absolute top-0 left-0 h-full bg-[#88C0D0]"
                  animate={{ width: `${localProgress}%` }}
                  transition={{ duration: 0.3, ease: "easeOut" }}
                />
                {settings.glowEffects && (
                  <motion.div
                    className="absolute top-0 left-0 h-full"
                    animate={{ width: `${localProgress}%` }}
                    transition={{ duration: 0.3, ease: "easeOut" }}
                    style={{ boxShadow: "0 0 8px rgba(136,192,208,0.7), 0 0 2px #88C0D0" }}
                  />
                )}
              </div>
              <div className="text-[10px] text-[#4C566A] italic">{stage.msg}</div>
            </div>

            {/* Stage steps */}
            <div className="flex gap-0">
              {BOOT_STAGES.filter(s => s.id !== "READY").map((s, i) => (
                <div key={s.id} className="flex items-center gap-1">
                  <div
                    className="text-[9px] tracking-widest uppercase px-2 py-0.5 transition-all duration-300"
                    style={{
                      color: i <= localStage ? "#88C0D0" : "#3B4252",
                      borderBottom: i < localStage ? "1px solid #88C0D0" : "1px solid transparent",
                    }}
                  >
                    {s.label}
                  </div>
                  {i < BOOT_STAGES.length - 2 && (
                    <span className="text-[#3B4252] text-[9px]">—</span>
                  )}
                </div>
              ))}
            </div>

            {/* God summon grid */}
            <AnimatePresence>
              {localStage >= 1 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="grid grid-cols-3 gap-2"
                >
                  {GOD_SEQUENCE.map((god, i) => (
                    <AnimatePresence key={god.name}>
                      {visibleGods.includes(i) && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.25 }}
                          className="flex items-center gap-2 px-3 py-2 bg-[#3B4252]/60 border border-[#3B4252]"
                          style={settings.glowEffects ? { boxShadow: `0 0 8px ${god.color}18` } : {}}
                        >
                          <span style={{ color: god.color, fontSize: "14px" }}>{god.sigil}</span>
                          <div className="flex flex-col">
                            <span className="text-[10px] font-bold tracking-wide" style={{ color: god.color }}>
                              {god.name}
                            </span>
                            <span className="text-[8px] text-[#4C566A] tracking-wide">{god.domain}</span>
                          </div>
                          <div className="ml-auto">
                            <div
                              className="w-1.5 h-1.5 rounded-full status-dot-pulse"
                              style={{ backgroundColor: god.color }}
                            />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* System log lines */}
            <div className="flex flex-col gap-0.5 border-l-2 border-[#3B4252] pl-4">
              <SystemLine text="[ OK ] Cognitive substrate initialized" delay={200} color="#4C566A" />
              <SystemLine text="[ OK ] Pantheon consensus protocol loaded" delay={600} color="#4C566A" />
              <SystemLine text="[ OK ] Hermes message bus: listening on internal MCP" delay={900} color="#4C566A" />
              <SystemLine text="[ OK ] Hera consent kernel: MEDIUM strictness" delay={1200} color="#4C566A" />
              <SystemLine text="[ OK ] Hades audit chain: SHA-256 integrity verified" delay={1500} color="#4C566A" />
              <SystemLine text="[ OK ] Morpheus dream engine: standby" delay={1900} color="#B48EAD" />
              <SystemLine text="[ OK ] Ares threat scanner: monitoring" delay={2200} color="#BF616A" />
              <SystemLine text="[ ** ] OLYMPUS OPERATIONAL — entering council chamber" delay={2800} color="#88C0D0" />
            </div>

            {/* Metrics row */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "GODS ONLINE",  value: `${visibleGods.length}/9`,      color: "#EBCB8B" },
                { label: "CYCLE",        value: "MORNING",                        color: "#A3BE8C" },
                { label: "SYSTEM",       value: stage.id === "READY" ? "READY" : "BOOTING", color: "#88C0D0" },
              ].map(m => (
                <div key={m.label} className="flex flex-col gap-1 px-3 py-2 bg-[#3B4252]/50 border border-[#3B4252]">
                  <span className="text-[9px] text-[#4C566A] tracking-widest uppercase">{m.label}</span>
                  <span className="text-base font-bold tracking-tight" style={{ color: m.color }}>{m.value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
