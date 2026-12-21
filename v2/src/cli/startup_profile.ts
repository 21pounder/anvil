import { performance } from "node:perf_hooks";

// Opt-in, timing only. Never include credentials, commands or configuration contents.
export function startupMark(stage: string): void {
  if (process.env.ANVIL_STARTUP_PROFILE !== "1") return;
  process.stderr.write(`[startup] ${stage}: ${performance.now().toFixed(1)} ms since process start\n`);
}
