import { useListDecrees, getListDecreesQueryKey, useListGods, getListGodsQueryKey } from "@workspace/api-client-react";
import { useSettings } from "@/contexts/settings-context";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard";
import { useLocation } from "wouter";
import { useState } from "react";

export default function DecreesList() {
  const [_, setLocation] = useLocation();
  const { settings } = useSettings();
  const [filterGod, setFilterGod] = useState<string | undefined>(undefined);
  const [filterState, setFilterState] = useState<string | undefined>(undefined);

  const { data: gods } = useListGods({
    query: {
      queryKey: getListGodsQueryKey(),
    }
  });

  const { data: decrees, isLoading } = useListDecrees({
    god: filterGod,
    state: filterState as any
  }, {
    query: {
      queryKey: getListDecreesQueryKey({ god: filterGod, state: filterState as any }),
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
          <h1 className="text-xl font-bold tracking-widest text-nord6">DECREE_REGISTRY</h1>
        </div>
        <div className="text-[10px] text-nord3 tracking-widest">
          TOTAL_RECORDS: {decrees?.length ?? 0}
        </div>
      </header>

      {/* Filters */}
      <div className="bg-nord1 border border-nord3 p-4 flex flex-wrap gap-4 items-center">
        <div className="flex flex-col gap-1">
          <label className="text-[9px] text-nord3 uppercase font-bold">Filter by God</label>
          <select 
            className="bg-nord0 border border-nord2 text-xs p-1 outline-none focus:border-nord8"
            value={filterGod || ""}
            onChange={(e) => setFilterGod(e.target.value || undefined)}
          >
            <option value="">ALL_GODS</option>
            {gods?.map(god => (
              <option key={god.id} value={god.id}>{god.name}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-[9px] text-nord3 uppercase font-bold">Filter by State</label>
          <select 
            className="bg-nord0 border border-nord2 text-xs p-1 outline-none focus:border-nord8"
            value={filterState || ""}
            onChange={(e) => setFilterState(e.target.value || undefined)}
          >
            <option value="">ALL_STATES</option>
            <option value="PROPOSED">PROPOSED</option>
            <option value="SIGNED">SIGNED</option>
            <option value="VETOED">VETOED</option>
            <option value="REVOKED">REVOKED</option>
          </select>
        </div>

        <div className="flex-1" />

        <button 
          onClick={() => { setFilterGod(undefined); setFilterState(undefined); }}
          className="text-[10px] text-nord3 hover:text-nord4 underline"
        >
          CLEAR_FILTERS
        </button>
      </div>

      <div className="flex-1 bg-nord1 border border-nord3 overflow-hidden flex flex-col">
        <div className="grid grid-cols-12 gap-4 px-4 py-2 bg-nord2 border-b border-nord3 text-[10px] font-bold text-nord9 tracking-widest">
          <div className="col-span-1">ID</div>
          <div className="col-span-2">GOD</div>
          <div className="col-span-6">CONTENT_PREVIEW</div>
          <div className="col-span-1">STATE</div>
          <div className="col-span-2 text-right">TIMESTAMP</div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="h-full flex items-center justify-center text-nord3 animate-pulse">QUERYING_HADES_REGISTRY...</div>
          ) : decrees?.length === 0 ? (
            <div className="h-full flex items-center justify-center text-nord3 italic">NO_RECORDS_MATCHING_FILTER</div>
          ) : (
            decrees?.map((decree) => (
              <button
                key={decree.id}
                onClick={() => setLocation(`/decrees/${decree.id}`)}
                className="w-full grid grid-cols-12 gap-4 px-4 py-3 border-b border-nord2/50 hover:bg-nord2 transition-colors text-left items-center group"
              >
                <div className="col-span-1 text-[10px] text-nord3 tabular-nums font-mono">{decree.id.slice(0, 8)}</div>
                <div className="col-span-2 text-xs font-bold text-nord6 uppercase">{decree.god}</div>
                <div className="col-span-6 text-xs text-nord4 truncate pr-4">{decree.content}</div>
                <div className="col-span-1">
                  <span className={`text-[9px] px-2 py-0.5 border uppercase ${
                    decree.state === "SIGNED" ? "border-nord14 text-nord14" : 
                    decree.state === "PROPOSED" ? "border-nord13 text-nord13" : 
                    decree.state === "VETOED" ? "border-nord11 text-nord11" :
                    "border-nord3 text-nord3"
                  }`}>
                    {decree.state}
                  </span>
                </div>
                <div className="col-span-2 text-right text-[10px] text-nord3 tabular-nums">
                  {new Date(decree.proposedAt).toLocaleDateString()}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
