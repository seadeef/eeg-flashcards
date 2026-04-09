import { renderBlank, renderFixation, renderCue, renderStudy, renderJol } from "./render.js";
import { emitCueMarker } from "./markers.js";
import { collectJol } from "./input.js";

function delay(ms) {
  return new Promise((resolve) => {
    const start = performance.now();
    function tick() {
      if (performance.now() - start >= ms) {
        resolve();
      } else {
        requestAnimationFrame(tick);
      }
    }
    requestAnimationFrame(tick);
  });
}

function hideCursor() { document.body.classList.add("hide-cursor"); }
function showCursor() { document.body.classList.remove("hide-cursor"); }

/**
 * Run a single trial for the given flashcard.
 * Returns the JOL rating (1-4).
 */
export async function runTrial(cfg, card, pairIndex) {
  hideCursor();

  // ITI
  renderBlank();
  await delay(cfg.iti_ms);

  // Fixation
  renderFixation();
  await delay(cfg.fixation_duration_ms);

  // Cue — render first, then emit marker after paint via double-rAF
  renderCue(card);
  await new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        emitCueMarker(pairIndex);
        resolve();
      });
    });
  });
  await delay(cfg.cue_duration_ms);

  // Study
  renderStudy(card);
  await delay(cfg.study_duration_ms);

  // Pre-JOL motor buffer
  renderBlank();
  await delay(cfg.pre_jol_delay_ms);

  // JOL
  showCursor();
  renderJol();
  const rating = await collectJol();

  return rating;
}
