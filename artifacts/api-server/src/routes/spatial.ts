import { Router, type IRouter } from "express";
import type { IncomingMessage } from "http";
import type { Server as HttpServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// ── In-memory spatial event store (last 200 events) ─────────────────────────

interface SpatialEvent {
  event_type: string;
  decree_id?: string;
  god?: string;
  spatial_action?: string;
  location?: { domain: string; coordinates?: number[] };
  geometry?: { type: string; style?: string; scale?: number; material?: string };
  visual_fx?: string[];
  timestamp: string;
  source?: string;
  message?: string;
  prayer_text?: string;
  emphasis_value?: number;
}

const spatialEvents: SpatialEvent[] = [];
const MAX_EVENTS = 200;

function storeEvent(evt: SpatialEvent) {
  spatialEvents.push(evt);
  if (spatialEvents.length > MAX_EVENTS) spatialEvents.shift();
}

// ── WebSocket server (attached to HTTP server in installSpatialWS) ───────────

let wss: WebSocketServer | null = null;
const clients = new Set<WebSocket>();

export function installSpatialWS(httpServer: HttpServer) {
  if (wss) return;

  wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", (req: IncomingMessage, socket, head) => {
    // Use the parsed pathname (query stripped) and an exact suffix match so this
    // handler can never overlap with the other WS endpoints (/olympus/pty,
    // /olympus/notifications, /olympus/control). A fuzzy `includes()` match let a
    // crafted path satisfy two handlers at once, causing a second
    // handleUpgrade() on the same socket (a process-crash DoS).
    const pathname = new URL(req.url ?? "", "http://localhost").pathname;
    if (!pathname.endsWith("/olympus/spatial-ws")) return;

    wss!.handleUpgrade(req, socket, head, (ws) => {
      wss!.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws: WebSocket) => {
    clients.add(ws);
    logger.info({ clients: clients.size }, "Spatial client connected");

    // Send last 20 events on connect for replay
    const replay = spatialEvents.slice(-20);
    if (replay.length > 0) {
      ws.send(JSON.stringify({ event_type: "replay", events: replay }));
    }

    ws.on("message", (data) => {
      try {
        const raw = data.toString();
        const msg = JSON.parse(raw) as SpatialEvent;

        if (!msg.event_type) return;

        msg.timestamp = msg.timestamp ?? new Date().toISOString();

        logger.info({ event_type: msg.event_type, god: msg.god }, "Spatial event from client");

        // Echo back prayer events as acknowledged
        if (msg.event_type === "prayer_issued") {
          const echo: SpatialEvent = {
            event_type: "prayer_acknowledged",
            god: msg.god ?? "Zeus",
            message: `Prayer received: "${msg.prayer_text}" → routing to ${msg.god ?? "Zeus Hub"}`,
            timestamp: new Date().toISOString(),
            source: "olympian_council",
          };
          ws.send(JSON.stringify(echo));
          storeEvent(msg);
          broadcastExcept(ws, echo);
          return;
        }

        // Revocation gesture
        if (msg.event_type === "revocation_gesture") {
          const ack: SpatialEvent = {
            event_type: "decree_revoked",
            decree_id: msg.decree_id,
            god: "Hera",
            message: `Revocation acknowledged — color: ${(msg as { revocation_color?: string }).revocation_color ?? "RED"}`,
            timestamp: new Date().toISOString(),
            source: "hera_gate",
          };
          storeEvent(ack);
          broadcast(ack);
          return;
        }

        // All other events — store and broadcast
        storeEvent(msg);
        broadcastExcept(ws, msg);

      } catch (err) {
        logger.warn({ err }, "Spatial WebSocket message parse error");
      }
    });

    ws.on("close", () => {
      clients.delete(ws);
      logger.info({ clients: clients.size }, "Spatial client disconnected");
    });
  });

  logger.info("Spatial WebSocket server installed");
}

function broadcast(evt: SpatialEvent) {
  const json = JSON.stringify(evt);
  for (const c of clients) {
    if (c.readyState === WebSocket.OPEN) c.send(json);
  }
}

function broadcastExcept(sender: WebSocket, evt: SpatialEvent) {
  const json = JSON.stringify(evt);
  for (const c of clients) {
    if (c !== sender && c.readyState === WebSocket.OPEN) c.send(json);
  }
}

// ── REST: emit spatial event ─────────────────────────────────────────────────

router.post("/olympus/spatial/emit", (req, res) => {
  const evt = req.body as SpatialEvent;
  if (!evt || !evt.event_type) {
    res.status(400).json({ error: "event_type required" });
    return;
  }

  evt.timestamp = evt.timestamp ?? new Date().toISOString();
  storeEvent(evt);
  broadcast(evt);

  logger.info({ event_type: evt.event_type, god: evt.god }, "Spatial event emitted via REST");
  res.status(201).json({ ok: true, event: evt });
});

// ── REST: get recent spatial events ─────────────────────────────────────────

router.get("/olympus/spatial/events", (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 50), 200);
  res.json(spatialEvents.slice(-limit));
});

// ── REST: trigger mock Decree manifestation ───────────────────────────────────

router.post("/olympus/spatial/mock/decree", (req, res) => {
  const { god = "Hephaestus", domain = "hephaestus_forge" } = req.body ?? {};

  const evt: SpatialEvent = {
    event_type: "decree_manifested",
    decree_id: `dec_${Date.now()}`,
    god,
    spatial_action: "spawn_structure",
    location: { domain, coordinates: [22, 1, 0] },
    geometry: { type: "tower", style: "brutalist_divine", scale: 1.8, material: "glowing_bronze" },
    visual_fx: ["forge_particles", "rune_carving"],
    message: `${god} decree manifested`,
    timestamp: new Date().toISOString(),
    source: "olympian_council",
  };

  storeEvent(evt);
  broadcast(evt);
  res.status(201).json({ ok: true, event: evt });
});

// ── REST: trigger mock Prayer echo ────────────────────────────────────────────

router.post("/olympus/spatial/mock/prayer", (req, res) => {
  const { text = "Grant wisdom to this system", target_god = null } = req.body ?? {};

  const prayer: SpatialEvent = {
    event_type: "prayer_issued",
    prayer_text: text,
    god: target_god ?? "Zeus",
    message: text,
    timestamp: new Date().toISOString(),
    source: "spatial_mock",
  };

  storeEvent(prayer);
  broadcast(prayer);

  const echo: SpatialEvent = {
    event_type: "prayer_acknowledged",
    god: target_god ?? "Zeus",
    message: `Prayer routed: "${text}" → ${target_god ?? "Zeus Hub"}`,
    timestamp: new Date().toISOString(),
    source: "olympian_council",
  };

  storeEvent(echo);
  broadcast(echo);

  res.status(200).json({ ok: true, prayer, echo });
});

export default router;
