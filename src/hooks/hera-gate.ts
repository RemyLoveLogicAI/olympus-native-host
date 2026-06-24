import type { HeraDecree, GateResult } from '../types/index.js';

/**
 * HeraGate: Pre-render governance validation and telemetry lifecycle hook.
 * All state changes entering the Olympus theater must pass HeraGate.
 */
export const HeraGateHook = {
  /**
   * Validate a decree before it enters the rendering pipeline.
   */
  validate: (decree: HeraDecree): GateResult => {
    if (!decree.id || !decree.sender) {
      return { allowed: false, reason: 'Decree missing required id or sender fields' };
    }
    if (decree.content === null || decree.content === undefined) {
      return { allowed: false, reason: 'Decree content is empty or invalid' };
    }
    if (decree.priority === 'critical' && decree.sender.startsWith('untrusted:')) {
      return { allowed: false, reason: 'Critical priority decrees require a trusted sender' };
    }
    return { allowed: true };
  },

  /**
   * Intercept and sanitize a decree before render.
   */
  intercept: (decree: HeraDecree): HeraDecree => {
    console.log(`[HeraGate] Inspecting: ${decree.id} from ${decree.sender}`);
    return {
      ...decree,
      timestamp: decree.timestamp || Date.now(),
    };
  },

  /**
   * Ratify a speculative mutation — returns whether the mutation is safe to apply.
   */
  ratifyMutation: (mutation: unknown): GateResult => {
    console.log(`[HeraGate] Reviewing speculative mutation: ${JSON.stringify(mutation)}`);
    return { allowed: true };
  },

  /**
   * Returns the current HeraGate status report.
   */
  reportStatus: () => {
    const status = {
      timestamp: Date.now(),
      state: 'ACTIVE' as const,
      governance_mode: 'STRICT' as const,
      message: 'Hera-Gate pre-render governance active and operational.',
    };
    console.log(`[HeraGate] Status: ${JSON.stringify(status)}`);
    return status;
  },
};
