/**
 * platform モジュールの実行スモーク（Node 18+）
 *   node scripts/smoke-platform.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  mulberry32,
  randomIndex,
  layoutTree,
  createGridOps,
  PF,
  parsePaintMode,
  FOOTER_RELATED,
  NAV_GROUPS,
  applyParamsToControls,
  buildShareUrl,
  captureParamDefaults,
  circleAabbOverlaps,
  circleAabbTunneled,
  resolveCircleAabbReflect,
  readSpeedScale,
  delayFromSpeedScale,
  countByMaturity,
  sumRevisionsByMaturity,
  resolveTopicMeta,
  formatMaturityDetail,
  fineStepAttribute,
  rangeFineHint,
  formatTenths,
} from "../js/platform/index.js";
import { parseMap } from "../js/map-format.js";
import { TOPICS } from "../js/main.js";
import { STAGES, getCourseOrder } from "../js/courses/intro-stages.js";
import { EXERCISES } from "../js/courses/intro-exercises.js";
import { INTRO_QUIZ } from "../js/courses/intro-quiz.js";
import { GLOSSARY } from "../js/platform/glossary-terms.js";
import { ASSIGNMENTS, rngSeedUrlWarnings } from "../js/courses/intro-assignments.js";
import { LCG_PRESETS } from "../js/maps/rng-seed-config.js";
import { MINIMAX_ASSIGNMENT_LEAVES } from "../js/maps/minimax-assignment.js";
import { GUIDES } from "../js/courses/intro-guides.js";
import { CS_GUIDES } from "../js/courses/intro-csharp.js";
import { renderCallStack } from "../js/ds-viz.js";
import { buildSubmissionText, checkSubmissionUrl, parseDigit } from "../js/platform/submission.js";
import { exerciseSectionHtml } from "../js/platform/exercises.js";
import { compileFns } from "../js/audio/student-task.js";
import { checkSoundFor } from "../js/audio/audio-checks.js";
import { TOPIC_TASKS } from "../js/audio/topic-tasks.js";
import { createGameSim } from "../js/audio/game-sim.js";
import { mcEstimateMoves, analyzeMoves, terminalValue, applyMove, isTerminal, currentPlayer, validateBoard } from "../js/tic-tac-toe.js";
import { defaultLeafScores, siblingLeafSwaps, applyLeafSwap, isOneSiblingSwap } from "../js/maps/alpha-beta-tree.js";

// --- rng ---
const r1 = mulberry32(42);
const r2 = mulberry32(42);
const a = [r1(), r1(), r1()];
const b = [r2(), r2(), r2()];
assert.deepEqual(a, b, "mulberry32 is deterministic");
assert.ok(a.every((x) => x >= 0 && x < 1));

const idxes = new Set();
const rng = mulberry32(7);
for (let i = 0; i < 50; i++) idxes.add(randomIndex(rng, 5));
assert.ok(idxes.size >= 2, "randomIndex spreads");

// 三目並べの MC は、表示する N と同じ回数だけ試す。
{
  const board = "XX.OO....";
  assert.throws(() => mcEstimateMoves(board, 10.1, mulberry32(7)), RangeError);
  const moves = mcEstimateMoves(board, 10, mulberry32(7));
  for (const move of moves) {
    assert.equal(move.wins + move.draws + move.losses, move.n);
    assert.ok(move.winRate >= 0 && move.winRate <= 1);
  }
  assert.equal(moves.find((move) => move.index === 2).winRate, 1);
}

// 課題12は全員が、R が単独で最善 → 同点 → 候補から外れる境界を探せる。
{
  const boundaries = new Set();
  const exercise = ASSIGNMENTS.minimax;
  assert.equal(MINIMAX_ASSIGNMENT_LEAVES.length, 10);
  for (const [d, leaves] of MINIMAX_ASSIGNMENT_LEAVES.entries()) {
    assert.equal(leaves.length, 12);
    assert.ok(leaves.every(Number.isInteger));
    assert.ok(exercise.personal(d).includes(leaves.join(",")));
    const move = (a, b, c, e) => Math.min(Math.max(a, b), Math.max(c, e));
    const left = move(...leaves.slice(0, 4));
    const middle = move(...leaves.slice(4, 8));
    const rival = Math.max(left, middle);
    const right = (x) => move(leaves[8], leaves[9], x, leaves[11]);
    assert.notEqual(left, middle);
    assert.ok(right(leaves[10]) > rival);
    for (let x = leaves[10]; x > rival; x--) assert.ok(right(x) > rival);
    assert.equal(right(rival), rival);
    assert.ok(right(rival - 1) < rival);
    boundaries.add(rival);

    const urlAt = (x) => {
      const scores = [...leaves];
      scores[10] = x;
      return "https://example.org/algorithms/minimax.html?leaves=" + scores.join(",");
    };
    const urls = { A: urlAt(rival), B: urlAt(rival - 1) };
    assert.deepEqual(exercise.urlWarnings({ d, urls }), []);
    assert.ok(exercise.urlWarnings({ d: (d + 1) % 10, urls }).length > 0);
    assert.ok(exercise.urlWarnings({ d, urls: { ...urls, B: urls.A } }).length > 0);
  }
  assert.equal(boundaries.size, 10);
}

// 課題13は、既定の並びと兄弟一組の交換を受け、同じ設定や対象外の変更は注意する。
{
  const exercise = ASSIGNMENTS["alpha-beta"];
  const defaults = defaultLeafScores();
  const swaps = siblingLeafSwaps();
  assert.equal(swaps.length, 12);
  const identity = defaults.map((_, i) => i);
  const one = applyLeafSwap(defaults, swaps[0]);
  const oneSrc = applyLeafSwap(identity, swaps[0]);
  const two = applyLeafSwap(one, swaps[1]);
  assert.equal(isOneSiblingSwap(defaults, one), true);
  assert.equal(isOneSiblingSwap(defaults, two), false);
  const leafUrl = (scores, src) => {
    const url = "https://example.org/algorithms/alpha-beta.html?leaves=" + scores.join(",");
    return src ? url + "&src=" + src.join(",") : url;
  };
  const urls = { A: leafUrl(defaults), B: leafUrl(one, oneSrc) + "&speed=80" };
  for (const swap of swaps) {
    const scores = applyLeafSwap(defaults, swap);
    const origin = applyLeafSwap(identity, swap);
    for (const B of [leafUrl(scores, origin), leafUrl(scores)]) {
      assert.deepEqual(exercise.urlWarnings({ urls: { A: urls.A, B } }), [], swap.label);
    }
  }
  const mixed = oneSrc.slice();
  // 交換後の同点の葉（3点）だけをさらに取り違えた場合も一組とは認めない。
  const first = one.indexOf(3);
  const last = one.lastIndexOf(3);
  [mixed[first], mixed[last]] = [mixed[last], mixed[first]];
  const extra = exercise.urlWarnings({ urls: { A: urls.A, B: leafUrl(one, mixed) } });
  assert.ok(extra.some((w) => w.id === "B" && w.warn.includes("一組だけ")));
  assert.deepEqual(exercise.urlWarnings({ d: null, urls: { ...urls, A: urls.A + "&speed=400" } }), []);
  const same = exercise.urlWarnings({ d: null, urls: { A: urls.A, B: urls.A } });
  assert.ok(same.some((w) => w.id === "A" && w.warn.includes("同じ設定")));
  assert.ok(same.some((w) => w.id === "B" && w.warn.includes("同じ設定")));
  const doubled = exercise.urlWarnings({ d: null, urls: { A: urls.A, B: leafUrl(two) } });
  assert.ok(doubled.some((w) => w.warn.includes("一組だけ")));
  const edited = defaults.slice();
  edited[0] = edited[0] + 1;
  const changed = exercise.urlWarnings({ d: null, urls: { A: urls.A, B: leafUrl(edited) } });
  assert.ok(changed.some((w) => w.warn.includes("葉の値そのものは変えない")));
  const mismatch = exercise.urlWarnings({ d: null, urls: { A: urls.A, B: leafUrl(one, identity) } });
  assert.ok(mismatch.some((w) => w.warn.includes("対応していません")));
  assert.equal(exercise.draftVersion, 3);
  assert.ok(exercise.observe.includes("交換した葉まで探索が届いたか"));
}

// 共有 URL と編集欄で受理する盤面が、空盤から交互に打って到達できる集合と一致する。
{
  const reachable = new Set();
  function visit(board, player) {
    if (reachable.has(board)) return;
    reachable.add(board);
    if (isTerminal(board)) return;
    for (let i = 0; i < 9; i++) {
      if (board[i] === ".") visit(applyMove(board, i, player), player === "X" ? "O" : "X");
    }
  }
  visit(".........", "X");
  assert.equal(reachable.size, 5478);
  for (let i = 0; i < 3 ** 9; i++) {
    const board = Array.from(i.toString(3).padStart(9, "0"), (n) => ".XO"[n]).join("");
    assert.equal(validateBoard(board).legal, reachable.has(board), board);
  }
}

// 課題14は、同じ初手隅で α-β だけを切り替えた組を受け、盤面のずれと同じ設定は注意する。
{
  const exercise = ASSIGNMENTS["tic-tac-toe"];
  const practice = "XX.O.O...";
  const result = analyzeMoves(practice, { alphaBeta: false, memo: false, symmetry: false });
  const byIndex = Object.fromEntries(result.moves.map((m) => [m.index, m.value]));
  assert.equal(result.mover, "X");
  assert.equal(byIndex[2], 1);
  assert.equal(byIndex[4], 1);
  assert.equal(byIndex[6], -1);
  const child = applyMove(practice, 2, result.mover);
  assert.equal(isTerminal(child), true);
  assert.equal(terminalValue(child), -1);
  assert.equal(currentPlayer(child), "O");
  const withAb = analyzeMoves(practice, { alphaBeta: true, memo: false, symmetry: false });
  assert.equal(withAb.moves.find((m) => m.index === 2).value, 1);
  assert.equal(withAb.moves.find((m) => m.index === 6).value, -1);

  const corner = "https://example.org/algorithms/tic-tac-toe.html?preset=open-corner";
  const quiet = exercise.urlWarnings({
    d: null,
    urls: { A: corner + "&ab=0", B: corner + "&ab=1&board=X........" },
  });
  assert.deepEqual(quiet, []);
  const oldUrl = exercise.urlWarnings({
    d: null,
    urls: { A: corner, B: corner + "&ab=1" },
  });
  assert.deepEqual(oldUrl, []);
  const same = exercise.urlWarnings({ d: null, urls: { A: corner, B: corner } });
  assert.ok(same.some((w) => w.id === "A" && w.warn.includes("同じ設定")));
  assert.ok(same.some((w) => w.id === "B" && w.warn.includes("同じ設定")));
  const played = exercise.urlWarnings({
    d: null,
    urls: { A: corner + "&board=X........", B: corner + "&ab=1&board=X...O...." },
  });
  assert.ok(played.some((w) => w.warn.includes("盤面が違います")));
  assert.ok(played.some((w) => w.warn.includes("初手: 隅")));
  const memo = exercise.urlWarnings({
    d: null,
    urls: { A: corner + "&memo=1", B: corner + "&ab=1&sym=1" },
  });
  assert.ok(memo.some((w) => w.warn.includes("メモ化と対称性除去はオフ")));
  assert.equal(exercise.draftVersion, 3);
}

// --- grid ops ---
const grid = createGridOps(PF.COLS, PF.ROWS);
assert.equal(grid.key(2, 3), "2,3");
assert.equal(grid.inBounds(0, 0), true);
assert.equal(grid.inBounds(-1, 0), false);
const walls = Array.from({ length: PF.ROWS }, () =>
  Array(PF.COLS).fill(false)
);
walls[0][1] = true;
const ns = grid.neighbors(0, 0, walls);
assert.ok(ns.every((p) => !(p.x === 1 && p.y === 0)), "wall blocks neighbor");

// --- tree layout ---
const tree = {
  r: { children: ["a", "b"] },
  a: { children: [] },
  b: { children: ["c"] },
  c: { children: [] },
};
const laid = layoutTree(tree, "r");
assert.ok(laid.layout.r && laid.layout.c);
assert.ok(laid.width > 0 && laid.height > 0);

// --- paint mode parse ---
assert.equal(parsePaintMode("wall"), "wall");
assert.equal(parsePaintMode("goal"), "goal");
assert.equal(parsePaintMode("2"), 2);

// --- map-format multi goal ---
const map = parseMap(`
S.G
.G.
`);
assert.equal(map.goals.length, 2);
assert.ok(map.start);
assert.equal(map.goal.x, map.goals[0].x);

// --- shell tables ---
assert.ok(NAV_GROUPS.pathfinding.length >= 5);
assert.ok(NAV_GROUPS.course?.some((l) => l.id === "intro"));
assert.ok(FOOTER_RELATED.bfs?.length >= 1);
assert.ok(FOOTER_RELATED.intro?.length >= 1);

// --- url-params ---
function mockControl(kind, value, extra = {}) {
  const el = {
    value: String(value ?? ""),
    checked: !!extra.checked,
    min: extra.min ?? "",
    max: extra.max ?? "",
    step: extra.step ?? "",
    options: extra.options ?? null,
    events: [],
    getAttribute(name) {
      if (name === "min") return this.min;
      if (name === "max") return this.max;
      if (name === "step") return extra.step == null ? "" : String(extra.step);
      return null;
    },
    querySelectorAll(sel) {
      if (sel === "option" && this.options) return this.options;
      return [];
    },
    dispatchEvent(ev) {
      this.events.push(ev.type);
      if (typeof extra.onEvent === "function") extra.onEvent(ev, this);
      return true;
    },
  };
  if (kind === "select") {
    el.options = (extra.options ?? []).map((v) => ({ value: v }));
  }
  return el;
}

{
  const n = mockControl("range", "48", { min: "4", max: "128" });
  const algo = mockControl("select", "mulberry32", {
    options: ["mulberry32", "lcg", "xorshift32"],
  });
  const seed = mockControl("number", "42", { min: "0", max: "4294967295" });
  const spec = {
    algo: { el: algo, kind: "select" },
    seed: { el: seed, kind: "number" },
    n: { el: n, kind: "range" },
  };
  const r = applyParamsToControls(
    spec,
    "?algo=lcg&a=13&c=5&m=24&seed=0&n=64"
  );
  assert.deepEqual(r.applied, ["algo", "seed", "n"]);
  assert.equal(r.rejected.length, 0);
  assert.equal(r.warning, null);
  assert.equal(algo.value, "lcg");
  assert.equal(seed.value, "0");
  assert.equal(n.value, "64");
  assert.deepEqual(n.events, ["input", "change"]);
}

{
  const n = mockControl("range", "48", { min: "4", max: "128" });
  const r = applyParamsToControls(
    { n: { el: n, kind: "range" } },
    "?n=999"
  );
  assert.equal(n.value, "48", "out-of-range must not clamp");
  assert.equal(r.applied.length, 0);
  assert.equal(r.rejected[0].reason, "range");
  assert.match(r.warning, /n=999/);
  assert.match(r.warning, /4〜128/);
}

{
  const algo = mockControl("select", "mulberry32", {
    options: ["mulberry32", "lcg"],
  });
  const r = applyParamsToControls(
    { algo: { el: algo, kind: "select" } },
    "?algo=nosuch"
  );
  assert.equal(algo.value, "mulberry32");
  assert.equal(r.rejected[0].reason, "option");
  assert.match(r.warning, /algo=nosuch/);
}

{
  const aEl = mockControl("number", "5", { min: "0" });
  const preset = mockControl("select", "tiny-bad", {
    options: ["tiny-bad", "m64-ok"],
    onEvent(ev) {
      if (ev.type === "change") aEl.value = "99";
    },
  });
  const spec = {
    preset: { el: preset, kind: "select" },
    a: { el: aEl, kind: "number" },
  };
  const r = applyParamsToControls(spec, "?preset=m64-ok&a=13");
  assert.deepEqual(r.applied, ["preset", "a"]);
  assert.equal(preset.value, "m64-ok");
  assert.equal(aEl.value, "13", "individual a must win over preset");
}

{
  const coyote = mockControl("checkbox", "", { checked: true });
  const ms = mockControl("range", "120", { min: "0", max: "400" });
  const spec = {
    coyote: { el: coyote, kind: "checkbox" },
    ms: { el: ms, kind: "range" },
  };
  const r = applyParamsToControls(spec, "?coyote=1&ms=200");
  assert.equal(coyote.checked, true);
  assert.equal(ms.value, "200");
  assert.equal(r.rejected.length, 0);

  const off = applyParamsToControls(
    { coyote: { el: coyote, kind: "checkbox" } },
    "?coyote=0"
  );
  assert.equal(coyote.checked, false);
  assert.deepEqual(off.applied, ["coyote"]);

  const bad = applyParamsToControls(
    { coyote: { el: coyote, kind: "checkbox" } },
    "?coyote=maybe"
  );
  assert.equal(coyote.checked, false, "invalid checkbox keeps current");
  assert.equal(bad.rejected[0].reason, "checkbox");
}

{
  const ab = mockControl("checkbox", "", { checked: false });
  const memo = mockControl("checkbox", "", { checked: false });
  const sym = mockControl("checkbox", "", { checked: false });
  const r = applyParamsToControls(
    {
      ab: { el: ab, kind: "checkbox" },
      memo: { el: memo, kind: "checkbox" },
      sym: { el: sym, kind: "checkbox" },
    },
    "?ab=1&memo=1&sym=0"
  );
  assert.equal(ab.checked, true);
  assert.equal(memo.checked, true);
  assert.equal(sym.checked, false);
  assert.deepEqual(r.applied, ["ab", "memo", "sym"]);
}

{
  const n = mockControl("range", "48", { min: "4", max: "128" });
  const r = applyParamsToControls({ n: { el: n, kind: "range" } }, "");
  assert.equal(n.value, "48");
  assert.equal(r.applied.length, 0);
  assert.equal(r.rejected.length, 0);
  assert.equal(n.events.length, 0);
}

{
  const coyote = mockControl("checkbox", "", { checked: true });
  const ms = mockControl("range", "120", { min: "0", max: "400" });
  const spec = {
    coyote: { el: coyote, kind: "checkbox" },
    ms: { el: ms, kind: "range" },
  };
  const defaults = captureParamDefaults(spec);
  const urlDefault = buildShareUrl(
    spec,
    "http://localhost:8080/algorithms/coyote-time.html",
    defaults
  );
  assert.equal(
    urlDefault,
    "http://localhost:8080/algorithms/coyote-time.html"
  );

  coyote.checked = false;
  ms.value = "200";
  const urlChanged = buildShareUrl(
    spec,
    "http://localhost:8080/algorithms/coyote-time.html?utm=1",
    defaults
  );
  const parsed = new URL(urlChanged);
  assert.equal(parsed.searchParams.get("coyote"), "0");
  assert.equal(parsed.searchParams.get("ms"), "200");
  assert.equal(parsed.searchParams.has("utm"), false);
}

{
  const algo = mockControl("select", "mulberry32", { options: ["mulberry32", "lcg", "xorshift32"] });
  const seed = mockControl("number", "42");
  const n = mockControl("range", "48");
  const a = mockControl("number", "5");
  const spec = {
    algo: { el: algo, kind: "select" },
    seed: { el: seed, kind: "number", shareAlways: () => algo.value === "lcg" },
    n: { el: n, kind: "range", shareAlways: () => algo.value === "lcg" },
    a: { el: a, kind: "number", shareAlways: () => algo.value === "lcg" },
  };
  const defaults = captureParamDefaults(spec);
  const base = "http://localhost/algorithms/rng-seed.html?course=intro";
  const mul = new URL(buildShareUrl(spec, base, defaults));
  assert.equal(mul.searchParams.has("seed"), false, "Mulberry32 の既定シードは省く");
  assert.equal(mul.searchParams.has("a"), false);
  assert.equal(mul.searchParams.get("course"), "intro");
  algo.value = "lcg";
  const lcg = new URL(buildShareUrl(spec, base, defaults));
  assert.equal(lcg.searchParams.get("algo"), "lcg");
  assert.equal(lcg.searchParams.get("seed"), "42", "LCG はページ初期値のシードも残す");
  assert.equal(lcg.searchParams.get("n"), "48");
  assert.equal(lcg.searchParams.get("a"), "5");
}

{
  const target = mockControl("select", "Walk");
  let appliedTarget = "Walk";
  const spec = { to: { el: target, kind: "select", getShareValue: () => appliedTarget } };
  const defaults = captureParamDefaults(spec);
  const base = "http://localhost:8080/algorithms/fsm.html?course=intro";

  target.value = "Idle";
  assert.equal(buildShareUrl(spec, base, defaults), base, "反映前の候補は共有 URL に含めない");
  appliedTarget = target.value;
  assert.equal(new URL(buildShareUrl(spec, base, defaults)).searchParams.get("to"), "Idle");
  target.value = "Jump";
  assert.equal(new URL(buildShareUrl(spec, base, defaults)).searchParams.get("to"), "Idle", "反映済みの値を共有する");
}

{
  const vx = mockControl("range", "120", { min: "-240", max: "240", step: "5" });
  const vy = mockControl("range", "-40", { min: "-240", max: "240", step: "5" });
  const dt = mockControl("range", "16.7", { min: "5", max: "50", step: "0.5" });
  const bounce = mockControl("checkbox", "", { checked: true });
  const spec = {
    vx: { el: vx, kind: "range" },
    vy: { el: vy, kind: "range" },
    dt: { el: dt, kind: "range" },
    bounce: { el: bounce, kind: "checkbox" },
  };
  const r = applyParamsToControls(spec, "?vx=100&vy=-40&dt=10&bounce=1");
  assert.deepEqual(r.applied, ["vx", "vy", "dt", "bounce"]);
  assert.equal(vx.value, "100");
  assert.equal(vy.value, "-40");
  assert.equal(dt.value, "10");
  assert.equal(bounce.checked, true);

  const offStep = applyParamsToControls(
    { vx: { el: vx, kind: "range" } },
    "?vx=3"
  );
  assert.equal(vx.value, "100", "vx=3 must not snap to 5");
  assert.equal(offStep.rejected[0].reason, "step");
  assert.match(offStep.warning, /刻み幅5/);

  const bad = applyParamsToControls(
    { dt: { el: dt, kind: "range" } },
    "?dt=0.1"
  );
  assert.equal(dt.value, "10", "dt=0.1 must not clamp into 5–50ms");
  assert.equal(bad.rejected[0].reason, "range");

  const dtHalf = applyParamsToControls(
    { dt: { el: dt, kind: "range" } },
    "?dt=16.5"
  );
  assert.deepEqual(dtHalf.applied, ["dt"]);
  assert.equal(dt.value, "16.5");
}

{
  const g = mockControl("range", "600", { min: "0", max: "1200" });
  const vx = mockControl("range", "120", { min: "-240", max: "240" });
  const rest = mockControl("range", "0.75", { min: "0", max: "1" });
  const r = applyParamsToControls(
    {
      g: { el: g, kind: "range" },
      vx: { el: vx, kind: "range" },
      rest: { el: rest, kind: "range" },
    },
    "?g=20&vx=5&rest=0.2"
  );
  assert.deepEqual(r.applied, ["g", "vx", "rest"]);
  assert.equal(g.value, "20");
  assert.equal(vx.value, "5");
  assert.equal(rest.value, "0.2");
}

{
  const res = mockControl("select", "640x360", {
    options: ["640x360", "800x450", "480x320", "960x540"],
  });
  const anchor = mockControl("select", "bottom-right", {
    options: ["top-left", "top-right", "center", "bottom-right", "bottom-stretch"],
  });
  const px = mockControl("range", "0.5", { min: "0", max: "1" });
  const py = mockControl("range", "0.5", { min: "0", max: "1" });
  const r = applyParamsToControls(
    {
      res: { el: res, kind: "select" },
      anchor: { el: anchor, kind: "select" },
      px: { el: px, kind: "range" },
      py: { el: py, kind: "range" },
    },
    "?anchor=top-right&px=0.5&py=0.5"
  );
  assert.deepEqual(r.applied, ["anchor", "px", "py"]);
  assert.equal(anchor.value, "top-right");
  const nosuch = applyParamsToControls(
    { anchor: { el: anchor, kind: "select" } },
    "?anchor=nosuch"
  );
  assert.equal(anchor.value, "top-right");
  assert.equal(nosuch.rejected[0].reason, "option");
}

{
  const follow = mockControl("range", "0.08", {
    min: "0.02",
    max: "0.5",
    step: "0.01",
  });
  const dead = mockControl("range", "40", { min: "0", max: "160", step: "5" });
  const r = applyParamsToControls(
    {
      follow: { el: follow, kind: "range" },
      dead: { el: dead, kind: "range" },
    },
    "?follow=0.35&dead=60"
  );
  assert.deepEqual(r.applied, ["follow", "dead"]);
  assert.equal(follow.value, "0.35");
  assert.equal(dead.value, "60");

  const atMin = applyParamsToControls(
    { follow: { el: follow, kind: "range" } },
    "?follow=0.02"
  );
  assert.deepEqual(atMin.applied, ["follow"]);
  const atMax = applyParamsToControls(
    { follow: { el: follow, kind: "range" } },
    "?follow=0.5"
  );
  assert.deepEqual(atMax.applied, ["follow"]);
}

{
  const mode = mockControl("select", "fixed", {
    options: ["variable", "fixed"],
  });
  const dt = mockControl("range", "16.7", { min: "8", max: "33" });
  const lag = mockControl("range", "0", { min: "0", max: "80", step: "5" });
  const maxsteps = mockControl("range", "8", { min: "1", max: "16" });
  const r = applyParamsToControls(
    {
      mode: { el: mode, kind: "select" },
      dt: { el: dt, kind: "range" },
      lag: { el: lag, kind: "range" },
      maxsteps: { el: maxsteps, kind: "range" },
    },
    "?mode=fixed&dt=16.7&lag=10"
  );
  assert.deepEqual(r.applied, ["mode", "dt", "lag"]);
  assert.equal(lag.value, "10");
  const badDt = applyParamsToControls(
    { dt: { el: dt, kind: "range" } },
    "?dt=0.033"
  );
  assert.equal(dt.value, "16.7", "dt=0.033s must not clamp into 8–33ms");
  assert.equal(badDt.rejected[0].reason, "range");

  const badLag = applyParamsToControls(
    { lag: { el: lag, kind: "range" } },
    "?lag=1"
  );
  assert.equal(badLag.rejected[0].reason, "step");
  assert.equal(lag.value, "10", "lag=1 must not snap");
}

{
  const ev = mockControl("select", "Jump", {
    options: ["Jump", "Land", "Hit", "Pickup", "UI"],
  });
  const freq = mockControl("range", "440", { min: "80", max: "1200", step: "10" });
  const r = applyParamsToControls(
    {
      ev: { el: ev, kind: "select" },
      freq: { el: freq, kind: "range" },
    },
    "?ev=Hit&freq=200"
  );
  assert.deepEqual(r.applied, ["ev", "freq"]);
  assert.equal(ev.value, "Hit");
  assert.equal(freq.value, "200");
}

{
  const leaves = mockControl(
    "text",
    "5,3,7,9,4,2,1,3,6,8,7,4"
  );
  const depth = mockControl("select", "3", { options: ["1", "2", "3"] });
  const spec = {
    leaves: { el: leaves, kind: "text" },
    depth: { el: depth, kind: "select" },
  };
  const r = applyParamsToControls(
    spec,
    "?leaves=9,0,7,2,1,3,4,2,1,3,6,8&depth=2"
  );
  assert.deepEqual(r.applied, ["leaves", "depth"]);
  assert.equal(leaves.value, "9,0,7,2,1,3,4,2,1,3,6,8");
  assert.equal(depth.value, "2");
  const url = buildShareUrl(spec, "http://localhost/algorithms/minimax.html", {
    leaves: "5,3,7,9,4,2,1,3,6,8,7,4",
    depth: "3",
  });
  assert.match(url, /leaves=/);
  assert.match(url, /depth=2/);
}

{
  const initial = mockControl("select", "Idle", {
    options: ["Idle", "Walk", "Jump", "Attack", "Hurt", "Dead"],
  });
  const from = mockControl("select", "Idle", {
    options: ["Idle", "Walk", "Jump", "Attack", "Hurt", "Dead"],
  });
  const ev = mockControl("select", "Move", {
    options: ["Move", "Stop", "Jump", "Land", "Attack", "AttackEnd", "Hit", "Recover", "Kill"],
  });
  const to = mockControl("select", "Walk", {
    options: ["Idle", "Walk", "Jump", "Attack", "Hurt", "Dead"],
  });
  const script = mockControl(
    "text",
    "Move,Jump,Land,Attack,AttackEnd,Move,Hit,Recover,Attack,Kill"
  );
  const spec = {
    initial: { el: initial, kind: "select" },
    from: { el: from, kind: "select" },
    ev: { el: ev, kind: "select" },
    to: { el: to, kind: "select" },
    script: { el: script, kind: "text" },
  };
  const r = applyParamsToControls(
    spec,
    "?initial=Walk&from=Idle&ev=Move&to=Dead&script=Move,Hit"
  );
  assert.deepEqual(r.applied, ["initial", "from", "ev", "to", "script"]);
  assert.equal(initial.value, "Walk");
  assert.equal(to.value, "Dead");
  assert.equal(script.value, "Move,Hit");
}

{
  const ar = mockControl("range", "40", { min: "8", max: "160", step: "1" });
  const ax = mockControl("number", "180", { min: "0", max: "640", step: "1" });
  const r = applyParamsToControls(
    {
      ax: { el: ax, kind: "number" },
      ar: { el: ar, kind: "range" },
    },
    "?ax=200&ar=50"
  );
  assert.deepEqual(r.applied, ["ax", "ar"]);
  assert.equal(ax.value, "200");
  assert.equal(ar.value, "50");
}

{
  // 授業課題の例 (a=13,c=5,m=24,seed=0) は Hull–Dobell を満たし周期 24
  function lcgPeriod(seed, a, c, m) {
    let x = ((seed % m) + m) % m;
    const seen = new Map([[x, 0]]);
    for (let i = 1; i <= m + 2; i++) {
      x = (a * x + c) % m;
      if (seen.has(x)) return i - seen.get(x);
      seen.set(x, i);
    }
    return null;
  }
  assert.equal(lcgPeriod(0, 13, 5, 24), 24);
  assert.equal(lcgPeriod(1, 3, 0, 31), 30, "short-ok は周期 30");
  assert.equal(lcgPeriod(7, 2, 0, 256), 1, "bad-a シード 7 は周期 1");
  const shortOk = LCG_PRESETS.find((p) => p.id === "short-ok");
  assert.equal(shortOk.a, 3);
  assert.equal(shortOk.c, 0);
  assert.equal(shortOk.m, 31);
  assert.equal(shortOk.defaultSeed, 1);
  assert.match(shortOk.label, /周期 30/);
  assert.match(shortOk.blurb, /30/);
}

{
  const box = { x: 100, y: 0, w: 10, h: 100 };
  assert.equal(circleAabbOverlaps(105, 50, 8, box), true);
  assert.equal(circleAabbOverlaps(40, 50, 8, box), false);
  assert.equal(circleAabbTunneled(40, 50, 180, 50, 8, box), true, "jump over thin wall");
  assert.equal(circleAabbTunneled(40, 50, 50, 50, 8, box), false);
  const hit = resolveCircleAabbReflect(105, 50, 80, 0, 8, box, 1);
  assert.equal(hit.hit, true);
  assert.ok(hit.vx < 0, "reflect vx");
  const miss = resolveCircleAabbReflect(40, 50, 80, 0, 8, box, 1);
  assert.equal(miss.hit, false);
  assert.equal(miss.vx, 80);
  assert.equal(readSpeedScale({ value: "0.1" }), 0.1);
  assert.equal(readSpeedScale({ value: "" }, 1), 1);
  const d = delayFromSpeedScale(200);
  assert.equal(d(1), 200);
  assert.equal(d(0.1), 2000);
}

// --- ホームの修正状況: 区分ラベルは TOPIC_META の修正回数の合計 ---
{
  const sums = sumRevisionsByMaturity(TOPICS);
  const counts = countByMaturity(TOPICS);
  const manual = { oneshot: 0, revised: 0, stable: 0 };
  const manualCount = { oneshot: 0, revised: 0, stable: 0 };
  for (const topic of TOPICS) {
    const meta = resolveTopicMeta(topic.id);
    assert.ok(meta, `TOPIC_META has ${topic.id}`);
    assert.equal(meta.maturity, topic.maturity, `${topic.id} maturity matches TOPIC_META`);
    manual[meta.maturity] += meta.revisions;
    manualCount[meta.maturity] += 1;
  }
  assert.deepEqual(sums, manual, "legend sums are TOPIC_META revisions");
  assert.deepEqual(counts, manualCount, "legend counts are topic counts");
  assert.ok(sums.revised > 0, "revised stage has a revision total");
  assert.equal(
    counts.oneshot + counts.revised + counts.stable,
    TOPICS.length,
    "every topic is in one maturity stage",
  );
  // コード文字列だけだと回数は 0。凡例は id 付きの TOPICS を渡す。
  assert.deepEqual(sumRevisionsByMaturity(["oneshot", "revised", "stable"]), {
    oneshot: 0,
    revised: 0,
    stable: 0,
  });
  const mainSrc = fs.readFileSync(new URL("../js/main.js", import.meta.url), "utf8");
  assert.match(mainSrc, /sumRevisionsByMaturity\(TOPICS\)/);
  assert.match(mainSrc, /summary:\s*true/);
  // oneshot の修正回数は通常 0（MATURITY.md）。成熟度を revised に上げず、
  // 中身を足した応用サウンド 9 本と、試聴を採点に合わせた総合演習が修正 1。
  const oneshotRevised = TOPICS.filter((topic) => {
    const meta = resolveTopicMeta(topic.id);
    return meta.maturity === "oneshot" && meta.revisions > 0;
  }).map((topic) => topic.id);
  oneshotRevised.sort();
  assert.deepEqual(oneshotRevised, [
    "audio-adaptive-lab",
    "audio-bus-ducking",
    "bgm-interactive",
    "bgm-loop",
    "bgm-quantize",
    "bgm-transition-compare",
    "sfx-material",
    "sfx-randomize",
    "sfx-spatial",
    "sfx-voice-limit",
  ]);
  assert.equal(sums.oneshot, 10, "oneshot revision total is 10");
  assert.equal(
    formatMaturityDetail(
      { maturity: "oneshot", revisions: 0, updated: "2026-07-22" },
      { summary: true },
    ),
    "",
    "oneshot legend omits a zero revision total",
  );
  assert.equal(
    formatMaturityDetail({ maturity: "oneshot", revisions: 0, updated: "2026-07-22" }),
    "更新 2026-07-22",
    "oneshot card keeps the date and omits 修正 0回",
  );
  assert.equal(
    formatMaturityDetail({ maturity: "revised", revisions: 2, updated: "2026-07-17" }),
    "修正 2回 · 更新 2026-07-17",
  );
  assert.equal(
    formatMaturityDetail(
      { maturity: "revised", revisions: 112, updated: "" },
      { summary: true },
    ),
    "修正 合計 112回",
  );
}

// --- 入門コース: STAGES の全 id が TOPICS に存在し ready (入門コース改善計画 W2+W3) ---
{
  const order = getCourseOrder();
  assert.equal(order.length, 14, "course order has 14 topics");
  const byId = new Map(TOPICS.map((t) => [t.id, t]));
  for (const id of order) {
    const topic = byId.get(id);
    assert.ok(topic, `TOPICS has ${id}`);
    assert.equal(topic.ready, true, `${id} is ready`);
  }
  // alpha-beta は minimax と tic-tac-toe の間（§8 決定3・案1）
  const mi = order.indexOf("minimax");
  const ab = order.indexOf("alpha-beta");
  const ttt = order.indexOf("tic-tac-toe");
  assert.equal(ab, mi + 1, "alpha-beta directly follows minimax");
  assert.equal(ttt, ab + 1, "tic-tac-toe directly follows alpha-beta");
  // 1本目は前なし、14本目は次なし（前後関係）
  assert.equal(order[0], "game-loop");
  assert.equal(order[order.length - 1], "tic-tac-toe");

  // フッターとリードの「前段 / 次」は、この順番で一本につながっている
  const fileOf = (id) => byId.get(id).href.split("/").pop();
  for (let i = 0; i < order.length; i++) {
    const id = order[i];
    const links = FOOTER_RELATED[id] ?? [];
    const prev = links.filter((l) => l.label.includes("（前段）"));
    const next = links.filter((l) => l.label.startsWith("次:"));
    if (i === 0) {
      assert.equal(prev.length, 0, `${id} has no course predecessor`);
    } else {
      assert.equal(prev.length, 1, `${id} has one 前段`);
      assert.equal(prev[0].href, `${fileOf(order[i - 1])}?course=intro`);
    }
    if (i === order.length - 1) {
      assert.equal(next.length, 0, `${id} has no course successor`);
    } else {
      assert.equal(next.length, 1, `${id} has one 次`);
      assert.equal(next[0].href, `${fileOf(order[i + 1])}?course=intro`);
    }
    const html = fs.readFileSync(
      fileURLToPath(new URL(`../algorithms/${fileOf(id)}`, import.meta.url)),
      "utf8"
    );
    const lead = html.match(/<p class="page-header-lead">([\s\S]*?)<\/p>/);
    assert.ok(lead, `${id} has a lead`);
    if (i > 0) {
      assert.ok(
        lead[1].includes(`href="${fileOf(order[i - 1])}?course=intro"`),
        `${id} lead links to the previous course topic`
      );
    }
    if (i < order.length - 1) {
      assert.ok(
        lead[1].includes(`href="${fileOf(order[i + 1])}?course=intro"`),
        `${id} lead links to the next course topic`
      );
    }
    const courseHrefs = new Set([
      ...order.map((topicId) => `${fileOf(topicId)}?course=intro`),
      "../courses/intro.html",
    ]);
    // 円と AABB だけ、箱どうしの判定（コース外の collision）を関連として案内する。
    const allowedOutside = id === "circle-collision" ? new Set(["collision.html"]) : new Set();
    for (const link of links) {
      if (allowedOutside.has(link.href)) continue;
      assert.ok(
        courseHrefs.has(link.href),
        `${id} footer stays inside the intro course: ${link.href}`
      );
    }
    assert.ok(html.includes('data-nav="intro"'), `${id} header is the intro nav`);
    const outside = [...html.matchAll(/href="([^"]+\.html[^"]*)"/g)]
      .map((m) => m[1])
      .filter((href) => !href.endsWith("/index.html") && !href.endsWith("intro.html") && href.includes(".html"))
      .filter((href) => {
        const file = href.split("/").pop().split("?")[0];
        if (id === "circle-collision" && file === "collision.html") return false;
        return !order.some((topicId) => fileOf(topicId) === file) && file !== "intro.html" && file !== "index.html";
      });
    assert.deepEqual(outside, [], `${id} has no link to a topic outside the intro course`);
  }
  const introIds = NAV_GROUPS.intro
    .map((link) => link.id)
    .filter((id) => id !== "home" && id !== "course");
  assert.deepEqual(introIds, order, "intro header lists the 14 topics in course order");
}

// --- 入門コース: intro-exercises.js が STAGES の全 id を網羅し、各カードに
//     目標・予想・手順・期待される観察がある ---
{
  const order = getCourseOrder();
  for (const id of order) {
    const card = EXERCISES[id];
    assert.ok(card, `EXERCISES has a card for ${id}`);
    assert.ok(card.goal && card.goal.length > 0, `${id}: goal`);
    assert.ok(card.guess && card.guess.length > 0, `${id}: guess`);
    assert.ok(Array.isArray(card.steps) && card.steps.length > 0, `${id}: steps`);
    assert.ok(
      Array.isArray(card.observations) && card.observations.length > 0,
      `${id}: observations`
    );
  }
  // STAGES と EXERCISES で id の重複・欠落が無いこと
  assert.deepEqual(
    [...order].sort(),
    Object.keys(EXERCISES).sort(),
    "EXERCISES has exactly the course's 14 ids (no extra, no missing)"
  );
}

// --- 入門コース: 課題カード内の URL のクエリキーが、そのトピックの
//     URL spec（js/<id>.js の `key: { el: ... }`）に存在する（course を除く） ---
{
  const specKeyCache = new Map();
  function specKeysFor(id) {
    if (specKeyCache.has(id)) return specKeyCache.get(id);
    const path = fileURLToPath(new URL(`../js/${id}.js`, import.meta.url));
    const text = fs.readFileSync(path, "utf8");
    const keys = new Set();
    const re = /(?:^|[\s{,])([A-Za-z][\w-]*)\s*:\s*\{\s*el:/g;
    let m;
    while ((m = re.exec(text))) keys.add(m[1]);
    specKeyCache.set(id, keys);
    return keys;
  }

  function cardText(card) {
    return [
      card.goal,
      card.guess,
      card.stepsIntro,
      ...(card.steps || []),
      ...(card.observations || []),
      card.extension,
      card.scope,
    ]
      .filter(Boolean)
      .join("\n");
  }

  // `` `xxx.html?a=1&b=2` `` の形だけを URL として拾う（他の `` `code` `` は対象外）
  function extractUrls(text) {
    const urls = [];
    const re = /`([^`]*\.html(?:\?[^`]*)?)`/g;
    let m;
    while ((m = re.exec(text))) urls.push(m[1]);
    return urls;
  }

  for (const id of getCourseOrder()) {
    const card = EXERCISES[id];
    const specKeys = specKeysFor(id);
    const urls = extractUrls(cardText(card));
    for (const url of urls) {
      const qIndex = url.indexOf("?");
      if (qIndex === -1) continue; // クエリ無し（例: `alpha-beta.html`）
      const query = url.slice(qIndex + 1);
      const params = new URLSearchParams(query);
      for (const key of params.keys()) {
        if (key === "course") continue; // コースパラメータは spec 対象外
        assert.ok(
          specKeys.has(key),
          `${id}: URL param "${key}" (in \`${url}\`) must exist in js/${id}.js URL spec`
        );
      }
    }

    // クエリ付きリンクの href だけ #sim。見える文面は原稿の URL のまま。
    for (const suffix of ["", "course=intro"]) {
      const html = exerciseSectionHtml(card, suffix);
      for (const url of urls) {
        const withCourse = !suffix
          ? url
          : url.includes("?")
            ? `${url}&${suffix}`
            : `${url}?${suffix}`;
        const href = url.includes("?") ? `${withCourse}#sim` : withCourse;
        const esc = (s) => s.replace(/&/g, "&amp;");
        assert.ok(
          html.includes(`href="${esc(href)}"`),
          `${id}: expected href ${href}`
        );
        assert.ok(
          html.includes(`>${esc(url)}</a>`),
          `${id}: visible text stays ${url}`
        );
      }
    }
  }
}

// --- コピー URL: course=intro を維持する／コース外では付けない ---
{
  const withCourse = mockControl("range", "50", { min: "0", max: "100" });
  const spec = { x: { el: withCourse, kind: "range" } };
  const inCourse = buildShareUrl(
    spec,
    "https://example.test/algorithms/game-loop.html?course=intro&x=10",
    { x: "10" }
  );
  assert.ok(
    new URL(inCourse).searchParams.get("course") === "intro",
    "buildShareUrl keeps course=intro when opened from the course"
  );
  const outsideCourse = buildShareUrl(
    spec,
    "https://example.test/algorithms/game-loop.html?x=10",
    { x: "10" }
  );
  assert.equal(
    new URL(outsideCourse).searchParams.has("course"),
    false,
    "buildShareUrl does not add course when opened outside the course"
  );
}

// --- 入門コース: 確認問題（計画書 §10・P1-5）。段ごとに 2〜3 問、4択、正解は1つ、解説あり ---
{
  const stageIds = STAGES.map((st) => st.id);
  assert.ok(stageIds.every((id) => typeof id === "string" && id.length > 0), "every STAGE has an id");
  assert.equal(new Set(stageIds).size, stageIds.length, "STAGE ids are unique");
  assert.deepEqual(Object.keys(INTRO_QUIZ).sort(), [...stageIds].sort(), "INTRO_QUIZ covers exactly the course stages");
  for (const id of stageIds) {
    const qs = INTRO_QUIZ[id];
    assert.ok(qs.length >= 2 && qs.length <= 3, `quiz ${id}: 2〜3 問（実際 ${qs.length}）`);
    qs.forEach((q, i) => {
      assert.ok(q.text && q.explain, `quiz ${id}#${i + 1}: 問題文と解説がある`);
      assert.equal(q.choices.length, 4, `quiz ${id}#${i + 1}: 4択`);
      assert.equal(new Set(q.choices).size, 4, `quiz ${id}#${i + 1}: 選択肢が重複しない`);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, `quiz ${id}#${i + 1}: 正解の添字が 0〜3`);
    });
  }
}

// --- 用語注: HTML と JS で使う data-term / termHtml のキーが辞書にあること。辞書の各項目に語と説明があること ---
{
  const root = fileURLToPath(new URL("..", import.meta.url));
  for (const [key, e] of Object.entries(GLOSSARY)) {
    assert.ok(e.term && e.text && e.text.length >= 20, `glossary ${key}: 語と説明がある`);
  }
  const files = [
    ...fs.readdirSync(`${root}/algorithms`).map((f) => `${root}/algorithms/${f}`),
    ...fs.readdirSync(`${root}/courses`).map((f) => `${root}/courses/${f}`),
    ...fs.readdirSync(`${root}/js`).filter((f) => f.endsWith(".js")).map((f) => `${root}/js/${f}`),
  ].filter((f) => /\.(html|js)$/.test(f));
  let used = 0;
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    const keys = [
      ...[...text.matchAll(/data-term="([^"$]+)"/g)].map((m) => m[1]),
      ...[...text.matchAll(/termHtml\("([^"]+)"/g)].map((m) => m[1]),
    ];
    for (const k of keys) {
      used += 1;
      assert.ok(GLOSSARY[k], `${f.slice(root.length)}: 用語 "${k}" が辞書にある`);
    }
  }
  assert.ok(used > 0, "用語注が少なくとも1つ使われている");
}

// --- 入門コース: 提出課題（提出課題の計画書 §4・§9・§10.2）と提出票の純関数 ---
{
  const order = getCourseOrder();
  assert.deepEqual(Object.keys(ASSIGNMENTS).sort(), [...order].sort(), "ASSIGNMENTS covers exactly the 14 course topics");
  const numbers = order.map((id) => ASSIGNMENTS[id].number);
  assert.deepEqual(numbers, order.map((_, i) => i + 1), "課題番号はコースの順に 1〜14");
  const specKeys = (id) => {
    const text = fs.readFileSync(fileURLToPath(new URL(`../js/${id}.js`, import.meta.url)), "utf8");
    return new Set([...text.matchAll(/(?:^|[\s{,])([A-Za-z][\w-]*)\s*:\s*\{\s*el:/g)].map((m) => m[1]));
  };
  for (const id of order) {
    const a = ASSIGNMENTS[id];
    assert.ok(a.title && a.question && a.observe && a.discuss.length, `assignment ${id}: 題・問い・観察・考察の候補がある`);
    if (id === "fsm") {
      assert.deepEqual(a.urls.map((u) => u.id), ["A"], "課題 10 の提出 URL は変更後の A だけ");
    } else {
      assert.ok(a.urls.length >= 2, `assignment ${id}: URL は 2 本以上`);
    }
    assert.equal(new Set(a.urls.map((u) => u.id)).size, a.urls.length, `assignment ${id}: URL の id が重複しない`);
    if (a.personal) {
      for (let d = 0; d <= 9; d++) assert.ok(typeof a.personal(d) === "string" && a.personal(d).length > 0, `assignment ${id}: d=${d} の個人条件`);
    }
    if (id === "accel-gravity") {
      const seen = new Set();
      for (let d = 0; d <= 9; d++) {
        const m = a.personal(d).match(/R = (\d+\.\d{2})(?!\d)/);
        assert.ok(m, `assignment accel-gravity: d=${d} の R は小数第2位`);
        const hundredths = 90 - 5 * d;
        const cents = Math.round((hundredths * hundredths) / 100);
        const expect = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
        assert.equal(m[1], expect, `assignment accel-gravity: d=${d} の R`);
        assert.ok(!seen.has(m[1]), `assignment accel-gravity: d=${d} の R が他の末尾と重ならない`);
        seen.add(m[1]);
      }
    }
    // 課題文中の `key=value` と URL の例のキーが、そのトピックの URL spec にある
    const keys = specKeys(id);
    const text = [a.example, a.condition, ...a.urls.map((u) => u.label), a.personal ? a.personal(0) : ""].join("\n");
    for (const m of text.matchAll(/`([^`]+)`/g)) {
      const code = m[1];
      const q = code.includes("?") ? code.slice(code.indexOf("?") + 1) : code.includes("=") ? code : "";
      if (!q) continue;
      for (const key of new URLSearchParams(q).keys()) {
        assert.ok(keys.has(key), `assignment ${id}: "${key}"（\`${code}\`）が js/${id}.js の URL spec にある`);
      }
    }
  }
  assert.equal(parseDigit("7"), 7);
  assert.equal(parseDigit("12"), null);
  assert.equal(parseDigit(""), null);
  const base = "https://kobashi.github.io/game-algo-lab/algorithms/";
  assert.equal(checkSubmissionUrl(`${base}game-loop.html?mode=fixed&lag=25&maxsteps=3&course=intro`, "game-loop").warn, null);
  assert.ok(checkSubmissionUrl(`${base}minimax.html?leaves=1`, "game-loop").ok === false, "別トピックの URL は不可");
  assert.ok(/既定/.test(checkSubmissionUrl(`${base}game-loop.html?course=intro`, "game-loop").warn || ""), "パラメータ無しは注意");
  const text = buildSubmissionText(ASSIGNMENTS["game-loop"], "game-loop", {
    d: 3,
    urls: { A: `${base}game-loop.html?lag=25&maxsteps=3`, B: "" },
    observe: "o",
    discuss: "c",
  });
  assert.ok(text.includes("提出課題 1: game-loop") && text.includes("d=3 → 人工遅延 L = 65 ms") && text.includes("URL B（") && text.includes("（未入力）"), "提出用テキストの形");
  assert.ok(!/`|\*\*/.test(text), "提出用テキストに記号が残らない");
  const fsmUrl = `${base}fsm.html?from=Dead&ev=Recover&to=Idle&script=Kill%2CRecover&course=intro`;
  const fsmSlip = buildSubmissionText(ASSIGNMENTS.fsm, "fsm", {
    d: null,
    urls: { A: fsmUrl },
    observe: "Recover で、元の表では Dead のまま。変更後は Idle。",
    discuss: "行き先を Idle にしたため。",
  });
  assert.deepEqual(
    fsmSlip.split("\n").filter((line) => line.startsWith("URL ")),
    [`URL A（遷移表を 1 マス変更した後の共有 URL）: ${fsmUrl}`],
  );
  const sfxAssignment = ASSIGNMENTS["sfx-events"];
  assert.equal(sfxAssignment.urls[0].label.includes("既存のイベント"), true);
  assert.ok(sfxAssignment.implementation, "sfx-events はイベント名と関数を提出する");
  const sfxSlip = buildSubmissionText(sfxAssignment, "sfx-events", {
    d: null,
    urls: {
      A: `${base}sfx-events.html?ev=Hit&freq=880&dur=0.12&gain=0.08&course=intro`,
      B: `${base}sfx-events.html?ev=Hit&freq=440&dur=0.12&gain=0.08&course=intro`,
    },
    observe: "Hit の周波数",
    discuss: "購読側で変わる",
    event: "Dash",
    code: "function soundFor(eventId) {\n  return null;\n}",
  });
  assert.ok(sfxSlip.includes("実装課題の新しいイベント名: Dash"), "提出票にイベント名が入る");
  assert.ok(sfxSlip.includes("function soundFor(eventId)"), "提出票に関数が入る");
  assert.ok(sfxSlip.includes("既存のイベントを 1 つ選んだ共有 URL"), "URL A は既存イベント");
  const rngBase = `${base}rng-seed.html`;
  const sameBad = `${rngBase}?algo=lcg&a=1&c=1&m=16&seed=1&n=48`;
  const mismatch = rngSeedUrlWarnings({ d: 0, urls: { A: sameBad, B: sameBad } });
  assert.ok(mismatch.some((w) => w.warn === "割り当てられた法と違います"));
  assert.ok(mismatch.some((w) => w.warn === "URL A と URL B が同じ設定です"));
  assert.ok(mismatch.every((w) => !/\d/.test(w.warn)), "課題11の注意文に数値を出さない");
  const paired = rngSeedUrlWarnings({
    d: 0,
    urls: {
      A: `${rngBase}?algo=lcg&a=4&c=2&m=128&seed=3&n=16`,
      B: `${rngBase}?algo=lcg&a=4&c=6&m=128&seed=3&n=16`,
    },
  });
  assert.deepEqual(paired, [], "法・シード・サンプル数が揃い、c だけ違うときは注意しない");
  const seedSplit = rngSeedUrlWarnings({
    d: 0,
    urls: {
      A: `${rngBase}?algo=lcg&a=4&c=2&m=128&seed=3&n=16`,
      B: `${rngBase}?algo=lcg&a=4&c=2&m=128&seed=9&n=16`,
    },
  });
  assert.ok(seedSplit.some((w) => w.warn === "シードが A と B で違います"));
  assert.ok(!seedSplit.some((w) => w.warn.includes("同じ設定")));
}

