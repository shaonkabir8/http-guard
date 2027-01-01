import express from "express";
import { rateLimit } from "@shaonkabir8/http-guard";

const app = express();

// Trust exactly one reverse proxy hop so req.ip reflects the real client.
app.set("trust proxy", 1);

app.use(
  "/api",
  rateLimit({
    windowMs: 60_000,
    limit: 60,
    legacyHeaders: true,
    message: "Slow down: too many API requests.",
    statusCode: 429,
    // Health checks from the load balancer are not counted.
    skip: (req) => req.path === "/health",
    // Key by API token when present, otherwise by client address.
    keyGenerator: (req) => {
      const token = req.headers.authorization;
      return typeof token === "string" && token.length > 0 ? `token:${token}` : `ip:${req.ip ?? "unknown"}`;
    },
  }),
);

app.get("/api/data", (_req, res) => {
  res.json({ ok: true });
});

app.listen(3000);
