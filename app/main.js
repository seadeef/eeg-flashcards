import { buildSchedule } from "./scheduler.js";
import { runTrial } from "./loop.js";
import {
  renderStartup, renderBreak, renderHalfway, renderEnd,
  renderBlank, renderFixation, renderCue, renderStudy, renderJol, renderGrade,
} from "./render.js";
import {
  waitForKey, waitForKeys,
  startBreakListener, stopBreakListener, isBreakRequested, clearBreakRequested,
} from "./input.js";
import { initOutput, recordTrial, recordBreak, finalizeOutput } from "./data.js";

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

  const totalSlots = schedule.length;
  let halfwayShown = false;

  for (const slot of schedule) {
    if (isBreakRequested()) {
      clearBreakRequested();
      const breakStart = performance.now();
      renderBreak();
      await waitForKey(" ");
      recordBreak(slot.slotIndex, Math.round(performance.now() - breakStart));
    }

    if (slot.slotIndex >= totalSlots / 2 && !halfwayShown) {
      halfwayShown = true;
      renderHalfway();
      const key = await waitForKeys([" ", "b", "B"]);
      if (key === "b" || key === "B" || isBreakRequested()) {
        clearBreakRequested();
        const breakStart = performance.now();
        renderBreak();
        await waitForKey(" ");
        recordBreak(slot.slotIndex, Math.round(performance.now() - breakStart));
      }
    }

    const card = flashcards[slot.pairIndex];
    const response = await runTrial(cfg, slot, card, participantId);
    recordTrial(slot, response);
  }

  stopBreakListener();
  finalizeOutput();
  renderEnd();
}

main();
