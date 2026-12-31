/* What Repeat on /try/ plays, the chain above all, against the app's own order.   node tools/check_repeat.mjs
   The orders, and what follows a change, were heard from the app's own functions (RepeatEngine.swift, 5.3), none was made up. */
import assert from "node:assert/strict";
import { moved, skipped, spoken, steps } from "../try/repeat.js";

const chain = { from: 1, to: 3, how: "together", each: 3, alone: 3, join: 2, first: "first", turn: "none" };
const start = (set) => ({ steps: steps(set, (a) => a), k: 0, time: 1, round: 1, rounds: set.rounds ?? 1 });
const at = (run, k) => (run.steps[k] ? { ...run, k, step: run.steps[k] } : null);
const on = (run) => (run.step.back === undefined ? at(run, run.k + 1) : at({ ...run, time: run.time + 1 }, run.k - run.step.back));
const say = (run) => { const out = []; for (; run && out.length < 40; run = on(run)) out.push(run.step.gap ? `_${run.step.ayat.join("")}` : run.step.a); return out.join(" "); };
const heard = (set) => say(at(start(set), 0));
/* The chain set, changed to more while its step k is on: what follows that step. */
const change = (set, k, more) => { const m = moved(at(start(set), k), steps({ ...set, ...more }, (a) => a)); return m.on ? `goes on, ${say(on(m))}` : say(at(m, m.k)); };

// each new ayah by itself, then all so far together
assert.equal(heard(chain), "1 1 1 2 2 2 1 2 1 2 3 3 3 1 2 3 1 2 3");
assert.equal(heard({ ...chain, first: "last" }), "3 3 3 2 2 2 2 3 2 3 1 1 1 1 2 3 1 2 3");
assert.equal(heard({ ...chain, turn: "each", alone: 1 }), "1 _1 2 _2 1 2 _12 1 2 _12 3 _3 1 2 3 _123 1 2 3 _123");
assert.equal(heard({ ...chain, turn: "memory", alone: 1, to: 2 }), "1 _1 1 2 _2 2 1 2 1 2 _12 1 2");

// a choice changed while it plays: the chain goes on from where it is
const two = { ...chain, to: 2, alone: 1, turn: "each" };       // 1 _1 2 _2 1 2 _12 1 2 _12
assert.equal(change(two, 6, { turn: "none" }), "1 2");          // it went back and said 1 2 twice more
assert.equal(change(two, 6, { join: 3 }), "goes on, 1 2 _12 1 2 _12");       // it ended here
assert.equal(change(two, 4, { join: 1 }), "goes on, 2 _12");
assert.equal(change({ ...chain, to: 2, turn: "memory" }, 4, { turn: "none" }), "goes on, 2 2 2 1 2 1 2");       // it said ayah 1 three times more
assert.equal(change({ ...chain, to: 2 }, 7, { alone: 1 }), "goes on, 1 2");

// a tap on an ayah and the arrow keys keep to the chain: 1 2 1 2 1 2 3 1 2 3 1 2 3
const run = at(start({ ...chain, alone: 1 }), 11);              // ayah 2 of the last 1 2 3
assert.equal(say(at(run, spoken(run, 1))), "1 2 3");
assert.equal(say(at(run, skipped(run, -1, true))), "1 2 3 1 2 3");
assert.equal(say(at(run, skipped(at(run, 2), 1, true))), "3 1 2 3 1 2 3");
assert.equal(at(run, skipped(run, 1, true)), null);
console.log("Repeat plays as the app does");
