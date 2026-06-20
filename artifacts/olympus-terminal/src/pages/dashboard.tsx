import { StatusBar } from "@/components/layout/status-bar";
import { PrayerInput } from "@/components/layout/prayer-input";
import { TerminalLayout } from "@/components/layout/terminal-layout";
import { GodSelector } from "@/components/modals/god-selector";
import { DecreeComposer } from "@/components/modals/decree-composer";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { CommandPalette } from "@/components/command-palette/command-palette";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard";
import { useState } from "react";
import { useLocation } from "wouter";
import { useGetBootState, getGetBootStateQueryKey } from "@workspace/api-client-react";
import { useSettings } from "@/contexts/settings-context";

export default function Dashboard() {
  const [_, setLocation] = useLocation();
  const [promptFocused, setPromptFocused] = useState(false);
  const [godSelectorOpen, setGodSelectorOpen] = useState(false);
  const [decreeComposerOpen, setDecreeComposerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const { settings } = useSettings();

  const { data: bootState } = useGetBootState({
    query: {
      queryKey: getGetBootStateQueryKey(),
    }
  });

  if (bootState && bootState.stage !== "READY" && bootState.stage !== "BRIEF") {
    if (settings.bootAnimationEnabled) {
      setLocation("/boot");
    }
  }

  useKeyboardShortcuts({
    "ctrl+k": () => setCommandPaletteOpen(prev => !prev),
    "ctrl+p": () => {
      if (commandPaletteOpen) {
        setCommandPaletteOpen(prev => !prev);
      } else {
        setPromptFocused(true);
      }
    },
    "ctrl+b": () => setLocation("/brief"),
    "ctrl+g": () => setGodSelectorOpen(true),
    "ctrl+d": () => setDecreeComposerOpen(true),
    "ctrl+t": () => setShowTerminal(prev => !prev),
    "ctrl+,": () => setSettingsOpen(prev => !prev),
    "escape": () => {
      setPromptFocused(false);
      setGodSelectorOpen(false);
      setDecreeComposerOpen(false);
      setSettingsOpen(false);
      setCommandPaletteOpen(false);
    }
  });

  return (
    <div
      className={`h-screen w-screen flex flex-col bg-background text-foreground overflow-hidden ${settings.scanlines ? 'scanlines' : ''} ${settings.gridBackground ? 'grid-bg' : ''}`}
      data-density={settings.density}
    >
      <StatusBar onOpenSettings={() => setSettingsOpen(true)} />
      <TerminalLayout showTerminal={showTerminal} />
      <PrayerInput focused={promptFocused} />

      <CommandPalette 
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        onComposeDecree={() => setDecreeComposerOpen(true)}
        onFocusPrayer={() => setPromptFocused(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <GodSelector
        isOpen={godSelectorOpen}
        onClose={() => setGodSelectorOpen(false)}
        onSelect={(godId) => setLocation(`/gods/${godId}`)}
      />

      <DecreeComposer
        isOpen={decreeComposerOpen}
        onClose={() => setDecreeComposerOpen(false)}
      />

      <SettingsPanel
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
