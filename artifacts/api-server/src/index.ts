import { spawn } from "child_process";
import { fileURLToPath } from "url";
import { resolve, dirname } from "path";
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

// ── Spawn the Python Pantheon service as a co-process ───────────────────────
// This ensures the Pantheon bridge starts whenever the API server starts,
// regardless of which workflow button the user presses.
function spawnPantheonService(): void {
  const pantheonPort = process.env["PANTHEON_PORT"] ?? "8008";

  // Resolve workspace root — dist/index.mjs is at artifacts/api-server/dist/,
  // so 3 levels up reaches the workspace root where olympus/ lives.
  const __dir = dirname(fileURLToPath(import.meta.url));
  const workspaceRoot = resolve(__dir, "..", "..", "..");

  const pantheon = spawn("python3", ["-m", "olympus.api"], {
    env: { ...process.env, PANTHEON_PORT: pantheonPort },
    cwd: workspaceRoot,
    stdio: "pipe",
    detached: false,
  });

  pantheon.stdout.on("data", (chunk: Buffer) => {
    logger.info({ source: "pantheon" }, chunk.toString().trim());
  });
  pantheon.stderr.on("data", (chunk: Buffer) => {
    // uvicorn INFO logs come via stderr; only log non-empty lines
    const line = chunk.toString().trim();
    if (line) logger.info({ source: "pantheon" }, line);
  });
  pantheon.on("error", (err) => {
    logger.warn({ err }, "Pantheon service spawn error (may already be running)");
  });
  pantheon.on("exit", (code, signal) => {
    if (code !== null && code !== 0) {
      logger.warn({ code, signal }, "Pantheon service exited — it may already be running on its own workflow");
    }
  });
}

async function startServer() {
  // Start Pantheon co-process (gracefully handles the case where it's already running)
  spawnPantheonService();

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
