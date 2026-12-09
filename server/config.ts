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
  publicHost: string | undefined;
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
    publicHost: env.PUBLIC_HOST || env.RENDER_EXTERNAL_HOSTNAME || undefined,
  };
}
