import os
import json
import socket
import asyncio
import sys

from olympus.boot import run_boot_sequence, BootState, Stage

ENV_CMUX = "ENV_CMUX"
ENV_TMUX = "ENV_TMUX"
ENV_FALLBACK = "ENV_FALLBACK"

CMUX_SOCKET_PATH = "/tmp/cmux.sock"


def detect_environment() -> str:
    if "CMUX" in os.environ or os.environ.get("TERM_PROGRAM") == "cmux":
        return ENV_CMUX
    if "TMUX" in os.environ:
        return ENV_TMUX
    return ENV_FALLBACK


class OlympusHarness:
    def __init__(self, env: str):
        self.env = env
        self.sock = None

    def connect(self):
        if self.env == ENV_CMUX:
            try:
                self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
                self.sock.connect(CMUX_SOCKET_PATH)
            except Exception as e:
                print(f"[HARNESS] Failed to connect to cmux socket: {e}", file=sys.stderr)
                self.sock = None

    def send_cmux_command(self, method: str, params: dict):
        if not self.sock:
            return
        payload = {"jsonrpc": "2.0", "method": method, "params": params, "id": 1}
        try:
            self.sock.sendall((json.dumps(payload) + "\n").encode("utf-8"))
        except Exception as e:
            print(f"[HARNESS] Socket write error: {e}", file=sys.stderr)

    def trigger_osc_notification(self, code: int, message: str):
        """Send OSC notifications (e.g. OSC 9, 99, 777) to the terminal."""
        # \033]code;message\007
        sys.stdout.write(f"\033]{code};{message}\007")
        sys.stdout.flush()

    def send_osc_99_event(self, event_type: str, status: str):
        """Custom OSC 99 hook for Native macOS sidebar integration."""
        self.trigger_osc_notification(99, f"{event_type}:{status}")

    async def execute_spawn_spread(self):
        """Cinematic 12-stage spawn spread via harness."""
        # 1. Clear terminal
        if self.env != ENV_FALLBACK:
            sys.stdout.write("\033[2J\033[H")
            sys.stdout.flush()

        print("          ⚡  OLYMPUS  ⚡")
        print("      awakening the pantheon...")

        self.send_osc_99_event("boot", "started")

        if self.env == ENV_CMUX:
            # Tell cmux to set up the grid
            self.send_cmux_command("split_pane", {"direction": "right", "percent": 60})
            self.send_cmux_command("split_pane", {"direction": "down", "percent": 40})
            self.send_cmux_command("split_pane", {"direction": "down", "percent": 20})
        
        # Run the actual boot sequence which will now trigger the OSCs
        final_state = await run_boot_sequence()
        
        if final_state.stage == Stage.READY:
            self.send_osc_99_event("boot", "ready")
            print("Pantheon is Live. Listening for /pray commands.")


async def main():
    import argparse
    parser = argparse.ArgumentParser(description="Olympus Terminal Harness")
    parser.add_argument("--detect-only", action="store_true", help="Detect environment and exit")
    args = parser.parse_args()

    env = detect_environment()
    if args.detect_only:
        print(env)
        return

    harness = OlympusHarness(env)
    harness.connect()
    await harness.execute_spawn_spread()


if __name__ == "__main__":
    asyncio.run(main())
