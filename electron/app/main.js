import { buildSchedule } from "./scheduler.js";
import { runTrial } from "./loop.js";
import {
  renderStartup, renderTrainingComplete, renderBreak, renderEnd, showModeStrip,
  renderBlank, renderFixation, renderCue, renderStudy, renderJol, renderGrade,
} from "./render.js";
import {
  waitForKey, waitForKeys, waitForAnyKey,
  startBreakListener, stopBreakListener, isBreakRequested, clearBreakRequested,
} from "./input.js";
import { initOutput, recordTrial, recordBreak, finalizeOutput } from "./data.js";
import { emitMarker } from "./markers.js";

const TRAINING_TRIALS = 6;
const TRAINING_LAG = 3;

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

async function runSession(cfg, schedule, flashcards, participantId, options = {}) {
  const {
    emitMarkers = true,
    persistOutput = true,
    allowBreaks = true,
  } = options;

  if (persistOutput) {
    initOutput(participantId, cfg.n_trials);
  }

  await warmUp();

  if (allowBreaks) {
    startBreakListener();
  }

  if (emitMarkers) {
    emitMarker("session_start", { participantId }, {
      timestamp_perf_ms: performance.now(),
      n_trials: cfg.n_trials,
      retrieval_lag: cfg.retrieval_lag,
    });
  }

  let currentMode = null;

  for (const slot of schedule) {
    if (allowBreaks && isBreakRequested()) {
      clearBreakRequested();
      await runBreak(slot.slotIndex, participantId);
      currentMode = null;
    }

    if (slot.type !== currentMode) {
      showModeStrip(slot.type);
      currentMode = slot.type;
    }

    const card = flashcards[slot.pairIndex];
    const response = await runTrial(cfg, slot, card, participantId, {
      emitMarkers,
    });

    if (persistOutput) {
      recordTrial(slot, response);
    }
  }

  if (allowBreaks) {
    stopBreakListener();
  }

  if (emitMarkers) {
    emitMarker("session_end", { participantId }, {
      timestamp_perf_ms: performance.now(),
      n_trials: cfg.n_trials,
      retrieval_lag: cfg.retrieval_lag,
    });
  }

  if (persistOutput) {
    finalizeOutput();
  }
}

async function runTraining(cfg, flashcards, participantId) {
  if (flashcards.length < TRAINING_TRIALS) {
    throw new Error(
      `training requires at least ${TRAINING_TRIALS} flashcards (found ${flashcards.length})`
    );
  }

  const trainingCfg = {
    ...cfg,
    n_trials: TRAINING_TRIALS,
    retrieval_lag: TRAINING_LAG,
  };
  const trainingCards = flashcards.slice(0, TRAINING_TRIALS);
  const schedule = buildSchedule(trainingCfg.n_trials, trainingCfg.retrieval_lag);

  await runSession(trainingCfg, schedule, trainingCards, participantId, {
    emitMarkers: false,
    persistOutput: false,
    allowBreaks: false,
  });

  renderTrainingComplete();
  await waitForAnyKey();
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

  while (true) {
    const participantId = String(Math.floor(100000 + Math.random() * 900000));
    const schedule = buildSchedule(cfg.n_trials, cfg.retrieval_lag);

    while (true) {
      renderStartup(participantId);
      const key = await waitForKeys([" ", "t", "T"]);
      if (key === "t" || key === "T") {
        await runTraining(cfg, flashcards, participantId);
        continue;
      }
      break;
    }

    await runSession(cfg, schedule, flashcards, participantId);
    renderEnd();
    await waitForKeys(["r", "R"]);
  }
}

main();
