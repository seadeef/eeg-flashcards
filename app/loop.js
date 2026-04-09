import {
  renderBlank, renderFixation, renderCue, renderStudy,
  renderJol, renderGrade,
  showBreakHint, hideBreakHint,
} from "./render.js";
import { emitCueMarker } from "./markers.js";
import { collectJol, collectGrade } from "./input.js";

function delay(ms) {
  return new Promise((resolve) => {
    const start = performance.now();
    function tick() {
      if (performance.now() - start >= ms) resolve();
      else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}

function doubleRaf() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

function hideCursor() { document.body.classList.add("hide-cursor"); }
function showCursor() { document.body.classList.remove("hide-cursor"); }

const encodingTemplate = (cfg) => [
  { name: "iti",      ms: cfg.iti_ms,                   render: renderBlank },
  { name: "fixation", ms: cfg.fixation_duration_ms,     render: renderFixation },
  { name: "cue",      ms: cfg.encoding_cue_duration_ms, render: renderCue,   emitsMarker: true },
  { name: "study",    ms: cfg.study_duration_ms,         render: renderStudy },
  { name: "buffer",   ms: cfg.pre_jol_delay_ms,          render: renderBlank },
  { name: "jol",      ms: null,                           render: renderJol,  awaitInput: collectJol },
];

const retrievalTemplate = (cfg) => [
  { name: "iti",      ms: cfg.iti_ms,                      render: renderBlank },
  { name: "fixation", ms: cfg.fixation_duration_ms,        render: renderFixation },
  { name: "cue",      ms: cfg.retrieval_cue_duration_ms,   render: renderCue,   emitsMarker: true },
  { name: "reveal",   ms: cfg.reveal_duration_ms,           render: renderStudy },
  { name: "buffer",   ms: cfg.pre_jol_delay_ms,             render: renderBlank },
  { name: "grade",    ms: null,                              render: renderGrade, awaitInput: collectGrade },
];

/**
 * Run a single trial (encoding or retrieval) for the given slot and card.
 * Returns the JOL rating (encode) or grade (retrieve).
 */
export async function runTrial(cfg, slot, card, participantId) {
  const template = slot.type === "encode"
    ? encodingTemplate(cfg)
    : retrievalTemplate(cfg);

  hideCursor();
  showBreakHint();
  let input = null;

  for (const phase of template) {
    phase.render(card);

    if (phase.emitsMarker) {
      await doubleRaf();
      emitCueMarker(slot, participantId);
    }

    if (phase.awaitInput) {
      showCursor();
      input = await phase.awaitInput();
    } else {
      await delay(phase.ms);
    }
  }

  hideBreakHint();
  return input;
}
