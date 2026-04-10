/**
 * Trial scheduler for interleaved encoding + retrieval design.
 * Each card is encoded once and retrieved once, with exactly `lag` slots between.
 *
 * Constraint: nTrials must be divisible by lag. Within each residue class mod lag,
 * the positions must alternate encode/retrieve, which requires an even count per class.
 */

function fisherYatesShuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Build a flat schedule of 2*nTrials slots.
 * Retrieval for each card appears exactly `lag` slots after its encoding.
 *
 * @param {number} nTrials - Number of unique cards
 * @param {number} lag - Exact number of intervening slots between encode and retrieve
 * @returns {Array<{slotIndex: number, type: string, pairIndex: number}>}
 */
export function buildSchedule(nTrials, lag) {
  if (lag <= 0 || nTrials <= 0) {
    throw new Error(
      `nTrials and lag must be positive (got nTrials=${nTrials}, lag=${lag})`
    );
  }
  if (nTrials % lag !== 0) {
    throw new Error(
      `nTrials must be divisible by lag for exact-lag scheduling ` +
      `(${nTrials} % ${lag} = ${nTrials % lag})`
    );
  }

  const encodingOrder = fisherYatesShuffle(
    Array.from({ length: nTrials }, (_, i) => i)
  );

  const encQueue = [...encodingOrder];
  const retQueue = [];
  const encodeSlotOf = new Map();
  const slots = [];

  while (encQueue.length > 0 || retQueue.length > 0) {
    const idx = slots.length;

    if (retQueue.length > 0 && idx - encodeSlotOf.get(retQueue[0]) >= lag) {
      const card = retQueue.shift();
      slots.push({ slotIndex: idx, type: "retrieve", pairIndex: card });
    } else if (encQueue.length > 0) {
      const card = encQueue.shift();
      slots.push({ slotIndex: idx, type: "encode", pairIndex: card });
      encodeSlotOf.set(card, idx);
      retQueue.push(card);
    } else {
      const card = retQueue.shift();
      slots.push({ slotIndex: idx, type: "retrieve", pairIndex: card });
    }
  }

  validate(slots, nTrials, lag);
  return slots;
}

function validate(slots, nTrials, lag) {
  if (slots.length !== 2 * nTrials) {
    throw new Error(
      `Schedule length ${slots.length} !== expected ${2 * nTrials}`
    );
  }

  const encSlot = new Map();
  const retSlot = new Map();

  for (const s of slots) {
    const map = s.type === "encode" ? encSlot : retSlot;
    if (map.has(s.pairIndex)) {
      throw new Error(
        `Card ${s.pairIndex} has duplicate ${s.type} slot`
      );
    }
    map.set(s.pairIndex, s.slotIndex);
  }

  for (let i = 0; i < nTrials; i++) {
    if (!encSlot.has(i)) throw new Error(`Card ${i} missing encode slot`);
    if (!retSlot.has(i)) throw new Error(`Card ${i} missing retrieve slot`);
    const actualLag = retSlot.get(i) - encSlot.get(i);
    if (actualLag !== lag) {
      throw new Error(
        `Card ${i}: lag ${actualLag} !== expected ${lag}`
      );
    }
  }
}
