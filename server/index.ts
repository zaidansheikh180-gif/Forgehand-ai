import { loadConfig } from "./config.js";
import { openDatabase } from "./db/connection.js";
import { runMigrations } from "./db/migrate.js";
import { createApp } from "./app.js";

const config = loadConfig();
if ((config.publicOrigins.length > 0 || config.trustProxy) && !config.authPassword) {
  console.error("Refusing to start: PUBLIC_ORIGIN or TRUST_PROXY is set but AUTH_PASSWORD is not. The server would be reachable without a login.");
  process.exit(1);
}
const loopback = ["127.0.0.1", "localhost", "::1"].includes(config.host);
if (!loopback && !config.authPassword) {
  console.error("Refusing to listen on a non-loopback address without AUTH_PASSWORD.");
  process.exit(1);
}
if (config.authPassword && config.authPassword.length < 12) {
  console.error("AUTH_PASSWORD must be at least 12 characters.");
  process.exit(1);
}
if (config.authPassword && (config.sessionSecret ?? "").length < 32) {
  console.error("SESSION_SECRET must be at least 32 characters when AUTH_PASSWORD is set.");
  process.exit(1);
}
if (!loopback && config.publicOrigins.length === 0) {
  console.warn("PUBLIC_ORIGIN is not set: only loopback addresses will be accepted. Set it to the address you will open, e.g. http://100.64.0.5:3100.");
}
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
