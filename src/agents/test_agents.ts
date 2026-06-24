import { spawn } from 'child_process';
import { resolve } from 'path';
import { existsSync, unlinkSync } from 'fs';
import { TelemetryClient } from '../services/telemetry-client.js';
import { HermesAgent } from './hermes-agent.js';
import { HeraAgent } from './hera-agent.js';
import { HadesAgent } from './hades-agent.js';
import type { HeraDecree } from '../types/index.js';

const binPath = resolve('src/native/theater/OlympusNativeHost');
const sockPath = '/tmp/olympus_telemetry.sock';

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log('══════════════════════════════════════════');
  console.log('  Olympian Agent Swarm Orchestration Test');
  console.log('══════════════════════════════════════════');

  if (!existsSync(binPath)) {
    console.error(`❌ Native binary not found at: ${binPath}`);
    process.exit(1);
  }

  if (existsSync(sockPath)) {
    try {
      unlinkSync(sockPath);
    } catch (e) {}
  }

  console.log(`[test] Spawning native host: ${binPath}`);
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

  await delay(1500);

  if (!existsSync(sockPath)) {
    console.error('❌ Socket file was not created by the Swift host.');
    host.kill('SIGKILL');
    process.exit(1);
  }

  const client = new TelemetryClient(sockPath);
  await client.connect();

  // Instantiate the Olympian agents
  const hermes = new HermesAgent(client);
  const hera = new HeraAgent(client);
  const hades = new HadesAgent(client);

  try {
    // 1. Stream status pulses to cockpit
    await hermes.pulse();
    await hera.pulse();
    await hades.pulse();

    // 2. Hermes triggers a decree
    const decree: HeraDecree = {
      id: `dec-swarm-${Date.now()}`,
      sender: hermes.id,
      content: { action: 'awaken', surfaceId: 'CanvasMain' },
      timestamp: Date.now(),
      priority: 'high'
    };
    
    // Send decree telemetry to native host
    await client.sendDecree(decree);

    // 3. Hera evaluates the decree
    const verdict = hera.evaluateDecree(decree);
    if (verdict.allowed) {
      // 4. Hades commits approved decree to the vault
      const entry = hades.commit(decree, { status: 'awakened', frame: 0 });
      console.log(`[test] Hades committed entry: ${entry.id}`);
      
      // Archive current ledger
      hades.archiveCurrentLedger();
    }

    await delay(1000);
  } catch (err) {
    console.error('❌ Swarm test error:', err);
    client.close();
    host.kill('SIGKILL');
    process.exit(1);
  }

  client.close();
  host.kill('SIGKILL');

  // Verify outputs
  const hasHermes = outputBuffer.includes('agent:hermes');
  const hasHera = outputBuffer.includes('agent:hera');
  const hasHades = outputBuffer.includes('agent:hades');
  const hasAwaken = outputBuffer.includes('CanvasMain') && outputBuffer.includes('awaken');

  if (hasHermes && hasHera && hasHades && hasAwaken) {
    console.log('✅ Swarm orchestration verified successfully.');
    process.exit(0);
  } else {
    console.error('❌ Swarm verification failed.');
    console.error('Buffer contents:', outputBuffer);
    process.exit(1);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
