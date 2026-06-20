import { useEffect, useRef, useState, useCallback } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import { SearchAddon } from "@xterm/addon-search";
import { ClipboardAddon } from "@xterm/addon-clipboard";
import { Unicode11Addon } from "@xterm/addon-unicode11";
import { WebglAddon } from "@xterm/addon-webgl";
import "@xterm/xterm/css/xterm.css";
import { motion, AnimatePresence } from "framer-motion";

const NORD_THEME = {
  background: "#2E3440",
  foreground: "#D8DEE9",
  cursor: "#88C0D0",
  cursorAccent: "#2E3440",
  selectionBackground: "#4C566A",
  selectionForeground: "#ECEFF4",
  selectionInactiveBackground: "#3B4252",
  black: "#3B4252",
  brightBlack: "#4C566A",
  red: "#BF616A",
  brightRed: "#BF616A",
  green: "#A3BE8C",
  brightGreen: "#A3BE8C",
  yellow: "#EBCB8B",
  brightYellow: "#EBCB8B",
  blue: "#81A1C1",
  brightBlue: "#88C0D0",
  magenta: "#B48EAD",
  brightMagenta: "#B48EAD",
  cyan: "#8FBCBB",
  brightCyan: "#88C0D0",
  white: "#E5E9F0",
  brightWhite: "#ECEFF4",
  overviewRulerBorder: "#4C566A",
};

const SEARCH_DECORATIONS = {
  matchBackground: "#434C5E",
  matchBorder: "#88C0D0",
  matchOverviewRuler: "#88C0D0",
  activeMatchBackground: "#4C566A",
  activeMatchBorder: "#8FBCBB",
  activeMatchColorOverviewRuler: "#8FBCBB",
};

function getWsUrl(): string {
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${proto}//${window.location.host}/api/olympus/pty`;
}

const SHORTCUTS = [
  { key: "Ctrl + Shift + C", desc: "Copy selection" },
  { key: "Ctrl + Shift + V", desc: "Paste from clipboard" },
  { key: "Ctrl + Shift + F", desc: "Search terminal buffer" },
  { key: "Ctrl + L", desc: "Clear screen" },
  { key: "Ctrl + C", desc: "Interrupt (SIGINT)" },
  { key: "Ctrl + Z", desc: "Suspend (SIGTSTP)" },
  { key: "Ctrl + D", desc: "EOF / logout" },
  { key: "Ctrl + A / E", desc: "Start / end of line" },
  { key: "Ctrl + U", desc: "Clear to start of line" },
  { key: "Ctrl + W", desc: "Delete word back" },
  { key: "Ctrl + R", desc: "Reverse history search" },
  { key: "Alt + ← / →", desc: "Jump word back / forward" },
  { key: "Alt + Scroll", desc: "Fast scroll" },
  { key: "Right-click", desc: "Paste from clipboard" },
  { key: "?", desc: "Toggle this panel" },
];

interface SessionInfo {
  cols: number;
  rows: number;
  title: string;
  shell: string;
}

