import express from "express";
import { headers } from "@shaonkabir8/http-guard";

const app = express();

app.use(
  headers({
    contentSecurityPolicy: {
      directives: {
        scriptSrc: ["'self'", "https://cdn.example.com"],
        imgSrc: ["'self'", "data:", "https://images.example.com"],
        connectSrc: ["'self'", "https://api.example.com"],
      },
    },
    strictTransportSecurity: { maxAge: 31_536_000, includeSubDomains: true },
    xFrameOptions: "DENY",
    referrerPolicy: "no-referrer",
    crossOriginOpenerPolicy: "same-origin",
  }),
);

app.get("/", (_req, res) => {
  res.send("<h1>secured</h1>");
});

app.listen(3000);
