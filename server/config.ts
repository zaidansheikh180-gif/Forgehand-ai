export interface ForgehandConfig {
  llmBaseUrl: string | undefined;
  llmApiKey: string | undefined;
  workspaceDir: string | undefined;
  githubToken: string | undefined;
  maxWorkers: number;
  dbPath: string;
  port: number;
  host: string;
  authPassword: string | undefined;
  sessionSecret: string | undefined;
  publicOrigins: string[];
  trustProxy: boolean;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ForgehandConfig {
  return {
    llmBaseUrl: env.LLM_BASE_URL || undefined,
    llmApiKey: env.LLM_API_KEY || undefined,
    workspaceDir: env.WORKSPACE_DIR || undefined,
    githubToken: env.GITHUB_TOKEN || undefined,
    maxWorkers: Number.parseInt(env.MAX_WORKERS || "3", 10),
    dbPath: env.DB_PATH || "data/forgehand.db",
    port: Number.parseInt(env.PORT || "3100", 10),
    host: env.HOST || "127.0.0.1",
    authPassword: env.AUTH_PASSWORD || undefined,
    sessionSecret: env.SESSION_SECRET || undefined,
    publicOrigins: parseOrigins(env),
    trustProxy: env.TRUST_PROXY === "1" || Boolean(env.RENDER_EXTERNAL_HOSTNAME),
  };
}

/** PUBLIC_ORIGIN: comma-separated full origins, e.g. http://100.64.0.5:3100. Falls back to https://PUBLIC_HOST. */
function parseOrigins(env: NodeJS.ProcessEnv): string[] {
  const raw = env.PUBLIC_ORIGIN
    ? env.PUBLIC_ORIGIN.split(",")
    : env.PUBLIC_HOST || env.RENDER_EXTERNAL_HOSTNAME
      ? [`https://${env.PUBLIC_HOST || env.RENDER_EXTERNAL_HOSTNAME}`]
      : [];
  return raw
    .map((o) => o.trim())
    .filter(Boolean)
    .map((o) => {
      const u = new URL(o);
      if (u.protocol !== "http:" && u.protocol !== "https:") {
        throw new Error(`PUBLIC_ORIGIN must start with http:// or https://: ${o}`);
      }
      return u.origin;
    });
}
