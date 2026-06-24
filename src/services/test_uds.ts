import { spawn } from 'child_process';
import { resolve } from 'path';
import { existsSync, unlinkSync } from 'fs';
import { TelemetryClient } from './telemetry-client.js';
import type { AgentPulse, HeraDecree } from '../types/index.js';

// Absolute path to the compiled Swift binary
const binPath = resolve('src/native/theater/OlympusNativeHost');
const sockPath = '/tmp/olympus_telemetry.sock';

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log('══════════════════════════════════════════');
  console.log('  Olympus Telemetry UDS Integration Test');
  console.log('══════════════════════════════════════════');

  if (!existsSync(binPath)) {
    console.error(`❌ Native binary not found at: ${binPath}`);
    process.exit(1);
  }

  // Clean up any stale sockets
  if (existsSync(sockPath)) {
    try {
      unlinkSync(sockPath);
    } catch (e) {}
  }

  console.log(`[test] Spawning native host: ${binPath}`);
  // Spawn the macOS App — it runs window initialization.
  // Note: Since this environment is headless or sandboxed, it will spawn
  // and bind the UDS socket in the background.
  const host = spawn(binPath, [], {
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env }
  });

  let outputBuffer = '';
  host.stdout.on('data', (data) => {
    const str = data.toString();
    outputBuffer += str;
    console.log(`[Native Output] ${str.trim()}`);
  });

  host.on('error', (err) => {
    console.error('❌ Failed to start native host:', err);
    process.exit(1);
  });

  // Wait 1.5s for UDS initialization
  await delay(1500);

  if (!existsSync(sockPath)) {
    console.error('❌ Socket file was not created by the Swift host.');
    host.kill('SIGKILL');
    process.exit(1);
  }

  console.log('✅ UDS Socket detected. Initializing client connection...');
  const client = new TelemetryClient(sockPath);

  try {
    await client.connect();

    // 1. Send Agent Pulse
    const pulse: AgentPulse = {
      agentId: 'agent:hermes',
      name: 'Hermes',
      role: 'UI Orchestrator',
      status: 'active',
      lastSeen: Date.now()
    };
    console.log('[test] Sending Hermes pulse...');
    await client.sendPulse(pulse);

    // 2. Send Hera Decree
    const decree: HeraDecree = {
      id: 'dec-888',
      sender: 'agent:hera',
      content: { action: 'ratify', payload: 'GWT sequence active' },
      timestamp: Date.now(),
      priority: 'high'
    };
    console.log('[test] Sending Hera decree...');
    await client.sendDecree(decree);

    // Wait for the native host to log receipt
    await delay(1000);
  } catch (err) {
    console.error('❌ Error during socket transaction:', err);
    client.close();
    host.kill('SIGKILL');
    process.exit(1);
  }

  // Clean up
  client.close();
  console.log('[test] Terminating native host subprocess...');
  host.kill('SIGKILL');

  // Verify outputs
  const hasPulse = outputBuffer.includes('agent:hermes') && outputBuffer.includes('UI Orchestrator');
  const hasDecree = outputBuffer.includes('dec-888') && outputBuffer.includes('GWT sequence active');

  if (hasPulse && hasDecree) {
    console.log('✅ Integration check passed: Telemetry packets received and parsed by native host.');
    process.exit(0);
  } else {
    console.error('❌ Integration check failed: Packets not logged correctly by native host.');
    console.error('Buffer contents:', outputBuffer);
    process.exit(1);
  }
}

run().catch((err) => {
  console.error('Unhandled rejection:', err);
  process.exit(1);
});
