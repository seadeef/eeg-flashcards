import { buildSchedule } from "./scheduler.js";
import { runTrial } from "./loop.js";
import {
  renderStartup, renderModeTransition, renderBreak, renderEnd, showModeStrip,
  renderBlank, renderFixation, renderCue, renderStudy, renderJol, renderGrade,
} from "./render.js";
import {
  waitForKey,
  startBreakListener, stopBreakListener, isBreakRequested, clearBreakRequested,
} from "./input.js";
import { initOutput, recordTrial, recordBreak, finalizeOutput } from "./data.js";
import { emitMarker } from "./markers.js";

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function warmUp() {
  const dummyCard = { swahili: "WARMUP", english: "WARMUP" };
  const el = document.getElementById("screen");

  for (const fn of [
    () => renderBlank(),
    () => renderFixation(),
    () => renderCue(dummyCard),
    () => renderStudy(dummyCard),
    () => renderJol(),
    () => renderGrade(),
  ]) {
    el.style.visibility = "hidden";
    fn();
    void el.offsetHeight;
    await new Promise((r) => requestAnimationFrame(r));
  }

  el.style.visibility = "";
  renderBlank();
}

async function runBreak(slotIndex, participantId) {
  const context = { participantId, slotIndex };
  const breakStart = performance.now();

  emitMarker("break_start", context, {
    timestamp_perf_ms: breakStart,
  });

  renderBreak();
  await waitForKey(" ");

  const breakEnd = performance.now();
  const durationMs = Math.round(breakEnd - breakStart);

  emitMarker("break_end", context, {
    timestamp_perf_ms: breakEnd,
    duration_ms: durationMs,
  });

  recordBreak(slotIndex, durationMs);
}

async function transitionToMode(mode) {
  renderModeTransition(mode);
  await delay(1300);
  showModeStrip(mode);
}

async function main() {
  const cfg = await fetch("../config.json").then((r) => r.json());
  const flashcards = await fetch("../flashcards.json").then((r) => r.json());

  if (cfg.n_trials > flashcards.length) {
    throw new Error(
      `n_trials (${cfg.n_trials}) exceeds flashcard count (${flashcards.length})`
    );
  }

  for (const key of [
    "encoding_cue_duration_ms", "retrieval_cue_duration_ms", "study_duration_ms",
    "reveal_duration_ms", "fixation_duration_ms", "iti_ms", "pre_jol_delay_ms",
  ]) {
    if (typeof cfg[key] !== "number" || cfg[key] <= 0) {
      throw new Error(`config.${key} must be a positive number`);
    }
  }

  const participantId = String(Math.floor(100000 + Math.random() * 900000));
  const schedule = buildSchedule(cfg.n_trials, cfg.retrieval_lag);
  initOutput(participantId, cfg.n_trials);

  renderStartup(participantId);
  await waitForKey(" ");

  await warmUp();
  startBreakListener();
  emitMarker("session_start", { participantId }, {
    timestamp_perf_ms: performance.now(),
    n_trials: cfg.n_trials,
    retrieval_lag: cfg.retrieval_lag,
  });

  let currentMode = null;

  for (const slot of schedule) {
    if (isBreakRequested()) {
      clearBreakRequested();
      await runBreak(slot.slotIndex, participantId);
      currentMode = null;
    }

    if (slot.type !== currentMode) {
      await transitionToMode(slot.type);
      currentMode = slot.type;
    }

    const card = flashcards[slot.pairIndex];
    const response = await runTrial(cfg, slot, card, participantId);
    recordTrial(slot, response);
  }

  stopBreakListener();
  emitMarker("session_end", { participantId }, {
    timestamp_perf_ms: performance.now(),
    n_trials: cfg.n_trials,
    retrieval_lag: cfg.retrieval_lag,
  });
  finalizeOutput();
  renderEnd();
}

main();
