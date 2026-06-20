#!/usr/bin/env node
/**
 * olympus — scriptable control CLI for the Olympus Terminal.
 * =========================================================
 * Zero-dependency Node script (built-in fetch + AbortController). It drives the
 * api-server control channel and the existing Olympus REST flows so agents and
 * scripts can pray, convene the council, invoke dreams, fire notifications, and
 * push text/keys into live PTY sessions.
 *
 *   Base URL : $OLYMPUS_API_URL          (default http://localhost:8080/api)
 *   Auth     : $OLYMPUS_CONTROL_TOKEN     (sent as X-Olympus-Token when set)
 *
 * Run `olympus help` for the full command list.
 */

const BASE = (process.env.OLYMPUS_API_URL || "http://localhost:8080/api").replace(/\/+$/, "");
const TOKEN = process.env.OLYMPUS_CONTROL_TOKEN || "";
const TIMEOUT_MS = Number(process.env.OLYMPUS_TIMEOUT_MS || 10000);

const HELP = `olympus — Olympus Terminal control CLI

Usage: olympus <command> [args] [--json]

Olympian actions
  pray <message...> [--god <god>]   Send a prayer (POST /olympus/prayer)
  invoke dream [scenario...]        Invoke a Morpheus dream cycle
  council [topic...] [--gods a,b]   Convene the Olympian council
  status                            Olympus summary (GET /olympus/summary)
  notify --title <t> --body <b>     Fire a custom notification
            [--god <g>] [--severity info|high|critical]

Memory
  memory show [--limit <n>]         Recent audit log
  memory forget <decreeId>          Revoke a decree + emit a forget receipt

Terminal sessions
  sessions                          List active PTY sessions
  focus <sessionId>                 Request UI focus for a session
  send <sessionId> <text...>        Type text into a session
  send-key <sessionId> <key>        Send a key (enter, ctrl+c, up, f5, ...)

Global
  --json                            Print raw JSON responses
  --url <baseUrl>                   Override $OLYMPUS_API_URL
  help                              Show this help

Env: OLYMPUS_API_URL, OLYMPUS_CONTROL_TOKEN, OLYMPUS_TIMEOUT_MS`;

function parseArgs(argv) {
  const flags = {};
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    } else {
      positional.push(a);
    }
  }
  return { flags, positional };
}

let JSON_OUT = false;

async function request(method, path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (TOKEN) headers["X-Olympus-Token"] = TOKEN;

  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timer);
    if (err.name === "AbortError") {
      fail(`Request timed out after ${TIMEOUT_MS}ms (${method} ${path}). Is the API server running at ${BASE}?`);
    }
    fail(`Network error: ${err.message}. Is the API server running at ${BASE}?`);
  }
  clearTimeout(timer);

  const txt = await res.text();
  let data;
  try {
    data = txt ? JSON.parse(txt) : {};
  } catch {
    data = { raw: txt };
  }
  if (!res.ok) {
    const msg = data && (data.error || data.message) ? data.error || data.message : `HTTP ${res.status}`;
    fail(`${method} ${path} → ${res.status}: ${msg}`);
  }
  return data;
}

function out(label, data) {
  if (JSON_OUT) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  if (label) console.log(label);
  if (typeof data === "string") console.log(data);
  else console.log(JSON.stringify(data, null, 2));
}

function fail(msg) {
  console.error(`olympus: ${msg}`);
  process.exit(1);
}

