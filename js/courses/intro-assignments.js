import { MINIMAX_ASSIGNMENT_LEAVES } from "../maps/minimax-assignment.js";
import {
  defaultLeafScores,
  isOneSiblingSwap,
} from "../maps/alpha-beta-tree.js";
import { getPreset, TICTACTOE_CONFIG } from "../maps/tic-tac-toe-config.js";

/**
 * 入門コースの提出課題（14 本）— 学生に見せる文の正本
 *
 * 計画書: docs/reviews/2026-09-27-intro-course-assignments-plan.md
 * - §4 課題、§8 ユーザーの決定、§9 Grok の決定、§10.2 修正案（課題 3・4・13・14）
 * - 教員用の想定の答えは、このリポジトリに書かない（計画書 §11）
 *
 * 各項目:
 *   number     課題番号（コースの順）
 *   title      題
 *   question   問い
 *   condition  条件の補足（あれば）
 *   personal   学籍番号の末尾 1 桁 d（0〜9）から個人条件の文を作る関数（無ければ null）
 *   urls       提出する URL（id と説明）。原則 A・B の 2 本
 *   observe    観察に書くこと
 *   discussPrompt  提出欄で示す考察の指示（課題固有の指示がある場合）
 *   discuss    考察に書くことの候補（全部でなくてよい。100〜200 字で「事実」と「説明」）
 *   example    URL の形の例（`…` は自分で決める値）
 *   hint       ゲームに慣れていない受講生向けの補足（数値の答えは書かない）
 *   implementation  共有 URL とは別に提出する実装（イベント名と関数コード）
 *   urlWarnings    提出 URL 同士の注意（正しい数値は文に出さない）
 *   draftVersion   提出内容を変更したときの下書きの版
 *
 * 文字列は演習カードと同じ軽量 Markdown（`` `code` `` / `**強調**`）。
 */

/**
 * @typedef {{
 *   number: number,
 *   title: string,
 *   question: string,
 *   condition?: string,
 *   personal: ((d: number) => string) | null,
 *   urls: { id: string, label: string }[],
 *   observe: string,
 *   discussPrompt?: string,
 *   discuss: string[],
 *   example?: string,
 *   hint?: string[],
 *   hintTitle?: string,
 *   operationLink?: { targetId: string, label: string },
 *   implementation?: { eventLabel: string, codeLabel: string },
 *   urlWarnings?: (data: { d: number | null, urls: Record<string, string> }) => { id: string, warn: string }[],
 *   draftVersion?: number,
 * }} Assignment
 */

/**
 * 課題 11 の提出 URL。注意文に、正しい a・c や割り当てられた法の数値は出さない。
 * @param {{ d: number | null, urls: Record<string, string> }} data
 * @returns {{ id: string, warn: string }[]}
 */
export function rngSeedUrlWarnings(data) {
  const assigned = data.d == null ? null : 2 ** (6 + ((data.d + 1) % 4));
  /** @type {Record<string, URLSearchParams | null>} */
  const params = {};
  /** @type {{ id: string, warn: string }[]} */
  const out = [];
  for (const id of ["A", "B"]) {
    const raw = String(data.urls?.[id] ?? "").trim();
    if (!raw) {
      params[id] = null;
      continue;
    }
    let url;
    try {
      url = new URL(raw);
    } catch {
      params[id] = null;
      continue;
    }
    if (!url.pathname.endsWith("/rng-seed.html")) {
      params[id] = null;
      continue;
    }
    const p = url.searchParams;
    params[id] = p;
    if (p.get("algo") !== "lcg") {
      out.push({ id, warn: "アルゴリズムが LCG ではありません" });
      continue;
    }
    if (p.get("m") == null || p.get("m") === "") {
      out.push({ id, warn: "法 m が URL にありません" });
      continue;
    }
    if (assigned != null && Number(p.get("m")) !== assigned) {
      out.push({ id, warn: "割り当てられた法と違います" });
    }
  }
  const pa = params.A;
  const pb = params.B;
  if (pa && pb && pa.get("algo") === "lcg" && pb.get("algo") === "lcg") {
    const keys = ["seed", "n", "a", "c", "m"];
    const ready = keys.every((k) => pa.get(k) != null && pa.get(k) !== "" && pb.get(k) != null && pb.get(k) !== "");
    if (ready) {
      const same = keys.every((k) => Number(pa.get(k)) === Number(pb.get(k)));
      if (same) {
        out.push({ id: "A", warn: "URL A と URL B が同じ設定です" });
        out.push({ id: "B", warn: "URL A と URL B が同じ設定です" });
      } else {
        if (Number(pa.get("seed")) !== Number(pb.get("seed"))) {
          out.push({ id: "A", warn: "シードが A と B で違います" });
          out.push({ id: "B", warn: "シードが A と B で違います" });
        }
        if (Number(pa.get("n")) !== Number(pb.get("n"))) {
          out.push({ id: "A", warn: "サンプル数が A と B で違います" });
          out.push({ id: "B", warn: "サンプル数が A と B で違います" });
        }
        if (Number(pa.get("a")) !== Number(pb.get("a")) && Number(pa.get("c")) !== Number(pb.get("c"))) {
          out.push({ id: "A", warn: "a と c の両方が変わっています" });
          out.push({ id: "B", warn: "a と c の両方が変わっています" });
        }
      }
    }
  }
  return out;
}

