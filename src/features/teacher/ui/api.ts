/** Browser calls to the teacher and admin APIs. */

export async function api<T>(path: string, init?: { method?: string; json?: unknown }): Promise<T> {
  const method = init?.method ?? "GET";
  const headers = new Headers();
  let body: string | undefined;
  if (init?.json !== undefined) {
    headers.set("content-type", "application/json");
    body = JSON.stringify(init.json);
    if (method === "POST" || method === "PATCH") headers.set("idempotency-key", crypto.randomUUID());
  }
  const response = await fetch(path, { method, headers, body, credentials: "same-origin" });
  const payload = (await response.json()) as { ok: boolean; data?: T; error?: { message?: string } };
  if (!payload.ok) throw new Error(payload.error?.message || "Something went wrong. Try again.");
  return payload.data as T;
}
