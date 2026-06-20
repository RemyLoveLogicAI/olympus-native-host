import { StatusBar } from "@/components/layout/status-bar";
import { PrayerInput } from "@/components/layout/prayer-input";
import { TerminalLayout } from "@/components/layout/terminal-layout";
import { GodSelector } from "@/components/modals/god-selector";
import { DecreeComposer } from "@/components/modals/decree-composer";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard";
import { useState } from "react";
import { useLocation } from "wouter";
import { useGetBootState, getGetBootStateQueryKey } from "@workspace/api-client-react";

export default function Dashboard() {
  const [_, setLocation] = useLocation();
  const [promptFocused, setPromptFocused] = useState(false);
  const [godSelectorOpen, setGodSelectorOpen] = useState(false);
  const [decreeComposerOpen, setDecreeComposerOpen] = useState(false);

  // Check boot state
  const { data: bootState } = useGetBootState({
    query: {
      queryKey: getGetBootStateQueryKey(),
    }
  });

  if (bootState && bootState.stage !== "READY" && bootState.stage !== "BRIEF") {
    setLocation("/boot");
  }

  useKeyboardShortcuts({
    "ctrl+b": () => setLocation("/brief"),
    "ctrl+p": () => setPromptFocused(true),
    "ctrl+g": () => setGodSelectorOpen(true),
    "ctrl+d": () => setDecreeComposerOpen(true),
    "escape": () => {
      setPromptFocused(false);
      setGodSelectorOpen(false);
      setDecreeComposerOpen(false);
    }
  });

  return (
    <div className="h-screen w-screen flex flex-col bg-background text-foreground overflow-hidden">
      <StatusBar />
      <TerminalLayout />
      <PrayerInput focused={promptFocused} />
      
      <GodSelector 
        isOpen={godSelectorOpen} 
        onClose={() => setGodSelectorOpen(false)} 
        onSelect={(godId) => {
          console.log("Selected god:", godId);
        }}
      />
      
      <DecreeComposer 
        isOpen={decreeComposerOpen} 
        onClose={() => setDecreeComposerOpen(false)} 
      />
    </div>
  );
}
