import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import path from "path";
import { fileURLToPath } from "url";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(__dirname, "..", "..", "..");
const spatialDist = path.join(
  workspaceRoot,
  "artifacts",
  "spatial-3d",
  "dist",
  "public",
);

app.use("/spatial-olympus", express.static(spatialDist));
app.use("/spatial-olympus", (_req, res) => {
  res.sendFile(path.join(spatialDist, "index.html"));
});

app.use("/spatial-3d", express.static(spatialDist));
app.use("/spatial-3d", (_req, res) => {
  res.sendFile(path.join(spatialDist, "index.html"));
});

app.use("/api", router);

export default app;
