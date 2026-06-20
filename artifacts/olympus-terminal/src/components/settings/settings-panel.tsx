import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSettings, type OlympusSettings } from "@/contexts/settings-context";

const GODS = ["ZEUS", "HERA", "ATHENA", "HEPHAESTUS", "HERMES", "APOLLO", "MORPHEUS", "HADES", "ARES"];
const GOD_SIGILS: Record<string, string> = {
  ZEUS: "⚡", HERA: "⚖", ATHENA: "🦉", HEPHAESTUS: "⚙",
  HERMES: "☿", APOLLO: "☼", MORPHEUS: "✧", HADES: "⚰", ARES: "⚔",
};
const GOD_COLORS: Record<string, string> = {
  ZEUS: "#EBCB8B", HERA: "#D08770", ATHENA: "#A3BE8C", HEPHAESTUS: "#D08770",
  HERMES: "#88C0D0", APOLLO: "#EBCB8B", MORPHEUS: "#B48EAD", HADES: "#4C566A", ARES: "#BF616A",
};
const MODELS = [
  "claude-3-5-sonnet-20241022",
  "claude-3-5-haiku-20241022",
  "claude-opus-4",
  "gpt-4o",
  "gpt-4o-mini",
  "gemini-2.0-flash",
  "gemini-2.5-pro",
  "ollama/llama3.2",
  "ollama/mistral",
  "ollama/qwen2.5",
  "vllm/custom",
];

