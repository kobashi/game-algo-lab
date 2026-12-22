/**
 * α-β 法デモ
 * 共通基盤: js/platform/*
 */

import {
  INITIAL_TREE,
  FULL_LEAF_COUNT,
  leafIdsInOrder as leafIdsOf,
  siblingLeafSwaps,
  defaultLeafScores,
} from "./maps/alpha-beta-tree.js";
import { setPanel, renderCallStack, renderSet } from "./ds-viz.js";
import {
  createStatus,
  createResultPanel,
  createPlayback,
  loadTextSample,
  layoutTree as layoutTreeShared,
  applySvgSize,
  escapeXml,
  mountTopicShellFromDataset,
  mountGlossary,
  applyParamsToControls,
  mountShareLink,
} from "./platform/index.js";

mountTopicShellFromDataset();
mountGlossary();

const svg = document.getElementById("tree-svg");
const dsPanels = document.getElementById("ds-panels");
const btnPlay = document.getElementById("btn-play");
const btnStep = document.getElementById("btn-step");
const btnReset = document.getElementById("btn-reset");
const speedEl = document.getElementById("speed");
const leavesEl = /** @type {HTMLInputElement | null} */ (document.getElementById("ab-leaves"));
const srcEl = /** @type {HTMLInputElement | null} */ (document.getElementById("ab-src"));
const swapEl = /** @type {HTMLSelectElement | null} */ (document.getElementById("ab-swap"));
const csharpSample = document.getElementById("csharp-sample");

const setStatus = createStatus(document.getElementById("status"));
const resultPanel = createResultPanel(document.getElementById("result-compare"));

/** @typedef {'max'|'min'|'leaf'} Kind */
/** @typedef {{ id: string, label: string, kind: Kind, score?: number, children: string[] }} Node */

/** @type {Record<string, Node>} */
let nodes = {};
let rootId = "root";

/** @type {Record<string, number|null>} */
let value = {};
/**
 * 枝を残して返したとき MAX は下限（以上）、MIN は上限（以下）。
 * 葉と、子を読み切った節点は exact。
 * @type {Record<string, 'exact'|'upper'|'lower'|null>}
 */
let boundKind = {};
/** @type {Record<string, string|null>} */
let bestChild = {};
/** 位置 i の葉が、既定の木の何番目の葉から来たか */
const ORIGIN_LEAF_IDS = leafIdsOf(INITIAL_TREE);
/** @type {number[]} */
let leafOrigin = ORIGIN_LEAF_IDS.map((_, i) => i);
/** @type {Set<string>} */
let active = new Set();
/** @typedef {'alpha'|'beta'} CutKind */
const cutSymbol = /** @type {const} */ ({ alpha: "α", beta: "β" });
/** @type {Map<string, CutKind>} 省略した部分木の全節点 → カットの種類 */
const pruned = new Map();
/** @type {Set<string>} */
let proofEdges = new Set();
/** 評価した葉の数 */
let leavesVisited = 0;
/** @type {Map<string, {type: CutKind, skipped: string[], test: string}>} 判定した節点 → カットの記録 */
const cutAt = new Map();
/** @type {string[]} 結果パネルに表示する説明（発生順） */
const cuts = [];

/**
 * @type {{
 *   id: string,
 *   childIndex: number,
 *   phase: 'enter'|'loop'|'done',
 *   best: number,
 *   bestId: string|null,
 *   alpha: number,
 *   beta: number,
 *   cut?: 'α'|'β'|null
 * }[]}
 */
let callStack = [];

let finished = false;
let stepCount = 0;
/** @type {Record<string, {x:number,y:number}>} */
let layout = {};
let NODE_W = 100;
let NODE_H = 52;
const NEG_INF = -1e9;
const POS_INF = 1e9;

function fmtBound(x) {
  if (x <= NEG_INF / 2) return "−∞";
  if (x >= POS_INF / 2) return "+∞";
  return String(x);
}

function cloneTree(src) {
  rootId = src.rootId;
  nodes = {};
  for (const [id, n] of Object.entries(src.nodes)) {
    nodes[id] = {
      id: n.id,
      label: n.label,
      kind: n.kind,
      score: n.score,
      children: n.children ? [...n.children] : [],
    };
  }
}

