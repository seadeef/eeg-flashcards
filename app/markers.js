/** Push an LSL marker via the Electron main process. */

export function emitMarker(event, context, extra = {}) {
  const payload = JSON.stringify({
    event,
    participant_id: context.participantId,
    pair_index: context.pairIndex,
    slot_index: context.slotIndex,
    ...extra,
  });
  window.pushMarker(payload);
}