function minimaxUrlWarnings({ d, urls }) {
  if (d == null) return [];
  const board = MINIMAX_ASSIGNMENT_LEAVES[d];
  const warnings = [];
  const target = {};
  for (const id of ["A", "B"]) {
    let url;
    try {
      url = new URL(urls[id]);
    } catch {
      continue; // 空欄や URL の書式は提出票側で確認する。
    }
    if (!url.pathname.endsWith("/minimax.html")) continue;
    if ((url.searchParams.get("depth") ?? "3") !== "3") {
      warnings.push({ id, warn: "深さ制限を3にして再生してください。" });
    }
    const leaves = (url.searchParams.get("leaves") ?? "").split(",")
      .map((s) => s.trim() === "" ? NaN : Number(s));
    if (leaves.length !== board.length || board.some((v, i) => i !== 10 && leaves[i] !== v)) {
      warnings.push({ id, warn: "番号の初期盤面をセットし、左から11番目の葉 R2a だけを変更してください。" });
    } else if (!Number.isInteger(leaves[10]) || leaves[10] >= board[10]) {
      warnings.push({ id, warn: "葉 R2a を初期値から1ずつ下げてください。" });
    } else {
      target[id] = leaves[10];
    }
  }
  if (target.A != null && target.B != null && target.B !== target.A - 1) {
    warnings.push({ id: "B", warn: "B の葉 R2a は A よりちょうど1小さい値です。" });
  }
  return warnings;
}

function sameMultiset(a, b) {
  if (a.length !== b.length) return false;
  const count = new Map();
  for (const v of a) count.set(v, (count.get(v) ?? 0) + 1);
  for (const v of b) {
    const n = count.get(v) ?? 0;
    if (n === 0) return false;
    count.set(v, n - 1);
  }
  return true;
}

/**
 * 課題13。注意文に既定の葉の並びは出さない。速度は比べない。
 * @param {{ d: number | null, urls: Record<string, string> }} data
 * @returns {{ id: string, warn: string }[]}
 */