function kindLabel(kind) {
  if (kind === "max") return "MAX";
  if (kind === "min") return "MIN";
  return "葉";
}

function resetState() {
  stopAuto();
  finished = false;
  stepCount = 0;
  leavesVisited = 0;
  cutAt.clear();
  cuts.length = 0;
  value = {};
  boundKind = {};
  bestChild = {};
  active = new Set();
  pruned.clear();
  proofEdges = new Set();
  for (const id of Object.keys(nodes)) {
    value[id] = null;
    boundKind[id] = null;
    bestChild[id] = null;
  }
  callStack = [
    {
      id: rootId,
      childIndex: 0,
      phase: "enter",
      best: NEG_INF,
      bestId: null,
      alpha: NEG_INF,
      beta: POS_INF,
      cut: null,
    },
  ];
  resultPanel.hide();
  setStatus("準備完了 — α=−∞, β=+∞ で AlphaBeta(根) を開始");
  relayout();
  draw();
  updateDs();
}

/** 左から順（子の並び順）の葉 id */
function leafIdsInOrder(src) {
  return leafIdsOf(src);
}

function defaultLeavesString() {
  return defaultLeafScores().join(",");
}

function identityOrigin() {
  return ORIGIN_LEAF_IDS.map((_, i) => i);
}

/**
 * 隠し欄の元の並びを読む。壊れていれば位置どおりに戻す。
 * @returns {string | null}
 */
function applyOrigin() {
  const n = ORIGIN_LEAF_IDS.length;
  const raw = String(srcEl?.value ?? "").trim();
  if (raw === "") {
    leafOrigin = identityOrigin();
    if (srcEl) srcEl.value = leafOrigin.join(",");
    return null;
  }
  const parts = raw.split(",").map((t) => t.trim() === "" ? NaN : Number(t));
  const seen = new Set(parts);
  const ok = parts.length === n
    && parts.every((v) => Number.isInteger(v) && v >= 0 && v < n)
    && seen.size === n;
  if (!ok) {
    leafOrigin = identityOrigin();
    if (srcEl) srcEl.value = leafOrigin.join(",");
    return "葉の元の並びを読み取れなかったので、位置どおりに戻しました。";
  }
  leafOrigin = parts;
  if (srcEl) srcEl.value = parts.join(",");
  return null;
}

function originLeafIdsUnder(nodeId) {
  const allPos = leafIdsInOrder({ rootId, nodes });
  return leafIdsInOrder({ rootId: nodeId, nodes }).map((id) => {
    const idx = allPos.indexOf(id);
    return ORIGIN_LEAF_IDS[leafOrigin[idx]];
  });
}

/** この位置に来ている、既定の木の節点名。部分木が既定のどれとも一致しなければ null */
function originLabel(nodeId) {
  const originIds = originLeafIdsUnder(nodeId);
  const set = new Set(originIds);
  if (set.size !== originIds.length) return null;
  for (const n of Object.values(INITIAL_TREE.nodes)) {
    const leaves = leafIdsInOrder({ rootId: n.id, nodes: INITIAL_TREE.nodes });
    if (leaves.length === set.size && leaves.every((id) => set.has(id))) return n.label;
  }
  return null;
}

function compactLabel(label) {
  return String(label).replace(/\s+/g, "");
}

/** 位置の名前。元の手と違うときだけ「手L（元の手R）」の形にする */
function moveCaption(id) {
  const pos = nodes[id]?.label ?? "";
  const origin = originLabel(id);
  if (origin && origin !== pos) return `${compactLabel(pos)}（元の${compactLabel(origin)}）`;
  return pos;
}

function originShifted() {
  return Object.keys(nodes).some((id) => {
    const origin = originLabel(id);
    return origin != null && origin !== nodes[id].label;
  });
}

/**
 * 図・一覧・コールスタックで使う戻り値の文言。
 * @param {string} id
 * @returns {string}
 */
function returnedText(id) {
  const v = value[id];
  if (v === null) return "";
  if (boundKind[id] === "upper") return `${v}以下`;
  if (boundKind[id] === "lower") return `${v}以上`;
  return `v=${v}`;
}

