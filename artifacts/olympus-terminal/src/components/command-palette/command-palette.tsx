import { Command } from "cmdk";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { 
  useListGods, 
  getListGodsQueryKey, 
  useListDecrees, 
  getListDecreesQueryKey,
  useGetBootState,
  getGetBootStateQueryKey,
  useAdvanceBoot
} from "@workspace/api-client-react";
import { useSettings } from "@/contexts/settings-context";
import { motion, AnimatePresence } from "framer-motion";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onComposeDecree?: () => void;
  onFocusPrayer?: () => void;
  onOpenSettings?: () => void;
}

const GOD_METADATA: Record<string, { sigil: string; color: string; domain: string }> = {
  ZEUS:       { sigil: "⚡", color: "var(--god-zeus)", domain: "GOVERNANCE" },
  HERA:       { sigil: "⚖", color: "var(--god-hera)", domain: "CONSENT KERNEL" },
  ATHENA:     { sigil: "🦉", color: "var(--god-athena)", domain: "MEMORY & STRATEGY" },
  HEPHAESTUS: { sigil: "⚙", color: "var(--god-hephaestus)", domain: "FORGE & EXECUTION" },
  HERMES:     { sigil: "☿", color: "var(--god-hermes)", domain: "MESSAGE BUS" },
  APOLLO:     { sigil: "☼", color: "var(--god-apollo)", domain: "ORACLE & EVAL" },
  MORPHEUS:   { sigil: "✧", color: "var(--god-morpheus)", domain: "DREAM ENGINE" },
  HADES:      { sigil: "⚰", color: "var(--god-hades)", domain: "AUDIT CHAIN" },
  ARES:       { sigil: "⚔", color: "var(--god-ares)", domain: "RED TEAM" },
};