function alphaBetaUrlWarnings(data) {
  const defaults = defaultLeafScores();
  const n = defaults.length;
  const identity = defaults.map((_, i) => i);
  /** @type {Record<string, { ok: boolean, clean: boolean, leaves: number[], src: number[], srcPresent: boolean } | null>} */
  const parsed = { A: null, B: null };
  /** @type {{ id: string, warn: string }[]} */
  const warnings = [];

  for (const id of ["A", "B"]) {
    const raw = String(data.urls?.[id] ?? "").trim();
    if (!raw) continue;
    let url;
    try {
      url = new URL(raw);
    } catch {
      continue;
    }
    if (!url.pathname.endsWith("/alpha-beta.html")) continue;
    const p = url.searchParams;
    const leafRaw = p.get("leaves");
    let leaves = defaults.slice();
    let leavesOk = true;
    if (leafRaw != null && leafRaw !== "") {
      const parts = leafRaw.split(",").map((s) => s.trim());
      const nums = parts.map((s) => (s === "" ? NaN : Number(s)));
      if (parts.length !== n || nums.some((v) => !Number.isFinite(v))) {
        leavesOk = false;
        warnings.push({ id, warn: "葉の評価値を読み取れません" });
      } else {
        leaves = nums;
      }
    }
    const srcRaw = p.get("src");
    const srcPresent = srcRaw != null && srcRaw !== "";
    let src = identity.slice();
    let srcOk = true;
    if (srcPresent) {
      const parts = srcRaw.split(",").map((s) => s.trim() === "" ? NaN : Number(s));
      const seen = new Set(parts);
      if (
        parts.length !== n
        || parts.some((v) => !Number.isInteger(v) || v < 0 || v >= n)
        || seen.size !== n
      ) {
        srcOk = false;
        warnings.push({ id, warn: "葉の並びを読み取れません" });
      } else {
        src = parts;
      }
    }
    if (!leavesOk || !srcOk) {
      parsed[id] = { ok: false, clean: false, leaves, src, srcPresent };
      continue;
    }
    let clean = true;
    if (!sameMultiset(leaves, defaults)) {
      clean = false;
      warnings.push({ id, warn: "葉の値そのものは変えないでください" });
    } else if (srcPresent && !src.every((origin, i) => leaves[i] === defaults[origin])) {
      clean = false;
      warnings.push({ id, warn: "入れ替えた枝と葉の値が対応していません" });
    }
    parsed[id] = { ok: true, clean, leaves, src, srcPresent };
  }

  const a = parsed.A;
  const b = parsed.B;
  if (!a?.ok || !b?.ok) return warnings;
  const same = a.leaves.every((v, i) => v === b.leaves[i]) && a.src.every((v, i) => v === b.src[i]);
  const aDefault = a.leaves.every((v, i) => v === defaults[i]) && (!a.srcPresent || a.src.every((v, i) => v === i));
  if (same) {
    warnings.push({ id: "A", warn: "URL A と URL B が同じ設定です" });
    warnings.push({ id: "B", warn: "URL A と URL B が同じ設定です" });
  }
  if (!aDefault) warnings.push({ id: "A", warn: "A は既定の並びにしてください" });
  // 同点の葉があるので、元位置を保存した URL では位置の交換を直接検査する。
  const singleSwap = b.srcPresent ? isOneSiblingSwap(identity, b.src) : isOneSiblingSwap(defaults, b.leaves);
  if (!same && aDefault && a.clean && b.clean && !singleSwap) {
    warnings.push({ id: "B", warn: "B は同じ親の下の枝を一組だけ入れ替えてください" });
  }
  return warnings;
}

function tttFlag(p, key) {
  const v = p.get(key);
  if (v == null || v === "") return "off";
  const t = v.trim().toLowerCase();
  if (t === "1" || t === "true" || t === "on") return "on";
  if (t === "0" || t === "false" || t === "off") return "off";
  return "bad";
}

function tttNumber(p, key, fallback) {
  const v = p.get(key);
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : "bad";
}

/**
 * 課題14。注意文に最善手や訪問回数は出さない。チェック欄が無い URL はオフ。
 * 盤面が無い URL は、プリセットの盤面として読む。
 * @param {{ d: number | null, urls: Record<string, string> }} data
 * @returns {{ id: string, warn: string }[]}
 */