// --- 入門課題 9: soundFor は入力したイベント名で採点する（INTRO-SFX-02） ---
{
  const task = TOPIC_TASKS["sfx-events"];
  const starter = task.starter;
  const keep = `function soundFor(eventId) {
  if (eventId === "Jump") return { freq: 440, dur: 0.08, gain: 0.08 };
  if (eventId === "Land") return { freq: 180, dur: 0.12, gain: 0.08 };
  if (eventId === "Hit") return { freq: 220, dur: 0.1, gain: 0.1 };
  if (eventId === "Pickup") return { freq: 660, dur: 0.05, gain: 0.06 };
  if (eventId === "UI") return { freq: 880, dur: 0.03, gain: 0.05 };
  if (eventId === "Dash") return { freq: 730, dur: 0.09, gain: 0.12 };
  return null;
}
`;
  const grade = (source, eventName) => {
    const fns = compileFns(source, ["soundFor"]);
    return checkSoundFor(fns.soundFor, eventName, source);
  };
  assert.equal(grade(starter, "").ok, false, "初期コードは不合格");
  assert.equal(grade(`${starter}\n// "Dash"\n`, "Dash").ok, false, "コメントだけでは不合格");
  assert.equal(
    grade(`function soundFor(eventId) {\n  return { freq: 500, dur: 0.1, gain: 0.1 };\n}\n`, "Dash").ok,
    false,
    "すべてのイベントで同じ音は不合格"
  );
  const wide = grade(keep.replace("freq: 730", "freq: 10"), "Dash");
  assert.equal(wide.ok, false, "範囲外は不合格");
  assert.ok(wide.lines.some((line) => line.includes("40〜2000")), "範囲の規則を返す");
  const noted = `function soundFor(eventId) {
  const label = "Note";
  if (eventId === "Dash") return { freq: 730, dur: 0.09, gain: 0.12 };
  if (eventId === "Jump") return { freq: 440, dur: 0.08, gain: 0.08 };
  if (eventId === "Land") return { freq: 180, dur: 0.12, gain: 0.08 };
  if (eventId === "Hit") return { freq: 220, dur: 0.1, gain: 0.1 };
  if (eventId === "Pickup") return { freq: 660, dur: 0.05, gain: 0.06 };
  if (eventId === "UI") return { freq: 880, dur: 0.03, gain: 0.05 };
  return null;
}
`;
  const notedReport = grade(noted, "Dash");
  assert.equal(notedReport.ok, true, "無関係な文字列が先でも、指定名で合格");
  assert.deepEqual(notedReport.preview, { name: "Dash", tone: { freq: 730, dur: 0.09, gain: 0.12 } });
  assert.equal(wide.preview, null, "安全な範囲を外れた音は試聴できない");
  assert.equal(grade(starter, "Dash").preview, null, "名前ごとに音を分けてから試聴できる");
  assert.ok(notedReport.lines.some((line) => line.includes("Dash に効果音を割り当てられました")));
  assert.ok(!notedReport.lines.some((line) => line.startsWith("Note")));
  for (const changedTone of [
    "freq: 221, dur: 0.1, gain: 0.1",
    "freq: 220, dur: 0.11, gain: 0.1",
    "freq: 220, dur: 0.1, gain: 0.11",
  ]) {
    const changed = grade(noted.replace("freq: 220, dur: 0.1, gain: 0.1", changedTone), "Dash");
    assert.equal(changed.ok, false, "既存イベントの周波数・長さ・音量の変更は不合格");
    assert.equal(changed.preview, null, "既存の音を変更した実装は宝石に適用しない");
    assert.ok(changed.lines.some((line) => line.startsWith("Hit") && line.includes("初期コード")));
  }
  const replacedBranch = starter.replace(
    'if (eventId === "Hit") return { freq: 220, dur: 0.1, gain: 0.1 };',
    'if (eventId === "Dash") return { freq: 730, dur: 0.09, gain: 0.12 };'
  );
  const replaced = grade(replacedBranch, "Dash");
  assert.equal(replaced.ok, false, "既存の分岐を新イベントで置き換えると不合格");
  assert.equal(replaced.preview, null);
  assert.ok(replaced.lines.some((line) => line.startsWith("Hit")));
  const reordered = grade(noted.replace("freq: 220, dur: 0.1, gain: 0.1", "gain: .1, dur: .1, freq: 220"), "Dash");
  assert.equal(reordered.ok, true, "書き方が変わっても既存イベントの音が同じなら合格");
  assert.equal(
    grade(noted.replace("return null;", "return { freq: 200, dur: 0.2, gain: 0.05 };"), "Dash").ok,
    true,
    "未登録の名前へ別の音を返しても合格"
  );
  assert.equal(grade(keep, "Hit").ok, false, "既存名は新しいイベントにできない");
  const cheat = `${starter.slice(0, starter.lastIndexOf("return"))}if (eventId === "Unlisted") return null;\n  return { freq: 440, dur: 0.08, gain: 0.08 };\n}\n`;
  assert.equal(grade(cheat, "Dash").ok, false, "採点用の名前を特別扱いしても、指定名が同じ音なら不合格");
  const fns = compileFns(noted, ["soundFor"]);
  const applied = task.run(fns, noted, "", { eventName: "Dash" });
  assert.deepEqual(applied.preview, notedReport.preview, "入門課題で確認した音を宝石に使う");
  assert.equal(applied.ok, true);
  assert.equal(task.saveJson, false, "入門課題は提出票で提出する");
}