/**
 * 入力欄の葉の値を木に載せる（URL の `leaves` と同じ書式）。数が合わない・数値でないときは既定に戻す
 * @returns {string | null} 警告文
 */
function applyLeaves() {
  const ids = leafIdsInOrder(INITIAL_TREE);
  const tokens = String(leavesEl?.value ?? "").split(",").map((t) => t.trim());
  const nums = tokens.map((t) => (t === "" ? NaN : Number(t)));
  if (tokens.length !== ids.length || nums.some((n) => !Number.isFinite(n))) {
    if (leavesEl) leavesEl.value = defaultLeavesString();
    return tokens.length !== ids.length
      ? `⚠ 葉の評価値が${ids.length}個ではありません（入力は${tokens.length}個）。既定の木に戻しました。`
      : "⚠ 葉の評価値を数値として解釈できません。既定の木に戻しました。";
  }
  ids.forEach((id, i) => {
    nodes[id].score = nums[i];
  });
  return null;
}

/** @returns {string | null} 警告文 */
function loadInitial() {
  cloneTree(INITIAL_TREE);
  const leafWarning = applyLeaves();
  if (leafWarning && srcEl) srcEl.value = identityOrigin().join(",");
  const originWarning = applyOrigin();
  resetState();
  return [leafWarning, originWarning].filter(Boolean).join(" ") || null;
}

function relayout() {
  const shifted = originShifted();
  const packed = layoutTreeShared(nodes, rootId, shifted
    ? { nodeWidth: 112, nodeHeight: 66, gapX: 12, gapY: 88, pad: 28 }
    : { nodeWidth: 100, nodeHeight: 52, gapX: 14, gapY: 78, pad: 28 });
  layout = packed.layout;
  NODE_W = packed.nodeWidth;
  NODE_H = packed.nodeHeight;
  applySvgSize(svg, packed.width, packed.height);
}

function nodeClass(id) {
  const n = nodes[id];
  const parts = ["andor-node", "mm-node", `kind-${n.kind}`];
  if (active.has(id)) parts.push("is-active");
  if (value[id] !== null) parts.push("is-valued");
  if (pruned.has(id)) parts.push("is-pruned");
  const cut = pruned.get(id) ?? cutAt.get(id)?.type;
  if (cut) parts.push(`cut-${cut}`);
  return parts.join(" ");
}

function draw() {
  if (!svg) return;
  const edges = [];
  const nodeEls = [];

  for (const n of Object.values(nodes)) {
    for (const cid of n.children) {
      if (!nodes[cid]) continue;
      const a = layout[n.id];
      const b = layout[cid];
      if (!a || !b) continue;
      const edgeKey = `${n.id}->${cid}`;
      const isProof = proofEdges.has(edgeKey);
      const cut = pruned.get(cid);
      edges.push(
        `<line class="andor-edge${isProof ? " is-proof" : ""}${cut ? ` is-pruned-edge cut-${cut}` : ""}" x1="${a.x}" y1="${a.y + NODE_H / 2 - 4}" x2="${b.x}" y2="${b.y - NODE_H / 2 + 4}" />`
      );
    }
  }

  for (const n of Object.values(nodes)) {
    const p = layout[n.id];
    if (!p) continue;
    const x = p.x - NODE_W / 2;
    const y = p.y - NODE_H / 2;
    const rx = n.kind === "max" ? 16 : n.kind === "min" ? 8 : 6;
    let badge = kindLabel(n.kind);
    const decision = cutAt.get(n.id);
    const skippedBy = pruned.get(n.id);
    if (decision) badge += ` · ${cutSymbol[decision.type]}カット`;
    if (skippedBy) badge = `${cutSymbol[skippedBy]}カットで省略`;
    let scoreText = "";
    if (n.kind === "leaf") {
      scoreText = stepCount === 0 ? String(n.score ?? 0) : String(value[n.id] ?? "？");
    } else if (value[n.id] !== null) {
      scoreText = returnedText(n.id);
    } else {
      scoreText = "v=?";
    }
    const origin = originLabel(n.id);
    const showOrigin = origin != null && origin !== n.label;
    const kindY = showOrigin ? p.y - 22 : p.y - 12;
    const labelY = showOrigin ? p.y - 8 : p.y + 2;
    const scoreY = showOrigin ? p.y + 22 : p.y + 16;
    const originLine = showOrigin
      ? `<text class="ab-origin" x="${p.x}" y="${p.y + 6}">${escapeXml(`元:${compactLabel(origin)}`)}</text>`
      : "";

    nodeEls.push(`
      <g class="${nodeClass(n.id)}" data-id="${n.id}">
        <rect x="${x}" y="${y}" width="${NODE_W}" height="${NODE_H}" rx="${rx}" ry="${rx}" />
        <text class="andor-kind" x="${p.x}" y="${kindY}">${badge}</text>
        <text class="andor-label" x="${p.x}" y="${labelY}">${escapeXml(n.label)}</text>
        ${originLine}
        <text class="mm-score" x="${p.x}" y="${scoreY}">${escapeXml(scoreText)}</text>
      </g>
    `);
  }

  svg.innerHTML = `<g class="andor-edges">${edges.join("")}</g><g class="andor-nodes">${nodeEls.join("")}</g>`;
  for (const type of ["alpha", "beta"]) {
    const rows = [];
    for (const [id, cut] of cutAt) {
      if (cut.type !== type) continue;
      rows.push(`${nodes[id].label}（${cut.test}）→ ${cut.skipped.map((cid) => nodes[cid].label).join("、")} を省略`);
    }
    document.getElementById(`ab-${type}-cuts`).textContent = rows.join(" ／ ") || (finished ? "なし" : "まだなし");
  }
}

