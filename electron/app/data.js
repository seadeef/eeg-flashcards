/**
 * Accumulates trial data and persists to outputs/<participant_id>.json via Electron IPC.
 */

let output = null;

export function initOutput(participantId, nTrials) {
  output = {
    participant_id: participantId,
    wordlist_version: "v1",
    n_trials: nTrials,
    session_start_iso: new Date().toISOString(),
    session_end_iso: null,
    trials: [],
    breaks: [],
  };
}

export function recordTrial(slot, response) {
  const entry = {
    slot_index: slot.slotIndex,
    trial_type: slot.type,
    pair_index: slot.pairIndex,
    timestamp: new Date().toISOString(),
  };
  if (slot.type === "encode") entry.jol = response;
  else entry.grade = response;

  output.trials.push(entry);
  save();
}

export function recordBreak(afterSlot, durationMs) {
  output.breaks.push({ after_slot: afterSlot, duration_ms: durationMs, timestamp: new Date().toISOString() });
  save();
}

export function finalizeOutput() {
  output.session_end_iso = new Date().toISOString();
  save();
}

function save() {
  window.saveOutput(JSON.stringify(output, null, 2));
}
