/**
 * Accumulates trial data and persists to output.json via Electron IPC.
 */

let output = null;

export function initOutput(seed) {
  output = { seed, trials: [] };
}

export function recordTrial(pairIndex, difficulty, set) {
  output.trials.push({ set, pair_index: pairIndex, difficulty });
  window.saveOutput(JSON.stringify(output, null, 2));
}
