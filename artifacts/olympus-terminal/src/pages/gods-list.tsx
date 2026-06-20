import { useListGods, getListGodsQueryKey } from "@workspace/api-client-react";
import { useSettings } from "@/contexts/settings-context";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard";
import { useLocation } from "wouter";
import { motion } from "framer-motion";

export default function GodsList() {
  const [_, setLocation] = useLocation();
  const { settings } = useSettings();
  const { data: gods, isLoading } = useListGods({
    query: {
      queryKey: getListGodsQueryKey(),
      refetchInterval: settings.pollingInterval,
    }
  });

  useKeyboardShortcuts({
    "escape": () => setLocation("/"),
  });

  return (
    <div className={`min-h-screen w-full bg-nord0 text-nord4 font-mono p-6 flex flex-col gap-6 ${settings.scanlines ? 'scanlines' : ''} ${settings.gridBackground ? 'grid-bg' : ''}`}>
      <header className="flex items-center justify-between border-b border-nord3 pb-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setLocation("/")}
            className="text-nord8 hover:text-nord7 transition-colors font-bold"
          >
            ← OLYMPUS
          </button>
          <h1 className="text-xl font-bold tracking-widest text-nord6">ALL_GODS</h1>
        </div>
        <div className="text-[10px] text-nord3 tracking-widest">
          PRESS [ESC] TO RETURN
        </div>
      </header>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center text-nord3 animate-pulse">
          LOADING_PANTHEON_DATA...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {gods?.map((god) => (
            <motion.button
              key={god.id}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              onClick={() => setLocation(`/gods/${god.id}`)}
              className="bg-nord1 border border-nord3 p-4 flex flex-col text-left hover:border-nord8 transition-all group relative overflow-hidden"
              style={{ boxShadow: settings.glowEffects ? `0 0 15px ${god.color}15` : 'none' }}
            >
              <div 
                className="absolute top-0 left-0 w-1 h-full" 
                style={{ backgroundColor: god.color }}
              />
              <div className="flex justify-between items-start mb-2">
                <span className="text-2xl">{god.status === "active" ? "●" : "○"}</span>
                <span className="text-[10px] text-nord3 font-bold tracking-widest uppercase">{god.domain}</span>
              </div>
              <h2 className="text-xl font-bold mb-1" style={{ color: god.color }}>{god.name}</h2>
              <div className="text-xs text-nord9 mb-4 uppercase">STATUS: {god.status}</div>
              
              <div className="mt-auto flex justify-between items-end border-t border-nord2 pt-3">
                <div className="flex flex-col">
                  <span className="text-[9px] text-nord3 uppercase">Active Decrees</span>
                  <span className="text-sm text-nord6">{god.activeDecrees}</span>
                </div>
                <div className="flex flex-col items-end text-right">
                  <span className="text-[9px] text-nord3 uppercase">Temperature</span>
                  <span className="text-sm text-nord6">{god.temperature}°C</span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </div>
  );
}
