/**
 * Min-Max 探索デモ
 * 共通基盤: js/platform/*
 */

import { INITIAL_TREE } from "./maps/minimax-tree.js";
import { MINIMAX_ASSIGNMENT_LEAVES } from "./maps/minimax-assignment.js";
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
  applyParamsToControls,
  mountShareLink,
  bindSpeedScaleControl,
  delayFromSpeedScale,
  mountGlossary,
  parseDigit,
} from "./platform/index.js";

mountTopicShellFromDataset();
mountGlossary();

const svg = document.getElementById("tree-svg");
const dsPanels = document.getElementById("ds-panels");
const btnPlay = document.getElementById("btn-play");
const btnStep = document.getElementById("btn-step");
const btnReset = document.getElementById("btn-reset");
const speedEl = document.getElementById("speed");
const leavesEl = /** @type {HTMLInputElement | null} */ (
  document.getElementById("mm-leaves")
);
const depthEl = /** @type {HTMLSelectElement | null} */ (
  document.getElementById("mm-depth")
);
const evalEl = /** @type {HTMLSelectElement | null} */ (
  document.getElementById("mm-eval")
);
const loopEl = /** @type {HTMLInputElement | null} */ (
  document.getElementById("loop")
);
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
/** @type {Record<string, string|null>} 最善の子 id */
let bestChild = {};
/** @type {Set<string>} */
let active = new Set();
/** @type {Set<string>} */
let proofEdges = new Set();
/** @type {Set<string>} */
let cutOff = new Set();

/**
 * @type {{
 *   id: string,
 *   childIndex: number,
 *   phase: 'enter'|'loop'|'done',
 *   best: number,
 *   bestId: string|null,
 *   depthLeft: number
 * }[]}
 */
let callStack = [];

let finished = false;
let stepCount = 0;
/** @type {number | null} */
let prevRootV = null;
/** @type {Record<string, {x:number,y:number}>} */
let layout = {};
let NODE_W = 100;
let NODE_H = 48;
const NEG_INF = -1e9;
const POS_INF = 1e9;

/**
 * @param {Record<string, { kind: string, children?: string[] }>} nodeMap
 * @param {string} rid
 */
function collectLeaves(nodeMap, rid) {
  /** @type {{ kind: string, score?: number, children?: string[] }[]} */
  const out = [];
  function walk(id) {
    const n = nodeMap[id];
    if (!n) return;
    if (n.kind === "leaf") out.push(n);
    else for (const c of n.children || []) walk(c);
  }
  walk(rid);
  return out;
}

function defaultLeavesString() {
  return collectLeaves(INITIAL_TREE.nodes, INITIAL_TREE.rootId)
    .map((n) => String(n.score ?? 0))
    .join(",");
}

function expectedLeafCount() {
  return collectLeaves(INITIAL_TREE.nodes, INITIAL_TREE.rootId).length;
}

/**
 * @param {string} raw
 * @param {number} expected
 * @returns {{ ok: true, scores: number[] } | { ok: false, reason: "count"|"parse", count: number }}
 */
function parseLeaves(raw, expected) {
  const tokens = String(raw).split(",");
  if (tokens.length !== expected) {
    return { ok: false, reason: "count", count: tokens.length };
  }
  /** @type {number[]} */
  const scores = [];
  for (const t of tokens) {
    const s = t.trim();
    if (s === "") return { ok: false, reason: "parse", count: tokens.length };
    const n = Number(s);
    if (!Number.isFinite(n)) {
      return { ok: false, reason: "parse", count: tokens.length };
    }
    scores.push(n);
  }
  return { ok: true, scores };
}

function maxDepthLimit() {
  const n = Number(depthEl?.value ?? 3);
  return n === 1 || n === 2 || n === 3 ? n : 3;
}

/**
 * 打ち切りの評価方式。既定は "avg"（配下の葉の平均で見積もる）。
 * "zero" は比較用（0 固定）。
 * @returns {"avg"|"zero"}
 */
function readEvalMode() {
  return evalEl?.value === "zero" ? "zero" : "avg";
}

/**
 * 打ち切り節点の配下にある葉の評価値の平均（評価関数の例）。
 * @param {string} id
 */
function averageLeavesUnder(id) {
  const leaves = collectLeaves(nodes, id);
  if (!leaves.length) return 0;
  const sum = leaves.reduce((s, l) => s + (l.score ?? 0), 0);
  return sum / leaves.length;
}

