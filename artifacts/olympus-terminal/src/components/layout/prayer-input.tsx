import { useState, useRef, useEffect } from "react";
import { useSubmitPrayer } from "@workspace/api-client-react";

export function PrayerInput({ focused }: { focused: boolean }) {
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  
  const submitPrayer = useSubmitPrayer();

  useEffect(() => {
    if (focused) {
      inputRef.current?.focus();
    }
  }, [focused]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && text.trim()) {
      submitPrayer.mutate(
        { data: { text } },
        {
          onSuccess: () => {
            setText("");
          }
        }
      );
    }
  };

  return (
    <div className="h-8 flex-shrink-0 bg-nord0 border-t border-nord3 flex items-center px-2 font-mono text-xs text-nord4">
      <span className="text-nord13 mr-2 font-bold">{">"}</span>
      <span className="text-nord9 mr-2">pray:</span>
      <input
        ref={inputRef}
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        className="flex-1 bg-transparent outline-none placeholder:text-nord3 text-nord4"
        placeholder="Enter natural language command..."
        spellCheck={false}
      />
      {submitPrayer.isPending && (
        <span className="text-nord14 ml-2 animate-pulse">Sending...</span>
      )}
    </div>
  );
}