function updateDs() {
  if (!dsPanels) return;
  const frames = callStack.map((f) => {
    const n = nodes[f.id];
    return {
      title: `AB(${n.label})`,
      detail: `${kindLabel(n.kind)} · α=${fmtBound(f.alpha)} β=${fmtBound(f.beta)} · best=${fmtBound(f.best)} · ${f.phase}${
        f.cut ? ` · ${f.cut}カット` : ""
      }${value[f.id] !== null ? ` → ${returnedText(f.id)}` : ""}`,
    };
  });

  const decided = Object.keys(nodes)
    .filter((id) => value[id] !== null)
    .map((id) => `${nodes[id].label}: ${returnedText(id)}${boundKind[id] === "exact" ? "（正確）" : ""}`);

  const prunedList = [...pruned].map(([id, type]) => `${cutSymbol[type]}カット · ${nodes[id].label}`);

  setPanel(
    dsPanels,
    renderCallStack({
      label: "コールスタック（α-β）",
      frames,
      emptyText: "（探索終了）",
    }) +
      renderSet({
        label: "返した値",
        typeNote: "節点 → 数",
        items: decided,
      }) +
      renderSet({
        label: "枝刈りされた節点",
        typeNote: "未評価",
        items: prunedList,
        emptyText: "（まだなし）",
      })
  );
}

function markProof(id) {
  if (value[id] === null) return;
  const n = nodes[id];
  if (n.kind === "leaf") return;
  const bc = bestChild[id];
  if (bc) {
    proofEdges.add(`${id}->${bc}`);
    markProof(bc);
  }
}

function markSubtreePruned(id, type) {
  pruned.set(id, type);
  for (const cid of nodes[id].children) {
    markSubtreePruned(cid, type);
  }
}

function finishRoot() {
  finished = true;
  stopAuto();
  markProof(rootId);
  draw();
  const v = value[rootId];
  const move = bestChild[rootId] ? moveCaption(bestChild[rootId]) : "—";
  resultPanel.show(`
    <h3>結果（α-β 法）</h3>
    <ul>
      <li><strong>根の評価値 v</strong>: ${v}（正確な値。素の Min-Max と同じ）</li>
      <li><strong>最善手</strong>: ${escapeXml(move)}</li>
      <li><strong>評価した葉</strong>: ${leavesVisited} / 全葉 ${FULL_LEAF_COUNT}</li>
      <li><strong>カット回数</strong>: ${cuts.length}</li>
      <li><strong>ステップ数</strong>: ${stepCount}</li>
    </ul>
    ${cuts.length
      ? `<ul aria-label="今回省略した枝">${cuts.map((cut) => `<li>${escapeXml(cut)}</li>`).join("")}</ul>`
      : '<p class="result-verdict">今回は省略した枝がありません。</p>'}
    <p class="result-note">
      α は MAX がすでに確保した値、β は MIN がすでに抑えられる値。どちらかの条件を満たすと、根の答えを変えない残りの枝を省けます。
      木: <code>js/maps/alpha-beta-tree.js</code>
    </p>
  `);
  setStatus(
    `完了 — v=${v}、葉 ${leavesVisited}/${FULL_LEAF_COUNT}、カット ${cuts.length}`
  );
}