async function main() {
  const argv = process.argv.slice(2);
  const { flags, positional } = parseArgs(argv);
  JSON_OUT = Boolean(flags.json);

  const cmd = positional[0];
  const rest = positional.slice(1);

  if (!cmd || cmd === "help" || flags.help) {
    console.log(HELP);
    process.exit(cmd ? 0 : 1);
  }

  switch (cmd) {
    case "pray": {
      const text = rest.join(" ").trim();
      if (!text) fail("pray requires a message. Usage: olympus pray <message...> [--god <god>]");
      const payload = { text };
      if (typeof flags.god === "string") payload.targetGod = flags.god;
      const r = await request("POST", "/olympus/prayer", payload);
      out(`🙏 routed → ${r.routedTo}: ${r.message}`, r);
      break;
    }

    case "invoke": {
      const sub = rest[0];
      if (sub !== "dream") fail("Usage: olympus invoke dream [scenario...]");
      const scenario = rest.slice(1).join(" ").trim();
      const r = await request("POST", "/olympus/control/dream", scenario ? { scenario } : {});
      out("💤 dream invoked", r.result ?? r);
      break;
    }

    case "council": {
      const topic = rest.join(" ").trim();
      const payload = {};
      if (topic) payload.topic = topic;
      if (typeof flags.gods === "string") payload.gods = flags.gods.split(",").map((s) => s.trim());
      const r = await request("POST", "/olympus/control/council", payload);
      out("🏛  council convening", r.result ?? r);
      break;
    }

    case "status": {
      const r = await request("GET", "/olympus/summary");
      out("⚡ olympus status", r);
      break;
    }

    case "notify": {
      const title = typeof flags.title === "string" ? flags.title : "";
      const bodyText = typeof flags.body === "string" ? flags.body : rest.join(" ");
      if (!title && !bodyText) fail("notify requires --title and/or --body");
      const payload = { title, body: bodyText };
      if (typeof flags.god === "string") payload.god = flags.god;
      if (typeof flags.severity === "string") payload.severity = flags.severity;
      const r = await request("POST", "/olympus/control/notify", payload);
      out("📣 notification emitted", r.result ?? r);
      break;
    }

    case "memory": {
      const sub = rest[0];
      if (sub === "show") {
        const limit = typeof flags.limit === "string" ? `?limit=${encodeURIComponent(flags.limit)}` : "";
        const r = await request("GET", `/olympus/events/audit${limit}`);
        out("🧠 audit memory", r);
      } else if (sub === "forget") {
        const decreeId = rest[1];
        if (!decreeId) fail("Usage: olympus memory forget <decreeId>");
        const r = await request("POST", "/olympus/control/memory/forget", { decreeId });
        out("🗑  forgotten", r.result ?? r);
      } else {
        fail("Usage: olympus memory <show|forget>");
      }
      break;
    }

    case "sessions": {
      const r = await request("GET", "/olympus/control/sessions");
      const sessions = r.result ?? r;
      if (JSON_OUT) {
        out(null, sessions);
      } else if (Array.isArray(sessions) && sessions.length) {
        for (const s of sessions) {
          console.log(`${s.focused ? "▶" : " "} ${s.id}  pid=${s.pid}  ${s.shell}  ${s.cols}×${s.rows}  ${s.title}`);
        }
      } else {
        console.log("(no active sessions)");
      }
      break;
    }

    case "focus": {
      const id = rest[0];
      if (!id) fail("Usage: olympus focus <sessionId>");
      const r = await request("POST", `/olympus/control/sessions/${encodeURIComponent(id)}/focus`);
      out(`▶ focused ${id}`, r.result ?? r);
      break;
    }

    case "send": {
      const id = rest[0];
      const text = rest.slice(1).join(" ");
      if (!id || !text) fail("Usage: olympus send <sessionId> <text...>");
      const r = await request("POST", `/olympus/control/sessions/${encodeURIComponent(id)}/send-text`, { text });
      out(`⌨  sent to ${id}`, r.result ?? r);
      break;
    }

    case "send-key": {
      const id = rest[0];
      const key = rest[1];
      if (!id || !key) fail("Usage: olympus send-key <sessionId> <key>");
      const r = await request("POST", `/olympus/control/sessions/${encodeURIComponent(id)}/send-key`, { key });
      out(`⌨  key ${key} → ${id}`, r.result ?? r);
      break;
    }

    default:
      fail(`Unknown command: ${cmd}. Run 'olympus help'.`);
  }
}

main().catch((err) => fail(err.message));
