import { devices } from "./devices";
import { switches } from "./switches";
import { events } from "./events";
import { deletion } from "./deletion";
import { recall } from "./recall";
import { exportsApi } from "./exports";
import { erase } from "./erase";
import express from "express";
import { db } from "./db";
import { sessions, type Options } from "./auth";
import { errors, reject } from "./core";
export function createApp(options: Options = { now: () => new Date() }) {
  const app = express();
  app.disable("x-powered-by");
  app.use(
    "/api",
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      const acceptsPage =
        req.method === "GET" && ["/events", "/devices", "/memories"].includes(req.path);
      if (Object.keys(req.query).some((k) => !acceptsPage || k !== "page"))
        reject(400, "query", "Unsupported query field.");
      next();
    },
    express.json({ limit: "1mb" }),
  );
  app.get("/api/health", async (_req, res) => {
    try {
      await db.$queryRaw`SELECT 1 FROM "User" LIMIT 1`;
      res.json({ ready: true });
    } catch {
      res.status(503).json({ ready: false });
    }
  });
  app.use(express.static("apps/web/dist"));
  sessions(app, options);
  devices(app, options);
  switches(app, options);
  events(app, options);
  deletion(app, options);
  recall(app, options);
  exportsApi(app, options);
  erase(app, options);
  app.use("/api", (_req, res) => {
    res.status(404).json({ code: "missing", message: "Resource unavailable." });
  });
  app.use(errors);
  return app;
}
