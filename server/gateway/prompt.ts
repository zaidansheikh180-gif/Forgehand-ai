import type { SqliteDatabase } from "../db/connection.js";
import { getTaskContext } from "../db/store.js";
import type { ChatMessage } from "./client.js";

const SYSTEM =
  "You are Forgehand, a careful coding agent. Use only the task context provided. Be concise.";

/**
 * Minimal-context rule: the only data sent to a provider is the system line,
 * this task's own memory (getTaskContext, task-scoped and capped), and the instruction.
 */
export function buildTaskMessages(
  db: SqliteDatabase,
  taskId: number,
  instruction: string
): ChatMessage[] {
  const entries = getTaskContext(db, taskId);
  const messages: ChatMessage[] = [{ role: "system", content: SYSTEM }];
  if (entries.length > 0) {
    const lines = entries.map((e) => `- [${e.kind}] ${e.body}`).join("\n");
    messages.push({ role: "system", content: `Task memory:\n${lines}` });
  }
  messages.push({ role: "user", content: instruction });
  return messages;
}
