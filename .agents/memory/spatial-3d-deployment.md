---
name: Spatial Olympus deployment circuit-breaker workaround
description: How to serve the spatial-3d R3F artifact when the Replit artifact workflow system refuses to start it.
---

## The problem

The Replit platform has a proxy-level circuit-breaker on artifact IDs. Once a workflow for a given artifact ID (e.g. `artifacts/spatial-3d`) fails even once, `restart_workflow` permanently returns `DIDNT_OPEN_A_PORT` even though the node/vite process provably opens the assigned port (confirmed via bash curl and logs). This applies regardless of port or server implementation.

**Why:** The platform health-check appears to verify the port AND the proxy path. Once the proxy marks an artifact "failed", it rejects all health-checks for that artifact ID — even if the underlying server is fine. The `configureWorkflow` standalone workflow fallback also fails for the same reason when using `waitForPort` with ports that are proxy-blocked.

## Working solution

Serve the pre-built spatial-3d dist through the **existing working API server** (Express on port 8080):

1. In `artifacts/api-server/src/app.ts`, add `express.static` middleware for both the artifact's preview path AND the build's `BASE_PATH`:
   ```typescript
   const __dirname = path.dirname(fileURLToPath(import.meta.url));
   const workspaceRoot = path.resolve(__dirname, "..", "..", ".."); // dist/ → api-server/ → artifacts/ → workspace/
   const spatialDist = path.join(workspaceRoot, "artifacts", "spatial-3d", "dist", "public");
   app.use("/spatial-olympus", express.static(spatialDist));
   app.use("/spatial-olympus", (_req, res) => res.sendFile(path.join(spatialDist, "index.html")));
   app.use("/spatial-3d", express.static(spatialDist));
   app.use("/spatial-3d", (_req, res) => res.sendFile(path.join(spatialDist, "index.html")));
   ```
2. Keep `artifacts/spatial-3d/.replit-artifact/artifact.toml` `localPort = 5000` (NOT 8080). The old note saying "set localPort=8080 same as api-server" was **wrong** — sharing localPort causes a port race where spatial-3d steals PORT=8080 from the API server on startup. Use `verifyAndReplaceArtifactToml` to change it; never edit artifact.toml directly.
3. Rebuild the API server: `pnpm --filter @workspace/api-server run build`.
4. Restart the API server workflow (not the spatial-3d workflow).

**Why paths matter:** `process.cwd()` in the api-server package is the package dir (`artifacts/api-server/`), not the workspace root. Use `path.resolve(fileURLToPath(import.meta.url), "../../../")` to get the workspace root reliably from the esbuild output.

**Why both paths:** The built dist has `BASE_PATH="/spatial-olympus/"` baked in (from the old vite build). All asset `src` attributes point to `/spatial-olympus/assets/...`. The proxy for the spatial-3d artifact routes both `/spatial-3d/` AND `/spatial-olympus/` to port 8080, so both paths must be served.

## How to apply

If the spatial-3d scene needs a rebuild (new source), rebuild it in the spatial-3d package directory with the correct `BASE_PATH` env var, then copy the dist output to `artifacts/spatial-3d/dist/public/`. The API server will pick it up on next restart (no API server source change needed).
