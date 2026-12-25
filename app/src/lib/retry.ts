/** Without a network nothing tells the app that it is back: failed work is tried again this often. */
export const RETRY_MS = 10_000;

/** Runs `work` until it succeeds once. Returns a stop function. */
export function retryUntilDone(
  work: () => Promise<void>,
  onError: (e: Error) => void = () => {},
  waitMs = RETRY_MS,
): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  async function run() {
    try {
      await work();
    } catch (e) {
      if (stopped) return;
      onError(e as Error);
      timer = setTimeout(run, waitMs);
    }
  }
  run();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
