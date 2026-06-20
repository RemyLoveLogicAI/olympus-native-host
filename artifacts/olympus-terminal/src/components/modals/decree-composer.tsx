import { useState } from "react";
import { useCreateDecree } from "@workspace/api-client-react";

export function DecreeComposer({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [content, setContent] = useState("");
  const [domain, setDomain] = useState("CORE");
  const [god, setGod] = useState("ZEUS");
  
  const createDecree = useCreateDecree();

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    
    createDecree.mutate(
      { 
        data: { 
          content,
          domain,
          god,
          consentScope: "cycle"
        }
      },
      {
        onSuccess: () => {
          setContent("");
          onClose();
        }
      }
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center font-mono">
      <div className="bg-nord0 border border-nord3 w-full max-w-2xl shadow-2xl">
        <div className="h-8 bg-nord2 border-b border-nord3 flex items-center px-3 text-xs justify-between">
          <span className="text-nord4">NEW_DECREE</span>
          <button onClick={onClose} className="text-nord3 hover:text-nord4">[ESC]</button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-4">
          <div className="flex gap-4">
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-xs text-nord9">TARGET GOD</label>
              <select 
                value={god} 
                onChange={(e) => setGod(e.target.value)}
                className="bg-nord1 border border-nord3 text-nord4 p-1 text-sm outline-none focus:border-nord8"
              >
                <option value="ZEUS">ZEUS</option>
                <option value="HERA">HERA</option>
                <option value="ATHENA">ATHENA</option>
                <option value="HEPHAESTUS">HEPHAESTUS</option>
                <option value="HERMES">HERMES</option>
                <option value="APOLLO">APOLLO</option>
                <option value="MORPHEUS">MORPHEUS</option>
                <option value="HADES">HADES</option>
                <option value="ARES">ARES</option>
              </select>
            </div>
            <div className="flex-1 flex flex-col gap-1">
              <label className="text-xs text-nord9">DOMAIN</label>
              <input 
                type="text" 
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                className="bg-nord1 border border-nord3 text-nord4 p-1 text-sm outline-none focus:border-nord8 uppercase"
                placeholder="e.g. RESOURCE_ALLOC"
              />
            </div>
          </div>
          
          <div className="flex flex-col gap-1">
            <label className="text-xs text-nord9">DECREE CONTENT</label>
            <textarea 
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="bg-nord1 border border-nord3 text-nord4 p-2 text-sm outline-none focus:border-nord8 h-32 resize-none"
              placeholder="State your decree clearly..."
            />
          </div>
          
          <div className="flex justify-end pt-2">
            <button 
              type="submit"
              disabled={createDecree.isPending || !content.trim()}
              className="bg-nord8 text-nord0 px-4 py-1 text-sm font-bold disabled:opacity-50 hover:bg-nord9 transition-colors"
            >
              {createDecree.isPending ? "PROPOSING..." : "PROPOSE DECREE"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
