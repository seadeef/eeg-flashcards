/** Push an LSL marker via the Electron main process. */

export function emitMarker(event, context = {}, extra = {}) {
  const marker = { event };

  if (context.participantId != null) {
    marker.participant_id = context.participantId;
  }
  if (context.pairIndex != null) {
    marker.pair_index = context.pairIndex;
  }
  if (context.slotIndex != null) {
    marker.slot_index = context.slotIndex;
  }

  Object.assign(marker, extra);

  window.logToMain("LSL.renderer", {
    message: "emitting marker",
    marker,
  });
  window.pushMarker(JSON.stringify(marker));
}
