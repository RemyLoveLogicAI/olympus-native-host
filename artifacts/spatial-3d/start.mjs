import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 22760;
const DIST = path.join(__dirname, "dist", "public");

const MIME = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".json": "application/json",
  ".txt": "text/plain",
};

function stripPrefix(url) {
  for (const prefix of ["/spatial-3d/", "/spatial-olympus/"]) {
    if (url === prefix.slice(0, -1) || url.startsWith(prefix)) {
      return "/" + url.slice(prefix.length);
    }
  }
  return url;
}

const server = http.createServer((req, res) => {
  const raw = req.url.split("?")[0];
  const stripped = stripPrefix(raw);
  let filePath = path.join(DIST, stripped === "/" ? "index.html" : stripped);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST, "index.html");
  }

  const ext = path.extname(filePath);
  const mime = MIME[ext] || "application/octet-stream";

  try {
    const data = fs.readFileSync(filePath);
    res.writeHead(200, { "Content-Type": mime });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Spatial Olympus static server listening on :${PORT}`);
});
