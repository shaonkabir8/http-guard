import express from "express";
import { cors } from "@shaonkabir8/http-guard";

const app = express();

// Only the listed frontend may read responses, with cookies allowed.
app.use(
  cors({
    origin: ["https://app.example.com", "https://admin.example.com"],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: ["X-Total-Count"],
    maxAge: 600,
  }),
);

app.get("/items", (_req, res) => {
  res.setHeader("X-Total-Count", "2");
  res.json([{ id: 1 }, { id: 2 }]);
});

app.listen(3000);
