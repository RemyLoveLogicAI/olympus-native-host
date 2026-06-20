import { useKeyboardShortcuts } from "@/hooks/use-keyboard";
import { useLocation } from "wouter";
import { useSettings } from "@/contexts/settings-context";
import { TerminalPane } from "@/components/panels/terminal-pane";

export default function TerminalPage() {
  const [_, setLocation] = useLocation();
  const { settings } = useSettings();

  useKeyboardShortcuts({
    "escape": () => setLocation("/"),
  });

  return (
    <div className={`h-screen w-screen bg-nord0 text-nord4 font-mono flex flex-col ${settings.scanlines ? 'scanlines' : ''} ${settings.gridBackground ? 'grid-bg' : ''}`}>
      <header className="h-8 border-b border-nord3 bg-nord1 flex items-center px-4 justify-between shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={() => setLocation("/")}
            className="text-nord8 hover:text-nord7 transition-colors font-bold text-xs tracking-wide"
          >
            ← OLYMPUS
          </button>
          <span className="text-[10px] font-bold text-nord3 tracking-widest uppercase">PTY_TERMINAL_SESSION</span>
        </div>
        <div className="text-[9px] text-nord3 tracking-widest">
          PRESS [ESC] TO RETURN
        </div>
      </header>

      <div className="flex-1 overflow-hidden">
        <TerminalPane />
      </div>
    </div>
  );
}
