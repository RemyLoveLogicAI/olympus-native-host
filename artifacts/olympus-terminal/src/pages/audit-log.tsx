import { useListEvents, getListEventsQueryKey } from "@workspace/api-client-react";
import { useSettings } from "@/contexts/settings-context";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard";
import { useLocation } from "wouter";
import { useState } from "react";

export default function AuditLog() {
  const [_, setLocation] = useLocation();
  const { settings } = useSettings();
  const [surfaceFilter, setSurfaceFilter] = useState<string | undefined>(undefined);

  const { data: events, isLoading } = useListEvents({ 
    surface: surfaceFilter, 
    limit: 100 
  }, {
    query: {
      queryKey: getListEventsQueryKey({ surface: surfaceFilter, limit: 100 }),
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
          <h1 className="text-xl font-bold tracking-widest text-nord3">HADES_AUDIT_LOG</h1>
        </div>
        <div className="flex gap-4 items-center">
          <div className="text-[10px] text-nord3 tabular-nums">
            RECORDS_FETCHED: {events?.length ?? 0}
          </div>
          <div className="h-4 w-[1px] bg-nord2" />
          <div className="text-[10px] text-nord14 animate-pulse">
            CHAIN_VERIFIED: OK
          </div>
        </div>
      </header>

      <div className="bg-nord1 border border-nord3 p-4 flex gap-4 items-center">
        <label className="text-[9px] text-nord3 uppercase font-bold">Surface Filter</label>
        <input 
          type="text" 
          placeholder="Filter by surface (e.g. GOD:ZEUS)..."
          className="bg-nord0 border border-nord2 text-xs p-1 px-2 w-64 outline-none focus:border-nord8"
          value={surfaceFilter || ""}
          onChange={(e) => setSurfaceFilter(e.target.value || undefined)}
        />
        <button 
          onClick={() => setSurfaceFilter(undefined)}
          className="text-[10px] text-nord3 hover:text-nord4 underline"
        >
          CLEAR
        </button>
      </div>

      <div className="flex-1 bg-nord1 border border-nord3 overflow-hidden flex flex-col">
        <div className="grid grid-cols-12 gap-4 px-4 py-2 bg-[#22272e] border-b border-nord3 text-[10px] font-bold text-nord9 tracking-widest">
          <div className="col-span-2">TIMESTAMP</div>
          <div className="col-span-1">GOD</div>
          <div className="col-span-2">TYPE</div>
          <div className="col-span-5">CONTENT</div>
          <div className="col-span-2">SURFACE</div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-nord3 animate-pulse">WALKING_THE_RIVER_STYX...</div>
          ) : (
            events?.map((event) => (
              <div
                key={event.id}
                className={`grid grid-cols-12 gap-4 px-4 py-2 border-b border-nord2/30 hover:bg-nord2/30 transition-colors items-start ${event.isAnomaly ? 'bg-nord11/5 border-l-2 border-l-nord11' : ''}`}
              >
                <div className="col-span-2 text-[10px] text-nord3 tabular-nums">{new Date(event.timestamp).toLocaleString()}</div>
                <div className="col-span-1 text-[10px] font-bold text-nord12 uppercase">{event.god}</div>
                <div className="col-span-2 text-[10px] text-nord9">[{event.type}]</div>
                <div className="col-span-5 text-xs text-nord4 whitespace-pre-wrap">{event.content}</div>
                <div className="col-span-2 text-[10px] text-nord3 break-all uppercase">{event.surface}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
