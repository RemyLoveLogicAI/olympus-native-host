import { useListDecrees, getListDecreesQueryKey, useUpdateDecree } from "@workspace/api-client-react";
import { format } from "date-fns";

export function CouncilPane() {
  const { data: decrees } = useListDecrees({ limit: 20 }, {
    query: {
      queryKey: getListDecreesQueryKey({ limit: 20 }),
      refetchInterval: 3000,
    }
  });

  const updateDecree = useUpdateDecree();

  const getStatusColor = (state: string) => {
    switch (state) {
      case 'SIGNED': return 'text-nord14';
      case 'PROPOSED': return 'text-nord13';
      case 'VETOED': return 'text-nord11';
      case 'REJECTED': return 'text-nord11';
      case 'HERA_GATE': return 'text-nord12';
      default: return 'text-nord9';
    }
  };

  return (
    <div className="h-full flex flex-col bg-nord1 overflow-hidden font-mono">
      <div className="h-8 bg-nord2 border-b border-nord3 flex items-center px-3 text-xs justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-nord13">⚡ ZEUS</span>
          <span className="text-nord4">/ COUNCIL</span>
        </div>
        <span className="text-nord3">DECREE_FEED</span>
      </div>
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
        {decrees?.map((decree) => (
          <div key={decree.id} className="border border-nord3 bg-nord0 p-2 text-xs flex flex-col gap-2">
            <div className="flex justify-between items-start">
              <div className="flex gap-2 items-center">
                <span className="text-nord13">[{decree.god}]</span>
                <span className="text-nord9">{decree.domain}</span>
              </div>
              <span className={getStatusColor(decree.state)}>
                {decree.state}
              </span>
            </div>
            <div className="text-nord4 whitespace-pre-wrap">{decree.content}</div>
            
            {(decree.state === 'PROPOSED' || decree.state === 'DOMAIN_REVIEW' || decree.state === 'HERA_GATE') && (
              <div className="flex gap-2 mt-2 pt-2 border-t border-nord3">
                <button
                  className="px-2 py-1 bg-nord2 hover:bg-nord3 text-nord14 transition-colors"
                  onClick={() => updateDecree.mutate({ id: decree.id, data: { state: 'SIGNED' } })}
                  disabled={updateDecree.isPending}
                >
                  [APPROVE]
                </button>
                <button
                  className="px-2 py-1 bg-nord2 hover:bg-nord3 text-nord11 transition-colors"
                  onClick={() => updateDecree.mutate({ id: decree.id, data: { state: 'VETOED' } })}
                  disabled={updateDecree.isPending}
                >
                  [VETO]
                </button>
              </div>
            )}
          </div>
        ))}
        {(!decrees || decrees.length === 0) && (
          <div className="text-nord3 text-center py-4">No active decrees.</div>
        )}
      </div>
    </div>
  );
}
