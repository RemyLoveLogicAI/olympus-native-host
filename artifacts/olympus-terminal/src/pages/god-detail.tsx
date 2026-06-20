import { useGetGod, getGetGodQueryKey, useListDecrees, getListDecreesQueryKey, useListEvents, getListEventsQueryKey } from "@workspace/api-client-react";
import { useSettings } from "@/contexts/settings-context";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard";
import { useLocation, useParams } from "wouter";
import { motion } from "framer-motion";

export default function GodDetail() {
  const { id } = useParams<{ id: string }>();
  const [_, setLocation] = useLocation();
  const { settings } = useSettings();

  const { data: god, isLoading: godLoading } = useGetGod(id!, {
    query: {
      queryKey: getGetGodQueryKey(id!),
      refetchInterval: settings.pollingInterval,
    }
  });

  const { data: decrees } = useListDecrees({
    god: id,
  }, {
    query: {
      queryKey: getListDecreesQueryKey({ god: id }),
      refetchInterval: settings.pollingInterval,
    }
  });

  const { data: events } = useListEvents({
    surface: `GOD:${id}`,
    limit: 10,
  }, {
    query: {
      queryKey: getListEventsQueryKey({ surface: `GOD:${id}`, limit: 10 }),
      refetchInterval: settings.pollingInterval,
    }
  });

  useKeyboardShortcuts({
    "escape": () => setLocation("/gods"),
  });

  if (godLoading) {
    return (
      <div className="min-h-screen bg-nord0 flex items-center justify-center font-mono text-nord3">
        SYNCHRONIZING_WITH_{id?.toUpperCase()}_SURFACE...
      </div>
    );
  }

  if (!god) {
    return (
      <div className="min-h-screen bg-nord0 flex flex-col items-center justify-center font-mono text-nord11 gap-4">
        <div>ERROR: GOD_NOT_FOUND</div>
        <button onClick={() => setLocation("/gods")} className="text-nord8 underline">RETURN_TO_PANTHEON</button>
      </div>
    );
  }

  return (
    <div className={`min-h-screen w-full bg-nord0 text-nord4 font-mono p-6 flex flex-col gap-6 ${settings.scanlines ? 'scanlines' : ''} ${settings.gridBackground ? 'grid-bg' : ''}`}>
      <header className="flex items-center justify-between border-b border-nord3 pb-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setLocation("/gods")}
            className="text-nord8 hover:text-nord7 transition-colors font-bold"
          >
            ← GODS
          </button>
          <h1 className="text-xl font-bold tracking-widest" style={{ color: god.color }}>{god.name}_SURFACE</h1>
        </div>
        <div className="text-[10px] text-nord3 tracking-widest uppercase">
          DOMAIN: {god.domain} | ID: {god.id}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile & Stats */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <section className="bg-nord1 border border-nord3 p-6 flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 p-2 text-4xl opacity-10" style={{ color: god.color }}>◈</div>
            <div 
              className="w-24 h-24 mb-4 flex items-center justify-center border-2" 
              style={{ borderColor: god.color, boxShadow: settings.glowEffects ? `0 0 20px ${god.color}40` : 'none' }}
            >
              <span className="text-5xl" style={{ color: god.color }}>{god.name[0]}</span>
            </div>
            <h2 className="text-2xl font-bold mb-2">{god.name}</h2>
            <div className="text-nord3 text-xs mb-6 tracking-widest uppercase">{god.domain}</div>
            
            <div className="w-full grid grid-cols-2 gap-4 text-left border-t border-nord2 pt-6">
              <div>
                <div className="text-[9px] text-nord3 uppercase mb-1">Status</div>
                <div className="text-sm font-bold uppercase" style={{ color: god.status === "active" ? "var(--nord14)" : "var(--nord11)" }}>{god.status}</div>
              </div>
              <div>
                <div className="text-[9px] text-nord3 uppercase mb-1">Temperature</div>
                <div className="text-sm font-bold text-nord6">{god.temperature}°C</div>
              </div>
              <div>
                <div className="text-[9px] text-nord3 uppercase mb-1">Active Decrees</div>
                <div className="text-sm font-bold text-nord6">{god.activeDecrees}</div>
              </div>
              <div>
                <div className="text-[9px] text-nord3 uppercase mb-1">Emphasis</div>
                <div className="text-sm font-bold text-nord6">{settings.godEmphasis[god.id.toUpperCase()] ?? 50}%</div>
              </div>
            </div>
          </section>

          <section className="bg-nord1 border border-nord3 p-4">
            <h3 className="text-xs font-bold text-nord8 mb-4 border-b border-nord2 pb-2 tracking-widest uppercase">Latest Decision</h3>
            {god.lastDecision ? (
              <div className="flex flex-col gap-2">
                <div className="text-sm italic text-nord4">"{god.lastDecision}"</div>
                <div className="text-[10px] text-nord3 text-right">
                  {god.lastDecisionTime ? new Date(god.lastDecisionTime).toLocaleString() : 'UNKNOWN'}
                </div>
              </div>
            ) : (
              <div className="text-xs text-nord3 italic">No recent decisions recorded.</div>
            )}
          </section>
        </div>

        {/* Content Tabs */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <section className="bg-nord1 border border-nord3 flex flex-col min-h-[400px]">
            <div className="border-b border-nord3 px-4 py-2 bg-nord2 flex items-center gap-6">
              <span className="text-xs font-bold text-nord6 tracking-widest uppercase">ACTIVE_DECREES</span>
            </div>
            <div className="p-4 flex flex-col gap-3">
              {decrees && decrees.length > 0 ? (
                decrees.map(decree => (
                  <button 
                    key={decree.id}
                    onClick={() => setLocation(`/decrees/${decree.id}`)}
                    className="flex items-center gap-4 p-3 bg-nord0 border border-nord2 hover:border-nord8 transition-colors text-left"
                  >
                    <span className="text-[10px] text-nord3 tabular-nums">{decree.id.slice(0, 8)}</span>
                    <span className="flex-1 text-xs text-nord4 truncate">{decree.content}</span>
                    <span className={`text-[9px] px-2 py-0.5 border uppercase ${
                      decree.state === "SIGNED" ? "border-nord14 text-nord14" : 
                      decree.state === "PROPOSED" ? "border-nord13 text-nord13" : 
                      "border-nord3 text-nord3"
                    }`}>
                      {decree.state}
                    </span>
                  </button>
                ))
              ) : (
                <div className="flex-1 flex items-center justify-center text-nord3 italic text-sm">
                  NO_ACTIVE_DECREES_FOUND_IN_DOMAIN
                </div>
              )}
            </div>
          </section>

          <section className="bg-nord1 border border-nord3 flex flex-col">
            <div className="border-b border-nord3 px-4 py-2 bg-nord2 flex items-center gap-6">
              <span className="text-xs font-bold text-nord6 tracking-widest uppercase">GOD_SPECIFIC_LOGS</span>
            </div>
            <div className="p-4 flex flex-col gap-2 font-mono text-[11px]">
              {events?.map((event) => (
                <div key={event.id} className="flex gap-3 text-nord3 border-b border-nord2/50 pb-1">
                  <span className="text-nord9 tabular-nums">[{new Date(event.timestamp).toLocaleTimeString()}]</span>
                  <span className="text-nord8">{event.type}</span>
                  <span className="flex-1 text-nord4">{event.content}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
