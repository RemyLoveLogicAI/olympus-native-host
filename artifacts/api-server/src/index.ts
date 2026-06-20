import app from "./app";
import { logger } from "./lib/logger";
import { attachPtyWebSocket } from "./lib/pty";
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

async function startServer() {
  // Check if DB needs seeding
  try {
    const gods = await db.select().from(godsTable);
    if (gods.length === 0) {
      logger.info("Gods table empty. Running seed...");
      // Import seed script dynamically to avoid top-level await issues if any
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
}

startServer().catch(err => {
  logger.error({ err }, "Failed to start server");
  process.exit(1);
});
