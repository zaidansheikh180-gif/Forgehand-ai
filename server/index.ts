import express from "express";
import { loadConfig } from "./config.js";

const config = loadConfig();
const app = express();

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "forgehand", maxWorkers: config.maxWorkers });
});

app.listen(config.port, () => {
  console.log(`Forgehand server listening on http://localhost:${config.port}`);
});