export function CommandPalette({ 
  isOpen, 
  onClose,
  onComposeDecree,
  onFocusPrayer,
  onOpenSettings
}: CommandPaletteProps) {
  const [_, setLocation] = useLocation();
  const { settings, update } = useSettings();
  const [search, setSearch] = useState("");

  const { data: gods } = useListGods({
    query: {
      queryKey: getListGodsQueryKey(),
      enabled: isOpen,
    }
  });

  const { data: decrees } = useListDecrees({
    limit: 5,
  }, {
    query: {
      queryKey: getListDecreesQueryKey({ limit: 5 }),
      enabled: isOpen,
    }
  });

  const { data: bootState } = useGetBootState({
    query: {
      queryKey: getGetBootStateQueryKey(),
      enabled: isOpen,
    }
  });

  const { mutate: advanceBoot } = useAdvanceBoot();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [onClose]);

  if (!isOpen) return null;

  const navigate = (path: string) => {
    setLocation(path);
    onClose();
  };

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-nord0/70 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.98, y: -10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: -10 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="w-full max-w-[560px] bg-nord0 border border-nord3 shadow-[0_0_40px_rgba(0,0,0,0.6),0_0_16px_rgba(136,192,208,0.1)] font-mono"
          onClick={e => e.stopPropagation()}
        >
          <Command label="Command Palette" shouldFilter={true}>
            <div className="flex items-center border-b border-nord1 px-3">
              <span className="text-nord8 mr-2">❯</span>
              <Command.Input 
                autoFocus
                placeholder="Type a command or search..."
                value={search}
                onValueChange={setSearch}
                className="w-full h-12 bg-transparent border-none outline-none text-nord4 placeholder:text-nord3 text-[13px] tracking-wide focus:ring-0"
              />
            </div>

            <Command.List className="max-h-[360px] overflow-y-auto py-2 scrollbar-none">
              <Command.Empty className="py-6 text-center text-nord3 text-[11px]">
                No results found for "{search}"
              </Command.Empty>

              <Command.Group heading="Navigate" className="px-2 mb-2">
                <Command.Item 
                  onSelect={() => navigate("/")}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">◈</span>
                  Dashboard
                  <span className="ml-auto text-[9px] text-nord3 opacity-50">/</span>
                </Command.Item>
                <Command.Item 
                  onSelect={() => navigate("/boot")}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">☢</span>
                  Boot Sequence
                </Command.Item>
                <Command.Item 
                  onSelect={() => navigate("/brief")}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">☼</span>
                  Morning Brief
                  <span className="ml-auto text-[9px] text-nord3 opacity-50">^B</span>
                </Command.Item>
                <Command.Item 
                  onSelect={() => navigate("/gods")}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">⚡</span>
                  All Gods
                </Command.Item>
                <Command.Item 
                  onSelect={() => navigate("/decrees")}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">⚖</span>
                  All Decrees
                </Command.Item>
                <Command.Item 
                  onSelect={() => navigate("/audit")}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">⚰</span>
                  Audit Log
                </Command.Item>
                <Command.Item 
                  onSelect={() => navigate("/terminal")}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">$_</span>
                  Terminal
                  <span className="ml-auto text-[9px] text-nord3 opacity-50">^T</span>
                </Command.Item>
              </Command.Group>

              {gods && gods.length > 0 && (
                <Command.Group heading="Gods" className="px-2 mb-2 border-t border-nord1/50 pt-2">
                  {gods.map(god => {
                    const meta = GOD_METADATA[god.id] || { sigil: "◈", color: "var(--nord4)", domain: god.domain };
                    return (
                      <Command.Item 
                        key={god.id}
                        value={`${god.name} ${god.domain}`}
                        onSelect={() => navigate(`/gods/${god.id}`)}
                        className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                      >
                        <span className="w-4 text-center" style={{ color: meta.color }}>{meta.sigil}</span>
                        <span>{god.name}</span>
                        <span className="text-[9px] text-nord3 opacity-50 ml-2 tracking-widest">{god.domain}</span>
                      </Command.Item>
                    );
                  })}
                </Command.Group>
              )}

              {decrees && decrees.length > 0 && (
                <Command.Group heading="Decrees" className="px-2 mb-2 border-t border-nord1/50 pt-2">
                  {decrees.map(decree => (
                    <Command.Item 
                      key={decree.id}
                      value={`decree ${decree.id} ${decree.content}`}
                      onSelect={() => navigate(`/decrees/${decree.id}`)}
                      className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                    >
                      <span className="w-4 text-center opacity-50">▲</span>
                      <span className="truncate max-w-[300px]">{decree.content}</span>
                      <span className="ml-auto text-[9px] text-nord12 opacity-80">{decree.state}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              )}

              <Command.Group heading="Actions" className="px-2 mb-2 border-t border-nord1/50 pt-2">
                <Command.Item 
                  onSelect={() => { onComposeDecree?.(); onClose(); }}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">◈</span>
                  Compose Decree
                  <span className="ml-auto text-[9px] text-nord3 opacity-50">^D</span>
                </Command.Item>
                <Command.Item 
                  onSelect={() => { onFocusPrayer?.(); onClose(); }}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">◉</span>
                  Focus Prayer
                  <span className="ml-auto text-[9px] text-nord3 opacity-50">^P</span>
                </Command.Item>
                <Command.Item 
                  onSelect={() => { onOpenSettings?.(); onClose(); }}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">⚙</span>
                  Open Settings
                  <span className="ml-auto text-[9px] text-nord3 opacity-50">^,</span>
                </Command.Item>
                <Command.Item 
                  onSelect={() => { /* Toggle Surface placeholder */ onClose(); }}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">❐</span>
                  Select Surface
                  <span className="ml-auto text-[9px] text-nord3 opacity-50">^G</span>
                </Command.Item>
              </Command.Group>

              <Command.Group heading="System" className="px-2 mb-2 border-t border-nord1/50 pt-2">
                <Command.Item 
                  onSelect={() => { 
                    advanceBoot();
                    onClose(); 
                  }}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center text-nord13">⚠</span>
                  Advance Boot Stage
                </Command.Item>
                <Command.Item 
                  onSelect={() => { window.location.reload(); }}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center text-nord10">↻</span>
                  Reload
                </Command.Item>
                <Command.Item 
                  onSelect={() => { update("scanlines", !settings.scanlines); onClose(); }}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center">▩</span>
                  Toggle Scanlines
                </Command.Item>
                <Command.Item 
                  onSelect={() => { update("glowEffects", !settings.glowEffects); onClose(); }}
                  className="flex items-center gap-3 px-3 py-2 text-[11px] text-nord9 aria-selected:bg-nord1 aria-selected:text-nord4 aria-selected:shadow-[inset_2px_0_0_#88C0D0] cursor-pointer"
                >
                  <span className="w-4 text-center text-nord8">◌</span>
                  Toggle Glow
                </Command.Item>
              </Command.Group>
            </Command.List>

            <div className="border-t border-nord1 px-4 py-2 flex items-center justify-between">
              <div className="flex gap-4">
                <div className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-nord1 text-nord3 text-[9px] border border-nord2">↑↓</kbd>
                  <span className="text-[9px] text-nord3">Navigate</span>
                </div>
                <div className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-nord1 text-nord3 text-[9px] border border-nord2">↵</kbd>
                  <span className="text-[9px] text-nord3">Select</span>
                </div>
              </div>
              <div className="text-[9px] text-nord3 tracking-widest uppercase">
                Olympus Command v0.1
              </div>
            </div>
          </Command>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
