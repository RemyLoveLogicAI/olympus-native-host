/**
 * Incremental OSC notification parser.
 * ====================================
 * Scans a PTY output stream for OSC (Operating System Command) notification
 * escape sequences and extracts structured notifications. Parsing is purely
 * observational — the caller must still forward the raw bytes to the terminal
 * unchanged. This is how an unmodified process inside the shell (an agent CLI,
 * a build script, `printf`) can light up the Olympus UI, exactly like cmux.
 *
 * Supported sequences:
 *   - OSC 9   (iTerm-style simple):  ESC ] 9 ; <body> BEL
 *   - OSC 777 (rxvt notify):         ESC ] 777 ; notify ; <title> ; <body> BEL
 *   - OSC 99  (Kitty rich):          ESC ] 99 ; <metadata> ; <body> BEL
 *
 * Terminators handled: BEL (\x07) and ST (ESC \).
 *
 * The parser is robust against:
 *   - sequences split across multiple data chunks (carryover buffer)
 *   - malformed / unterminated sequences (bounded buffer; never grows forever)
 *   - interleaved ordinary terminal output (discarded for parsing purposes)
 */

const ESC = "\x1b";
const OSC_INTRO = "\x1b]"; // ESC ]
const BEL = "\x07";
const ST = "\x1b\\"; // ESC backslash

/** Hard cap on the carryover buffer so a hostile/un-terminated OSC can't grow memory. */
const MAX_BUFFER = 16 * 1024;

export interface OscNotification {
  /** The numeric OSC code that produced this notification (9, 99, or 777). */
  code: number;
  title: string;
  body: string;
}

export class OscNotificationParser {
  private buf = "";

  /**
   * Feed a chunk of PTY output. Returns any complete notifications found.
   * Incomplete trailing sequences are retained for the next call.
   */
  feed(chunk: string): OscNotification[] {
    this.buf += chunk;

    // Bound the buffer. If it grows past the cap without a terminator, keep
    // only the tail starting at the last OSC introducer (or drop entirely).
    if (this.buf.length > MAX_BUFFER) {
      const lastIntro = this.buf.lastIndexOf(OSC_INTRO);
      this.buf = lastIntro >= 0 ? this.buf.slice(lastIntro) : "";
      if (this.buf.length > MAX_BUFFER) {
        this.buf = this.buf.slice(-MAX_BUFFER);
      }
    }

    const out: OscNotification[] = [];

    for (;;) {
      const start = this.buf.indexOf(OSC_INTRO);
      if (start === -1) {
        // No OSC introducer in the buffer. Preserve only a lone trailing ESC,
        // which could be the first byte of a forthcoming "ESC ]".
        this.buf = this.buf.endsWith(ESC) ? ESC : "";
        break;
      }

      // Drop ordinary terminal output that precedes the OSC introducer.
      if (start > 0) this.buf = this.buf.slice(start);

      const contentStart = OSC_INTRO.length;
      const belIdx = this.buf.indexOf(BEL, contentStart);
      const stIdx = this.buf.indexOf(ST, contentStart);

      let termIdx = -1;
      let termLen = 0;
      if (belIdx !== -1 && (stIdx === -1 || belIdx < stIdx)) {
        termIdx = belIdx;
        termLen = BEL.length;
      } else if (stIdx !== -1) {
        termIdx = stIdx;
        termLen = ST.length;
      }

      if (termIdx === -1) {
        // Sequence not yet terminated — wait for more data.
        break;
      }

      const payload = this.buf.slice(contentStart, termIdx);
      this.buf = this.buf.slice(termIdx + termLen);

      const parsed = parseOscPayload(payload);
      if (parsed) out.push(parsed);
    }

    return out;
  }

  /** Clear any buffered partial sequence (e.g. on PTY exit). */
  reset(): void {
    this.buf = "";
  }
}

/** Parse the payload between the OSC introducer and its terminator. */
export function parseOscPayload(payload: string): OscNotification | null {
  const semi = payload.indexOf(";");
  if (semi === -1) return null;

  const code = payload.slice(0, semi);
  const rest = payload.slice(semi + 1);

  if (code === "9") {
    // ESC ] 9 ; <body>
    if (!rest) return null;
    return { code: 9, title: "Terminal", body: rest };
  }

  if (code === "777") {
    // ESC ] 777 ; notify ; <title> ; <body>
    const parts = rest.split(";");
    if (parts[0] !== "notify") return null;
    const title = parts[1] ?? "";
    const body = parts.slice(2).join(";");
    if (!title && !body) return null;
    return { code: 777, title: title || "Terminal", body };
  }

  if (code === "99") {
    // ESC ] 99 ; <metadata> ; <body>  (Kitty rich — best-effort)
    const metaSemi = rest.indexOf(";");
    const body = metaSemi === -1 ? rest : rest.slice(metaSemi + 1);
    if (!body) return null;
    return { code: 99, title: "Terminal", body };
  }

  return null;
}
