export type ChatRole = "system" | "user" | "assistant";

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: ChatMessage[];
}

export interface ChatResult {
  text: string;
  routedVia: string | null;
  statusCode: number;
  durationMs: number;
}

export interface ChatStreamResult {
  deltas: AsyncGenerator<string, void, void>;
  routedVia: string | null;
  statusCode: number;
}

export class GatewayConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GatewayConfigError";
  }
}

export class GatewayError extends Error {
  readonly statusCode: number;
  readonly retryAfterSeconds: number | null;
  constructor(message: string, statusCode: number, retryAfterSeconds: number | null = null) {
    super(message);
    this.name = "GatewayError";
    this.statusCode = statusCode;
    this.retryAfterSeconds = retryAfterSeconds;
  }
  get rateLimited(): boolean {
    return this.statusCode === 429;
  }
}

export interface GatewayClientOptions {
  baseUrl: string | undefined;
  apiKey: string | undefined;
  timeoutMs?: number;
}

export interface GatewayClient {
  listModels(): Promise<string[]>;
  chat(req: ChatRequest): Promise<ChatResult>;
  chatStream(req: ChatRequest): Promise<ChatStreamResult>;
}

const DEFAULT_TIMEOUT_MS = 60_000;
const MAX_ERROR_BODY = 200;

export function createGatewayClient(opts: GatewayClientOptions): GatewayClient {
  if (!opts.baseUrl) throw new GatewayConfigError("LLM_BASE_URL is not set");
  if (!opts.apiKey) throw new GatewayConfigError("LLM_API_KEY is not set");
  const base = opts.baseUrl.replace(/\/+$/, "");
  const key = opts.apiKey;
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  async function request(path: string, init: RequestInit): Promise<Response> {
    let res: Response;
    try {
      res = await fetch(base + path, {
        ...init,
        headers: {
          authorization: `Bearer ${key}`,
          "content-type": "application/json",
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      // Message is fixed on purpose: never echo URLs or headers that could carry the key.
      throw new GatewayError("Gateway unreachable or timed out", 0);
    }
    if (!res.ok) {
      const body = (await res.text().catch(() => "")).slice(0, MAX_ERROR_BODY);
      const ra = Number.parseInt(res.headers.get("retry-after") ?? "", 10);
      throw new GatewayError(
        `Gateway returned ${res.status}${body ? `: ${body}` : ""}`,
        res.status,
        Number.isFinite(ra) ? ra : null
      );
    }
    return res;
  }

  const payload = (req: ChatRequest, stream: boolean): string =>
    JSON.stringify({ model: req.model, messages: req.messages, stream });

  return {
    async listModels() {
      const res = await request("/models", { method: "GET" });
      const json = (await res.json()) as { data?: Array<{ id?: string }> };
      // Gemini lists ids as "models/<name>"; chat wants the bare name.
      return (json.data ?? [])
        .map((m) => m.id?.replace(/^models\//, ""))
        .filter((id): id is string => !!id);
    },

    async chat(req) {
      const started = Date.now();
      const res = await request("/chat/completions", { method: "POST", body: payload(req, false) });
      const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      return {
        text: json.choices?.[0]?.message?.content ?? "",
        routedVia: res.headers.get("x-routed-via"),
        statusCode: res.status,
        durationMs: Date.now() - started,
      };
    },

    async chatStream(req) {
      const res = await request("/chat/completions", { method: "POST", body: payload(req, true) });
      const body = res.body;
      async function* deltas(): AsyncGenerator<string, void, void> {
        if (!body) return;
        const decoder = new TextDecoder();
        let buf = "";
        for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
          buf += decoder.decode(chunk, { stream: true });
          let idx: number;
          while ((idx = buf.indexOf("\n\n")) >= 0) {
            const event = buf.slice(0, idx);
            buf = buf.slice(idx + 2);
            const d = parseEvent(event);
            if (d === null) return;
            if (d) yield d;
          }
        }
      }
      return {
        deltas: deltas(),
        routedVia: res.headers.get("x-routed-via"),
        statusCode: res.status,
      };
    },
  };
}

/** Returns delta text, "" to skip, or null at [DONE]. */
function parseEvent(event: string): string | null {
  let out = "";
  for (const line of event.split("\n")) {
    if (!line.startsWith("data:")) continue;
    const data = line.slice(5).trim();
    if (data === "[DONE]") return null;
    try {
      const j = JSON.parse(data) as { choices?: Array<{ delta?: { content?: string } }> };
      out += j.choices?.[0]?.delta?.content ?? "";
    } catch {
      /* ignore malformed event */
    }
  }
  return out;
}
