import express from "express";
import { secure } from "@shaonkabir8/http-guard";

const app = express();

// Safe defaults: security headers and 100 requests per minute per client.
app.use(secure());

app.get("/", (_req, res) => {
  res.send("hello");
});

app.listen(3000, () => {
  console.log("listening on http://localhost:3000");
});