function initBest(kind) {
  return kind === "min" ? POS_INF : NEG_INF;
}

/**
 * 直前の子の結果を best / α / β に反映し、カット判定。
 * @returns {boolean} カットして done にしたら true
 */
function absorbChild(frame, n) {
  if (frame.childIndex <= 0) return false;
  const prevId = n.children[frame.childIndex - 1];
  const childV = value[prevId];
  if (childV === null) return false;

  const isMax = n.kind === "max";
  if (isMax ? childV > frame.best : childV < frame.best) {
    frame.best = childV;
    frame.bestId = prevId;
  }
  const bound = isMax ? frame.beta : frame.alpha;
  const canCut = isMax ? frame.best >= bound : frame.best <= bound;
  if (canCut && frame.childIndex < n.children.length) {
    const type = isMax ? "beta" : "alpha";
    frame.cut = cutSymbol[type];
    value[frame.id] = frame.best;
    boundKind[frame.id] = isMax ? "lower" : "upper";
    bestChild[frame.id] = frame.bestId;
    frame.phase = "done";
    const skipped = n.children.slice(frame.childIndex);
    skipped.forEach((id) => markSubtreePruned(id, type));
    const symbol = frame.cut;
    const comparison = isMax ? "≥" : "≤";
    const detail = `${symbol} カット · ${n.label} で ${frame.best} ${comparison} ${symbol}=${fmtBound(bound)}。返した値は${returnedText(frame.id)}。省略した枝は ${skipped.map((id) => nodes[id].label).join("、")}。`;
    cuts.push(detail);
    cutAt.set(frame.id, { type, skipped, test: `${frame.best} ${comparison} ${fmtBound(bound)}` });
    setStatus(detail);
    return true;
  }
  if (isMax) frame.alpha = Math.max(frame.alpha, frame.best);
  else frame.beta = Math.min(frame.beta, frame.best);
  return false;
}

function stepOnce() {
  if (finished) return false;
  if (callStack.length === 0) {
    finishRoot();
    return false;
  }

  if (stepCount === 0) leavesEl?.closest("details")?.removeAttribute("open");
  stepCount += 1;
  const frame = callStack[callStack.length - 1];
  const n = nodes[frame.id];
  active.add(frame.id);

  if (frame.phase === "enter") {
    if (n.kind === "leaf") {
      value[frame.id] = n.score ?? 0;
      boundKind[frame.id] = "exact";
      frame.best = value[frame.id];
      leavesVisited += 1;
      frame.phase = "done";
      setStatus(
        `葉「${n.label}」→ ${value[frame.id]}  （α=${fmtBound(frame.alpha)} β=${fmtBound(frame.beta)}）`
      );
      draw();
      updateDs();
      return true;
    }
    frame.phase = "loop";
    frame.childIndex = 0;
    frame.best = initBest(n.kind);
    frame.bestId = null;
    frame.cut = null;
    setStatus(
      `${kindLabel(n.kind)}「${n.label}」入場  α=${fmtBound(frame.alpha)} β=${fmtBound(frame.beta)}`
    );
    draw();
    updateDs();
    return true;
  }

  if (frame.phase === "loop") {
    if (absorbChild(frame, n)) {
      draw();
      updateDs();
      return true;
    }

    if (frame.childIndex < n.children.length) {
      const cid = n.children[frame.childIndex];
      frame.childIndex += 1;
      callStack.push({
        id: cid,
        childIndex: 0,
        phase: "enter",
        best: initBest(nodes[cid].kind === "leaf" ? "max" : nodes[cid].kind),
        bestId: null,
        alpha: frame.alpha,
        beta: frame.beta,
        cut: null,
      });
      setStatus(
        `${kindLabel(n.kind)}「${n.label}」→ AB(${nodes[cid].label})  α=${fmtBound(frame.alpha)} β=${fmtBound(frame.beta)}`
      );
      draw();
      updateDs();
      return true;
    }

    value[frame.id] = frame.best;
    boundKind[frame.id] = "exact";
    bestChild[frame.id] = frame.bestId;
    frame.phase = "done";
    setStatus(
      `${kindLabel(n.kind)}「${n.label}」→ ${returnedText(frame.id)}` +
        (frame.bestId ? `（${nodes[frame.bestId].label}）` : "")
    );
    draw();
    updateDs();
    return true;
  }

  if (frame.phase === "done") {
    active.delete(frame.id);
    callStack.pop();
    if (callStack.length === 0) {
      finishRoot();
      updateDs();
      return false;
    }
    const parent = callStack[callStack.length - 1];
    setStatus(
      `return → 親 AB(${nodes[parent.id].label}) へ（${n.label} ${returnedText(frame.id)}）`
    );
    draw();
    updateDs();
    return true;
  }

  return false;
}

