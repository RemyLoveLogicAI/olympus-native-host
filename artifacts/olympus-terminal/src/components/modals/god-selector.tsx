import { useListGods, getListGodsQueryKey } from "@workspace/api-client-react";
import { useEffect, useRef } from "react";

export function GodSelector({ isOpen, onClose, onSelect }: { isOpen: boolean; onClose: () => void; onSelect: (godId: string) => void }) {
  const { data: gods } = useListGods({
    query: {
      queryKey: getListGodsQueryKey()
    }
  });

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center font-mono">
      <div className="bg-nord0 border border-nord3 w-full max-w-lg shadow-2xl">
        <div className="h-8 bg-nord2 border-b border-nord3 flex items-center px-3 text-xs justify-between">
          <span className="text-nord4">SELECT_SURFACE</span>
          <button onClick={onClose} className="text-nord3 hover:text-nord4">[ESC]</button>
        </div>
        <div className="p-4 flex flex-col gap-2">
          <input 
            ref={inputRef}
            type="text" 
            className="w-full bg-nord1 border border-nord3 p-2 text-sm text-nord4 outline-none focus:border-nord8 placeholder:text-nord3 mb-2"
            placeholder="Type god name or index (1-9)..."
          />
          <div className="grid grid-cols-3 gap-2">
            {gods?.map((god, idx) => (
              <button 
                key={god.id}
                onClick={() => {
                  onSelect(god.id);
                  onClose();
                }}
                className="bg-nord1 border border-nord3 p-2 flex flex-col items-center hover:bg-nord2 transition-colors group"
              >
                <span className="text-xs text-nord3 group-hover:text-nord4">[{idx + 1}]</span>
                <span className="font-bold mt-1" style={{ color: god.color }}>{god.name}</span>
                <span className="text-[10px] text-nord9 mt-1">{god.domain}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
