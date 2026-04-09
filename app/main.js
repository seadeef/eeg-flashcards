import { generateSeed, workingSet } from "../lib/seed-shuffle.js";
import { runTrial } from "./loop.js";
import {
  renderStartup, renderBreak, renderEnd,
  renderBlank, renderFixation, renderCue, renderStudy, renderJol,
} from "./render.js";
import { waitForKey } from "./input.js";
import { initOutput, recordTrial } from "./data.js";

async function warmUp() {
  const dummyCard = { swahili: "WARMUP", english: "WARMUP" };
  const el = document.getElementById("screen");

  for (const fn of [
    () => renderBlank(),
    () => renderFixation(),
    () => renderCue(dummyCard),
    () => renderStudy(dummyCard),
    () => renderJol(),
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

  const seed = generateSeed();
  const totalTrials = cfg.n_sets * cfg.set_size;
  const indices = workingSet(flashcards.length, seed, totalTrials);
  initOutput(seed);

  // Startup
  renderStartup(seed);
  await waitForKey(" ");

  // Warm up renderer before first real trial
  await warmUp();

  // Flat loop — breaks fall every set_size trials
  for (let i = 0; i < totalTrials; i++) {
    // Break between sets (not before the first)
    if (i > 0 && i % cfg.set_size === 0) {
      const completedSets = i / cfg.set_size;
      renderBreak(completedSets, cfg.n_sets);
      await waitForKey(" ");
    }

    const pairIndex = indices[i];
    const set = Math.floor(i / cfg.set_size) + 1;
    const rating = await runTrial(cfg, flashcards[pairIndex], pairIndex);
    recordTrial(pairIndex, rating, set);
  }

  // End
  renderEnd();
}

main();
