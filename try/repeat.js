/* The app's Repeat as plain functions, with no page and no sound in them (RepeatEngine.swift), so that
   tests/plan.mjs can walk a whole plan without playing it. A setting is
   { from, to, how: "one" | "together", each, alone, join, first: "first" | "last", turn: "none" | "each" | "memory", pause, turns, long, check }. */
const upTo = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/* Each ayah on its own and, where they join up, all the ayat so far after each new one: from the first ayah
   on, or from the last one back. They are always said in the order of the book. */
export function rows({ from, to, how, each, alone, join, first }) {
  const all = upTo(from, to);
  if (how !== "together" || all.length < 2) return all.map((a) => ({ ayat: [a], n: each }));
  return all.flatMap((_, k) => {
    const ayat = first === "last" ? all.slice(-k - 1) : all.slice(0, k + 1), fresh = first === "last" ? ayat[0] : ayat.at(-1);
    return [...(alone ? [{ ayat: [fresh], n: alone }] : []), ...(k || !alone ? [{ ayat, n: join }] : [])];
  });
}

/* What is heard, row by row, in the app's words (PlanWords.swift). Never more than five rows, so that the box stays as high as it is while ayat are added. */
export function heard(set) {
  const named = (n) => (n.length < 2 ? `Ayah ${n[0]}` : n.length > 4 ? `Ayat ${n[0]} to ${n.at(-1)}` : `Ayat ${n.slice(0, -1).join(", ")} and ${n.at(-1)}`), times = (n) => (n === 1 ? "once" : `${n} times`);
  const all = rows(set).map(({ ayat, n }) => [named(ayat), ayat.length > 1 ? `together, ${times(n)}` : times(n), ayat.length > 1]);
  return all.length > 5 ? [...all.slice(0, 3), [set.first === "last" ? `And so on, back to ${set.from}` : `And so on, up to ${set.to}`, "", false], all.at(-1)] : all;
}

/* Every play and every silence, in order. A silence is as long as what the reader has to say in it. A row that
   goes on until it is stopped is here once, and its last step says how far back it goes. */
export function steps(set, seconds) {
  const { turn, pause = 1, turns = 1, long = 1, check = true } = set;
  return rows(set).flatMap(({ ayat, n }) => {
    const play = (more) => ayat.map((a) => ({ a, ayat, ...more })), quiet = (by) => ({ gap: ayat.reduce((t, a) => t + seconds(a), 0) * by, a: ayat[0], ayat, turn });
    const plays = upTo(1, n === Infinity ? 1 : n).flatMap((p) => [...play({ p, of: n }), ...(turn === "each" ? [quiet(pause)] : [])]);
    if (n === Infinity) { plays.at(-1).back = plays.length - 1; return plays; }
    if (turn !== "memory") return plays;
    return [...plays, ...upTo(1, turns).flatMap((k) => [quiet(long), ...(k < turns || check ? play({ check: true }) : [])])];
  });
}
