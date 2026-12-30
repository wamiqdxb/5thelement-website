/** Runs once when the server starts, so the first visitor never waits. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { warmUp } = await import("./lib/assistant/classifier");
    const started = Date.now();
    warmUp();
    console.info(`[assistant] ready in ${Date.now() - started} ms`);
  }
}
