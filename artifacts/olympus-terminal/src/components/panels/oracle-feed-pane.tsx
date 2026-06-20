import { useGetDreamLog, getGetDreamLogQueryKey } from "@workspace/api-client-react";
import { format } from "date-fns";

export function OracleFeedPane() {
  const { data: dreams } = useGetDreamLog({
    query: {
      queryKey: getGetDreamLogQueryKey(),
      refetchInterval: 5000,
    }
  });

  return (
    <div className="h-full flex flex-col bg-nord1 overflow-hidden font-mono border-l border-t border-nord3">
      <div className="h-8 bg-nord2 border-b border-nord3 flex items-center px-3 text-xs justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-nord13">☼ APOLLO</span>
          <span className="text-nord4">/ ORACLE_FEED</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-3">
        {dreams?.map(dream => (
          <div key={dream.id} className="border border-nord3 bg-nord0 p-2 flex flex-col gap-2 text-xs">
            <div className="flex justify-between">
              <span className="text-nord13">[{dream.scenario}]</span>
              <span className="text-nord3">{format(new Date(dream.dreamedAt), "HH:mm")}</span>
            </div>
            <div className="text-nord4 italic">
              "{dream.narrative}"
            </div>
            <div className="flex justify-between text-[10px] text-nord9 mt-1 pt-1 border-t border-nord3">
              <span>CONF: {(dream.confidence * 100).toFixed(0)}%</span>
              <span className={dream.speculative ? 'text-nord15' : 'text-nord8'}>
                {dream.speculative ? 'SPECULATIVE' : 'CONVERGED'}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
