import { useGetMorningBrief, getGetMorningBriefQueryKey } from "@workspace/api-client-react";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard";
import { useLocation } from "wouter";

export default function Brief() {
  const [_, setLocation] = useLocation();
  
  useKeyboardShortcuts({
    "escape": () => setLocation("/"),
    "ctrl+b": () => setLocation("/"),
  });

  const { data: brief } = useGetMorningBrief({
    query: {
      queryKey: getGetMorningBriefQueryKey()
    }
  });

  return (
    <div className="min-h-screen w-full bg-nord0 text-nord4 font-mono p-8 overflow-y-auto">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        <div className="border-b-2 border-nord3 pb-4 mb-4">
          <h1 className="text-4xl font-bold text-nord6 tracking-tighter mb-2">MORNING_BRIEF</h1>
          <div className="flex gap-4 text-sm text-nord9">
            <span>CYCLE: {brief?.cycleId || "UNKNOWN"}</span>
            <span>GENERATED: {brief?.generatedAt ? new Date(brief.generatedAt).toLocaleString() : "..."}</span>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          <div className="bg-nord1 border border-nord3 p-4">
            <div className="text-nord9 text-xs mb-1">PROPOSED</div>
            <div className="text-2xl text-nord13">{brief?.proposed || 0}</div>
          </div>
          <div className="bg-nord1 border border-nord3 p-4">
            <div className="text-nord9 text-xs mb-1">SIGNED</div>
            <div className="text-2xl text-nord14">{brief?.signed || 0}</div>
          </div>
          <div className="bg-nord1 border border-nord3 p-4">
            <div className="text-nord9 text-xs mb-1">BLOCKED</div>
            <div className="text-2xl text-nord11">{brief?.blocked || 0}</div>
          </div>
          <div className="bg-nord1 border border-nord3 p-4">
            <div className="text-nord9 text-xs mb-1">PENDING REV</div>
            <div className="text-2xl text-nord12">{brief?.pendingReview || 0}</div>
          </div>
        </div>

        <div className="bg-nord1 border border-nord3 p-6 flex flex-col gap-4">
          <h2 className="text-xl text-nord8 font-bold border-b border-nord3 pb-2">PENDING ACTION ITEMS</h2>
          {brief?.pendingItems && brief.pendingItems.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {brief.pendingItems.map(item => (
                <li key={item.id}>
                  <button 
                    onClick={() => setLocation(`/decrees/${item.id}`)}
                    className="w-full flex gap-3 text-sm text-left hover:bg-nord2 p-1 transition-colors group"
                  >
                    <span className="text-nord13">[{item.type}]</span>
                    <span className="flex-1 group-hover:text-nord6">{item.description}</span>
                    <span className="text-nord3 group-hover:text-nord8">→ VIEW</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-nord3 italic">No pending items. System is clear.</div>
          )}
        </div>

        <div className="text-center text-nord9 text-sm pt-8">
          Press ESC or CTRL+B to enter Terminal
        </div>
      </div>
    </div>
  );
}