const playback = createPlayback({
  btnPlay: /** @type {HTMLButtonElement | null} */ (btnPlay),
  speedEl: /** @type {HTMLInputElement | null} */ (speedEl),
  onTick: () => stepOnce(),
  defaultDelayMs: 200,
});

function stopAuto() {
  playback.stop();
}

btnPlay?.addEventListener("click", () => {
  playback.toggle(() => {
    if (finished) loadInitial();
  });
});
btnStep?.addEventListener("click", () => {
  playback.stop();
  if (finished) loadInitial();
  stepOnce();
});
btnReset?.addEventListener("click", () => {
  loadInitial();
  setStatus("探索をリセットしました（葉の値は維持）");
});
if (leavesEl) leavesEl.value = defaultLeavesString();
if (srcEl) srcEl.value = identityOrigin().join(",");
const urlSpec = {
  leaves: { el: leavesEl, kind: "text", shareAlways: true },
  src: {
    el: srcEl,
    kind: "text",
    shareAlways: () => leafOrigin.some((v, i) => v !== i),
  },
  speed: { el: speedEl, kind: "range" },
};
mountShareLink({
  spec: urlSpec,
  button: document.getElementById("btn-copy-url"),
  statusEl: document.getElementById("status"),
});
const urlResult = applyParamsToControls(urlSpec);
const leafWarning = loadInitial();
if (urlResult.warning || leafWarning) {
  setStatus([urlResult.warning, leafWarning].filter(Boolean).join(" "));
}
// URL の値を入れるときにも change が起きるので、受け取りは初期化の後に付ける
leavesEl?.addEventListener("change", () => {
  const warning = loadInitial();
  if (warning) setStatus(warning);
});
if (swapEl && leavesEl && srcEl) {
  const swaps = siblingLeafSwaps();
  swaps.forEach((swap, i) => swapEl.add(new Option(swap.label, String(i))));
  document.getElementById("btn-ab-swap")?.addEventListener("click", () => {
    const swap = swaps[swapEl.selectedIndex];
    if (!swap) return;
    const scores = leafIdsInOrder({ rootId, nodes }).map((id) => nodes[id].score);
    const origin = leafOrigin.slice();
    swap.left.forEach((left, i) => {
      const right = swap.right[i];
      [scores[left], scores[right]] = [scores[right], scores[left]];
      [origin[left], origin[right]] = [origin[right], origin[left]];
    });
    leavesEl.value = scores.join(",");
    srcEl.value = origin.join(",");
    loadInitial();
    setStatus(`${swap.label} を入れ替えました。節点の名前は位置のままです。「再生」で比べましょう。`);
  });
  document.getElementById("btn-ab-default")?.addEventListener("click", () => {
    leavesEl.value = defaultLeavesString();
    srcEl.value = identityOrigin().join(",");
    loadInitial();
    setStatus("既定の並びに戻しました");
  });
}
loadTextSample(
  "../samples/AlphaBetaExample.cs",
  csharpSample,
  "// samples/AlphaBetaExample.cs を読み込めませんでした。"
);
