/** Boot checks and Sentry for the Node.js server runtime. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { getEnv } = await import("@/lib/env");
  getEnv();
  const { initWebSentry } = await import("@/lib/sentry");
  initWebSentry();
}