function ticTacToeUrlWarnings(data) {
  const openCorner = getPreset("open-corner").board;
  const defaultN = TICTACTOE_CONFIG.defaultN;
  const defaultSeed = TICTACTOE_CONFIG.defaultSeed;
  /** @type {Record<string, { ok: boolean, board: string, ab: string, memo: string, sym: string, n: number | "bad", seed: number | "bad" } | null>} */
  const parsed = { A: null, B: null };
  /** @type {{ id: string, warn: string }[]} */
  const warnings = [];

  for (const id of ["A", "B"]) {
    const raw = String(data.urls?.[id] ?? "").trim();
    if (!raw) continue;
    let url;
    try {
      url = new URL(raw);
    } catch {
      continue;
    }
    if (!url.pathname.endsWith("/tic-tac-toe.html")) continue;
    const p = url.searchParams;
    let board;
    const boardRaw = p.get("board");
    if (boardRaw != null && boardRaw !== "") {
      if (!/^[XO.]{9}$/.test(boardRaw)) {
        warnings.push({ id, warn: "盤面を読み取れません" });
        parsed[id] = null;
        continue;
      }
      board = boardRaw;
    } else {
      const presetId = p.get("preset");
      board = getPreset(presetId == null || presetId === "" ? "empty" : presetId).board;
    }
    const ab = tttFlag(p, "ab");
    const memo = tttFlag(p, "memo");
    const sym = tttFlag(p, "sym");
    const n = tttNumber(p, "mcn", defaultN);
    const seed = tttNumber(p, "mcseed", defaultSeed);
    if (ab === "bad") warnings.push({ id, warn: "α-β の指定を読み取れません" });
    parsed[id] = { ok: ab !== "bad" && n !== "bad" && seed !== "bad", board, ab, memo, sym, n, seed };
  }

  const a = parsed.A;
  const b = parsed.B;
  if (!a || !b) return warnings;
  const same = a.board === b.board && a.ab === b.ab && a.memo === b.memo && a.sym === b.sym && a.n === b.n && a.seed === b.seed;
  if (same) {
    warnings.push({ id: "A", warn: "URL A と URL B が同じ設定です" });
    warnings.push({ id: "B", warn: "URL A と URL B が同じ設定です" });
  }
  if (a.board !== b.board) {
    warnings.push({ id: "A", warn: "A と B の盤面が違います" });
    warnings.push({ id: "B", warn: "A と B の盤面が違います" });
  }
  for (const id of ["A", "B"]) {
    const row = parsed[id];
    if (!row) continue;
    if (row.board !== openCorner) {
      warnings.push({ id, warn: "盤面が「初手: 隅」ではありません。プリセットに戻してから保存してください。" });
    }
    if (row.memo !== "off" || row.sym !== "off") {
      warnings.push({ id, warn: "メモ化と対称性除去はオフにしてください" });
    }
    if (row.n !== defaultN || row.seed !== defaultSeed) {
      warnings.push({ id, warn: "モンテカルロの設定は変えないでください" });
    }
  }
  if (!same && (a.ab !== "off" || b.ab !== "on")) {
    warnings.push({ id: "A", warn: "A は α-β をオフ、B はオンにしてください" });
    warnings.push({ id: "B", warn: "A は α-β をオフ、B はオンにしてください" });
  }
  return warnings;
}

