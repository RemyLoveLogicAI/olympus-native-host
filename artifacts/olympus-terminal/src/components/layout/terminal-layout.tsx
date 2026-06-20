import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { CouncilPane } from "@/components/panels/council-pane";
import { ForgePane } from "@/components/panels/forge-pane";
import { HermesBusPane } from "@/components/panels/hermes-bus-pane";
import { OracleFeedPane } from "@/components/panels/oracle-feed-pane";

export function TerminalLayout() {
  return (
    <div className="flex-1 w-full overflow-hidden">
      <ResizablePanelGroup direction="horizontal">
        <ResizablePanel defaultSize={70}>
          <ResizablePanelGroup direction="vertical">
            <ResizablePanel defaultSize={60}>
              <CouncilPane />
            </ResizablePanel>
            <ResizableHandle className="bg-nord3 w-1" />
            <ResizablePanel defaultSize={40}>
              <HermesBusPane />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
        <ResizableHandle className="bg-nord3 w-1" />
        <ResizablePanel defaultSize={30}>
          <ResizablePanelGroup direction="vertical">
            <ResizablePanel defaultSize={50}>
              <ForgePane />
            </ResizablePanel>
            <ResizableHandle className="bg-nord3 w-1" />
            <ResizablePanel defaultSize={50}>
              <OracleFeedPane />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
