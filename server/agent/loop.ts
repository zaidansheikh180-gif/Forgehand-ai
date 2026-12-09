import type { SqliteDatabase } from "../db/connection.js";
import {
  appendMemoryEntry,
  createProject,
  createStep,
  createTask,
  recordModelCall,
  setStepStatus,
  setTaskStatus,
} from "../db/store.js";
import { GatewayError, type ChatMessage, type GatewayClient } from "../gateway/client.js";
import { buildTaskMessages } from "../gateway/prompt.js";
import { ensureProjectDir, writeProjectFile } from "./workspace.js";

export const MAX_STEPS = 8;
export const MAX_FILES_PER_STEP = 10;

export interface PlanStep {
  description: string;
  files: string[];
}

export interface AgentDeps {
  db: SqliteDatabase;
  gateway: GatewayClient;
  model: string;
  workspaceDir: string;
}

export interface AgentRunInput {
  projectName: string;
  prompt: string;
}

export interface AgentRunResult {
  taskId: number;
  status: "done" | "failed" | "rate_limited";
  error?: string;
  filesWritten: string[];
}

export function createAgentTask(deps: AgentDeps, input: AgentRunInput): { taskId: number; projectDir: string } {
  const projectDir = ensureProjectDir(deps.workspaceDir, input.projectName);
  const projectId = createProject(deps.db, { name: input.projectName, folderPath: projectDir });
  const taskId = createTask(deps.db, { projectId, prompt: input.prompt, status: "planning" });
  return { taskId, projectDir };
}

/** Pulls the first JSON object out of a model reply (plain, or inside a code fence). */
export function extractJson(text: string): unknown {
  const fence = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const candidates = [fence?.[1], text];
  for (const c of candidates) {
    if (!c) continue;
    const start = c.indexOf("{");
    const end = c.lastIndexOf("}");
    if (start < 0 || end <= start) continue;
    try {
      return JSON.parse(c.slice(start, end + 1));
    } catch {
      /* try next */
    }
  }
  throw new Error("model reply had no valid JSON");
}

export function parsePlan(text: string): PlanStep[] {
  const json = extractJson(text) as { steps?: unknown };
  if (!Array.isArray(json.steps) || json.steps.length === 0) throw new Error("plan has no steps");
  const steps: PlanStep[] = [];
  for (const s of json.steps.slice(0, MAX_STEPS)) {
    const o = s as { description?: unknown; files?: unknown };
    if (typeof o.description !== "string" || !o.description.trim()) throw new Error("step missing description");
    const files = Array.isArray(o.files)
      ? o.files.filter((f): f is string => typeof f === "string").slice(0, MAX_FILES_PER_STEP)
      : [];
    if (files.length === 0) throw new Error("step lists no files");
    steps.push({ description: o.description.trim(), files });
  }
  return steps;
}

export function parseFiles(text: string): Array<{ path: string; content: string }> {
  const json = extractJson(text) as { files?: unknown };
  if (!Array.isArray(json.files)) throw new Error("reply has no files");
  const out: Array<{ path: string; content: string }> = [];
  for (const f of json.files.slice(0, MAX_FILES_PER_STEP)) {
    const o = f as { path?: unknown; content?: unknown };
    if (typeof o.path !== "string" || typeof o.content !== "string") throw new Error("bad file entry");
    out.push({ path: o.path, content: o.content });
  }
  return out;
}

const PLAN_INSTRUCTION =
  'Plan the task as at most 8 small steps. Reply with ONLY JSON: {"steps":[{"description":"...","files":["relative/path.ext"]}]}. ' +
  "Use relative file paths only. No shell commands, no deletes.";

const WRITE_INSTRUCTION = (step: PlanStep): string =>
  `Write the files for this step: ${step.description}\nFiles: ${step.files.join(", ")}\n` +
  'Reply with ONLY JSON: {"files":[{"path":"relative/path.ext","content":"full file text"}]}. ' +
  "Only the listed files, relative paths only.";

/**
 * Plan-then-write loop. One model call for the plan, one per step for the files.
 * Files are written only inside the project folder under WORKSPACE_DIR.
 * Every model call is logged as metadata (no prompt, reply or key).
 */
export async function runAgentTask(
  deps: AgentDeps,
  taskId: number,
  projectDir: string
): Promise<AgentRunResult> {
  const { db, gateway, model } = deps;
  const written: string[] = [];
  const task = db.prepare("SELECT prompt FROM tasks WHERE id = ?").get(taskId) as { prompt: string };

  // The plan call happens before any step row exists, so it is attached to a "plan" step.
  const planStepId = createStep(db, { taskId, description: "Plan the task", status: "running" });

  async function ask(stepId: number, messages: ChatMessage[]): Promise<string> {
    try {
      const res = await gateway.chat({ model, messages });
      recordModelCall(db, {
        stepId,
        routedVia: res.routedVia,
        statusCode: res.statusCode,
        durationMs: res.durationMs,
      });
      return res.text;
    } catch (err) {
      if (err instanceof GatewayError) {
        recordModelCall(db, { stepId, routedVia: null, statusCode: err.statusCode, durationMs: 0 });
      }
      throw err;
    }
  }

  function fail(stepId: number, err: unknown): AgentRunResult {
    const rateLimited = err instanceof GatewayError && err.rateLimited;
    const message = err instanceof Error ? err.message : "unknown error";
    setStepStatus(db, stepId, "failed");
    setTaskStatus(db, taskId, rateLimited ? "rate_limited" : "failed");
    appendMemoryEntry(db, { taskId, kind: "note", body: `Stopped: ${message}` });
    return {
      taskId,
      status: rateLimited ? "rate_limited" : "failed",
      error: message,
      filesWritten: written,
    };
  }

  let plan: PlanStep[];
  try {
    let text = await ask(planStepId, buildTaskMessages(db, taskId, `${task.prompt}\n\n${PLAN_INSTRUCTION}`));
    try {
      plan = parsePlan(text);
    } catch {
      // One repair attempt: free models often wrap or break the JSON.
      text = await ask(
        planStepId,
        buildTaskMessages(db, taskId, `${task.prompt}\n\n${PLAN_INSTRUCTION}\nYour last reply was not valid JSON. Reply with the JSON only.`)
      );
      plan = parsePlan(text);
    }
  } catch (err) {
    return fail(planStepId, err);
  }
  setStepStatus(db, planStepId, "done");
  appendMemoryEntry(db, {
    taskId,
    kind: "decision",
    body: `Plan: ${plan.map((s, i) => `${i + 1}. ${s.description}`).join(" ")}`.slice(0, 2000),
  });
  setTaskStatus(db, taskId, "running");

  for (const step of plan) {
    const stepId = createStep(db, { taskId, description: step.description, status: "running" });
    try {
      const text = await ask(stepId, buildTaskMessages(db, taskId, WRITE_INSTRUCTION(step)));
      const allowed = new Set(step.files);
      const files = parseFiles(text);
      if (files.some((f) => !allowed.has(f.path))) throw new Error("model wrote a file that is not in the plan");
      const names: string[] = [];
      for (const f of files) names.push(writeProjectFile(projectDir, f.path, f.content));
      written.push(...names);
      setStepStatus(db, stepId, "done");
      appendMemoryEntry(db, { taskId, kind: "result", body: `${step.description}: wrote ${names.join(", ")}` });
    } catch (err) {
      return fail(stepId, err);
    }
  }
  setTaskStatus(db, taskId, "done");
  return { taskId, status: "done", filesWritten: written };
}