const TABS = [
  { id: "system",    label: "System",      icon: "◈" },
  { id: "display",   label: "Display",     icon: "◉" },
  { id: "gods",      label: "God Contracts", icon: "⚡" },
  { id: "hermes",    label: "Hermes Bus",  icon: "☿" },
  { id: "oracle",    label: "Oracle",      icon: "✧" },
  { id: "hera",      label: "Hera Gate",   icon: "⚖" },
  { id: "hades",     label: "Hades Audit", icon: "⚰" },
  { id: "ares",      label: "Security",    icon: "⚔" },
  { id: "llm",       label: "LLM Backends", icon: "◎" },
  { id: "mcp",       label: "MCP Servers", icon: "⊕" },
  { id: "perf",      label: "Performance", icon: "▲" },
  { id: "shortcuts", label: "Shortcuts",   icon: "⌨" },
  { id: "danger",    label: "Danger Zone", icon: "☢" },
];

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-9 h-5 transition-colors duration-200 ${checked ? "bg-[#88C0D0]" : "bg-[#3B4252]"}`}
      role="switch"
      aria-checked={checked}
    >
      <motion.div
        animate={{ x: checked ? 16 : 2 }}
        transition={{ duration: 0.15 }}
        className="absolute top-0.5 w-4 h-4 bg-[#2E3440]"
      />
    </button>
  );
}

function Slider({ value, min, max, step = 1, onChange }: {
  value: number; min: number; max: number; step?: number; onChange: (v: number) => void;
}) {
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={e => onChange(Number(e.target.value))}
      className="w-full h-1 appearance-none bg-[#3B4252] cursor-pointer"
      style={{ accentColor: "#88C0D0" }}
    />
  );
}

function Select<T extends string>({ value, options, onChange }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value as T)}
      className="bg-[#3B4252] border border-[#4C566A] text-[#D8DEE9] text-[11px] px-2 py-1 font-mono tracking-wide focus:outline-none focus:border-[#88C0D0]"
    >
      {options.map(o => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

function Row({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-[#3B4252]">
      <div className="flex flex-col gap-0.5 pr-4">
        <span className="text-[11px] text-[#D8DEE9] tracking-wide">{label}</span>
        {desc && <span className="text-[9px] text-[#4C566A] tracking-wide">{desc}</span>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );
}

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[9px] tracking-[0.2em] text-[#4C566A] uppercase pt-4 pb-1 border-b border-[#3B4252]">
      {children}
    </div>
  );
}

export function SettingsPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { settings, update, updateGodModel, updateGodEmphasis, addMCPServer, removeMCPServer, toggleMCPServer, resetSettings, resetGodEmphasis } = useSettings();
  const [activeTab, setActiveTab] = useState("system");
  const [newMCPName, setNewMCPName] = useState("");
  const [newMCPUrl, setNewMCPUrl] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="settings-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 settings-overlay z-40"
          />
          <motion.div
            key="settings-panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed top-0 right-0 h-full w-[480px] bg-[#2E3440] border-l border-[#4C566A] z-50 flex flex-col font-mono"
          >
            {/* Header */}
            <div className="h-10 flex items-center justify-between px-4 border-b border-[#4C566A] bg-[#3B4252] shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-[#88C0D0] text-xs">⚙</span>
                <span className="text-[11px] tracking-[0.15em] text-[#D8DEE9] uppercase">Settings</span>
                <span className="text-[9px] text-[#4C566A] tracking-widest">// OLYMPUS v0.1</span>
              </div>
              <button
                onClick={onClose}
                className="text-[#4C566A] hover:text-[#D8DEE9] text-xs tracking-widest transition-colors"
              >
                [ESC]
              </button>
            </div>

            <div className="flex flex-1 overflow-hidden">
              {/* Sidebar */}
              <div className="w-32 shrink-0 border-r border-[#3B4252] bg-[#272c38] overflow-y-auto">
                {TABS.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 text-left transition-colors border-l-2 ${
                      activeTab === tab.id
                        ? "bg-[#3B4252] text-[#88C0D0] border-[#88C0D0]"
                        : "text-[#4C566A] hover:text-[#81A1C1] border-transparent"
                    }`}
                  >
                    <span className="text-[11px]">{tab.icon}</span>
                    <span className="text-[9px] tracking-wide uppercase">{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-4">

                {/* ── SYSTEM ─────────────────────────────── */}
                {activeTab === "system" && (
                  <div className="flex flex-col">
                    <SectionHeader>Boot</SectionHeader>
                    <Row label="Boot Animation" desc="Cinematic startup sequence">
                      <Toggle checked={settings.bootAnimationEnabled} onChange={v => update("bootAnimationEnabled", v)} />
                    </Row>
                    <Row label="Animation Speed" desc={`${settings.bootAnimationSpeed}x`}>
                      <div className="w-28">
                        <Slider value={settings.bootAnimationSpeed} min={0.5} max={3} step={0.5} onChange={v => update("bootAnimationSpeed", v)} />
                      </div>
                    </Row>
                    <Row label="Skip on Reload" desc="Skip boot if already READY">
                      <Toggle checked={settings.skipBootOnReload} onChange={v => update("skipBootOnReload", v)} />
                    </Row>
                    <SectionHeader>Cycle</SectionHeader>
                    <Row label="Auto Morning Brief" desc="Show brief after every boot">
                      <Toggle checked={false} onChange={() => {}} />
                    </Row>
                    <Row label="Event Retention" desc="Max events in memory">
                      <div className="flex items-center gap-2">
                        <div className="w-20">
                          <Slider value={settings.hermesMaxEvents} min={50} max={1000} step={50} onChange={v => update("hermesMaxEvents", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-10 text-right">{settings.hermesMaxEvents}</span>
                      </div>
                    </Row>
                  </div>
                )}

                {/* ── DISPLAY ─────────────────────────────── */}
                {activeTab === "display" && (
                  <div className="flex flex-col">
                    <SectionHeader>Layout</SectionHeader>
                    <Row label="Density" desc="UI element spacing">
                      <Select
                        value={settings.density}
                        options={[
                          { value: "compact", label: "Compact" },
                          { value: "comfortable", label: "Comfortable" },
                          { value: "spacious", label: "Spacious" },
                        ]}
                        onChange={v => update("density", v)}
                      />
                    </Row>
                    <Row label="Font Size" desc={`${settings.fontSize}px`}>
                      <div className="flex items-center gap-2">
                        <div className="w-28">
                          <Slider value={settings.fontSize} min={10} max={16} step={1} onChange={v => update("fontSize", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-8 text-right">{settings.fontSize}px</span>
                      </div>
                    </Row>
                    <SectionHeader>Visual Effects</SectionHeader>
                    <Row label="Animations" desc="Framer-motion transitions">
                      <Toggle checked={settings.animations} onChange={v => update("animations", v)} />
                    </Row>
                    <Row label="Glow Effects" desc="God-color ambient glow">
                      <Toggle checked={settings.glowEffects} onChange={v => update("glowEffects", v)} />
                    </Row>
                    <Row label="Scanlines Overlay" desc="CRT scanline texture">
                      <Toggle checked={settings.scanlines} onChange={v => update("scanlines", v)} />
                    </Row>
                    <Row label="Grid Background" desc="Subtle dot grid">
                      <Toggle checked={settings.gridBackground} onChange={v => update("gridBackground", v)} />
                    </Row>
                    <Row label="Panel Borders" desc="Surface separation lines">
                      <Toggle checked={settings.panelBorders} onChange={v => update("panelBorders", v)} />
                    </Row>
                  </div>
                )}

                {/* ── GOD CONTRACTS ──────────────────────── */}
                {activeTab === "gods" && (
                  <div className="flex flex-col gap-1">
                    <SectionHeader>Emphasis Weights</SectionHeader>
                    <div className="text-[9px] text-[#4C566A] mb-2">Controls priority, temperature, and scheduling weight per god.</div>
                    {GODS.map(god => (
                      <div key={god} className="flex items-center gap-3 py-1.5 border-b border-[#3B4252]">
                        <span className="text-[12px] w-5" style={{ color: GOD_COLORS[god] }}>{GOD_SIGILS[god]}</span>
                        <span className="text-[10px] w-16 tracking-wide" style={{ color: GOD_COLORS[god] }}>{god}</span>
                        <div className="flex-1">
                          <Slider
                            value={settings.godEmphasis[god] ?? 70}
                            min={10}
                            max={100}
                            onChange={v => updateGodEmphasis(god, v)}
                          />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-8 text-right">{settings.godEmphasis[god] ?? 70}</span>
                      </div>
                    ))}
                    <button
                      onClick={resetGodEmphasis}
                      className="mt-3 text-[9px] tracking-widest text-[#4C566A] hover:text-[#D8DEE9] transition-colors text-left uppercase"
                    >
                      [RESET ALL TO DEFAULTS]
                    </button>
                    <SectionHeader>Model Assignment</SectionHeader>
                    <div className="text-[9px] text-[#4C566A] mb-2">Assign LLM backend per god.</div>
                    {GODS.map(god => (
                      <div key={god} className="flex items-center gap-3 py-1.5 border-b border-[#3B4252]">
                        <span className="text-[12px] w-5" style={{ color: GOD_COLORS[god] }}>{GOD_SIGILS[god]}</span>
                        <span className="text-[10px] w-14 tracking-wide shrink-0" style={{ color: GOD_COLORS[god] }}>{god}</span>
                        <select
                          value={settings.godModels[god] ?? settings.defaultModel}
                          onChange={e => updateGodModel(god, e.target.value)}
                          className="flex-1 bg-[#3B4252] border border-[#4C566A] text-[#D8DEE9] text-[9px] px-2 py-1 font-mono focus:outline-none focus:border-[#88C0D0] truncate"
                        >
                          {MODELS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                )}

                {/* ── HERMES BUS ─────────────────────────── */}
                {activeTab === "hermes" && (
                  <div className="flex flex-col">
                    <SectionHeader>Stream Config</SectionHeader>
                    <Row label="Refresh Interval" desc={`${settings.hermesRefreshInterval}ms`}>
                      <div className="flex items-center gap-2">
                        <div className="w-28">
                          <Slider value={settings.hermesRefreshInterval} min={500} max={10000} step={500} onChange={v => update("hermesRefreshInterval", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-14 text-right">{settings.hermesRefreshInterval}ms</span>
                      </div>
                    </Row>
                    <Row label="Max Events" desc="Rolling window size">
                      <div className="flex items-center gap-2">
                        <div className="w-28">
                          <Slider value={settings.hermesMaxEvents} min={20} max={500} step={10} onChange={v => update("hermesMaxEvents", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-10 text-right">{settings.hermesMaxEvents}</span>
                      </div>
                    </Row>
                    <Row label="Auto-scroll" desc="Follow latest events">
                      <Toggle checked={settings.hermesAutoScroll} onChange={v => update("hermesAutoScroll", v)} />
                    </Row>
                    <Row label="Anomaly Highlighting" desc="Red highlight on Ares flags">
                      <Toggle checked={settings.hermesAnomalyHighlight} onChange={v => update("hermesAnomalyHighlight", v)} />
                    </Row>
                  </div>
                )}

                {/* ── ORACLE ─────────────────────────────── */}
                {activeTab === "oracle" && (
                  <div className="flex flex-col">
                    <SectionHeader>Dream Engine</SectionHeader>
                    <Row label="Confidence Threshold" desc="Minimum confidence to surface">
                      <div className="flex items-center gap-2">
                        <div className="w-28">
                          <Slider value={settings.dreamConfidenceThreshold} min={0} max={1} step={0.05} onChange={v => update("dreamConfidenceThreshold", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-10 text-right">{(settings.dreamConfidenceThreshold * 100).toFixed(0)}%</span>
                      </div>
                    </Row>
                    <Row label="Cycle Duration" desc="Dream cycle seconds">
                      <div className="flex items-center gap-2">
                        <div className="w-28">
                          <Slider value={settings.dreamCycleDuration} min={60} max={3600} step={60} onChange={v => update("dreamCycleDuration", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-14 text-right">{settings.dreamCycleDuration}s</span>
                      </div>
                    </Row>
                    <Row label="Speculation Depth" desc="Max speculative recursion levels">
                      <div className="flex items-center gap-2">
                        <div className="w-20">
                          <Slider value={settings.dreamSpeculationDepth} min={1} max={7} step={1} onChange={v => update("dreamSpeculationDepth", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-6 text-right">{settings.dreamSpeculationDepth}</span>
                      </div>
                    </Row>
                    <Row label="Auto-surface Dreams" desc="Show in Oracle feed automatically">
                      <Toggle checked={settings.dreamAutoSurface} onChange={v => update("dreamAutoSurface", v)} />
                    </Row>
                  </div>
                )}

                {/* ── HERA GATE ──────────────────────────── */}
                {activeTab === "hera" && (
                  <div className="flex flex-col">
                    <SectionHeader>Consent Kernel</SectionHeader>
                    <Row label="Strictness Level" desc="Controls what requires explicit approval">
                      <Select
                        value={settings.heraStrictness}
                        options={[
                          { value: "low", label: "LOW — Permissive" },
                          { value: "medium", label: "MEDIUM — Balanced" },
                          { value: "high", label: "HIGH — Cautious" },
                          { value: "paranoid", label: "PARANOID — Gate everything" },
                        ]}
                        onChange={v => update("heraStrictness", v)}
                      />
                    </Row>
                    <Row label="Auto-approve Domains" desc="Comma-separated domains to skip gate">
                      <input
                        type="text"
                        value={settings.heraAutoApproveDomains.join(", ")}
                        onChange={e => update("heraAutoApproveDomains", e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
                        className="bg-[#3B4252] border border-[#4C566A] text-[#D8DEE9] text-[10px] px-2 py-1 font-mono w-44 focus:outline-none focus:border-[#88C0D0]"
                        placeholder="telemetry, obs"
                      />
                    </Row>
                    <Row label="Veto on Memory Drift" desc="Block writes when drift detected">
                      <Toggle checked={settings.heraVetoOnDrift} onChange={v => update("heraVetoOnDrift", v)} />
                    </Row>
                  </div>
                )}

                {/* ── HADES AUDIT ────────────────────────── */}
                {activeTab === "hades" && (
                  <div className="flex flex-col">
                    <SectionHeader>Audit Chain</SectionHeader>
                    <Row label="Chain Verification" desc="SHA-256 integrity on every append">
                      <Toggle checked={settings.hadesChainVerification} onChange={v => update("hadesChainVerification", v)} />
                    </Row>
                    <Row label="Retention Period" desc="Days to keep audit records">
                      <div className="flex items-center gap-2">
                        <div className="w-28">
                          <Slider value={settings.hadesRetentionDays} min={7} max={365} step={7} onChange={v => update("hadesRetentionDays", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-14 text-right">{settings.hadesRetentionDays}d</span>
                      </div>
                    </Row>
                    <Row label="Export Format" desc="Format for audit trail exports">
                      <Select
                        value={settings.hadesExportFormat}
                        options={[
                          { value: "jsonl", label: "JSONL" },
                          { value: "json", label: "JSON" },
                          { value: "csv", label: "CSV" },
                        ]}
                        onChange={v => update("hadesExportFormat", v)}
                      />
                    </Row>
                  </div>
                )}

                {/* ── SECURITY (ARES) ─────────────────────── */}
                {activeTab === "ares" && (
                  <div className="flex flex-col">
                    <SectionHeader>Ares Red Team</SectionHeader>
                    <Row label="Alert Threshold" desc="Sensitivity of anomaly detection">
                      <Select
                        value={settings.aresThreshold}
                        options={[
                          { value: "low", label: "LOW" },
                          { value: "medium", label: "MEDIUM" },
                          { value: "high", label: "HIGH" },
                        ]}
                        onChange={v => update("aresThreshold", v)}
                      />
                    </Row>
                    <Row label="Red-team Frequency" desc="Hours between red-team runs">
                      <div className="flex items-center gap-2">
                        <div className="w-24">
                          <Slider value={settings.aresRedTeamFrequency} min={1} max={24} step={1} onChange={v => update("aresRedTeamFrequency", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-10 text-right">{settings.aresRedTeamFrequency}h</span>
                      </div>
                    </Row>
                  </div>
                )}

                {/* ── LLM BACKENDS ───────────────────────── */}
                {activeTab === "llm" && (
                  <div className="flex flex-col">
                    <SectionHeader>Global Default</SectionHeader>
                    <Row label="Default Model">
                      <select
                        value={settings.defaultModel}
                        onChange={e => update("defaultModel", e.target.value)}
                        className="bg-[#3B4252] border border-[#4C566A] text-[#D8DEE9] text-[9px] px-2 py-1 font-mono focus:outline-none focus:border-[#88C0D0]"
                      >
                        {MODELS.map(m => <option key={m} value={m}>{m}</option>)}
                      </select>
                    </Row>
                    <SectionHeader>Local Endpoints</SectionHeader>
                    <Row label="Ollama" desc="Local Ollama API endpoint">
                      <input
                        type="text"
                        value={settings.ollamaEndpoint}
                        onChange={e => update("ollamaEndpoint", e.target.value)}
                        className="bg-[#3B4252] border border-[#4C566A] text-[#D8DEE9] text-[10px] px-2 py-1 font-mono w-44 focus:outline-none focus:border-[#88C0D0]"
                      />
                    </Row>
                    <Row label="vLLM" desc="vLLM inference server endpoint">
                      <input
                        type="text"
                        value={settings.vllmEndpoint}
                        onChange={e => update("vllmEndpoint", e.target.value)}
                        className="bg-[#3B4252] border border-[#4C566A] text-[#D8DEE9] text-[10px] px-2 py-1 font-mono w-44 focus:outline-none focus:border-[#88C0D0]"
                      />
                    </Row>
                  </div>
                )}

                {/* ── MCP SERVERS ────────────────────────── */}
                {activeTab === "mcp" && (
                  <div className="flex flex-col gap-2">
                    <SectionHeader>Connected Servers</SectionHeader>
                    {settings.mcpServers.map(server => (
                      <div key={server.id} className="flex items-center gap-2 p-2 bg-[#3B4252] border border-[#4C566A]">
                        <div
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: server.enabled ? "#A3BE8C" : "#4C566A" }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] text-[#D8DEE9] truncate">{server.name}</div>
                          <div className="text-[9px] text-[#4C566A] truncate">{server.url}</div>
                        </div>
                        <span className="text-[8px] text-[#4C566A] uppercase tracking-widest">{server.transport}</span>
                        <Toggle checked={server.enabled} onChange={() => toggleMCPServer(server.id)} />
                        <button
                          onClick={() => removeMCPServer(server.id)}
                          className="text-[#4C566A] hover:text-[#BF616A] text-[10px] ml-1 transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                    <SectionHeader>Add Server</SectionHeader>
                    <div className="flex flex-col gap-2">
                      <input
                        type="text"
                        value={newMCPName}
                        onChange={e => setNewMCPName(e.target.value)}
                        placeholder="Server name"
                        className="bg-[#3B4252] border border-[#4C566A] text-[#D8DEE9] text-[10px] px-2 py-1.5 font-mono focus:outline-none focus:border-[#88C0D0]"
                      />
                      <input
                        type="text"
                        value={newMCPUrl}
                        onChange={e => setNewMCPUrl(e.target.value)}
                        placeholder="stdio://... or http://..."
                        className="bg-[#3B4252] border border-[#4C566A] text-[#D8DEE9] text-[10px] px-2 py-1.5 font-mono focus:outline-none focus:border-[#88C0D0]"
                      />
                      <button
                        onClick={() => {
                          if (newMCPName && newMCPUrl) {
                            addMCPServer({ name: newMCPName, url: newMCPUrl, enabled: true, transport: newMCPUrl.startsWith("stdio") ? "stdio" : "sse" });
                            setNewMCPName(""); setNewMCPUrl("");
                          }
                        }}
                        className="text-[10px] tracking-widest text-[#88C0D0] hover:text-[#D8DEE9] transition-colors text-left uppercase border border-[#4C566A] px-3 py-1.5 hover:border-[#88C0D0]"
                      >
                        [+ ADD SERVER]
                      </button>
                    </div>
                  </div>
                )}

                {/* ── PERFORMANCE ────────────────────────── */}
                {activeTab === "perf" && (
                  <div className="flex flex-col">
                    <SectionHeader>Polling</SectionHeader>
                    <Row label="Polling Interval" desc="API refresh rate">
                      <div className="flex items-center gap-2">
                        <div className="w-28">
                          <Slider value={settings.pollingInterval} min={500} max={15000} step={500} onChange={v => update("pollingInterval", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-14 text-right">{settings.pollingInterval}ms</span>
                      </div>
                    </Row>
                    <Row label="Event Batch Size" desc="Events fetched per request">
                      <div className="flex items-center gap-2">
                        <div className="w-28">
                          <Slider value={settings.eventBatchSize} min={10} max={200} step={10} onChange={v => update("eventBatchSize", v)} />
                        </div>
                        <span className="text-[10px] text-[#88C0D0] w-10 text-right">{settings.eventBatchSize}</span>
                      </div>
                    </Row>
                  </div>
                )}

                {/* ── SHORTCUTS ──────────────────────────── */}
                {activeTab === "shortcuts" && (
                  <div className="flex flex-col">
                    <SectionHeader>Keyboard Bindings</SectionHeader>
                    <div className="text-[9px] text-[#4C566A] mb-2">Current bindings (editing not yet wired — reconfiguration coming).</div>
                    {Object.entries(settings.shortcuts).map(([action, key]) => (
                      <div key={action} className="flex items-center justify-between py-2 border-b border-[#3B4252]">
                        <span className="text-[10px] text-[#81A1C1] tracking-wide uppercase">{action.replace(/-/g, " ")}</span>
                        <kbd className="text-[10px] bg-[#3B4252] border border-[#4C566A] px-2 py-0.5 text-[#D8DEE9] tracking-widest">
                          {key.toUpperCase()}
                        </kbd>
                      </div>
                    ))}
                  </div>
                )}

                {/* ── DANGER ZONE ────────────────────────── */}
                {activeTab === "danger" && (
                  <div className="flex flex-col gap-3">
                    <SectionHeader>Danger Zone</SectionHeader>
                    <div className="text-[9px] text-[#BF616A] tracking-wide mb-2">
                      These actions are irreversible within the current session.
                    </div>
                    <button
                      onClick={() => update("bootAnimationEnabled", true)}
                      className="text-[10px] text-left text-[#81A1C1] hover:text-[#D8DEE9] border border-[#4C566A] hover:border-[#81A1C1] px-3 py-2 transition-colors tracking-wide"
                    >
                      [↺] Re-enable boot animation
                    </button>
                    <button
                      onClick={() => { if (confirmReset) { resetSettings(); setConfirmReset(false); } else setConfirmReset(true); }}
                      className={`text-[10px] text-left border px-3 py-2 transition-colors tracking-wide ${
                        confirmReset
                          ? "text-[#BF616A] border-[#BF616A] hover:bg-[#BF616A]/10"
                          : "text-[#D08770] border-[#4C566A] hover:border-[#D08770]"
                      }`}
                    >
                      {confirmReset ? "[!! CONFIRM: RESET ALL SETTINGS]" : "[☢] Reset all settings to defaults"}
                    </button>
                    {confirmReset && (
                      <button
                        onClick={() => setConfirmReset(false)}
                        className="text-[9px] text-[#4C566A] hover:text-[#D8DEE9] transition-colors tracking-widest"
                      >
                        [cancel]
                      </button>
                    )}
                  </div>
                )}

              </div>
            </div>

            {/* Footer */}
            <div className="h-8 flex items-center px-4 border-t border-[#3B4252] bg-[#272c38] shrink-0">
              <span className="text-[9px] text-[#4C566A] tracking-widest">
                Settings auto-saved to localStorage · CTRL+, to toggle
              </span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
