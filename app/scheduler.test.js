import { buildSchedule } from "./scheduler.js";
import { strict as assert } from "node:assert";

// Run structural tests multiple times (shuffle is non-deterministic)
for (let run = 0; run < 50; run++) {
  const n = 10;
  const lag = 3;
  const slots = buildSchedule(n, lag);

  // Total slots = 2 * n
  assert.strictEqual(slots.length, 2 * n, `run ${run}: expected ${2 * n} slots`);

  // First `lag` slots are all encode
  for (let i = 0; i < lag; i++) {
    assert.strictEqual(slots[i].type, "encode", `run ${run}: slot ${i} should be encode`);
  }

  // Last `lag` slots are all retrieve
  for (let i = 2 * n - lag; i < 2 * n; i++) {
    assert.strictEqual(slots[i].type, "retrieve", `run ${run}: slot ${i} should be retrieve`);
  }

  // Each card appears once as encode and once as retrieve
  const encCards = new Set();
  const retCards = new Set();
  for (const s of slots) {
    (s.type === "encode" ? encCards : retCards).add(s.pairIndex);
  }
  assert.strictEqual(encCards.size, n);
  assert.strictEqual(retCards.size, n);
  for (let i = 0; i < n; i++) {
    assert(encCards.has(i), `card ${i} missing encode`);
    assert(retCards.has(i), `card ${i} missing retrieve`);
  }

  // Lag is exactly `lag` for every card
  const encSlotOf = new Map();
  const retSlotOf = new Map();
  for (const s of slots) {
    (s.type === "encode" ? encSlotOf : retSlotOf).set(s.pairIndex, s.slotIndex);
  }
  for (let i = 0; i < n; i++) {
    const actual = retSlotOf.get(i) - encSlotOf.get(i);
    assert.strictEqual(actual, lag, `run ${run}: card ${i} lag ${actual} !== ${lag}`);
  }

  // slotIndex matches array position
  for (let i = 0; i < slots.length; i++) {
    assert.strictEqual(slots[i].slotIndex, i);
  }
}

// Test with larger values
const big = buildSchedule(100, 30);
assert.strictEqual(big.length, 200);

// Edge case: lag === nTrials
const edge = buildSchedule(5, 5);
assert.strictEqual(edge.length, 10);
for (let i = 0; i < 5; i++) assert.strictEqual(edge[i].type, "encode");
for (let i = 5; i < 10; i++) assert.strictEqual(edge[i].type, "retrieve");

console.log("all scheduler tests passed");
