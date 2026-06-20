import { useListEvents, getListEventsQueryKey } from "@workspace/api-client-react";
import { useEffect, useRef } from "react";
import { format } from "date-fns";

export function HermesBusPane() {
  const { data: events } = useListEvents({ limit: 100 }, {
    query: {
      queryKey: getListEventsQueryKey({ limit: 100 }),
      refetchInterval: 3000,
    }
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [events]);

  const getGodSigil = (god?: string | null) => {
    switch(god) {
      case 'ZEUS': return '⚡ ZEUS';
      case 'HERA': return '⚖ HERA';
      case 'ATHENA': return '🦉 ATHN';
      case 'HEPHAESTUS': return '⚙ HEPH';
      case 'HERMES': return '☿ HERM';
      case 'APOLLO': return '☼ APOL';
      case 'MORPHEUS': return '✧ MORP';
      case 'HADES': return '☠ HADS';
      case 'ARES': return '⚔ ARES';
      default: return 'SYS';
    }
  };

  const getGodColorClass = (god?: string | null) => {
    switch(god) {
      case 'ZEUS': return 'text-nord13';
      case 'HERA': return 'text-nord12';
      case 'ATHENA': return 'text-nord14';
      case 'HEPHAESTUS': return 'text-nord12';
      case 'HERMES': return 'text-nord8';
      case 'APOLLO': return 'text-nord13';
      case 'MORPHEUS': return 'text-nord15';
      case 'HADES': return 'text-nord3';
      case 'ARES': return 'text-nord11';
      default: return 'text-nord4';
    }
  };

  return (
    <div className="h-full flex flex-col bg-nord0 overflow-hidden font-mono border-t border-nord3">
      <div className="h-8 bg-nord2 border-b border-nord3 flex items-center px-3 text-xs justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-nord8">☿ HERMES</span>
          <span className="text-nord4">/ MESSAGE_BUS</span>
        </div>
        <span className="text-nord3 animate-pulse">STREAMING...</span>
      </div>
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-2 flex flex-col gap-1 text-[11px]"
      >
        {events?.slice().reverse().map((evt) => (
          <div key={evt.id} className={`flex gap-3 hover:bg-nord1 px-1 ${evt.isAnomaly ? 'bg-nord11/10' : ''}`}>
            <span className="text-nord3 whitespace-nowrap">
              {format(new Date(evt.timestamp), "HH:mm:ss.SSS")}
            </span>
            <span className={`${getGodColorClass(evt.god)} whitespace-nowrap w-16`}>
              {getGodSigil(evt.god)}
            </span>
            <span className="text-nord9 whitespace-nowrap w-24 overflow-hidden text-ellipsis">
              [{evt.type}]
            </span>
            <span className="text-nord4 flex-1 break-all">
              {evt.content}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