/**
 * 打ち切り節点の見積もり値（選択中の評価方式による）。
 * @param {string} id
 */
function estimateOnCutoff(id) {
  return readEvalMode() === "zero" ? 0 : averageLeavesUnder(id);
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

/**
 * 入力欄の葉スコアをクローンした木へ載せる。失敗時は既定の木に戻す。
 * @returns {string | null} 警告文（問題なければ null）
 */
function applyCurrentLeaves() {
  const expected = expectedLeafCount();
  const parsed = parseLeaves(leavesEl?.value ?? "", expected);
  if (!parsed.ok) {
    cloneTree(INITIAL_TREE);
    if (leavesEl) leavesEl.value = defaultLeavesString();
    if (parsed.reason === "count") {
      return `⚠ 葉の評価値が${expected}個ではありません（入力は${parsed.count}個）。既定の木に戻しました。`;
    }
    return "⚠ 葉の評価値を数値として解釈できません。既定の木に戻しました。";
  }
  cloneTree(INITIAL_TREE);
  const leaves = collectLeaves(nodes, rootId);
  for (let i = 0; i < leaves.length; i++) {
    leaves[i].score = parsed.scores[i];
  }
  return null;
}

function kindLabel(kind) {
  if (kind === "max") return "MAX";
  if (kind === "min") return "MIN";
  return "葉";
}

function resetSearch() {
  finished = false;
  stepCount = 0;
  value = {};
  bestChild = {};
  active = new Set();
  proofEdges = new Set();
  cutOff = new Set();
  for (const id of Object.keys(nodes)) {
    value[id] = null;
    bestChild[id] = null;
  }
  callStack = [
    {
      id: rootId,
      childIndex: 0,
      phase: "enter",
      best: nodes[rootId].kind === "min" ? POS_INF : NEG_INF,
      bestId: null,
      depthLeft: maxDepthLimit(),
    },
  ];
  resultPanel.hide();
}

function resetState() {
  stopAuto();
  resetSearch();
  const limit = maxDepthLimit();
  const evalMode = readEvalMode();
  const depthNote =
    limit < 3
      ? evalMode === "zero"
        ? `深さ制限 ${limit}（打ち切りは評価 0 固定）`
        : `深さ制限 ${limit}（打ち切りは教材用に配下の設定値を平均）`
      : "深さ制限なし（葉まで）";
  setStatus(`準備完了 — ${depthNote}。再生または 1ステップで Minimax(根) を開始`);
  relayout();
  draw();
  updateDs();
}

function relayout() {
  const packed = layoutTreeShared(nodes, rootId, {
    nodeWidth: 124,
    nodeHeight: 72,
    gapX: 14,
    gapY: 104,
    pad: 24,
  });
  layout = packed.layout;
  NODE_W = packed.nodeWidth;
  NODE_H = packed.nodeHeight;
  applySvgSize(svg, packed.width, packed.height, { fit: false });
  if (svg) {
    const w = Math.round(packed.width);
    const h = Math.round(packed.height);
    svg.style.width = `${w}px`;
    svg.style.height = `${h}px`;
    svg.style.maxWidth = "none";
  }
}

function nodeClass(id) {
  const n = nodes[id];
  const parts = ["andor-node", "mm-node", `kind-${n.kind}`];
  if (active.has(id)) parts.push("is-active");
  if (value[id] !== null) parts.push("is-valued");
  if (cutOff.has(id)) parts.push("is-cutoff");
  return parts.join(" ");
}

function revealActive() {
  const viewport = document.getElementById("tree-viewport");
  if (!viewport || !svg) return;
  const currentId = callStack.length ? callStack[callStack.length - 1].id : rootId;
  const g = svg.querySelector(`.andor-node[data-id="${currentId}"]`);
  if (!g) return;
  const nodeRect = g.getBoundingClientRect();
  const viewRect = viewport.getBoundingClientRect();
  const pad = 16;
  if (nodeRect.top < viewRect.top + pad) {
    viewport.scrollTop -= viewRect.top + pad - nodeRect.top;
  } else if (nodeRect.bottom > viewRect.bottom - pad) {
    viewport.scrollTop += nodeRect.bottom - (viewRect.bottom - pad);
  }
  if (nodeRect.left < viewRect.left + pad) {
    viewport.scrollLeft -= viewRect.left + pad - nodeRect.left;
  } else if (nodeRect.right > viewRect.right - pad) {
    viewport.scrollLeft += nodeRect.right - (viewRect.right - pad);
  }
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
      edges.push(
        `<line class="andor-edge${isProof ? " is-proof" : ""}" x1="${a.x}" y1="${a.y + NODE_H / 2 - 4}" x2="${b.x}" y2="${b.y - NODE_H / 2 + 4}" />`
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
    let scoreText = "";
    if (n.kind === "leaf") {
      scoreText = stepCount === 0 ? String(n.score ?? 0) : String(value[n.id] ?? "？");
    } else if (cutOff.has(n.id) && value[n.id] !== null) {
      scoreText = `打切 ${value[n.id]}`;
    } else if (value[n.id] !== null) {
      scoreText = `v=${value[n.id]}`;
    } else {
      scoreText = "v=?";
    }

    nodeEls.push(`
      <g class="${nodeClass(n.id)}" data-id="${n.id}">
        <rect x="${x}" y="${y}" width="${NODE_W}" height="${NODE_H}" rx="${rx}" ry="${rx}" />
        <text class="andor-kind" x="${p.x}" y="${p.y - 20}">${badge}</text>
        <text class="andor-label" x="${p.x}" y="${p.y + 1}">${escapeXml(n.label)}</text>
        <text class="mm-score" x="${p.x}" y="${p.y + 22}">${escapeXml(scoreText)}</text>
      </g>
    `);
  }

  svg.innerHTML = `<g class="andor-edges">${edges.join("")}</g><g class="andor-nodes">${nodeEls.join("")}</g>`;
  revealActive();
  svg.querySelectorAll(".kind-leaf").forEach((g) => {
    g.addEventListener("click", () => {
      const id = g.getAttribute("data-id");
      if (!id || !nodes[id] || nodes[id].kind !== "leaf") return;
      nodes[id].score = (nodes[id].score ?? 0) + 1;
      const leaves = collectLeaves(nodes, rootId);
      if (leavesEl) leavesEl.value = leaves.map((n) => String(n.score ?? 0)).join(",");
      resetState();
      setStatus(`葉「${nodes[id].label}」を ${nodes[id].score} に（クリックで +1）`);
    });
    g.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      const id = g.getAttribute("data-id");
      if (!id || !nodes[id] || nodes[id].kind !== "leaf") return;
      nodes[id].score = (nodes[id].score ?? 0) - 1;
      const leaves = collectLeaves(nodes, rootId);
      if (leavesEl) leavesEl.value = leaves.map((n) => String(n.score ?? 0)).join(",");
      resetState();
      setStatus(`葉「${nodes[id].label}」を ${nodes[id].score} に（右クリックで −1）`);
    });
  });
}

