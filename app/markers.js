/** Push an LSL marker via the Electron main process. */

export function emitCueMarker(pairIndex) {
  window.pushMarker(`cue_onset:${pairIndex}`);
}
