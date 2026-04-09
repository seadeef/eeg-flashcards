import {
  renderBlank, renderFixation, renderCue, renderStudy,
  renderJol, renderGrade,
} from "./render.js";
import { emitMarker } from "./markers.js";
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
  { key: "iti", render: renderBlank, durationMs: cfg.iti_ms },
  {
    key: "encode_fixation",
    render: renderFixation,
    durationMs: cfg.fixation_duration_ms,
    syncBeforeMarker: true,
    markerEvent: "encode_fixation_onset",
  },
  {
    key: "encode_cue",
    render: renderCue,
    durationMs: cfg.encoding_cue_duration_ms,
    syncBeforeMarker: true,
    markerEvent: "encode_cue_onset",
  },
  {
    key: "encode_pair",
    render: renderStudy,
    durationMs: cfg.study_duration_ms,
    syncBeforeMarker: true,
    markerEvent: "encode_pair_onset",
  },
  { key: "buffer", render: renderBlank, durationMs: cfg.pre_jol_delay_ms },
  {
    key: "encode_jol",
    render: renderJol,
    collectInput: collectJol,
    syncBeforeMarker: true,
    markerEvent: "encode_jol_onset",
    responseEvent: "encode_jol_response",
    showCursor: true,
  },
];

const retrievalTemplate = (cfg) => [
  { key: "iti", render: renderBlank, durationMs: cfg.iti_ms },
  {
    key: "retrieve_fixation",
    render: renderFixation,
    durationMs: cfg.fixation_duration_ms,
    syncBeforeMarker: true,
    markerEvent: "retrieve_fixation_onset",
  },
  {
    key: "retrieve_cue",
    render: renderCue,
    durationMs: cfg.retrieval_cue_duration_ms,
    syncBeforeMarker: true,
    markerEvent: "retrieve_cue_onset",
  },
  {
    key: "retrieve_reveal",
    render: renderStudy,
    durationMs: cfg.reveal_duration_ms,
    syncBeforeMarker: true,
    markerEvent: "retrieve_reveal_onset",
  },
  { key: "buffer", render: renderBlank, durationMs: cfg.pre_jol_delay_ms },
  {
    key: "retrieve_grade",
    render: renderGrade,
    collectInput: collectGrade,
    syncBeforeMarker: true,
    markerEvent: "retrieve_grade_onset",
    responseEvent: "retrieve_grade_response",
    showCursor: true,
  },
];

async function runPhase(phase, context) {
  phase.render(context.card);

  if (phase.syncBeforeMarker) {
    await doubleRaf();
  }

  const onsetTs = performance.now();
  if (phase.markerEvent) {
    emitMarker(phase.markerEvent, context, {
      phase_key: phase.key,
      timestamp_perf_ms: onsetTs,
    });
  }

  if (phase.collectInput) {
    if (phase.showCursor) {
      showCursor();
    }

    const responseStartTs = performance.now();
    const response = await phase.collectInput();
    const responseTs = performance.now();

    if (phase.showCursor) {
      hideCursor();
    }

    if (phase.responseEvent) {
      emitMarker(phase.responseEvent, context, {
        phase_key: phase.key,
        response,
        rt_ms: Math.round(responseTs - responseStartTs),
        timestamp_perf_ms: responseTs,
      });
    }

    return { phaseKey: phase.key, response };
  }

  await delay(phase.durationMs);
  return { phaseKey: phase.key, response: null };
}

/**
 * Run a single trial (encoding or retrieval) for the given slot and card.
 * Returns the JOL rating (encode) or grade (retrieve).
 */
export async function runTrial(cfg, slot, card, participantId) {
  const template = slot.type === "encode"
    ? encodingTemplate(cfg)
    : retrievalTemplate(cfg);
  const context = {
    participantId,
    slotIndex: slot.slotIndex,
    pairIndex: slot.pairIndex,
    card,
  };

  hideCursor();
  let input = null;

  for (const phase of template) {
    const result = await runPhase(phase, context);
    if (result.response !== null) {
      input = result.response;
    }
  }

  return input;
}
