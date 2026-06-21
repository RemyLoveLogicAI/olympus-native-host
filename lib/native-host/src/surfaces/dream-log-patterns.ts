export interface REMPattern {
  id: string;
  heuristic: string;
  confidence: number; // 0.0 - 1.0
  tags: string[];
}

export const speculativePatterns: REMPattern[] = [
  {
    id: "pat-001",
    heuristic: "High-frequency theta-burst correlation with Hades-Vault ingress",
    confidence: 0.85,
    tags: ["speculative", "Hades-Vault", "theta"]
  },
  {
    id: "pat-002",
    heuristic: "Neural-phase drift during REM-simulation cycle 4",
    confidence: 0.72,
    tags: ["speculative", "neural-drift"]
  }
];
