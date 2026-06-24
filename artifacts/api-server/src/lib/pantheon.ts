/**
 * Pantheon client
 * ===============
 * Shared URL + fetch helpers for talking to the Python FastAPI Pantheon service.
 * Used by both the pantheon proxy routes and the olympus bridge routes so the
 * base URL and request conventions live in exactly one place.
 *
 * Python service: PANTHEON_URL (default http://localhost:8008)
 */

export const PANTHEON_URL = process.env["PANTHEON_URL"] ?? "http://localhost:8008";

/** Build an absolute URL into the Pantheon service from a path like "/pantheon/state". */
export function pantheonUrl(path: string): string {
  return `${PANTHEON_URL}${path}`;
}

/**
 * Low-level fetch into Pantheon. Sets the JSON content-type by default and
 * THROWS on network failure (service offline, DNS, etc.) — leaving HTTP error
 * statuses for the caller to inspect via `res.ok` / `res.status`.
 *
 * Use this when you need to distinguish a real HTTP error (propagate it) from
 * the service being unavailable (fall back to local behavior).
 */
export function pantheonFetchRaw(path: string, options: RequestInit = {}): Promise<Response> {
  return fetch(pantheonUrl(path), {
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    ...options,
  });
}

/**
 * Convenience proxy fetch. Never throws: network failures are normalized to a
 * 503 result. Returns the parsed JSON body alongside `ok`/`status` so pure
 * proxy routes can forward the response directly.
 */
export async function pantheonFetch(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data: unknown }> {
  try {
    const res = await pantheonFetchRaw(path, options);
    const data = await res.json().catch(() => ({ error: "Invalid JSON from Pantheon" }));
    return { ok: res.ok, status: res.status, data };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 503,
      data: { error: `Pantheon service unavailable: ${msg}` },
    };
  }
}