// --- 入門コースの詳説ページ（courses/guide-*.html）: ファイルがあり、リンク先があり、デモ URL のキーが spec にある ---
{
  const root = fileURLToPath(new URL("..", import.meta.url));
  const specKeys = (id) => {
    const text = fs.readFileSync(`${root}/js/${id}.js`, "utf8");
    return new Set([...text.matchAll(/(?:^|[\s{,])([A-Za-z][\w-]*)\s*:\s*\{\s*el:/g)].map((m) => m[1]));
  };
  const order = getCourseOrder();
  for (const [id, g] of Object.entries(GUIDES)) {
    assert.ok(order.includes(id), `guide ${id}: 入門コースのトピック`);
    const file = `${root}/${g.href}`;
    assert.ok(fs.existsSync(file), `guide ${id}: ${g.href} がある`);
    const html = fs.readFileSync(file, "utf8");
    assert.ok(html.includes(`../algorithms/${id}.html`), `guide ${id}: デモへのリンクがある`);
    for (const m of html.matchAll(/href="([^"#]+)(#[^"]*)?"/g)) {
      const href = m[1].replace(/&amp;/g, "&");
      if (/^(https?:|mailto:)/.test(href)) continue;
      const [path, query] = href.split("?");
      assert.ok(fs.existsSync(`${root}/courses/${path}`), `guide ${id}: リンク先 ${path} がある`);
      const demo = path.match(/^\.\.\/algorithms\/([\w-]+)\.html$/);
      if (demo && query) {
        const keys = specKeys(demo[1]);
        const params = [];
        for (const k of new URLSearchParams(query).keys()) {
          if (k === "course") continue;
          params.push(k);
          assert.ok(keys.has(k), `guide ${id}: デモ URL のキー "${k}" が js/${demo[1]}.js の URL spec にある`);
        }
        const hash = m[2] || "";
        const demoHtml = fs.readFileSync(`${root}/courses/${path}`, "utf8");
        const linkedControl = hash && demoHtml.includes(`id="${hash.slice(1)}"`);
        const digitField = hash === "#submit-d" && new URLSearchParams(query).get("course") === "intro" && ASSIGNMENTS[demo[1]]?.personal;
        assert.ok(hash === (params.length ? "#sim" : "") || linkedControl || digitField, `guide ${id}: デモリンクの移動先 (${href}${hash})`);
      }
    }
  }
}

// --- 共通解説と各デモの往復、従来の第12回への直リンク ---
{
  const root = fileURLToPath(new URL("..", import.meta.url));
  const guide = fs.readFileSync(`${root}/courses/guide-recursion.html`, "utf8");
  const link = 'href="../courses/guide-recursion.html"';
  for (const frames of [[], [{ title: "根" }, { title: "子" }]]) {
    assert.ok(renderCallStack({ frames }).includes(link), "コールスタックから再帰呼び出しへ");
    assert.doesNotMatch(renderCallStack({ frames, kind: "path" }), /再帰|guide-recursion/);
  }
  const stacks = ["dfs", "minimax", "alpha-beta", "tic-tac-toe", "and-or"];
  const others = ["nim", "othello-4x4", "chopsticks", "quadtree", "bvh-overview"];
  for (const topic of [...stacks, ...others]) {
    const demo = fs.readFileSync(`${root}/algorithms/${topic}.html`, "utf8");
    assert.ok(guide.includes(`href="../algorithms/${topic}.html`), `共通解説から ${topic} へ`);
    if (others.includes(topic)) assert.ok(demo.includes(link), `${topic} から共通解説へ`);
  }
  for (const page of ["intro", "cs-minimax", "guide-minimax"]) {
    const html = fs.readFileSync(`${root}/courses/${page}.html`, "utf8");
    assert.ok(html.includes('href="guide-recursion.html"'), `${page} から共通解説へ`);
  }
  assert.ok(guide.includes('href="cs-minimax.html#recursion"'));
}

// --- 入門コースの C# 解説（courses/cs-*.html）: ファイル・サンプル・リンク先があり、抜き出したコードがサンプルと一致する ---
{
  const root = fileURLToPath(new URL("..", import.meta.url));
  const order = getCourseOrder();
  const unescape = (t) =>
    t.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  const entries = Object.entries(CS_GUIDES).sort((a, b) => a[1].number - b[1].number);
  entries.forEach(([id, g], k) => {
    assert.ok(order.includes(id), `cs ${id}: 入門コースのトピック`);
    assert.equal(g.number, k + 1, `cs ${id}: 番号が 1 から連続`);
    const file = `${root}/${g.href}`;
    assert.ok(fs.existsSync(file), `cs ${id}: ${g.href} がある`);
    assert.ok(fs.existsSync(`${root}/${g.sample}`), `cs ${id}: ${g.sample} がある`);
    const html = fs.readFileSync(file, "utf8");
    if (id === "minimax") {
      assert.match(html, /<h3 id="recursion"/);
      assert.ok(html.includes('href="#recursion"'), "C# 解説の目次から再帰呼び出しへ");
    }
    assert.ok(html.includes(`data-sample="../${g.sample}"`), `cs ${id}: 全体のコードとして ${g.sample} を読み込む`);
    assert.ok(html.includes(`../algorithms/${id}.html`), `cs ${id}: デモへのリンクがある`);
    for (const m of html.matchAll(/href="([^"#]+)(#[^"]*)?"/g)) {
      const href = m[1].replace(/&amp;/g, "&");
      if (/^(https?:|mailto:)/.test(href)) continue;
      const path = href.split("?")[0];
      assert.ok(fs.existsSync(`${root}/courses/${path}`), `cs ${id}: リンク先 ${path} がある`);
    }
    // 前後のページ送り
    const prev = entries[k - 1]?.[1].href.replace(/^courses\//, "");
    const next = entries[k + 1]?.[1].href.replace(/^courses\//, "");
    const pager = html.match(/<nav class="guide-pager"[\s\S]*?<\/nav>/)?.[0] ?? "";
    if (prev) assert.ok(pager.includes(`href="${prev}"`), `cs ${id}: 前へ ${prev}`);
    if (next) assert.ok(pager.includes(`href="${next}"`), `cs ${id}: 次へ ${next}`);
    // 抜き出したコード（pre.cs-excerpt）の各行が、サンプルに同じ順で出てくる（「…」の行は省略の印）
    const sampleLines = fs.readFileSync(`${root}/${g.sample}`, "utf8").split("\n").map((l) => l.trim());
    for (const m of html.matchAll(/<pre class="code-block cs-excerpt"[^>]*>([\s\S]*?)<\/pre>/g)) {
      let from = 0;
      for (const raw of unescape(m[1]).split("\n")) {
        const line = raw.trim();
        if (!line || /^(\/\/\s*)?…/.test(line)) continue;
        const at = sampleLines.indexOf(line, from);
        assert.ok(at >= 0, `cs ${id}: 抜き出したコードの行がサンプルにない（または順番が違う）: ${line}`);
        from = at + 1;
      }
    }
  });
}

assert.equal(fineStepAttribute(5), "0.1");
assert.equal(fineStepAttribute(1), "0.1");
assert.equal(fineStepAttribute(0.1), null);
assert.equal(fineStepAttribute(0.05), null);
assert.equal(fineStepAttribute(0.01), null);
assert.equal(fineStepAttribute(null), null);
assert.equal(formatTenths(24), "24");
assert.equal(formatTenths(24.1), "24.1");
assert.equal(formatTenths(0), "0");
assert.equal(formatTenths(-39.9), "-39.9");
assert.ok(rangeFineHint(false).includes("0.1"));
assert.equal(rangeFineHint(false).includes("細かい"), false);
assert.ok(rangeFineHint(true).includes("0.1 より細かい目盛り"));

// --- 総合演習: 着地イベントは、速度を 0 にする前の垂直速度を渡す ---
{
  const canvas = {
    width: 640,
    height: 180,
    getContext() {
      return { fillStyle: "", font: "", fillRect() {}, fillText() {} };
    },
  };
  /** @type {{ name: string, speed?: number }[]} */
  const lands = [];
  const sim = createGameSim(
    /** @type {HTMLCanvasElement} */ (canvas),
    (name, payload) => {
      if (name === "Land") {
        lands.push({
          name,
          speed: Number(payload && /** @type {{ speed?: number }} */ (payload).speed),
        });
      }
    },
    { health: () => 100, timeScale: () => 1, focused: () => true },
  );
  for (let i = 0; i < 8; i++) sim.tick(1 / 60);
  assert.equal(lands.length, 0, "standing on the ground does not emit Land");
  assert.equal(sim.state().landSpeed, 0);
  sim.pressJump();
  let impact = 0;
  for (let i = 0; i < 240; i++) {
    sim.tick(1 / 60);
    const speed = sim.state().landSpeed;
    if (speed > 0) {
      impact = speed;
      assert.equal(sim.state().vy, 0, "vertical speed is cleared after the landing sample");
      break;
    }
  }
  assert.ok(impact > 40, `landing keeps the speed from just before contact, got ${impact}`);
  assert.equal(lands.length, 1);
  assert.equal(lands[0].speed, impact);
  sim.tick(1 / 60);
  assert.equal(sim.state().landSpeed, 0, "the landing speed is only for that tick");
}

console.log("smoke-platform.mjs: all assertions passed");