function updateDs() {
  if (!dsPanels) return;
  const frames = callStack.map((f) => {
    const n = nodes[f.id];
    const bestStr =
      f.best <= NEG_INF / 2
        ? "−∞"
        : f.best >= POS_INF / 2
          ? "+∞"
          : String(f.best);
    return {
      title: `Minimax(${n.label})`,
      detail: `${kindLabel(n.kind)} · ${f.phase} · d=${f.depthLeft} · best=${bestStr} · 子#${f.childIndex}${
        value[f.id] !== null ? ` → v=${value[f.id]}` : ""
      }`,
    };
  });

  const decided = Object.keys(nodes)
    .filter((id) => value[id] !== null)
    .map((id) => `${nodes[id].label}: ${value[id]}`);

  setPanel(
    dsPanels,
    renderCallStack({
      label: "コールスタック（Minimax）",
      frames,
      emptyText: "（探索終了）",
    }) +
      renderSet({
        label: "確定した評価値 v",
        typeNote: "節点 → 数",
        items: decided,
      })
  );
}

function markProof(id) {
  if (value[id] === null) return;
  const n = nodes[id];
  if (n.kind === "leaf" || cutOff.has(id)) return;
  const bc = bestChild[id];
  if (bc) {
    proofEdges.add(`${id}->${bc}`);
    markProof(bc);
  }
}

function isDefaultAssignment() {
  return (
    (leavesEl?.value ?? "") === defaultLeavesString() && maxDepthLimit() === 3
  );
}

