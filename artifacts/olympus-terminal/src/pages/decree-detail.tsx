import { useGetDecree, getGetDecreeQueryKey, useUpdateDecree, useListEvents, getListEventsQueryKey } from "@workspace/api-client-react";
import { useSettings } from "@/contexts/settings-context";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard";
import { useLocation, useParams } from "wouter";
import { motion } from "framer-motion";

export default function DecreeDetail() {
  const { id } = useParams<{ id: string }>();
  const [_, setLocation] = useLocation();
  const { settings } = useSettings();

  const { data: decree, isLoading } = useGetDecree(id!, {
    query: {
      queryKey: getGetDecreeQueryKey(id!),
      refetchInterval: settings.pollingInterval,
    }
  });

  const { data: events } = useListEvents({
    surface: `DECREE:${id}`,
    limit: 50,
  }, {
    query: {
      queryKey: getListEventsQueryKey({ surface: `DECREE:${id}`, limit: 50 }),
      refetchInterval: settings.pollingInterval,
    }
  });

  const { mutate: updateDecree } = useUpdateDecree();

  useKeyboardShortcuts({
    "escape": () => setLocation("/decrees"),
  });

  if (isLoading) {
    return <div className="min-h-screen bg-nord0 flex items-center justify-center font-mono text-nord3">FETCHING_DECREE_DATA...</div>;
  }

  if (!decree) {
    return (
      <div className="min-h-screen bg-nord0 flex flex-col items-center justify-center font-mono text-nord11 gap-4">
        <div>ERROR: DECREE_NOT_FOUND</div>
        <button onClick={() => setLocation("/decrees")} className="text-nord8 underline">RETURN_TO_REGISTRY</button>
      </div>
    );
  }

  const handleStateUpdate = (state: "SIGNED" | "VETOED" | "REVOKED") => {
    updateDecree({ id: decree.id, data: { state } as any });
  };

  return (
    <div className={`min-h-screen w-full bg-nord0 text-nord4 font-mono p-6 flex flex-col gap-6 ${settings.scanlines ? 'scanlines' : ''} ${settings.gridBackground ? 'grid-bg' : ''}`}>
      <header className="flex items-center justify-between border-b border-nord3 pb-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setLocation("/decrees")}
            className="text-nord8 hover:text-nord7 transition-colors font-bold"
          >
            ← DECREES
          </button>
          <h1 className="text-xl font-bold tracking-widest text-nord6">DECREE_{decree.id.slice(0, 8).toUpperCase()}</h1>
        </div>
        <div className="flex gap-3 items-center">
           <span className={`text-[10px] px-3 py-1 border font-bold ${
            decree.state === "SIGNED" ? "border-nord14 text-nord14" : 
            decree.state === "PROPOSED" ? "border-nord13 text-nord13" : 
            decree.state === "VETOED" ? "border-nord11 text-nord11" :
            "border-nord3 text-nord3"
          }`}>
            STATUS: {decree.state}
          </span>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <section className="bg-nord1 border border-nord3 p-8 relative">
            <div className="absolute top-4 right-4 text-xs text-nord3 font-bold tracking-widest">CONTENT_BODY</div>
            <div className="text-lg leading-relaxed text-nord6 whitespace-pre-wrap mb-8">
              {decree.content}
            </div>
            
            <div className="grid grid-cols-3 gap-8 pt-8 border-t border-nord2">
              <div>
                <div className="text-[9px] text-nord3 uppercase mb-1">Originating God</div>
                <div className="text-sm font-bold text-nord8">{decree.god}</div>
              </div>
              <div>
                <div className="text-[9px] text-nord3 uppercase mb-1">Impact Domain</div>
                <div className="text-sm font-bold text-nord8">{decree.domain}</div>
              </div>
              <div>
                <div className="text-[9px] text-nord3 uppercase mb-1">Proposed At</div>
                <div className="text-sm font-bold text-nord6 tabular-nums">{new Date(decree.proposedAt).toLocaleString()}</div>
              </div>
            </div>
          </section>

          {/* Audit Trail */}
          <section className="bg-nord1 border border-nord3 flex flex-col">
            <div className="px-4 py-2 border-b border-nord3 bg-nord2 flex justify-between items-center">
              <span className="text-xs font-bold text-nord6 tracking-widest">AUDIT_TRAIL</span>
              <span className="text-[10px] text-nord3">HASH_CHAINED: YES</span>
            </div>
            <div className="p-4 flex flex-col gap-2 max-h-[300px] overflow-y-auto">
              {events && events.length > 0 ? (
                events.map(event => (
                  <div key={event.id} className="flex gap-4 text-[11px] border-b border-nord2/30 pb-2">
                    <span className="text-nord3 tabular-nums">{new Date(event.timestamp).toLocaleTimeString()}</span>
                    <span className="text-nord9">[{event.type}]</span>
                    <span className="text-nord4 flex-1">{event.content}</span>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-nord3 italic text-xs">NO_EVENT_RECORDS_FOR_THIS_DECREE</div>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar / Controls */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          <section className="bg-nord1 border border-nord3 p-4">
            <h3 className="text-xs font-bold text-nord9 mb-4 border-b border-nord2 pb-2">ACTIONS</h3>
            <div className="flex flex-col gap-2">
              {decree.state === "PROPOSED" && (
                <>
                  <button 
                    onClick={() => handleStateUpdate("SIGNED")}
                    className="w-full bg-nord14/10 border border-nord14 text-nord14 p-2 text-xs font-bold hover:bg-nord14 hover:text-nord0 transition-all"
                  >
                    SIGN_DECREE
                  </button>
                  <button 
                    onClick={() => handleStateUpdate("VETOED")}
                    className="w-full bg-nord11/10 border border-nord11 text-nord11 p-2 text-xs font-bold hover:bg-nord11 hover:text-nord0 transition-all"
                  >
                    VETO_DECREE
                  </button>
                </>
              )}
              {decree.state === "SIGNED" && (
                <button 
                  onClick={() => handleStateUpdate("REVOKED")}
                  className="w-full bg-nord12/10 border border-nord12 text-nord12 p-2 text-xs font-bold hover:bg-nord12 hover:text-nord0 transition-all"
                >
                  REVOKE_DECREE
                </button>
              )}
              <div className="mt-4 p-2 bg-nord0 border border-nord2 text-[10px] text-nord3 leading-tight italic">
                Note: All actions are final and recorded on the Hades audit chain.
              </div>
            </div>
          </section>

          <section className="bg-nord1 border border-nord3 p-4">
            <h3 className="text-xs font-bold text-nord9 mb-4 border-b border-nord2 pb-2">METADATA</h3>
            <div className="text-[10px] text-nord4 flex flex-col gap-2 break-all">
              <div className="text-[9px] text-nord3 mb-1">CONSENT_SCOPE: {decree.consentScope}</div>
              {decree.heraStamp && (
                <div className="text-[9px] text-nord12 mb-1">HERA_STAMP: {decree.heraStamp}</div>
              )}
              {decree.signedAt && (
                 <div className="text-[9px] text-nord14 mb-1">SIGNED_AT: {new Date(decree.signedAt).toLocaleString()}</div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
