/** Push an LSL marker via the Electron main process. */

export function emitCueMarker(slot, participantId) {
  const payload = JSON.stringify({
    participant_id: participantId,
    pair_index: slot.pairIndex,
    trial_type: slot.type,
    slot_index: slot.slotIndex,
  });
  window.pushMarker(payload);
}