function finishRoot() {
  finished = true;
  markProof(rootId);
  draw();
  const v = value[rootId];
  const prev = prevRootV;
  prevRootV = v;
  const delta =
    prev == null
      ? "（前回なし）"
      : prev === v
        ? `${prev} → ${v}（変わらず）`
        : `${prev} → ${v}`;
  // 根の値と同じ値の子が複数あれば同点。表示上は左の手を採用するが、
  // 「差が付かず選べない」ことが分かるように同点の手を並べて示す。
  const tied = (nodes[rootId]?.children ?? []).filter(
    (c) => value[c] !== null && value[c] === v
  );
  const move = bestChild[rootId]
    ? tied.length > 1
      ? `${nodes[bestChild[rootId]].label}（同点: ${tied
          .map((c) => nodes[c].label)
          .join(" / ")}。差が付かないので左の手を採用）`
      : nodes[bestChild[rootId]].label
    : "—";
  const limit = maxDepthLimit();
  const hand =
    isDefaultAssignment()
      ? `手計算: 手L=min(5,9)=5、手M=min(4,3)=3、手R=min(8,7)=7 → 根 max(5,3,7)=7（手 R）。
      相手は自分に不利な手を選ぶ前提です。`
      : limit < 3
        ? readEvalMode() === "zero"
          ? `深さ制限 ${limit} のため、残りの深さが 0 になった非葉は評価 0 で打ち切りました。`
          : `深さ ${limit} で探索を止めました。この教材では、そこから先の葉に設定した点数の平均を見積もりに使います。探索は葉まで進まないので、葉は「？」のままです。`
        : "葉の値を max / min で吸い上げた結果です。選ばれない枝の葉を変えても根が変わらないことがあります。";
  resultPanel.show(`
    <h3>結果（Min-Max）</h3>
    <ul>
      <li><strong>根の評価値 v</strong>: ${v}　前回比較: ${delta}</li>
      <li><strong>最善手</strong>: ${move}</li>
      <li><strong>深さ制限</strong>: ${limit === 3 ? "なし（3）" : String(limit)}</li>
      ${
        limit < 3
          ? `<li><strong>打ち切りの評価</strong>: ${readEvalMode() === "zero" ? "0 固定（比較用）" : "教材用の見積もり（配下の設定値の平均）"}</li>`
          : ""
      }
      <li><strong>ステップ数</strong>: ${stepCount}</li>
    </ul>
    <p class="result-verdict">${hand}</p>
    <p class="result-note">
      素の Min-Max は全子を読みます。次の α-β 法では不要な枝を切れます。
      木は <code>js/maps/minimax-tree.js</code>。
    </p>
  `);
  setStatus(`完了 — v=${v}、最善=${move} / ステップ ${stepCount}`);
}

function initBest(kind) {
  return kind === "min" ? POS_INF : NEG_INF;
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
      frame.best = value[frame.id];
      frame.phase = "done";
      setStatus(`葉「${n.label}」→ 評価 ${value[frame.id]}`);
      draw();
      updateDs();
      return true;
    }
    if (frame.depthLeft <= 0) {
      const mode = readEvalMode();
      const est = estimateOnCutoff(frame.id);
      value[frame.id] = est;
      frame.best = est;
      frame.phase = "done";
      cutOff.add(frame.id);
      setStatus(
        mode === "zero"
          ? `深さ制限により「${n.label}」を打ち切り → 評価 0（固定）`
          : `深さ制限により「${n.label}」を打ち切り → 評価 ${est}（教材用に配下の設定値を平均。葉には進みません）`
      );
      draw();
      updateDs();
      return true;
    }
    frame.phase = "loop";
    frame.childIndex = 0;
    frame.best = initBest(n.kind);
    frame.bestId = null;
    setStatus(
      `${kindLabel(n.kind)}「${n.label}」に入場 — 子を左から評価（残り深さ ${frame.depthLeft}）`
    );
    draw();
    updateDs();
    return true;
  }

  if (frame.phase === "loop") {
    // 直前の子の結果を取り込み
    if (frame.childIndex > 0) {
      const prevId = n.children[frame.childIndex - 1];
      const childV = value[prevId];
      if (childV !== null) {
        if (n.kind === "max") {
          if (childV > frame.best) {
            frame.best = childV;
            frame.bestId = prevId;
          }
        } else {
          if (childV < frame.best) {
            frame.best = childV;
            frame.bestId = prevId;
          }
        }
      }
    }

    if (frame.childIndex < n.children.length) {
      const cid = n.children[frame.childIndex];
      frame.childIndex += 1;
      const ck = nodes[cid].kind;
      callStack.push({
        id: cid,
        childIndex: 0,
        phase: "enter",
        best: initBest(ck === "leaf" ? "max" : ck),
        bestId: null,
        depthLeft: frame.depthLeft - 1,
      });
      setStatus(
        `${kindLabel(n.kind)}「${n.label}」→ Minimax(${nodes[cid].label}) を呼び出し`
      );
      draw();
      updateDs();
      return true;
    }

    // 全子評価済み
    value[frame.id] = frame.best;
    bestChild[frame.id] = frame.bestId;
    frame.phase = "done";
    setStatus(
      `${kindLabel(n.kind)}「${n.label}」→ v=${frame.best}` +
        (frame.bestId ? `（最善子: ${nodes[frame.bestId].label}）` : "")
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
      `return → 親 Minimax(${nodes[parent.id].label}) へ（${n.label}=${value[frame.id]}）`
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
  onTick: () => {
    // 繰り返しの境目では全葉を見せる準備画面に戻さない。
    if (finished) resetSearch();
    return stepOnce() || !!loopEl?.checked;
  },
  defaultDelayMs: 200,
  delayFromSpeed: delayFromSpeedScale(200),
});
bindSpeedScaleControl(
  /** @type {HTMLInputElement | null} */ (speedEl),
  document.getElementById("speed-val")
);