export function TerminalPane() {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const fitRef = useRef<FitAddon | null>(null);
  const searchRef = useRef<SearchAddon | null>(null);
  const roRef = useRef<ResizeObserver | null>(null);

  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(true);
  const [session, setSession] = useState<SessionInfo>({ cols: 80, rows: 24, title: "bash", shell: "bash" });
  const [showSearch, setShowSearch] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [bellFlash, setBellFlash] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const dispose = useCallback(() => {
    roRef.current?.disconnect();
    wsRef.current?.close();
    termRef.current?.dispose();
    roRef.current = null;
    wsRef.current = null;
    termRef.current = null;
    fitRef.current = null;
    searchRef.current = null;
  }, []);

  const connect = useCallback(() => {
    if (!containerRef.current) return;
    dispose();

    setConnecting(true);
    setConnected(false);

    const term = new Terminal({
      theme: NORD_THEME,
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      fontSize: 13,
      lineHeight: 1.35,
      letterSpacing: 0,
      cursorBlink: true,
      cursorStyle: "block",
      cursorInactiveStyle: "underline",
      allowTransparency: false,
      scrollback: 10000,
      convertEol: true,
      drawBoldTextInBrightColors: true,
      macOptionIsMeta: true,
      macOptionClickForcesSelection: false,
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();
    const searchAddon = new SearchAddon();
    const clipboardAddon = new ClipboardAddon();
    const unicode11Addon = new Unicode11Addon();

    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);
    term.loadAddon(searchAddon);
    term.loadAddon(clipboardAddon);
    term.loadAddon(unicode11Addon);
    term.unicode.activeVersion = "11";

    term.open(containerRef.current);
    fitAddon.fit();

    try {
      const webglAddon = new WebglAddon();
      webglAddon.onContextLoss(() => webglAddon.dispose());
      term.loadAddon(webglAddon);
    } catch {
      // fallback to canvas renderer silently
    }

    fitRef.current = fitAddon;
    searchRef.current = searchAddon;
    termRef.current = term;

    setSession(s => ({ ...s, cols: term.cols, rows: term.rows }));

    term.onTitleChange((newTitle) => {
      setSession(s => ({ ...s, title: newTitle || s.shell }));
    });

    term.onBell(() => {
      setBellFlash(true);
      setTimeout(() => setBellFlash(false), 400);
    });

    term.onResize(({ cols, rows }) => {
      setSession(s => ({ ...s, cols, rows }));
    });

    term.onKey(({ key, domEvent }) => {
      if (domEvent.ctrlKey && domEvent.shiftKey && domEvent.key === "F") {
        domEvent.preventDefault();
        setShowSearch(s => !s);
      }
      if (domEvent.ctrlKey && domEvent.key === "l") {
        term.clear();
      }
    });

    containerRef.current.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      navigator.clipboard.readText().then((text) => {
        wsRef.current?.readyState === WebSocket.OPEN && wsRef.current.send(text);
      }).catch(() => {});
    });

    const ws = new WebSocket(getWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setConnecting(false);
      ws.send(JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows }));
    };

    ws.onmessage = (e) => {
      if (typeof e.data === "string") {
        term.write(e.data);
      } else if (e.data instanceof ArrayBuffer) {
        term.write(new Uint8Array(e.data));
      } else if (e.data instanceof Blob) {
        e.data.arrayBuffer().then(buf => term.write(new Uint8Array(buf)));
      }
    };

    ws.onclose = () => {
      setConnected(false);
      setConnecting(false);
      term.write("\r\n\x1b[31m─── [SESSION TERMINATED] ───\x1b[0m\r\n");
    };

    ws.onerror = () => {
      setConnected(false);
      setConnecting(false);
      term.write("\r\n\x1b[31m─── [CONNECTION FAILED] ───\x1b[0m\r\n\x1b[33mCheck that the API server is running.\x1b[0m\r\n");
    };

    term.onData((data) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(data);
    });

    const ro = new ResizeObserver(() => {
      fitAddon.fit();
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows }));
      }
    });
    ro.observe(containerRef.current);
    roRef.current = ro;
  }, [dispose]);

  useEffect(() => {
    connect();
    return dispose;
  }, []);

  useEffect(() => {
    if (showSearch && searchInputRef.current) {
      searchInputRef.current.focus();
    }
    if (!showSearch) {
      searchRef.current?.clearDecorations();
      termRef.current?.focus();
    }
  }, [showSearch]);

  const doSearch = useCallback((dir: "next" | "prev") => {
    if (!searchRef.current || !searchQuery) return;
    const opts = { decorations: SEARCH_DECORATIONS, incremental: false };
    if (dir === "next") searchRef.current.findNext(searchQuery, opts);
    else searchRef.current.findPrevious(searchQuery, opts);
  }, [searchQuery]);

  const onSearchChange = (q: string) => {
    setSearchQuery(q);
    if (searchRef.current && q) {
      searchRef.current.findNext(q, { decorations: SEARCH_DECORATIONS, incremental: true });
    } else {
      searchRef.current?.clearDecorations();
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden font-mono" style={{ background: "#2E3440" }}>

      {/* ── Header bar ── */}
      <div
        className="h-8 flex items-center px-3 shrink-0 border-b"
        style={{
          borderColor: bellFlash ? "#BF616A" : "#3B4252",
          background: "#252a35",
          transition: "border-color 0.1s",
          boxShadow: bellFlash ? "0 0 12px #BF616A55" : undefined,
        }}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span style={{ color: "#88C0D0", fontSize: 12 }}>$_</span>
          <span style={{ color: "#88C0D0", fontSize: 10, letterSpacing: "0.12em", fontWeight: 700 }}>PTY</span>
          <span style={{ color: "#4C566A", fontSize: 10 }}>/</span>
          <span
            className="truncate"
            style={{ color: "#D8DEE9", fontSize: 10, letterSpacing: "0.08em", maxWidth: 200 }}
            title={session.title}
          >
            {session.title.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span style={{ color: "#4C566A", fontSize: 9, letterSpacing: "0.12em" }}>
            {session.cols}×{session.rows}
          </span>

          <button
            onClick={() => setShowSearch(s => !s)}
            title="Search buffer (Ctrl+Shift+F)"
            style={{
              color: showSearch ? "#88C0D0" : "#4C566A",
              fontSize: 11,
              lineHeight: 1,
              padding: "2px 4px",
              background: showSearch ? "#3B425240" : "transparent",
              border: "none",
              cursor: "pointer",
            }}
          >
            ⌕
          </button>

          <button
            onClick={() => setShowShortcuts(s => !s)}
            title="Keyboard shortcuts"
            style={{
              color: showShortcuts ? "#A3BE8C" : "#4C566A",
              fontSize: 10,
              letterSpacing: "0.08em",
              padding: "2px 4px",
              background: "transparent",
              border: "none",
              cursor: "pointer",
            }}
          >
            ?
          </button>

          {!connected && !connecting && (
            <button
              onClick={connect}
              style={{
                color: "#A3BE8C",
                fontSize: 9,
                letterSpacing: "0.12em",
                padding: "2px 6px",
                background: "transparent",
                border: "1px solid #4C566A",
                cursor: "pointer",
              }}
            >
              ↺ RECONNECT
            </button>
          )}

          <span style={{ color: connecting ? "#EBCB8B" : connected ? "#A3BE8C" : "#BF616A", fontSize: 9, letterSpacing: "0.15em" }}>
            {connecting ? "CONNECTING" : connected ? "CONNECTED" : "OFFLINE"}
          </span>
          <span
            style={{
              display: "inline-block",
              width: 5,
              height: 5,
              borderRadius: "50%",
              background: connecting ? "#EBCB8B" : connected ? "#A3BE8C" : "#BF616A",
              boxShadow: connected ? "0 0 6px #A3BE8C" : connecting ? "0 0 6px #EBCB8B" : undefined,
            }}
          />
        </div>
      </div>

      {/* ── Search bar ── */}
      <AnimatePresence>
        {showSearch && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 36, opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.12 }}
            className="flex items-center px-3 shrink-0 overflow-hidden"
            style={{ background: "#2E3440", borderBottom: "1px solid #3B4252", gap: 8 }}
          >
            <span style={{ color: "#4C566A", fontSize: 10, letterSpacing: "0.1em" }}>SEARCH</span>
            <input
              ref={searchInputRef}
              value={searchQuery}
              onChange={e => onSearchChange(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") doSearch(e.shiftKey ? "prev" : "next");
                if (e.key === "Escape") setShowSearch(false);
              }}
              placeholder="find in buffer..."
              style={{
                flex: 1,
                background: "#3B4252",
                border: "none",
                borderBottom: "1px solid #88C0D0",
                color: "#D8DEE9",
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 11,
                padding: "2px 6px",
                outline: "none",
                letterSpacing: "0.03em",
              }}
            />
            <button onClick={() => doSearch("prev")} style={{ color: "#81A1C1", fontSize: 12, background: "none", border: "none", cursor: "pointer" }}>↑</button>
            <button onClick={() => doSearch("next")} style={{ color: "#81A1C1", fontSize: 12, background: "none", border: "none", cursor: "pointer" }}>↓</button>
            <button onClick={() => setShowSearch(false)} style={{ color: "#BF616A", fontSize: 11, background: "none", border: "none", cursor: "pointer", letterSpacing: "0.08em" }}>✕</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Main terminal area ── */}
      <div className="flex-1 overflow-hidden relative">
        <div ref={containerRef} style={{ width: "100%", height: "100%", padding: "4px 4px" }} />

        {/* ── Keyboard shortcut overlay ── */}
        <AnimatePresence>
          {showShortcuts && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              style={{
                position: "absolute",
                top: 8,
                right: 8,
                background: "#252a35",
                border: "1px solid #4C566A",
                boxShadow: "0 8px 32px rgba(0,0,0,0.6), 0 0 16px rgba(136,192,208,0.08)",
                minWidth: 280,
                zIndex: 10,
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              <div style={{ borderBottom: "1px solid #3B4252", padding: "6px 12px" }}>
                <span style={{ color: "#4C566A", fontSize: 9, letterSpacing: "0.2em" }}>KEYBOARD_REFERENCE</span>
              </div>
              {SHORTCUTS.map(({ key, desc }) => (
                <div key={key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 12px", borderBottom: "1px solid #3B425240" }}>
                  <span style={{ color: "#88C0D0", fontSize: 10, letterSpacing: "0.04em" }}>{key}</span>
                  <span style={{ color: "#81A1C1", fontSize: 9, letterSpacing: "0.04em", marginLeft: 16 }}>{desc}</span>
                </div>
              ))}
              <div style={{ padding: "6px 12px" }}>
                <span style={{ color: "#4C566A", fontSize: 9, letterSpacing: "0.12em" }}>MOUSE: SELECT=HIGHLIGHT · RIGHT-CLICK=PASTE · ALT+SCROLL=FAST</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Connecting overlay ── */}
        <AnimatePresence>
          {connecting && (
            <motion.div
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              style={{
                position: "absolute",
                inset: 0,
                background: "#2E3440",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
                fontFamily: "'JetBrains Mono', monospace",
                zIndex: 5,
              }}
            >
              <div style={{ fontSize: 32, animation: "pulse 1.5s ease-in-out infinite" }}>⚡</div>
              <div style={{ color: "#4C566A", fontSize: 11, letterSpacing: "0.2em" }}>ESTABLISHING_PTY_CHANNEL</div>
              <div style={{ color: "#3B4252", fontSize: 9, letterSpacing: "0.15em" }}>[TERMINAL_DRIVERS_LOADING]</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Status bar ── */}
      <div
        className="h-5 flex items-center px-3 shrink-0"
        style={{ background: "#252a35", borderTop: "1px solid #3B4252", gap: 16 }}
      >
        <span style={{ color: "#4C566A", fontSize: 9, letterSpacing: "0.12em" }}>
          {session.shell.toUpperCase()}
        </span>
        <span style={{ color: "#3B4252", fontSize: 9 }}>│</span>
        <span style={{ color: "#4C566A", fontSize: 9, letterSpacing: "0.1em" }}>
          UNICODE 11
        </span>
        <span style={{ color: "#3B4252", fontSize: 9 }}>│</span>
        <span style={{ color: "#4C566A", fontSize: 9, letterSpacing: "0.1em" }}>
          XTERM-256COLOR
        </span>
        <span style={{ color: "#3B4252", fontSize: 9 }}>│</span>
        <span style={{ color: "#4C566A", fontSize: 9, letterSpacing: "0.1em" }}>
          TRUECOLOR
        </span>
        <div style={{ flex: 1 }} />
        <span style={{ color: "#4C566A", fontSize: 9, letterSpacing: "0.1em" }}>
          {session.cols} × {session.rows}
        </span>
      </div>
    </div>
  );
}
