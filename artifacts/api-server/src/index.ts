import { spawn, type ChildProcess } from "child_process";
import { createConnection } from "net";
import { existsSync } from "fs";
import { fileURLToPath } from "url";
import { resolve, dirname, parse as parsePath } from "path";
import app from "./app";
import { logger } from "./lib/logger";
import { attachPtyWebSocket } from "./lib/pty";
import { installSpatialWS } from "./routes/spatial";
import { installNotificationsWS } from "./lib/notifications";
import { installControlWS } from "./routes/control";
import { db, godsTable } from "@workspace/db";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

// ── Resolve the Pantheon workspace root ─────────────────────────────────────
// The Pantheon service is launched with `python3 -m olympus.api`, so its cwd
// must be the directory that contains the `olympus/` package. Resolution order:
//   1. PANTHEON_CWD / WORKSPACE_ROOT env override (explicit wins, validated).
//   2. Walk up from this module looking for a dir that contains `olympus/`.
//   3. Fall back to the historical guess (3 levels up from dist/index.mjs).
function resolvePantheonCwd(): string {
  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const hasOlympus = (dir: string): boolean =>
    existsSync(resolve(dir, "olympus"));

  // 1. Explicit override — fail loudly if it's wrong so misconfig is obvious.
  const override = process.env["PANTHEON_CWD"] ?? process.env["WORKSPACE_ROOT"];
  if (override) {
    const resolved = resolve(override);
    if (!hasOlympus(resolved)) {
      logger.warn(
        { override: resolved },
        "PANTHEON_CWD/WORKSPACE_ROOT set but no olympus/ found there; using it anyway",
      );
    }
    return resolved;
  }

  // 2. Walk up the directory tree from the module location.
  let dir = moduleDir;
  const { root } = parsePath(dir);
  while (true) {
    if (hasOlympus(dir)) return dir;
    if (dir === root) break;
    dir = dirname(dir);
  }

  // 3. Last-resort fallback: historical assumption (dist/ or src/ sit 3 levels
  // below the workspace root). Logged so the brittle path is observable.
  const fallback = resolve(moduleDir, "..", "..", "..");
  logger.warn(
    { fallback },
    "Could not locate olympus/ by walking up; falling back to 3-levels-up guess. Set PANTHEON_CWD to override.",
  );
  return fallback;
}

// ── Spawn the Python Pantheon service as a co-process ───────────────────────
// This ensures the Pantheon bridge starts whenever the API server starts,
// regardless of which workflow button the user presses.

// Module-level handle to the running child so the lifecycle hooks can reach it.
// Acts as the in-process single-instance guard: a non-null value means we have
// already spawned (or are spawning) Pantheon in this process.
let pantheonProcess: ChildProcess | null = null;
// Guard so we register the parent-shutdown hooks exactly once.
let shutdownHooksInstalled = false;
// Grace period before we escalate from SIGTERM to SIGKILL on shutdown.
const PANTHEON_SHUTDOWN_GRACE_MS = 5000;

// Probe whether a process is already listening on the Pantheon port. This is the
// cross-process single-instance gate: another workflow (or a prior crashed-but-
// detached run) may already own the port, in which case spawning again would
// just race for the same bind and noisily fail.
function isPantheonPortInUse(port: number): Promise<boolean> {
  return new Promise((res) => {
    const socket = createConnection({ host: "127.0.0.1", port });
    const settle = (inUse: boolean) => {
      socket.destroy();
      res(inUse);
    };
    socket.once("connect", () => settle(true));
    socket.once("error", () => settle(false));
    // Don't hang start-up if the probe stalls; treat a slow probe as "free".
    socket.setTimeout(1000, () => settle(false));
  });
}

// Terminate the child gracefully: SIGTERM first, then SIGKILL if it ignores us.
function stopPantheonService(): void {
  const child = pantheonProcess;
  if (!child || child.killed || child.exitCode !== null) return;

  logger.info("Stopping Pantheon service (SIGTERM)");
  child.kill("SIGTERM");

  const killTimer = setTimeout(() => {
    if (child.exitCode === null && !child.killed) {
      logger.warn("Pantheon did not exit after SIGTERM; sending SIGKILL");
      child.kill("SIGKILL");
    }
  }, PANTHEON_SHUTDOWN_GRACE_MS);
  // Don't let the timer keep the event loop (and the parent process) alive.
  killTimer.unref();
}

// Register parent-process shutdown hooks once so the child is never orphaned.
function installShutdownHooks(): void {
  if (shutdownHooksInstalled) return;
  shutdownHooksInstalled = true;

  const shutdown = (signal: NodeJS.Signals) => {
    stopPantheonService();
    // Re-raise the signal with the default disposition so the parent exits with
    // the conventional code once the child has been asked to stop.
    process.removeListener(signal, shutdown);
    process.kill(process.pid, signal);
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
  // Best-effort cleanup for ordinary exits (uncaught errors, explicit exit).
  process.once("exit", () => stopPantheonService());
}

async function spawnPantheonService(): Promise<void> {
  // In-process gate: never spawn a second copy from the same server process.
  if (pantheonProcess) {
    logger.info("Pantheon service already spawned in this process; skipping");
    return;
  }

  const pantheonPort = process.env["PANTHEON_PORT"] ?? "8008";

  // Cross-process gate: if something already owns the port, leave it alone.
  if (await isPantheonPortInUse(Number(pantheonPort))) {
    logger.info(
      { port: pantheonPort },
      "Pantheon already listening on port; skipping spawn",
    );
    return;
  }

  const workspaceRoot = resolvePantheonCwd();
  logger.info({ workspaceRoot }, "Resolved Pantheon workspace root");

  const pantheon = spawn("python3", ["-m", "olympus.api"], {
    env: { ...process.env, PANTHEON_PORT: pantheonPort },
    cwd: workspaceRoot,
    stdio: "pipe",
    detached: false,
  });
  pantheonProcess = pantheon;
  installShutdownHooks();

  pantheon.stdout.on("data", (chunk: Buffer) => {
    logger.info({ source: "pantheon" }, chunk.toString().trim());
  });
  pantheon.stderr.on("data", (chunk: Buffer) => {
    // uvicorn INFO logs come via stderr; only log non-empty lines
    const line = chunk.toString().trim();
    if (line) logger.info({ source: "pantheon" }, line);
  });
  pantheon.on("error", (err) => {
    // Spawn failed (e.g. python3 missing). Clear the handle so a later retry,
    // or the shutdown hooks, don't act on a dead reference.
    logger.warn({ err }, "Pantheon service spawn error (may already be running)");
    if (pantheonProcess === pantheon) pantheonProcess = null;
  });
  pantheon.on("exit", (code, signal) => {
    if (code !== null && code !== 0) {
      logger.warn({ code, signal }, "Pantheon service exited — it may already be running on its own workflow");
    }
    // Release the handle so the single-instance gate reflects reality.
    if (pantheonProcess === pantheon) pantheonProcess = null;
  });
}

async function startServer() {
  // Start Pantheon co-process (gracefully handles the case where it's already running)
  await spawnPantheonService();

  try {
    const gods = await db.select().from(godsTable);
    if (gods.length === 0) {
      logger.info("Gods table empty. Running seed...");
      await import("./seed");
    }
  } catch (err) {
    logger.error({ err }, "Error checking database state");
  }

  const server = app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");
  });

  attachPtyWebSocket(server);
  installSpatialWS(server);
  installNotificationsWS(server);
  installControlWS(server);
}

startServer().catch(err => {
  logger.error({ err }, "Failed to start server");
  process.exit(1);
});