function stopAuto() {
  playback.stop();
}

function restartSearch() {
  const warning = applyCurrentLeaves();
  resetState();
  return warning;
}

btnPlay?.addEventListener("click", () => playback.toggle());
btnStep?.addEventListener("click", () => {
  playback.stop();
  if (finished) resetSearch();
  stepOnce();
});
btnReset?.addEventListener("click", () => {
  resetState();
  setStatus("探索をリセットしました（葉の値と深さ制限は維持）");
});
document.getElementById("btn-leaves-default")?.addEventListener("click", () => {
  if (!leavesEl) return;
  leavesEl.value = defaultLeavesString();
  restartSearch();
  setStatus("既定の葉に戻しました");
});

const digitEl = /** @type {HTMLInputElement | null} */ (document.getElementById("submit-d"));
if (digitEl && leavesEl && depthEl) {
  const applyBoard = document.createElement("button");
  applyBoard.type = "button";
  applyBoard.className = "btn btn-ghost btn-sm";
  applyBoard.textContent = "この番号の初期盤面をセット";
  const updateButton = () => {
    applyBoard.disabled = parseDigit(digitEl.value) == null;
  };
  updateButton();
  digitEl.addEventListener("input", updateButton);
  document.getElementById("submit-cond").after(applyBoard);
  applyBoard.addEventListener("click", () => {
    const digit = parseDigit(digitEl.value);
    if (digit == null) return;
    leavesEl.value = MINIMAX_ASSIGNMENT_LEAVES[digit].join(",");
    depthEl.value = "3";
    prevRootV = null;
    restartSearch();
    leavesEl.closest("details")?.setAttribute("open", "");
    leavesEl.focus();
    setStatus(`末尾 ${digit} の初期盤面をセットしました。「再生」で最善手を確認しましょう。`);
  });
}

if (leavesEl) leavesEl.value = defaultLeavesString();
if (depthEl) depthEl.value = "3";
if (evalEl) evalEl.value = "avg";

const urlSpec = {
  leaves: { el: leavesEl, kind: "text" },
  depth: { el: depthEl, kind: "select" },
  eval: { el: evalEl, kind: "select" },
  loop: { el: loopEl, kind: "checkbox" },
  speed: { el: speedEl, kind: "range" },
};
mountShareLink({
  spec: urlSpec,
  button: document.getElementById("btn-copy-url"),
  statusEl: document.getElementById("status"),
});
const urlResult = applyParamsToControls(urlSpec);
const leafWarning = applyCurrentLeaves();
resetState();
if (urlResult.warning && leafWarning) {
  setStatus(`${urlResult.warning} ${leafWarning}`);
} else if (urlResult.warning) {
  setStatus(urlResult.warning);
} else if (leafWarning) {
  setStatus(leafWarning);
}

leavesEl?.addEventListener("change", () => {
  const warning = restartSearch();
  if (warning) setStatus(warning);
});
depthEl?.addEventListener("change", () => {
  resetState();
});
evalEl?.addEventListener("change", () => {
  resetState();
});

loadTextSample(
  "../samples/MinimaxExample.cs",
  csharpSample,
  "// samples/MinimaxExample.cs を読み込めませんでした。"
);
