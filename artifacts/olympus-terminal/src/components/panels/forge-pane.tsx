import { useListGods, getListGodsQueryKey } from "@workspace/api-client-react";

export function ForgePane() {
  const { data: gods } = useListGods({
    query: {
      queryKey: getListGodsQueryKey(),
      refetchInterval: 5000,
    }
  });

  return (
    <div className="h-full flex flex-col bg-nord1 overflow-hidden font-mono border-l border-nord3">
      <div className="h-8 bg-nord2 border-b border-nord3 flex items-center px-3 text-xs justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-nord12">⚙ HEPHAESTUS</span>
          <span className="text-nord4">/ FORGE_STATUS</span>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        <div className="grid grid-cols-1 gap-2">
          {gods?.map(god => (
            <div key={god.id} className="border border-nord3 bg-nord0 p-2 flex flex-col gap-1 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold" style={{ color: god.color }}>{god.name}</span>
                <span className={`px-1 rounded text-[10px] uppercase ${
                  god.status === 'active' ? 'bg-nord14/20 text-nord14' :
                  god.status === 'deliberating' ? 'bg-nord13/20 text-nord13' :
                  god.status === 'blocked' ? 'bg-nord11/20 text-nord11' :
                  'bg-nord3/20 text-nord3'
                }`}>
                  {god.status}
                </span>
              </div>
              <div className="flex justify-between text-nord4 mt-1">
                <span className="text-nord9">Domain:</span>
                <span>{god.domain}</span>
              </div>
              <div className="flex justify-between text-nord4">
                <span className="text-nord9">Temp:</span>
                <span>{god.temperature.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-nord4">
                <span className="text-nord9">Active Decrees:</span>
                <span>{god.activeDecrees}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
