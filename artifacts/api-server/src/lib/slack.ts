/**
 * Slack outbound alerts for high-signal Olympian notifications.
 * =============================================================
 * Uses the Replit Slack connector credential proxy to obtain a bot token at
 * runtime (never cached beyond its expiry), then posts via the Slack Web API
 * with plain `fetch` — no SDK dependency, so the bundle stays lean.
 *
 * Configuration is intentionally LOUD-BUT-ONCE: if Slack is not connected, or
 * no target channel is configured, a single clear warning is logged and
 * subsequent posts are skipped silently until configuration changes. Real
 * delivery failures (connected + channel set) are always logged.
 *
 * Required for delivery:
 *   - The Slack connector must be authorized (OAuth) for this Repl.
 *   - SLACK_CHANNEL_ID env var must name the destination channel.
 */

import { logger } from "./logger";
import type { OlympianNotification } from "./notifications";

interface CachedToken {
  token: string;
  expiresAt: number; // epoch ms; 0 = unknown/never
}

let cached: CachedToken | null = null;
let warnedNotConnected = false;
let warnedNoChannel = false;

function replitToken(): string | null {
  if (process.env.REPL_IDENTITY) return "repl " + process.env.REPL_IDENTITY;
  if (process.env.WEB_REPL_RENEWAL) return "depl " + process.env.WEB_REPL_RENEWAL;
  return null;
}

/**
 * Resolve a Slack bot token from the Replit connector proxy.
 * Returns null (and warns once) if Slack is not connected.
 */
async function getSlackToken(): Promise<string | null> {
  if (cached && (cached.expiresAt === 0 || cached.expiresAt > Date.now())) {
    return cached.token;
  }

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = replitToken();
  if (!hostname || !xReplitToken) {
    warnNotConnected("Replit connector environment unavailable");
    return null;
  }

  try {
    const res = await fetch(
      `https://${hostname}/api/v2/connection?include_secrets=true&connector_names=slack`,
      { headers: { Accept: "application/json", X_REPLIT_TOKEN: xReplitToken } },
    );
    if (!res.ok) {
      warnNotConnected(`connector proxy returned ${res.status}`);
      return null;
    }
    const data = (await res.json()) as {
      items?: Array<{ settings?: Record<string, unknown> }>;
    };
    const settings = data.items?.[0]?.settings ?? {};
    const token =
      (settings["access_token"] as string | undefined) ??
      (settings["bot_token"] as string | undefined);
    if (!token) {
      warnNotConnected("no access token in connector response");
      return null;
    }

    const expiresAtRaw = settings["expires_at"];
    const expiresAt =
      typeof expiresAtRaw === "string" || typeof expiresAtRaw === "number"
        ? new Date(expiresAtRaw).getTime()
        : 0;

    cached = { token, expiresAt: Number.isNaN(expiresAt) ? 0 : expiresAt };
    warnedNotConnected = false; // recovered
    return token;
  } catch (err) {
    warnNotConnected(`connector proxy request failed: ${(err as Error).message}`);
    return null;
  }
}

function warnNotConnected(reason: string): void {
  if (warnedNotConnected) return;
  warnedNotConnected = true;
  logger.warn(
    { reason },
    "Slack not connected — high-signal Olympian notifications will NOT be posted to Slack. " +
      "Authorize the Slack connector to enable outbound alerts.",
  );
}

/** True when both a token and a channel appear to be available. */
export async function isSlackConfigured(): Promise<boolean> {
  if (!process.env.SLACK_CHANNEL_ID) return false;
  const token = await getSlackToken();
  return token !== null;
}

const SEVERITY_EMOJI: Record<string, string> = {
  info: ":small_blue_diamond:",
  high: ":zap:",
  critical: ":rotating_light:",
};

/**
 * Post a single Olympian notification to Slack. Resolves whether or not the
 * post succeeds; never throws. Skips (warning once) when unconfigured.
 */
export async function postSlackNotification(n: OlympianNotification): Promise<boolean> {
  const channel = process.env.SLACK_CHANNEL_ID;
  if (!channel) {
    if (!warnedNoChannel) {
      warnedNoChannel = true;
      logger.warn(
        "SLACK_CHANNEL_ID is not set — Olympus will not post high-signal alerts to Slack. " +
          "Set SLACK_CHANNEL_ID to the destination channel to enable.",
      );
    }
    return false;
  }

  const token = await getSlackToken();
  if (!token) return false;

  const emoji = SEVERITY_EMOJI[n.severity] ?? ":small_blue_diamond:";
  const godTag = n.god ? ` _(${n.god})_` : "";
  const text = `${emoji} *${n.title}*${godTag}\n${n.body}`;

  try {
    const res = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({ channel, text }),
    });
    const result = (await res.json()) as { ok: boolean; error?: string };
    if (!result.ok) {
      logger.error({ error: result.error, type: n.type }, "Slack post failed");
      // Token may have been revoked/expired — force a refresh next time.
      if (result.error === "invalid_auth" || result.error === "token_expired") {
        cached = null;
      }
      return false;
    }
    return true;
  } catch (err) {
    logger.error({ err, type: n.type }, "Slack post threw");
    return false;
  }
}
