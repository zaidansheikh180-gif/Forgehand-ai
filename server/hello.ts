import { loadConfig } from "./config.js";

const config = loadConfig();
console.log(`Forgehand core OK (Node ${process.version}, maxWorkers=${config.maxWorkers})`);
