import { useState } from "react";
import { useLocation } from "wouter";
import { useGetBootState } from "@workspace/api-client-react";
import { getGetBootStateQueryKey } from "@workspace/api-client-react";

export default function Boot() {
  const [_, setLocation] = useLocation();
  const { data: bootState } = useGetBootState({
    query: {
      queryKey: getGetBootStateQueryKey(),
      refetchInterval: 1000,
    }
  });

  if (bootState?.stage === "READY") {
    setLocation("/");
  }

  const progress = bootState?.progress || 0;
  const stage = bootState?.stage || "WAKE";
  
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-background text-foreground overflow-hidden relative">
      <div className="w-full max-w-2xl px-6 flex flex-col gap-8 relative z-10">
        <div className="flex flex-col gap-2">
          <div className="text-muted-foreground text-xs uppercase tracking-widest">HeartMesh Olympus</div>
          <h1 className="text-4xl text-nord4 font-bold tracking-tighter">OS_BOOT_SEQ</h1>
          <div className="text-nord8 text-sm">{bootState?.message || "Initializing core matrices..."}</div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex justify-between text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <span>{stage}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full h-1 bg-nord1 overflow-hidden relative">
            <div 
              className="absolute top-0 left-0 h-full bg-nord8 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4 text-xs font-mono">
          <div className="flex flex-col gap-1 p-3 bg-nord1 border border-nord3">
            <span className="text-nord3">GODS ONLINE</span>
            <span className="text-nord13 text-xl">{bootState?.godsOnline || 0}/9</span>
          </div>
          <div className="flex flex-col gap-1 p-3 bg-nord1 border border-nord3">
            <span className="text-nord3">WORKERS</span>
            <span className="text-nord14 text-xl">{bootState?.workersActive || 0}</span>
          </div>
          <div className="flex flex-col gap-1 p-3 bg-nord1 border border-nord3">
            <span className="text-nord3">SYSTEM</span>
            <span className="text-nord8 text-xl">BOOTING</span>
          </div>
        </div>
      </div>
    </div>
  );
}
