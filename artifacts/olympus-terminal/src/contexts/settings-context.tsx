import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";

export type Density = "compact" | "comfortable" | "spacious";
export type HeraStrictness = "low" | "medium" | "high" | "paranoid";
export type AresThreshold = "low" | "medium" | "high";

export interface MCPServer {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
  transport: "stdio" | "sse" | "ws";
}

export interface OlympusSettings {
  bootAnimationEnabled: boolean;
  bootAnimationSpeed: number;
  skipBootOnReload: boolean;
  density: Density;
  fontSize: number;
  animations: boolean;
  scanlines: boolean;
  gridBackground: boolean;
  glowEffects: boolean;
  panelBorders: boolean;
  hermesRefreshInterval: number;
  hermesMaxEvents: number;
  hermesAutoScroll: boolean;
  hermesAnomalyHighlight: boolean;
  dreamConfidenceThreshold: number;
  dreamCycleDuration: number;
  dreamSpeculationDepth: number;
  dreamAutoSurface: boolean;
  heraStrictness: HeraStrictness;
  heraAutoApproveDomains: string[];
  heraVetoOnDrift: boolean;
  hadesRetentionDays: number;
  hadesChainVerification: boolean;
  hadesExportFormat: "json" | "csv" | "jsonl";
  aresThreshold: AresThreshold;
  aresRedTeamFrequency: number;
  ollamaEndpoint: string;
  vllmEndpoint: string;
  defaultModel: string;
  godModels: Record<string, string>;
  godEmphasis: Record<string, number>;
  pollingInterval: number;
  eventBatchSize: number;
  mcpServers: MCPServer[];
  shortcuts: Record<string, string>;
}

const DEFAULT_SETTINGS: OlympusSettings = {
  bootAnimationEnabled: true,
  bootAnimationSpeed: 1,
  skipBootOnReload: false,
  density: "comfortable",
  fontSize: 13,
  animations: true,
  scanlines: false,
  gridBackground: true,
  glowEffects: true,
  panelBorders: true,
  hermesRefreshInterval: 3000,
  hermesMaxEvents: 100,
  hermesAutoScroll: true,
  hermesAnomalyHighlight: true,
  dreamConfidenceThreshold: 0.5,
  dreamCycleDuration: 300,
  dreamSpeculationDepth: 3,
  dreamAutoSurface: true,
  heraStrictness: "medium",
  heraAutoApproveDomains: ["observability", "telemetry"],
  heraVetoOnDrift: true,
  hadesRetentionDays: 90,
  hadesChainVerification: true,
  hadesExportFormat: "jsonl",
  aresThreshold: "medium",
  aresRedTeamFrequency: 4,
  ollamaEndpoint: "http://localhost:11434",
  vllmEndpoint: "http://localhost:8000",
  defaultModel: "claude-3-5-sonnet-20241022",
  godModels: {
    ZEUS: "claude-3-5-sonnet-20241022",
    HERA: "claude-3-5-sonnet-20241022",
    ATHENA: "claude-3-5-sonnet-20241022",
    HEPHAESTUS: "claude-3-5-haiku-20241022",
    HERMES: "claude-3-5-haiku-20241022",
    APOLLO: "claude-3-5-sonnet-20241022",
    MORPHEUS: "claude-3-5-sonnet-20241022",
    HADES: "claude-3-5-haiku-20241022",
    ARES: "claude-3-5-sonnet-20241022",
  },
  godEmphasis: {
    ZEUS: 85,
    HERA: 90,
    ATHENA: 75,
    HEPHAESTUS: 70,
    HERMES: 80,
    APOLLO: 65,
    MORPHEUS: 60,
    HADES: 50,
    ARES: 55,
  },
  pollingInterval: 3000,
  eventBatchSize: 50,
  mcpServers: [
    { id: "mcp-1", name: "Filesystem", url: "stdio://mcp-server-filesystem", enabled: true, transport: "stdio" },
    { id: "mcp-2", name: "Memory", url: "stdio://mcp-server-memory", enabled: true, transport: "stdio" },
  ],
  shortcuts: {
    "god-selector": "ctrl+g",
    "decree-composer": "ctrl+d",
    "morning-brief": "ctrl+b",
    "focus-prayer": "ctrl+p",
    "settings": "ctrl+,",
    "escape": "escape",
  },
};

const STORAGE_KEY = "olympus_settings_v2";

interface SettingsContextValue {
  settings: OlympusSettings;
  update: <K extends keyof OlympusSettings>(key: K, value: OlympusSettings[K]) => void;
  updateGodModel: (god: string, model: string) => void;
  updateGodEmphasis: (god: string, value: number) => void;
  addMCPServer: (server: Omit<MCPServer, "id">) => void;
  removeMCPServer: (id: string) => void;
  toggleMCPServer: (id: string) => void;
  resetSettings: () => void;
  resetGodEmphasis: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<OlympusSettings>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
      }
    } catch {}
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--font-size-base", `${settings.fontSize}px`);
  }, [settings.fontSize]);

  const update = useCallback(<K extends keyof OlympusSettings>(key: K, value: OlympusSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  const updateGodModel = useCallback((god: string, model: string) => {
    setSettings(prev => ({ ...prev, godModels: { ...prev.godModels, [god]: model } }));
  }, []);

  const updateGodEmphasis = useCallback((god: string, value: number) => {
    setSettings(prev => ({ ...prev, godEmphasis: { ...prev.godEmphasis, [god]: value } }));
  }, []);

  const addMCPServer = useCallback((server: Omit<MCPServer, "id">) => {
    const newServer: MCPServer = { ...server, id: `mcp-${Date.now()}` };
    setSettings(prev => ({ ...prev, mcpServers: [...prev.mcpServers, newServer] }));
  }, []);

  const removeMCPServer = useCallback((id: string) => {
    setSettings(prev => ({ ...prev, mcpServers: prev.mcpServers.filter(s => s.id !== id) }));
  }, []);

  const toggleMCPServer = useCallback((id: string) => {
    setSettings(prev => ({
      ...prev,
      mcpServers: prev.mcpServers.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s),
    }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const resetGodEmphasis = useCallback(() => {
    setSettings(prev => ({ ...prev, godEmphasis: DEFAULT_SETTINGS.godEmphasis }));
  }, []);

  return (
    <SettingsContext.Provider value={{
      settings,
      update,
      updateGodModel,
      updateGodEmphasis,
      addMCPServer,
      removeMCPServer,
      toggleMCPServer,
      resetSettings,
      resetGodEmphasis,
    }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be inside SettingsProvider");
  return ctx;
}