/** @type {Record<string, Assignment>} */
export const ASSIGNMENTS = {
  "game-loop": {
    number: 1,
    title: "打ち切らない MAX_STEPS を予想する",
    question: "重いフレームが続くとき、1 フレームに何回更新すれば遅れずに済むか。",
    personal: (d) => `人工遅延 L = ${80 - 5 * d} ms（モードは固定 timestep、人工遅延のかけ方は毎フレーム）`,
    urls: [
      { id: "A", label: "打ち切りが出ない最小の MAX_STEPS" },
      { id: "B", label: "A より 1 小さい MAX_STEPS（打ち切りが出る）" },
    ],
    observe:
      "A と B それぞれの、結果表の「平均 更新/フレーム」と「経過時間」と、打ち切りの回数（結果表の下の「MAX_STEPS 打ち切り … 回」。フレームログの「MAX_STEPS 警告」も同じ）。",
    discuss: [
      "なぜその回数か（1 フレームの実経過 16.7 + L ms と、アキュムレータで説明する）",
      "B でシミュレーションが遅れる理由",
      "打ち切りが無ければ何が起きるか（スパイラル・オブ・デス）",
    ],
    example: "`game-loop.html?mode=fixed&lag=L&maxsteps=…`",
  },

  "input-basics": {
    number: 2,
    title: "チャージ攻撃の閾値を決める",
    question: "溜め攻撃の「長押し」の閾値は何 ms がよいか。",
    personal: null,
    urls: [
      { id: "A", label: "閾値の 1 つ目" },
      { id: "B", label: "閾値の 2 つ目（A と違う値）" },
    ],
    observe:
      "イベントログの行（Charge が出たとき・出なかったとき）と、押していた長さ。結果はキー操作なので URL には入らない。ログをコピーして貼る。",
    discuss: [
      "Jump・Fire・Charge が、それぞれ held・down・up のどれを使っているか。Z を離したとき Fire の回数はどうなるか。チャージを消費したとき、画面では何が起きるか",
      "閾値が短すぎる・長すぎると、プレイヤーはどう感じるか",
      "判定がフレーム単位（約 16.7 ms 刻み）になる影響",
    ],
    example: "`input-basics.html?longms=…`",
  },

  "velocity-motion": {
    number: 3,
    title: "すり抜けの境目を探す",
    question: "1 歩が「障害物の厚み ＋ ボールの直径」より大きくなると、必ずすり抜けるか。",
    personal: (d) => `横の速さ vx = ${195 + 5 * d}（vy = 0、障害物あり、障害物の厚み 10 px）`,
    urls: [
      { id: "A", label: "すり抜ける最小の dt（0.1 ms 刻みで探す）" },
      { id: "B", label: "A より 0.1 ms 小さい dt（当たる）" },
    ],
    observe:
      "A と B の「1フレームの移動 |v|·dt」。A ですり抜けたときの状態表示（厚みと直径を含む文）と、何回目の「1ステップ」ですり抜けたか（自分で数える）。",
    discuss: [
      "A の 1 歩と「厚み ＋ 直径」を比べる",
      "1 歩が厚み ＋ 直径より大きいのに当たる dt はあるか。あるならなぜか",
      "すり抜けを防ぐ方法",
    ],
    example: "`velocity-motion.html?vx=…&vy=0&obs=1&trail=1&thick=10&dt=…`",
  },

  "accel-gravity": {
    number: 4,
    title: "狙った高さの比を作る",
    question: "跳ねるたびに高さが決まった割合になるよう、反発係数を選べるか。",
    // 目標は小数第2位。画面の比は刻みが粗いので、目標と一致しないことがある。
    personal: (d) => {
      const hundredths = 90 - 5 * d;
      const cents = Math.round((hundredths * hundredths) / 100);
      const r = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
      return `目標の高さの比 R = ${r}（障害物は消す: \`obs=0\`）`;
    },
    urls: [
      { id: "A", label: "予想した反発係数" },
      { id: "B", label: "A と同じ反発係数で、重力 g だけを変えたもの" },
    ],
    observe: "A と B の最高点の列（落下開始を 100 とした値）と、最初の落下開始比、その後の前回比。",
    discuss: [
      "比が反発係数の 2 乗になる理由",
      "g を変えても比が変わらない理由",
      "目標とのずれと、その理由",
    ],
    example: "`accel-gravity.html?obs=0&rest=…&g=…`",
  },

  "circle-collision": {
    number: 5,
    title: "角でぎりぎり触れる配置",
    question: "円が箱の角に触れる瞬間を作れるか。辺で触れるときと何が違うか。",
    personal: (d) => `円 A の半径 = ${30 + 3 * d}`,
    urls: [
      { id: "A", label: "円 A が箱の角に接触（円A–AABB が HIT）" },
      { id: "B", label: "A から 1 px 離して miss" },
    ],
    observe: "A と B の、円A–AABB の判定と円と箱の距離。円Aの最近点（黄の点）が角に来ていること。",
    discuss: [
      "Clamp で最近点が角になる理由",
      "辺で触れるときとの違い",
      "平方根を使わずに比べる方法",
    ],
    example: "`circle-collision.html?ax=…&ay=…&ar=…&bx=…&by=…&boxx=…&boxy=…`",
  },

  "coyote-time": {
    number: 6,
    title: "足場と猶予を決める",
    question: "足場の配置と猶予の長さを両方調整し、自分のゲームに採用する組み合わせを決める。",
    personal: null,
    urls: [
      { id: "A", label: "自分で置いた足場で、猶予 0 ms（`coyote=0`）" },
      { id: "B", label: "A と同じ足場で、採用する猶予" },
      { id: "C", label: "足場の間隔を変えた配置（猶予は B と同じでよい）" },
    ],
    observe:
      "それぞれ、崖から落ちながら 10 回試したときの統計表の成功・失敗の数。回数は URL に入らないので、数を書く。足場の座標は URL に入る。R キーで、今の足場 1 の上に戻る。",
    discuss: [
      "足場の間隔と猶予を、どう組み合わせたか",
      "猶予が長すぎると、何が不自然になるか",
      "採用する組み合わせと、その理由",
    ],
    example: "`coyote-time.html?coyote=1&ms=…&x1=…&y1=…&x2=…&y2=…&x3=…&y3=…`",
  },

  "gfx-camera": {
    number: 7,
    title: "ジャンルに合うカメラ",
    question: "素早いアクションと、ゆったりした探索で、カメラの設定をどう変えるか。",
    hint: [
      "場面を「アクション」にすると、トゲとノコがある横に長いコースになります。走っている人を動画で追うように、少し動いただけですぐカメラを向けます。追従係数は大きく、デッドゾーンは狭くします。右に歩き続けると、遅れは小さめに落ち着きます。先の危険が、画面に入ってから近く見えないかを見てください。",
      "場面を「探索」にすると、絵が並ぶ横に長い美術館になります。一歩ごとにカメラが動くと、見ている絵が揺れます。少し歩いてもカメラは止めたままにして、大きく移動したときだけ、ゆっくり付いてくるようにします。追従係数は小さく、デッドゾーンは広くします。右に歩き続けると、遅れは大きめに落ち着きます。",
    ],
    personal: null,
    urls: [
      { id: "A", label: "アクション向けの設定" },
      { id: "B", label: "探索向けの設定" },
    ],
    observe: "A と B で、右に歩き続けたときに「遅れ」が落ち着いた値（px）。",
    discuss: [
      "1 歩の移動（約 3.67 px）と追従係数から遅れを予想し、実測と比べる",
      "デッドゾーンの役割",
    ],
    example: "`gfx-camera.html?follow=…&dead=…`",
  },

  "gfx-ui-canvas": {
    number: 8,
    title: "どの幅でも読める HUD",
    question: "画面の幅が変わっても、スコア、ステータス、イベントメッセージを、読める位置に置き続けられるか。",
    hintTitle: "ヒント",
    hint: [
      "スコアは、幅が変わっても画面の中に残る辺へ寄せます。ステータスは、スコアと重ならない別の辺へ寄せます。",
      "イベントメッセージは、画面の中央付近に置き、幅が変わっても大きくずれないようにします。",
      "Pivot は、その表示のどの点を Anchor に合わせるかです。ふちを画面のふちに残すなら、表示のそのふちの点を合わせます。真ん中を画面の中央に残すなら、表示の真ん中を合わせます。",
      "3 つの幅で、それぞれの表示の Anchor・Pivot・Offset は同じにします。変えるのは幅だけです。",
      "奥の仮のステージは参考です。走る人や足場が、いつも表示の下に隠れる置き方は避けます。ステージは全員同じで、URL には入りません。",
    ],
    personal: (d) =>
      `くわしく理由を書く表示 = ${["スコア", "ステータス", "イベントメッセージ"][d % 3]}`,
    urls: [
      { id: "A", label: "幅（連続）480（`vieww=480`）" },
      { id: "B", label: "幅（連続）640（`vieww=640`）" },
      { id: "C", label: "幅（連続）960（`vieww=960`）" },
    ],
    condition:
      "3 本とも、スコア・ステータス・イベントメッセージの Anchor・Pivot・Offset は同じにし、幅だけを変える。仮想解像度は 640×360 のまま。Anchor は仮想画面のどの点か、Pivot はその表示のどの点か。",
    observe:
      "3 つの幅で、スコア・ステータス・イベントメッセージが、どの辺または中央に残ったか。くわしく理由を書く表示については、その Anchor・Pivot と、数表の Widget TL。",
    discuss: [
      "くわしく理由を書く表示について、その Anchor と Pivot を選んだ理由",
      "3 つとも左上 Anchor のままだとどうなるか",
    ],
  },

  "sfx-events": {
    number: 9,
    title: "新しいイベントに音を割り当てる",
    question: "既存のイベントでは周波数だけを変えて比べ、新しいイベントには購読側の関数で効果音を割り当てられるか。",
    condition:
      "URL の A と B は、Jump、Land、Hit、Pickup、UI のどれか同じ 1 つにする。変えるのは周波数だけにする。長さと音量は A と B で同じにする。新しいイベントの名前と soundFor は、実装課題の欄に書く。指定した名前には、周波数 40〜2000 Hz、長さ 0.02〜1 秒、音量 0〜0.3 の音を返す。それ以外の未登録の名前には、音を返さないか、その名前とは別の音を返す。soundFor の Jump、Land、Hit、Pickup、UI は、初期コードと同じ周波数・長さ・音量を返す。",
    personal: null,
    urls: [
      { id: "A", label: "既存のイベントを 1 つ選んだ共有 URL" },
      { id: "B", label: "A と同じイベントのまま、周波数だけを変えた共有 URL" },
    ],
    observe: "A と B のイベント名。A と B のログの周波数。長さと音量が A と B で同じであること。ミュートにしたときのログ。実装課題で指定した新しいイベント名。",
    discuss: [
      "音を変えるのに、イベントを出す側を変えなくてよい理由",
      "新しい名前の音を、未登録の名前と分けた理由",
    ],
    example: "`sfx-events.html?ev=Hit&freq=…&dur=…&gain=…`",
    implementation: {
      eventLabel: "実装課題の新しいイベント名",
      codeLabel: "実装課題の soundFor",
    },
  },

  fsm: {
    number: 10,
    title: "遷移 1 本で新しい振る舞いを作る",
    question: "遷移表で変えたいマスを押し、表の下で移る先を選んで「表に反映する」を押します。どのイベントでキャラの動きが変わるか、変更前と比べましょう。",
    operationLink: { targetId: "fsm-transition-table", label: "遷移表を開いてマスを選ぶ" },
    condition:
      "比べるときは、どちらも同じ状態から始め、同じ順にイベントを送ります。変えるのは遷移表の 1 マスだけです。",
    hintTitle: "変更前と変更後の比べ方",
    hint: [
      "「元の表に戻す」を押します。「初期状態」と「デモのイベント列」を決め、試したいイベントを列に入れます。「次のイベント」を押すたびに 1 つ進むので、元の表でどう動くかを記録します。",
      "変えたいマスを押し、表の下で移る先を選んで「表に反映する」を押します。「次のイベント」で同じ順に進め、動きを比べます。提出票の URL A に「今の設定を入れる」で変更後の設定を入れます。",
      "変更前をもう一度試すには、URL A を開き、「元の表に戻す」を押します。初期状態とイベント列はそのまま使えます。",
    ],
    personal: null,
    urls: [
      { id: "A", label: "遷移表を 1 マス変更した後の共有 URL" },
    ],
    observe:
      "変更前と変更後の動きが初めて違ったところ。そのイベントを送る直前の状態、送ったイベント、元の表での結果と変更後の表での結果。灰色（初期状態から届かない状態）に変化があれば、それも書きます。",
    discussPrompt: "遷移表の 1 マスを変えると、なぜそのイベントで動きが変わるのか",
    discuss: [
      "表の 1 マスで振る舞いが変わる理由",
      "変更で新しく困ること（抜け出せない状態や、届かなくなる状態）",
    ],
    example: "`fsm.html?from=…&ev=…&to=…&script=…`",
  },

  "rng-seed": {
    number: 11,
    title: "周期が最大になる LCG",
    question: "割り当てられた法 m の LCG で、a か c の片方だけを変えると、周期がちょうど m になる組と、m より短くなる組はどう違うか。",
    condition:
      "A と B で、法 m・シード・サンプル数を同じにする。変えるのは a か c の片方だけ。変える前に、どちらが短くなるかを予想してから測る。",
    personal: (d) => `法 m = ${2 ** (6 + ((d + 1) % 4))}`,
    urls: [
      { id: "A", label: "周期が m になる a・c（m・シード・サンプル数は B と同じ）" },
      { id: "B", label: "周期が m より短くなる a・c（m・シード・サンプル数は A と同じ）" },
    ],
    observe:
      "周期パネルの周期。予想で短くなるとした方と、測った方。ヒストグラムは、同じサンプル数での出現回数（順番は棒に出ない）。",
    discussPrompt: "変える前の予想と、測った周期がそうなった理由",
    discuss: [
      "周期が m を超えない理由",
      "a か c の片方だけを動かしたとき、周期が変わった理由（予想でよい）",
      "周期が短いと、敵の出現のような並びがどう困るか",
    ],
    example: "`rng-seed.html?algo=lcg&a=…&c=…&m=…&seed=…&n=…`",
    urlWarnings: rngSeedUrlWarnings,
  },

  minimax: {
    number: 12,
    draftVersion: 3,
    title: "手 R が最善手の候補から外れる境界を探す",
    question: "葉 R2a を 1 ずつ下げると、どこで手 R が最善手の候補から外れますか。",
    operationLink: { targetId: "submit-d", label: "学籍番号の末尾を入力して始める" },
    condition: "自分の番号の初期盤面から始め、深さ制限は「3（制限なし・葉まで）」にします。同点の手はすべて候補に数えます。",
    hintTitle: "予想してから確かめる",
    hint: [
      "学籍番号の末尾を入力し、「この番号の初期盤面をセット」→「再生」。手 L と手 M のうち、どちらが手 R に追いつきそうですか。",
      "「葉の評価値を確認・変更」を開き、左から11番目（葉 R2a）だけを 1 下げ、入力欄の外を押して「再生」します。結果の「最善手」を同点の手まで読み、R が初めて候補から外れたら止めます。その設定を URL B の「今の設定を入れる」で記録します。",
      "葉 R2a を 1 戻して再生し、R が候補に入ることを確認します。この設定を URL A に記録します。",
    ],
    personal: (d) => `初期盤面の葉（左から順） ${MINIMAX_ASSIGNMENT_LEAVES[d].join(",")}`,
    urls: [
      { id: "A", label: "葉 R2a を下げても手 R が最善手の候補に残る最後の設定" },
      { id: "B", label: "A から葉 R2a をさらに 1 下げ、手 R が候補から外れる設定" },
    ],
    observe: "A と B を各1行で「葉 R2a＝＿、根の評価値＝＿、最善手の候補＝＿」と書きます。同点なら候補をすべて書きます。",
    discussPrompt: "葉の値がどの MAX と MIN を通り、どの手との比較で R が最善手の候補から外れたか",
    discuss: [
      "どの葉が答えを決めているか",
      "その葉を変えても答えが変わらない範囲がある理由",
    ],
    example: "`minimax.html?leaves=…`",
    urlWarnings: minimaxUrlWarnings,
  },

  "alpha-beta": {
    number: 13,
    draftVersion: 3,
    title: "読む順番を変えて枝刈りを比べる",
    question: "同じ木の枝を一組だけ入れ替えると、読む葉の数や省略する枝はどう変わりますか。",
    condition: "A は既定の並びです。B は A から、同じ親の下にある枝を一組だけ入れ替えます。葉の値そのものは変えません。",
    operationLink: { targetId: "ab-order-controls", label: "デモの「枝を入れ替える」を開く" },
    hintTitle: "並びを一つだけ変えて比べる",
    hint: [
      "「既定の並びに戻す」→「再生」。結果の「根の評価値」と「評価した葉」を読み、提出票の A で「今の設定を入れる」を押します。",
      "「同じ親の下で入れ替える枝」から一組を選びます。先にどの枝を省けそうか予想してから「枝を入れ替える」→「再生」。今回省略した枝と評価した葉を見て、提出票の B に「今の設定を入れる」で保存します。",
    ],
    personal: null,
    urls: [
      { id: "A", label: "既定の並びで再生した設定" },
      { id: "B", label: "A から同じ親の下の枝を一組だけ入れ替えた設定" },
    ],
    observe: "入れ替えた枝。A と B の根の値、読んだ葉の数、省略された枝。交換した葉まで探索が届いたか。届かなかった場合は、どの親で、何と何を比べて止まったか。",
    discussPrompt: "予想と実測を比べ、どの比較で読むのをやめられたか、根の値が保たれる理由を書く",
    discuss: [
      "良い手を先に読むと刈りが増える理由",
      "どちらの並びでも根の値が同じ理由",
    ],
    example: "`alpha-beta.html?leaves=…`",
    urlWarnings: alphaBetaUrlWarnings,
  },

  "tic-tac-toe": {
    number: 14,
    draftVersion: 3,
    title: "三目並べの応手を完全解析する",
    question: "先手 X が隅に置いたとき、後手 O はどこに置くとよいですか。α-β 枝刈りを使うと、最善手の候補や訪問回数はどうなりますか。",
    condition: "プリセットは「初手: 隅 (X)」。盤面は同じまま、メモ化・対称性除去はどちらもオフにし、A と B で α-β 枝刈りだけを切り替えます。",
    operationLink: { targetId: "ttt-analysis-controls", label: "デモのプリセットと「解析」を開く" },
    hintTitle: "同じ盤面を2通りで解析する",
    hint: [
      "プリセットで「初手: 隅 (X)」を選びます。O を置くとよいマスを先に予想し、盤面には着手せずに、α-β 枝刈りをオフにして「解析」を押します。盤面の★と、状態表示の根の値・訪問局面を読みます。",
      "提出票の A で「今の設定を入れる」を押します。次に α-β 枝刈りだけをオンにして「解析」を押し、同じ項目を読みます。提出票の B で「今の設定を入れる」を押します。",
    ],
    personal: null,
    urls: [
      { id: "A", label: "初手: 隅。α-β 枝刈り・メモ化・対称性除去をオフにして解析した設定" },
      { id: "B", label: "同じ盤面で α-β 枝刈りだけをオンにして解析した設定" },
    ],
    observe: "予想したマス。A と B の最善手の候補、根の値、訪問局面の回数。盤面の場所は中央・隅などの言葉で書けます。",
    discussPrompt: "後手 O の応手を評価値で比べ、枝刈りで答えを保ったまま訪問回数を減らせる理由を書く",
    discuss: [
      "予想したマスと完全解析の結果を比べる",
      "候補のマスに出る値は、どちらの手番から見た評価か",
      "評価に影響しない枝を省ける理由",
    ],
    example: "`tic-tac-toe.html?preset=open-corner&board=…&ab=…`",
    urlWarnings: ticTacToeUrlWarnings,
  },
};
