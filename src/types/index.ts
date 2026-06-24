// Core domain types for the Olympus orchestration system

export interface HeraDecree {
  id: string;
  sender: string;
  content: unknown;
  timestamp: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export type GateResult = {
  allowed: boolean;
  reason?: string;
};

export interface HadesEntry {
  id: string;
  decreeId: string;
  payload: unknown;
  ratifiedAt: number;
}

export interface AgentPulse {
  agentId: string;
  name: string;
  role: string;
  status: 'active' | 'auditing' | 'sleeping' | 'error';
  lastSeen: number;
}

export interface TheaterSurfaceConfig {
  id: string;
  role: 'council' | 'forge' | 'hera' | 'oracle' | 'ledger' | 'search' | 'agent' | 'context';
  label: string;
  glassmorphismLevel: 'low' | 'medium' | 'high';
}
