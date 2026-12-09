import { loadConfig } from "./config.js";
import { openDatabase } from "./db/connection.js";
import { runMigrations } from "./db/migrate.js";
import { createApp } from "./app.js";

const config = loadConfig();
const db = openDatabase(config.dbPath);
const applied = runMigrations(db);
const app = createApp(db, config);
const server = app.listen(config.port, config.host, () => {
  const address = server.address();
  if (address !== null && typeof address !== "string") {
    console.log(`Forgehand server listening on ${address.address}:${address.port}`);
    if (address.address !== "127.0.0.1" && address.address !== "::1") {
      console.warn(`Warning: server is bound to ${address.address}, not loopback.`);
    }
  } else {
    console.log(`Forgehand server listening on ${config.host}:${config.port}`);
  }
  console.log(`Database ready at ${config.dbPath} (${applied.length} migration(s) applied)`);
});
