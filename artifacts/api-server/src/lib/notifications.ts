/**
 * Olympian notification spine.
 * ============================
 * A single in-process hub that defines the typed Olympian notification
 * taxonomy, keeps a replayable ring buffer, broadcasts every notification over
 * a WebSocket (`/api/olympus/notifications`) for the dashboard to consume, and
 * forwards high-signal notifications to Slack.
 *
 * This is broadcast-only. Command request/response lives on the control
 * channel (`routes/control.ts`); notifications are side effects, never the
 * authoritative command path.
 */

import { WebSocketServer, WebSocket } from "ws";
import type { IncomingMessage, Server as HttpServer } from "http";
import { logger } from "./logger";
import { postSlackNotification } from "./slack";

export type OlympianNotificationType =
  | "decree_issued"
  | "dream_complete"
  | "dream_invoked"
  | "council_convening"
  | "forget_receipt"
  | "adversarial_alert"
  | "prayer_received"
  | "terminal_osc"
  | "session_focus"
  | "custom";

export type NotificationSeverity = "info" | "high" | "critical";
export type NotificationCategory = "olympian" | "control" | "terminal";

export interface OlympianNotification {
  id: string;
  category: NotificationCategory;
  type: OlympianNotificationType;
  title: string;
  body: string;
  god: string | null;
  severity: NotificationSeverity;
  sessionId: string | null;
  data?: Record<string, unknown>;
  timestamp: string;
}

export type NotificationInput = {
  category: NotificationCategory;
  type: OlympianNotificationType;
  title: string;
  body: string;
  god?: string | null;
  severity?: NotificationSeverity;
  sessionId?: string | null;
  data?: Record<string, unknown>;
  id?: string;
  timestamp?: string;
};

/** Notification types that always fan out to Slack regardless of severity. */
const SLACK_TYPES = new Set<OlympianNotificationType>([
  "decree_issued",
  "council_convening",
  "adversarial_alert",
  "dream_complete",
]);

const GOD_COLORS: Record<string, string> = {
  zeus: "#EBCB8B",
  hera: "#D08770",
  athena: "#A3BE8C",
  hephaestus: "#D08770",
  hermes: "#88C0D0",
  apollo: "#EBCB8B",
  morpheus: "#B48EAD",
  hades: "#4C566A",
  ares: "#BF616A",
};

const MAX_RING = 100;
const REPLAY_ON_CONNECT = 30;

const clients = new Set<WebSocket>();
const ring: OlympianNotification[] = [];
let wss: WebSocketServer | null = null;

/**
 * Emit an Olympian notification: stores it in the ring buffer, broadcasts to
 * all connected dashboard clients, and posts high-signal notifications to Slack.
 */
export function emitNotification(input: NotificationInput): OlympianNotification {
  const god = input.god ?? null;
  const n: OlympianNotification = {
    id: input.id ?? `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    category: input.category,
    type: input.type,
    title: input.title,
    body: input.body,
    god,
    severity: input.severity ?? "info",
    sessionId: input.sessionId ?? null,
    data: {
      ...(god && GOD_COLORS[god] ? { color: GOD_COLORS[god] } : {}),
      ...(input.data ?? {}),
    },
    timestamp: input.timestamp ?? new Date().toISOString(),
  };

  ring.push(n);
  if (ring.length > MAX_RING) ring.shift();

  broadcast(n);

  if (SLACK_TYPES.has(n.type) || n.severity === "critical") {
    void postSlackNotification(n);
  }

  return n;
}

function broadcast(n: OlympianNotification): void {
  const json = JSON.stringify(n);
  for (const c of clients) {
    if (c.readyState === WebSocket.OPEN) c.send(json);
  }
}

/** Most recent notifications (newest last), for REST polling / replay. */
export function recentNotifications(limit = REPLAY_ON_CONNECT): OlympianNotification[] {
  return ring.slice(-Math.max(0, limit));
}

/** Number of connected notification subscribers. */
export function notificationClientCount(): number {
  return clients.size;
}

/**
 * Attach the notifications WebSocket to the HTTP server. Idempotent.
 * Path: `/api/olympus/notifications`.
 */
export function installNotificationsWS(server: HttpServer): void {
  if (wss) return;
  wss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req: IncomingMessage, socket, head) => {
    const pathname = new URL(req.url ?? "", "http://localhost").pathname;
    if (!pathname.endsWith("/olympus/notifications")) return;
    wss!.handleUpgrade(req, socket, head, (ws) => {
      wss!.emit("connection", ws, req);
    });
  });

  wss.on("connection", (ws: WebSocket) => {
    clients.add(ws);
    logger.info({ clients: clients.size }, "Notification client connected");

    const replay = ring.slice(-REPLAY_ON_CONNECT);
    if (replay.length > 0) {
      ws.send(JSON.stringify({ type: "replay", notifications: replay }));
    }

    ws.on("close", () => {
      clients.delete(ws);
      logger.info({ clients: clients.size }, "Notification client disconnected");
    });
    ws.on("error", () => clients.delete(ws));
  });

  logger.info("Olympus notifications WebSocket installed");
}
