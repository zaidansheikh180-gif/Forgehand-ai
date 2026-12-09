import { test } from "node:test";
import assert from "node:assert/strict";
import {
  appendMemoryEntry,
  createProject,
  createStep,
  createTask,
  DEFAULT_CONTEXT_LIMIT,
  getTaskContext,
  type MemoryKind,
} from "../server/db/store.js";
import { createTempDb, type TempDb } from "./helpers.js";

function setupTask(temp: TempDb): { projectId: number; taskId: number } {
  const projectId = createProject(temp.db, {
    name: "demo",
    folderPath: "/tmp/demo",
  });
  const taskId = createTask(temp.db, {
    projectId,
    prompt: "build a todo app",
  });
  return { projectId, taskId };
}

test("memory entries insert and read back in order", () => {
  const temp = createTempDb();
  try {
    const { taskId } = setupTask(temp);
    const firstId = appendMemoryEntry(temp.db, {
      taskId,
      kind: "decision",
      body: "use express",
    });
    const secondId = appendMemoryEntry(temp.db, {
      taskId,
      workerId: "worker-1",
      kind: "result",
      body: "wrote server.ts",
    });
    const context = getTaskContext(temp.db, taskId);
    assert.equal(context.length, 2);
    assert.equal(context[0].id, firstId);
    assert.equal(context[1].id, secondId);
    assert.equal(context[0].kind, "decision");
    assert.equal(context[1].kind, "result");
    assert.equal(context[1].body, "wrote server.ts");
    assert.equal(context[1].workerId, "worker-1");
  } finally {
    temp.cleanup();
  }
});

test("getTaskContext returns only the requested task's entries", () => {
  const temp = createTempDb();
  try {
    const { projectId, taskId } = setupTask(temp);
    const otherTaskId = createTask(temp.db, {
      projectId,
      prompt: "other task",
    });
    appendMemoryEntry(temp.db, { taskId, kind: "decision", body: "mine" });
    appendMemoryEntry(temp.db, {
      taskId: otherTaskId,
      kind: "decision",
      body: "theirs",
    });
    const context = getTaskContext(temp.db, taskId);
    assert.equal(context.length, 1);
    assert.equal(context[0].body, "mine");
  } finally {
    temp.cleanup();
  }
});

test("getTaskContext returns only the latest entries within the limit", () => {
  const temp = createTempDb();
  try {
    const { taskId } = setupTask(temp);
    const total = DEFAULT_CONTEXT_LIMIT + 5;
    for (let i = 0; i < total; i += 1) {
      appendMemoryEntry(temp.db, {
        taskId,
        kind: "note",
        body: `entry-${i}`,
      });
    }
    const context = getTaskContext(temp.db, taskId);
    assert.equal(context.length, DEFAULT_CONTEXT_LIMIT);
    assert.equal(context[0].body, "entry-5");
    assert.equal(context[context.length - 1].body, `entry-${total - 1}`);
  } finally {
    temp.cleanup();
  }
});

test("getTaskContext with an explicit limit returns the latest entries", () => {
  const temp = createTempDb();
  try {
    const { taskId } = setupTask(temp);
    for (let i = 0; i < 5; i += 1) {
      appendMemoryEntry(temp.db, {
        taskId,
        kind: "note",
        body: `entry-${i}`,
      });
    }
    const context = getTaskContext(temp.db, taskId, 2);
    assert.deepEqual(
      context.map((entry) => entry.body),
      ["entry-3", "entry-4"]
    );
  } finally {
    temp.cleanup();
  }
});

test("memory entries require an existing task", () => {
  const temp = createTempDb();
  try {
    assert.throws(() =>
      appendMemoryEntry(temp.db, {
        taskId: 9999,
        kind: "note",
        body: "orphan",
      })
    );
  } finally {
    temp.cleanup();
  }
});

test("tasks require an existing project", () => {
  const temp = createTempDb();
  try {
    assert.throws(() =>
      createTask(temp.db, { projectId: 9999, prompt: "orphan" })
    );
  } finally {
    temp.cleanup();
  }
});

test("steps require an existing task", () => {
  const temp = createTempDb();
  try {
    assert.throws(() =>
      createStep(temp.db, { taskId: 9999, description: "orphan" })
    );
  } finally {
    temp.cleanup();
  }
});

test("memory entries reject unknown kinds", () => {
  const temp = createTempDb();
  try {
    const { taskId } = setupTask(temp);
    const badKind = "chat" as unknown as MemoryKind;
    assert.throws(() =>
      appendMemoryEntry(temp.db, { taskId, kind: badKind, body: "x" })
    );
  } finally {
    temp.cleanup();
  }
});

test("steps insert with defaults", () => {
  const temp = createTempDb();
  try {
    const { taskId } = setupTask(temp);
    const stepId = createStep(temp.db, {
      taskId,
      description: "plan the work",
    });
    const row = temp.db
      .prepare("SELECT worker_id, description, status, commit_sha FROM steps WHERE id = ?")
      .get(stepId) as {
      worker_id: string | null;
      description: string;
      status: string;
      commit_sha: string | null;
    };
    assert.equal(row.description, "plan the work");
    assert.equal(row.status, "pending");
    assert.equal(row.worker_id, null);
    assert.equal(row.commit_sha, null);
  } finally {
    temp.cleanup();
  }
});
