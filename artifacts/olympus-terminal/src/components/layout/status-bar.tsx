import { useGetOlympusSummary, getGetOlympusSummaryQueryKey } from "@workspace/api-client-react";

export function StatusBar() {
  const { data: summary } = useGetOlympusSummary({
    query: {
      queryKey: getGetOlympusSummaryQueryKey(),
      refetchInterval: 5000,
    }
  });

  return (
    <div className="h-6 flex-shrink-0 bg-nord0 border-b border-nord3 flex items-center px-2 text-[10px] font-mono tracking-wider text-nord9 select-none overflow-hidden whitespace-nowrap">
      <div className="flex-1 flex gap-4 items-center">
        <span className="text-nord4 font-bold">OLYMPUS v0.1</span>
        <span>|</span>
        <span>cycle: MORNING</span>
        <span>|</span>
        <span>gods: {summary?.godsOnline ?? '?'}/9</span>
        <span>|</span>
        <span>workers: {summary?.workersActive ?? '?'}</span>
        <span>|</span>
        <span>uptime: {summary?.uptime ?? '0h 0m'}</span>
        {summary?.morpheusDreaming && (
          <>
            <span>|</span>
            <span className="text-nord15 animate-pulse">DREAMING</span>
          </>
        )}
        {summary?.memoryDriftWarnings ? (
          <>
            <span>|</span>
            <span className="text-nord11">DRIFT WARN: {summary.memoryDriftWarnings}</span>
          </>
        ) : null}
      </div>
      <div className="flex gap-4 items-center opacity-50">
        <span>CTRL+G god</span>
        <span>CTRL+D decree</span>
        <span>CTRL+B brief</span>
        <span>CTRL+P prompt</span>
      </div>
    </div>
  );
}
