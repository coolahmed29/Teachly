/** pg-boss queue plus an in-memory queue used by tests. */
import { PgBoss } from "pg-boss";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/log";

export type JobHandler = (data: unknown) => Promise<void>;

export type MemoryQueue = {
  register: (name: string, handler: JobHandler) => void;
  enqueue: (name: string, data: unknown, opts?: { singletonKey?: string }) => Promise<void>;
  schedule: (name: string, cron: string, data?: unknown) => Promise<void>;
  drain: () => Promise<void>;
};

const handlers = new Map<string, JobHandler>();
let boss: PgBoss | undefined;
let onDeadLetter: (payload: unknown) => void = (payload) => logger.error({ payload }, "dead letter");

export function setDeadLetterLogger(listener: (payload: unknown) => void) {
  onDeadLetter = listener;
}

export function createMemoryQueue(): MemoryQueue {
  const local = new Map<string, JobHandler>();
  const pending: { name: string; data: unknown }[] = [];
  const scheduled: { name: string; cron: string }[] = [];
  return {
    register(name, handler) {
      local.set(name, handler);
    },
    async enqueue(name, data) {
      pending.push({ name, data });
    },
    async schedule(name, cron) {
      scheduled.push({ name, cron });
    },
    async drain() {
      while (pending.length) {
        const job = pending.shift()!;
        const handler = local.get(job.name);
        if (!handler) throw new Error(`No handler for ${job.name}`);
        await handler(job.data);
      }
    },
  };
}

async function ensureQueue(queue: PgBoss, name: string) {
  const dead = `${name}.dead`;
  if (!(await queue.getQueue(dead))) await queue.createQueue(dead);
  if (!(await queue.getQueue(name))) {
    await queue.createQueue(name, {
      deadLetter: dead,
      retryLimit: 3,
      retryDelay: 20,
      retryBackoff: true,
    });
  }
  if (!handlers.has(dead)) {
    handlers.set(dead, async (data) => onDeadLetter(data));
    await queue.work(dead, async (jobs) => {
      for (const job of jobs) onDeadLetter(job.data);
    });
  }
}

export async function getQueue() {
  if (boss) return boss;
  const queue = new PgBoss(getEnv().DATABASE_URL);
  queue.on("error", (error) => {
    logger.error({ err: error }, "pg-boss error");
    onDeadLetter(error);
  });
  await queue.start();
  boss = queue;
  return queue;
}

export async function enqueue(name: string, data: object, opts?: { singletonKey?: string }) {
  const queue = await getQueue();
  await ensureQueue(queue, name);
  await queue.send(name, data, {
    retryLimit: 3,
    retryDelay: 20,
    retryBackoff: true,
    singletonKey: opts?.singletonKey,
    deadLetter: `${name}.dead`,
  });
}

export async function schedule(name: string, cron: string, data?: object) {
  const queue = await getQueue();
  await ensureQueue(queue, name);
  await queue.schedule(name, cron, data ?? {});
}

export async function registerHandler(name: string, handler: JobHandler) {
  handlers.set(name, handler);
  const queue = await getQueue();
  await ensureQueue(queue, name);
  await queue.work(name, async (jobs) => {
    for (const job of jobs) await handler(job.data);
  });
}

export async function stopQueue() {
  if (!boss) return;
  await boss.stop();
  boss = undefined;
}
