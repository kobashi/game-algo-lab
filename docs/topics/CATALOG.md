# トピックカタログ

最終更新: 2026-07-29（ready **110** · Sprint S5）  

- **実装の正**: この表 と `js/main.js` の `TOPICS`（ずれたら両方直す）  
- **成熟度の定義**: [MATURITY.md](./MATURITY.md)（`oneshot` / `revised` / `stable` + **修正回数** + **更新日**）  
- **Web 表示の正**: `js/platform/maturity.js` の `TOPIC_META`（`maturity` / `revisions` / `updated`）  
- **実装状況の対応表**: [../ROADMAP.md](../ROADMAP.md) §2.3 / §2.4（本線 id はほぼ実装済。未実装は path-compare 等のアイディアメモのみ）

### 成熟度の略号

| 表示 | コード | 意味 |
|------|--------|------|
| 一発 | `oneshot` | 一発未調整版 |
| 調整 | `revised` | 改訂・調整版 |
| 安定 | `stable` | 安定版 |

**修正** = 初回実装後の意図した改訂回数（oneshot は通常 0）。**更新** = 最終更新日 `YYYY-MM-DD`。

---

## カテゴリ: 経路探索 (`pathfinding`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `bfs` | 幅優先探索 (BFS) | ✅ | **調整** | 2 | 2026-07-17 | `algorithms/bfs.html` | 実装先行 | コスト比較・複数G・ペイント・表示 |
| `dfs` | 深さ優先探索 (DFS) | ✅ | **調整** | 3 | 2026-07-19 | `algorithms/dfs.html` | 実装先行 | コールスタック可視化・地図・ペイント／行き止まり3本の小さめ迷路に差し替え（バックトラック3回を検証） |
| `dijkstra` | ダイクストラ法 | ✅ | **調整** | 2 | 2026-07-17 | `algorithms/dijkstra.html` | 実装先行 | g 表示・複数G・platform 寄せ |
| `best-first` | 最良優先探索 | ✅ | **調整** | 3 | 2026-07-19 | `algorithms/best-first.html` | 実装先行 | h 表示・複数G・platform 寄せ／S側に口を開けた凹型ポケットを追加（greedy が突っ込み g=27 vs 最適22を検証） |
| `astar` | A* 探索 | ✅ | **調整** | 3 | 2026-07-17 | `algorithms/astar.html` | 実装先行 | f/g/h・負コスト・複数G・初期地図調整 |
| `bidirectional-search` | 双方向探索 | ✅ | **一発** | 0 | 2026-07-22 | `algorithms/bidirectional-search.html` | [SPEC](./bidirectional-search/SPEC.md) | 双方向 BFS。前=S / 後=全G（multi-source）。出会点で接合。展開数を一方向 BFS と比較。拡張方策: 小さい側優先 / 交互 |
| `navmesh-intro` | ナビメッシュ入門（2D） | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/navmesh-intro.html` | [SPEC](./navmesh-intro/SPEC.md) | ポリゴン中心 A* · 簡易 string pull |
| `jps` | Jump Point Search | ✅ | **一発** | 0 | 2026-07-29 | `algorithms/jps.html` | [SPEC](./jps/SPEC.md) | 対称刈り込み · A* 展開数比較 |

**学習ストーリー**: 歩数（BFS）→ 深さ（DFS）→ コスト g → 見積り h → 統合 f=g+h → **双方向** → **ナビメッシュ** → **JPS**  

**成熟度メモ**: いずれも一発実装後に機能・教材表示の改訂あり → `revised`。授業で据え置くなら `stable` へ昇格。

---

## カテゴリ: ゲーム木 (`game-tree`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `and-or` | AND-OR 探索 | ✅ | **調整** | 3 | 2026-12-22 | `algorithms/and-or.html` | [SPEC](./and-or/SPEC.md) | 「鍵を入手」を葉→OR節点（買う/盗む）に差し替えて深さ3化。**改訂2**: 未評価の葉は「？」で真偽の色を付けない。調べた葉だけ真偽と色を表示する。**改訂3**: 開始前とリセット後は全葉の値を示す。1ステップまたは再生で未評価の葉だけを「？」に切り替える。 |
| `minimax` | Min-Max 探索 | ✅ | **調整** | 13 | 2026-12-22 | `algorithms/minimax.html` | [SPEC](./minimax/SPEC.md) | 深さ2→深さ3・葉12の標準木に差し替え。MIN下にMAXが現れる交互再帰を可視化。**改訂3**: 調整課題のための観測性改善（速度・軌跡・障害物など）。**改訂4**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂5**: 打ち切りの評価を選べるように（既定: 配下の葉の平均で見積もり／0固定は比較用）。深さ1・2で3手が同点になっていた問題を解消（入門コース改善計画 P1-2）。**改訂6**: 用語注を追加（11 語。点線の語にホバー・フォーカス・タップで説明）。**改訂7**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂8**: 課題12は、葉 R2a だけを1ずつ下げて、手 R が最善手候補から外れる境界を説明する。葉を既定値に戻す操作と編集欄へのリンクを追加。**改訂9**: 提出課題の初期盤面を学籍番号の末尾ごとに設定し、境界の記録手順を追加。**改訂10**: 1ステップの説明を木の直下に置き、木は枠の中だけでスクロールする。評価中の節点はその枠に残る。節点の評価値は 18px で、木全体を縮めずに描く。**改訂11**: くわしい解説の第1節に、石が4個の石取りで必勝手順を追う AND-OR 探索を追加。相手の番は両方の応手をたどる。勝ちを1、負けを0にすると、MIN は AND、MAX は OR と同じ働きになる。**改訂12**: 葉は評価したときに「？」から数値に変わる。深さ制限で進まなかった葉は「？」のまま。設定値の編集欄は探索開始時に閉じる。**改訂13**: 開始前とリセット後は全葉の値を示す。1ステップまたは再生で未評価の葉だけを「？」に切り替える。 |
| `alpha-beta` | α-β 法 | ✅ | **調整** | 13 | 2026-12-22 | `algorithms/alpha-beta.html` | [SPEC](./alpha-beta/SPEC.md) | 深さ3木でβカットを初めて可視化（旧木は深さ2でβカット不能だった）。**改訂2**: 入門コースに minimax → tic-tac-toe の間として追加し、演習カード（予想→操作→確認）を追加（入門コース改善計画 §8 決定3・P0-1）。**改訂3**: 木の節点名に最初から「(刈)」が書かれていて、探索前に刈られる枝が見えていた（しかも刈られない「応手 L2」にも付いていた）のを削除。刈られた節点には探索中に「刈」の印が付く（入門コース改善計画 R5）。**改訂4**: 用語注を追加（7 語。点線の語にホバー・フォーカス・タップで説明）。**改訂5**: 葉の評価値の入力欄と URL パラメータ（`leaves`・`speed`）、「この設定のURLをコピー」を追加（提出課題の計画書 §3）。**改訂6**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂7**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す。**改訂8**: 課題13は、同じ親の下で一組だけ枝を入れ替えて比べる。入れ替え操作を追加し、今回実際に省略した枝とカット回数を表示。**改訂9**: くわしい解説の第2節に、4個のうち1個を姉がおごる例を追加。弟と妹は高い方、姉は安い方を選ぶ。最後に姉が選ぶとβカット、最後に弟と妹が選ぶとαカットになる。手Lの5点はチョコの50円、手Mの4以下はクッキーの40円以下。**改訂10**: デモとくわしい解説で、αカットを青緑、βカットをオレンジで分ける。判定した節点に実線枠、省略した枝に同じ色の点線を付ける。木の下に判定と省略した枝を出す。狭い画面では木を拡大できる。**改訂11**: 枝刈りで返した上限・下限を「4以下」「7以上」と表示し、確定した値と区別する。入れ替えた手は元の名前を残し、共有 URL で開き直せる。課題13は、A が既定で B が兄弟一組の交換であることを提出票が確認する。**改訂12**: 葉は評価したときに「？」から数値に変わる。カットされた葉は点線で「？」のまま。設定値の編集欄は探索開始時に閉じる。**改訂13**: 開始前とリセット後は全葉の値を示す。1ステップまたは再生で未評価の葉だけを「？」に切り替える。 |
| `monte-carlo` | モンテカルロ法 | ✅ | **調整** | 3 | 2026-12-22 | `algorithms/monte-carlo.html` | [SPEC](./monte-carlo/SPEC.md) | 深さ3木でプレイアウトが3手の系列に。乱択EVとMin-Maxの食い違いを強化。**改訂2**: 葉は初めて到達したときに「？」から点数に変わり、次の試行でも点数を残す。**改訂3**: 開始前とリセット後は全葉の値を示す。1ステップまたは再生で未評価の葉だけを「？」に切り替える。 |
| `multi-armed-bandit` | 多腕バンディット | ✅ | **調整** | 1 | 2026-07-19 | `algorithms/multi-armed-bandit.html` | [SPEC](./multi-armed-bandit/SPEC.md) | 難易度プリセット（易しい/難しい）追加、既定手数300へ |
| `tic-tac-toe` | 三目並べ（全解析・対称性除去） | ✅ | **調整** | 8 | 2026-12-22 | `algorithms/tic-tac-toe.html` | [SPEC](./tic-tac-toe/SPEC.md) | 初版。negamax + α-β/メモ化/対称性除去(8変換)を独立トグル。到達5478局面・対称除去765局面を実装で再現。MCの低N誤判定プリセット付き。**改訂1**: URL クエリで初期パラメータ指定に対応（授業課題の個別配布用）。**改訂2**: 演習カード（予想→操作→確認）を追加。入門コースの範囲を「引き分けと α-β の訪問減」に絞り、転置表・対称性・MC は発展扱いに（入門コース改善計画 P0-1・§8 決定3）。**改訂3**: 用語注を追加（9 語。点線の語にホバー・フォーカス・タップで説明）。**改訂4**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂5**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す。**改訂6**: 課題14は初手が隅の盤面での完全解析とα-βの比較。MCは発展で扱い、試行 N の整数入力、推定スコアの明示、共有 URL の復元を改善。**改訂7**: 共有 URL に今の盤面を含め、開き直した盤面と手番が画面と一致する。解説の再帰は、3つ並ぶか盤が埋まったら値を返す。課題14は、同じ初手隅で α-β だけを切り替えた組かを提出票が確認する。**改訂8**: 広い画面では盤面の右に設定を置く。比較表と探索履歴はその下に表示し、スクロールしても操作欄と重ならない。 |
| `nim` | ニム（完全読み切り→理論解） | ✅ | **一発** | 0 | 2026-07-19 | `algorithms/nim.html` | [SPEC](./nim/SPEC.md)（implemented） | 正本 §6.2。初版。モード1（1山）: 逆向き着色DPで n mod (k+1)==0 の周期を可視化（k=1..5×N=40の全域で機械確認）。モード2（複数山）: メモ化探索と nim-sum(XOR) 判定を全局面（直積、最大192局面）で一致確認、独立再実装の素朴再帰とも突き合わせ済み |
| `chopsticks` | 割り箸（循環グラフ・後退解析） | ✅ | **調整** | 1 | 2026-07-19 | `algorithms/chopsticks.html` | [SPEC](./chopsticks/SPEC.md)（implemented） | 正本 §6.4。初版。状態=(手番側ペア,相手側ペア)で正規化（225局面≤450）。後退解析を波単位ジェネレータで実装、15×15マトリクスで波の広がりを可視化。分割・死の条件（5以上/ちょうど5）・mod5 の6構成すべてで独立実装との全局面ラベル一致を確認。分割ありでDRAW14局面が出現（標準は0）。深さ制限Min-Max(5/10/20)はDRAW局面で値0のまま確定しない一方、決着バリアントは深さ10以降で真値に収束することを確認。**改訂1**: 「波を再生」が1波で自動停止するバグを修正（`createPlayback` の `onTick` 戻り値が常に `undefined` になっていたため。`nim` トピック実装時の Fable5 レビューで発覚） |
| `othello-4x4` | 4×4 オセロ（符号化・転置表・対称正規化） | ✅ | **一発** | 0 | 2026-07-19 | `algorithms/othello-4x4.html` | [SPEC](./othello-4x4/SPEC.md)（implemented） | 正本 §6.3。初版・ゲーム木シリーズ最終段。局面=(16文字盤面, 手番)、パス状態は「両者とも合法手なし」という盤面だけから決まる性質として実装（状態に持たない設計判断、SPEC §11）。負の全探索は初期局面で224,820局面・約0.4秒（Node実測、ガードライン閾値3秒未満のためチャンク実行は必須要件のまま維持しつつ8構成比較の既定プリセットは強制変更せず）。3段計測（生/転置表後/対称除去後）をチャンク実行ジェネレータ（`js/platform/chunked-run.js` を新設）で実装。初期局面の理論結果は自前計算（独立実装と一致確認済み）で黒 -8石差（白の勝ち） |
| `mcts` | モンテカルロ木探索 (MCTS) | ✅ | **一発** | 0 | 2026-07-21 | `algorithms/mcts.html` | [SPEC](./mcts/SPEC.md)（implemented） | 題材=**三目並べ**（`tic-tac-toe.js` 直 import・UI は data-active ガード）。4相+UCB1/UCT。探索木 SVG・根の子=腕の統計・完全解/素のMC比較。主シナリオ=`double-threat`（seed=20）。推奨手=訪問最多 |

**推奨実装順**: 上から順（AND-OR → … → バンディット → 三目並べ → ニム → 割り箸 → 4×4オセロ → **MCTS**）  

**成熟度メモ**: 2026-07-19 の教材品質レビュー（[レビュー](../reviews/2026-07-19-demo-pedagogy-review.md)）を受け、
ゲーム木4本（and-or/minimax/alpha-beta/monte-carlo）を深さ3の標準木に、多腕バンディットを
難易度プリセット追加に改訂 → いずれも `oneshot` → `revised`（修正+1）。
三目並べ・ニムは同日に新規実装（初版のため `oneshot`）。
割り箸も同日新規実装だが、直後の Fable5 レビューで「波を再生」の自動停止バグ（`onTick` 戻り値の不備）が
見つかり同日中に修正 → 意図した改訂として `oneshot` → `revised`（修正+1）。
4×4オセロも同日新規実装（初版のため `oneshot`）。ゲーム木シリーズ（三目並べ→ニム→割り箸→4×4オセロ）が
これで実在ゲーム4本すべて揃った。
**2026-07-21**: `mcts` 実装（初版 `oneshot`）。題材は三目並べ。ゲーム木シリーズのアルゴリズム可視化側が揃った。  
**2026-07-21 監査**: Fable5 レビュー起点の改訂は成熟度にすべて反映済み（詳細は [MATURITY.md §Fable5](./MATURITY.md)）。oneshot 残（ttt/nim/othello/mcts/fsm）は実装後レビュー未実施または「oneshot で十分」判定のため意図的。

---

## カテゴリ: 基礎実行モデル (`fundamentals`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `game-loop` | ゲームループ | ✅ | **調整** | 8 | 2026-10-13 | `algorithms/game-loop.html` | [SPEC](./game-loop/SPEC.md) | 可変/固定 timestep。跳ねるボール。人工遅延・MAX_STEPS でスパイラル防止を観察。説明特化 UI。**改訂3**: 負荷用ボールの乱数を排除し決定的に。結果の数値表示を追加。**改訂4**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂5**: 画面で差が見えなかったのを直した。重力が正規化座標に対して約100倍で動きが 0.15 秒で終わっていたのを 8 に、人工遅延は描画の間隔を伸ばす（旧: ボールが速くなって見えた）、横軸を時間にして更新ごとの点・描画の輪・正解の点線を残す、「ときどき重い」を追加、FIXED_DT が 16.5 に丸められていたのを修正（入門コース改善計画 §11）。**改訂6**: 用語注を追加（フレーム・アキュムレータ・スパイラル・オブ・デスなど 18 語。ホバー・フォーカス・タップで説明）。ゲームに馴染みのない学習者向け。**改訂7**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂8**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す |
| `time-management` | 時間管理 | ✅ | **一発** | 0 | 2026-07-22 | `algorithms/time-management.html` | [SPEC](./time-management/SPEC.md) | 壁時計 vs ゲーム内時間。time scale・ポーズ。往復キャラは game time 駆動 |
| `input-basics` | 入力の基礎 | ✅ | **調整** | 11 | 2026-10-13 | `algorithms/input-basics.html` | [SPEC](./input-basics/SPEC.md) | held / down / up。Jump=edge、Fire=held 連射で up すると 0、Charge=長押し。**改訂2**: 調整課題のための観測性改善（速度・軌跡・障害物など）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: 帯グラフの時刻を「再生中に進んだ分」だけ積算する方式に修正（一時停止中や1ステップの間隔が時刻に混ざらないように。入門コース改善計画 R4）。**改訂5**: 改訂4 の帯グラフが、再生速度 0.1× で1歩ごとに 100 ms に切り捨てられ長押しが短く描かれていたのを修正（上限を1歩の間隔の2倍に。Grok の目視で発見）。**改訂6**: 用語注を追加（8 語。点線の語にホバー・フォーカス・タップで説明）。**改訂7**: Jump の down で箱が一度跳ねる。押し続けても着地後は跳ねない。**改訂8**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂9**: Z（Fire）は押しているあいだ毎フレーム +1、離したフレーム（up）で回数を 0 に戻す。**改訂10**: Charge は閾値で 1 回消費し、ゲージを空にして金色の弾を 1 発出す。**改訂11**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す |
| `coordinates` | 座標変換 | ✅ | **調整** | 1 | 2026-07-28 | `algorithms/coordinates.html` | [SPEC](./coordinates/SPEC.md) | gfx-coordinates 統合・CG 導線（カメラ/UI/Mesh） |
| `rng-seed` | 乱数とシード | ✅ | **調整** | 7 | 2026-11-27 | `algorithms/rng-seed.html` | [SPEC](./rng-seed/SPEC.md) | Mulberry32/XorShift/LCG 切替。LCG は a,c,m プリセット（質の悪い例〜実用寄り）と周期計測・ヒストグラム。**改訂2**: URL クエリで初期パラメータ指定に対応（授業課題の個別配布用）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: 用語注を追加（9 語。点線の語にホバー・フォーカス・タップで説明）。**改訂5**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂6**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す。**改訂7**: LCG の共有 URL にシード・サンプル数・a・c・m を残す。m=31 は周期 30。周期は繰り返す部分の 1 周。出目は敵の種類。提出は a か c の片方だけ |

**学習ストーリー**: ゲームループ → 時間管理 → 入力 → 座標 → 乱数とシード（**カテゴリ一通り完了**）  

---

## カテゴリ: プロシージャル (`procgen`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `maze-gen` | 迷路生成 | ✅ | **一発** | 0 | 2026-07-23 | `algorithms/maze-gen.html` | [SPEC](./maze-gen/SPEC.md) | Recursive Backtracker / Prim 風。Mulberry32 シード。1ステップ可視化 |
| `weighted-random` | 重み付き抽選・分布 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/weighted-random.html` | [SPEC](./weighted-random/SPEC.md) | 累積重み抽選 + ヒストグラム。Fisher–Yates 対比。Mulberry32 |
| `constrained-gen` | 制約付き生成 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/constrained-gen.html` | [SPEC](./constrained-gen/SPEC.md) | 乱択壁 + BFS 到達性棄却ループ |
| `dungeon-gen` | ダンジョン生成 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/dungeon-gen.html` | [SPEC](./dungeon-gen/SPEC.md) | 部屋配置 + L 字通路。1ステップ可視化 |
| `noise-terrain` | ノイズと地形 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/noise-terrain.html` | [SPEC](./noise-terrain/SPEC.md) | Value Noise + fBm。海陸色分け |
| `cellular-automata` | セルオートマトン（洞窟） | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/cellular-automata.html` | [SPEC](./cellular-automata/SPEC.md) | 近傍規則 · 反復 |
| `wfc-intro` | Wave Function Collapse 入門 | ✅ | **一発** | 0 | 2026-07-29 | `algorithms/wfc-intro.html` | [SPEC](./wfc-intro/SPEC.md) | エントロピー崩壊 · 辺制約伝播 |
| `poisson-disk` | Poisson disk サンプリング | ✅ | **一発** | 0 | 2026-07-29 | `algorithms/poisson-disk.html` | [SPEC](./poisson-disk/SPEC.md) | 最小距離配置 · Bridson |
| `balance-sim` | ゲームバランス分析 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/balance-sim.html` | [SPEC](./balance-sim/SPEC.md) | 簡易戦闘 N 回 · 勝率バー |

**学習ストーリー**: 乱数 → 迷路 → 重み付き → 制約 → ダンジョン → ノイズ → CA → WFC → **Poisson** → バランス  

---

## カテゴリ: 物理・判定 (`physics`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `grid-pseudo-physics` | グリッド擬似物理 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/grid-pseudo-physics.html` | [SPEC](./grid-pseudo-physics/SPEC.md) | マス落下。連続速度なし |
| `velocity-motion` | 速度による移動 | ✅ | **調整** | 10 | 2026-10-20 | `algorithms/velocity-motion.html` | [SPEC](./velocity-motion/SPEC.md) | p←p+v·dt。軌跡・速度矢印・壁バウンス。**改訂2**: 調整課題のための観測性改善（速度・軌跡・障害物など）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: 再生では dt に関係なく 1 秒 60 歩だったので、dt=200 ではボールが 12 倍速になり、すり抜けが一瞬で終わっていた。1 歩の間隔を dt ÷ 再生速度にした。dt スライダーが 16.5 に丸められていたのを 0.1 刻みに（入門コース改善計画 §12）。**改訂5**: 用語注を追加（4 語。点線の語にホバー・フォーカス・タップで説明）。**改訂6**: すり抜けの表示を「厚みを超えた」から、判定どおりの言い方（前後どちらの位置でも重ならない。厚み＋ボールの直径を併記）に直した（提出課題の計画書 §3）。**改訂7**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂8**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す。**改訂9**: くわしい解説に補足を追加。障害物に重なったボールは、いちばん近い面の外へ押し出す。向こう側が近いと、軌跡の間隔が |v|·dt より長くなる。**改訂10**: リセットは、壁や障害物が変えた速度を、変える前の値に戻す。自分でマイナスにした速度は残る |
| `accel-decel` | 加減速 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/accel-decel.html` | [SPEC](./accel-decel/SPEC.md) | 加速・最高速度・ブレーキ |
| `accel-gravity` | 加速度と重力 | ✅ | **調整** | 9 | 2026-10-13 | `algorithms/accel-gravity.html` | [SPEC](./accel-gravity/SPEC.md) | v+=g·dt; p+=v·dt。放物線・反発。**改訂2**: 調整課題のための観測性改善（速度・軌跡・障害物など）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: 再生ループを固定刻み（1ステップと同じ dt）に変更。再生速度は画面の進む速さだけを変える。再生と1ステップで最高点が一致するようになった（入門コース改善計画 P1-3）。**改訂5**: 用語注を追加（7 語。点線の語にホバー・フォーカス・タップで説明）。**改訂6**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂7**: 最高到達点の2回目以降に、画面の整数どうしの前回比（小数第2位）を表示。**改訂8**: 最高点を落下開始=100 の小数第2位にし、最初は落下開始比、以降は前回比。課題4の目標比は小数第2位（画面とは一致しないことがある）。**改訂9**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す |
| `friction-bounce` | 摩擦・反発 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/friction-bounce.html` | [SPEC](./friction-bounce/SPEC.md) | 床バウンス e · 接地摩擦 |
| `verlet-integration` | Verlet 積分 · 距離拘束 | ✅ | **一発** | 0 | 2026-07-29 | `algorithms/verlet-integration.html` | [SPEC](./verlet-integration/SPEC.md) | 位置履歴積分 · ロープ拘束 |
| `collision` | AABB 衝突判定 | ✅ | **調整** | 2 | 2026-07-17 | `algorithms/collision.html` | [SPEC](./collision/SPEC.md) | 非マップ説明UI。重なり/分離の二重実装と比較 |
| `circle-collision` | 円同士・円と AABB | ✅ | **調整** | 8 | 2026-10-13 | `algorithms/circle-collision.html` | [SPEC](./circle-collision/SPEC.md) | 中心距離・Clamp 最近点。**改訂2**: 調整課題のための観測性改善（速度・軌跡・障害物など）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: 用語注を追加（5 語。点線の語にホバー・フォーカス・タップで説明）。**改訂5**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂6**: 円Bの箱への最近点も表示（黄=円A、青=円B）。関連として AABB 衝突判定へ案内。**改訂7**: 共有 URL に円と箱の位置を常に入れる。画面の位置は URL と同じ整数。**改訂8**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す |
| `momentum-1d` | 質量と運動量（1D） | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/momentum-1d.html` | [SPEC](./momentum-1d/SPEC.md) | 弾性/非弾性 · Σp/KE |
| `raycast-shapes` | 線分・レイキャスト | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/raycast-shapes.html` | [SPEC](./raycast-shapes/SPEC.md) | 円・AABB への最近 t |
| `collision-response` | 衝突応答 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/collision-response.html` | [SPEC](./collision-response/SPEC.md) | 分離 + 法線インパルス |
| `obb-sat` | OBB / SAT | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/obb-sat.html` | [SPEC](./obb-sat/SPEC.md) | 回転矩形 · 分離軸 |
| `swept-aabb` | Swept AABB / TOI | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/swept-aabb.html` | [SPEC](./swept-aabb/SPEC.md) | 連続衝突 · トンネル比較 |
| `rotational-motion` | 回転運動 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/rotational-motion.html` | [SPEC](./rotational-motion/SPEC.md) | トルク · ω · 作用点 |
| `rotating-collision` | 回転中の衝突 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/rotating-collision.html` | [SPEC](./rotating-collision/SPEC.md) | 回転 OBB + SAT 応答 |
| `concave-compound` | 凹形状の凸分割 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/concave-compound.html` | [SPEC](./concave-compound/SPEC.md) | 複合 AABB · 誤ヒット比較 |

**学習ストーリー**: 擬似→…→回転 → 回転衝突 · 複合コライダー（物理シリーズ一通り）  

---

## カテゴリ: 設計パターン (`patterns`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `fsm` | ステートマシン | ✅ | **調整** | 8 | 2026-11-27 | `algorithms/fsm.html` | [SPEC](./fsm/SPEC.md) | 状態図・イベント・遷移表の初版。**改訂2**: 調整課題のための観測性改善（速度・軌跡・障害物など）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: 用語注を追加（5 語。点線の語にホバー・フォーカス・タップで説明）。**改訂5**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂6**: 自分に戻る遷移を図に出し、出口なしの赤枠は残す。上書き枠は既定と違うマスだけ。イベントボタンのフォーカスと状態図の名前を保持。課題 10 は同じ初期状態・同じイベント列で履歴の分岐を記録する。**改訂7**: 遷移表のマスを押して行と列を選び、移る先を選んでから表に反映する。反映前は表・状態図・共有 URL は変わらない。空欄は矢印の追加、状態名があるマスは行き先の上書き。**改訂8**: 提出課題 10 の URL は変更後の A だけ。変更前は A を開いて「元の表に戻す」で、同じ初期状態・同じイベント列を試す |
| `dirty-flag` | Dirty Flag パターン | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/dirty-flag.html` | [SPEC](./dirty-flag/SPEC.md) | 変換キャッシュ · dirty 連鎖 |
| `event-system` | イベントシステム | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/event-system.html` | [SPEC](./event-system/SPEC.md) | On/Off/Emit の pub/sub。購読ログ可視化 |
| `object-pool` | オブジェクトプール | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/object-pool.html` | [SPEC](./object-pool/SPEC.md) | 弾の Acquire/Release。created/reused 比較 |
| `command-pattern` | コマンドパターン | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/command-pattern.html` | [SPEC](./command-pattern/SPEC.md) | execute/undo 履歴スタック |
| `component-vs-inheritance` | 継承 vs コンポーネント | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/component-vs-inheritance.html` | [SPEC](./component-vs-inheritance/SPEC.md) | 階層 vs 能力トグル比較 |
| `ecs-intro` | ECS 入門 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/ecs-intro.html` | [SPEC](./ecs-intro/SPEC.md) | Entity/Component/System 表 |

**学習ストーリー**: FSM → イベント → プール → コマンド → 継承/Comp → ECS  

---

## カテゴリ: 入力・操作感 (`hci`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `coyote-time` | コヨーテタイム | ✅ | **調整** | 10 | 2026-10-13 | `algorithms/coyote-time.html` | [SPEC](./coyote-time/SPEC.md) | 崖際ジャンプ猶予 ON/OFF 比較。**改訂1**: URL クエリで初期パラメータ指定に対応（授業課題の個別配布用）。**改訂2**: コヨーテ ON のとき接地ジャンプも「猶予で成功」と表示されるバグを修正し、成功回数を「接地」と「猶予で救われた」に分けて表示（入門コース改善計画 P0-2）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: 猶予 0ms がスライダーの既定値 120ms に化ける不具合を修正（`Number(v) || 既定` を数値判定に変更。入門コース改善計画 R3）。**改訂5**: 再生速度（固定刻み）、足場の外の猶予の帯、ジャンプを押した位置の印、足場を離れた位置の点線を追加。床から届く足場が右端だけだったので、開始位置を左の足場の上にし、R キーで足場に戻れるように（入門コース改善計画 §12）。**改訂6**: 用語注を追加（4 語。点線の語にホバー・フォーカス・タップで説明）。**改訂7**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂8**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す。**改訂9**: 操作キーではページがスクロールしない。キャンバスを選んでいるときは上下の矢印キーでもページは動かない。**改訂10**: 足場 1・2・3 をドラッグで動かせる。共有 URL に座標 x1,y1,x2,y2,x3,y3 を、最初の配置でも残す。課題 6 は足場の配置と猶予の長さの両方を調整する |
| `input-buffer` | 入力バッファ | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/input-buffer.html` | [SPEC](./input-buffer/SPEC.md) | 着地前ジャンプの先読み窓 |

**学習ストーリー**: 入力の基礎 → コヨーテタイム → 入力バッファ →（予定）入力抽象化  

---

## カテゴリ: 空間探索・最適化 (`spatial`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `brute-force-pairs` | 総当たり O(n²) | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/brute-force-pairs.html` | [SPEC](./brute-force-pairs/SPEC.md) | 全ペア検査ベースライン |
| `uniform-grid` | 一様グリッド | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/uniform-grid.html` | [SPEC](./uniform-grid/SPEC.md) | 近傍セルのみ。総当たり比較 |
| `broad-narrow-phase` | Broad / Narrow Phase | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/broad-narrow-phase.html` | [SPEC](./broad-narrow-phase/SPEC.md) | 候補 vs 精密ヒット |
| `sweep-and-prune` | Sweep and Prune | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/sweep-and-prune.html` | [SPEC](./sweep-and-prune/SPEC.md) | X 軸区間ソート |
| `quadtree` | 四分木 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/quadtree.html` | [SPEC](./quadtree/SPEC.md) | 適応的4分割 · 範囲クエリ |
| `bvh-overview` | BVH 概説 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/bvh-overview.html` | [SPEC](./bvh-overview/SPEC.md) | 物体 AABB 階層 · クエリ剪定 |
| `spatial-hash` | 空間ハッシュ | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/spatial-hash.html` | [SPEC](./spatial-hash/SPEC.md) | セル鍵 · 3×3 候補 |

**学習ストーリー**: 総当たり → グリッド → Broad/Narrow → SaP → 四分木 → BVH  

---

## カテゴリ: ゲーム AI・ステアリング (`ai-steering`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `steering-seek-flee` | Seek / Flee / Arrive | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/steering-seek-flee.html` | [SPEC](./steering-seek-flee/SPEC.md) | 舵力ベクトル可視化 |
| `steering-wander-avoid` | Wander / Avoidance | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/steering-wander-avoid.html` | [SPEC](./steering-wander-avoid/SPEC.md) | 揺らぎ + 障害回避 |
| `boids` | Boids / Flocking | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/boids.html` | [SPEC](./boids/SPEC.md) | 分離・整列・結合 |
| `steering-leader` | Leader Following | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/steering-leader.html` | [SPEC](./steering-leader/SPEC.md) | 後方スロットへ Arrive |
| `behavior-tree` | ビヘイビアツリー | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/behavior-tree.html` | [SPEC](./behavior-tree/SPEC.md) | Selector/Sequence · Chase/Patrol |
| `obstacle-avoidance-nav` | 障害物回避（ナビ連携） | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/obstacle-avoidance-nav.html` | [SPEC](./obstacle-avoidance-nav/SPEC.md) | BFS 経路 + 局所回避 |
| `flow-field` | フローフィールド | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/flow-field.html` | [SPEC](./flow-field/SPEC.md) | コスト場 + 勾配追従 · 多数エージェント |
| `utility-ai` | 効用 AI（Utility） | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/utility-ai.html` | [SPEC](./utility-ai/SPEC.md) | スコア曲線 · arg max |
| `influence-map` | 影響マップ | ✅ | **一発** | 0 | 2026-07-29 | `algorithms/influence-map.html` | [SPEC](./influence-map/SPEC.md) | 脅威/興味スカラー場 · 勾配 |
| `decision-tree` | 決定木（ルール AI） | ✅ | **一発** | 0 | 2026-07-29 | `algorithms/decision-tree.html` | [SPEC](./decision-tree/SPEC.md) | 条件分岐木 · 葉の行動 |

**学習ストーリー**: Seek → Wander → Boids → Leader → BT → Flow → Utility → **影響マップ** → **決定木**  

---

## カテゴリ: 設計・品質 (`quality`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `save-load` | セーブ・ロード | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/save-load.html` | [SPEC](./save-load/SPEC.md) | version + マイグレーション · localStorage |
| `replay-determinism` | リプレイと決定性 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/replay-determinism.html` | [SPEC](./replay-determinism/SPEC.md) | 入力記録 + シード |
| `debug-overlays` | デバッグ可視化 | ✅ | **一発** | 0 | 2026-07-27 | `algorithms/debug-overlays.html` | [SPEC](./debug-overlays/SPEC.md) | コライダー/速度/AI レイヤ |
| `profiling-loop` | プロファイリング循環 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/profiling-loop.html` | [SPEC](./profiling-loop/SPEC.md) | 測定→改善→再測定 |
| `unit-test-gameplay` | ゲームロジックのテスト | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/unit-test-gameplay.html` | [SPEC](./unit-test-gameplay/SPEC.md) | 純関数 PASS/FAIL |

**学習ストーリー**: セーブ → リプレイ → デバッグ → 計測 → ユニットテスト  

---

## カテゴリ: 入力・操作感 (`hci`) 追記

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `input-abstraction` | 入力抽象化 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/input-abstraction.html` | [SPEC](./input-abstraction/SPEC.md) | アクションマップ |
| `command-input` | コマンド入力 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/command-input.html` | [SPEC](./command-input/SPEC.md) | 技コマンド照合 |
| `accessibility-basics` | アクセシビリティ基礎 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/accessibility-basics.html` | [SPEC](./accessibility-basics/SPEC.md) | 色・字幕・動き・文字 |

---

## カテゴリ: サウンド (`audio`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `sfx-events` | イベントと効果音 | ✅ | **調整** | 11 | 2026-11-23 | `algorithms/sfx-events.html` | [SPEC](./sfx-events/SPEC.md) | Emit → Web Audio。**改訂2**: 調整課題のための観測性改善（速度・軌跡・障害物など）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: 「このデモで学ぶこと」節を追加し、「前段: イベントシステム」を補足（コース外）扱いに変更（入門コース改善計画 P1-4）。**改訂5**: 用語注を追加（5 語。点線の語にホバー・フォーカス・タップで説明）。**改訂6**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂7**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す。**改訂8**: 同じページに BGM、同時発音、ミキサー、体力・緊張・場面、実験プレイを追加。発行はイベントのまま。**改訂9**: 入門ページは発行・購読・OneShot・BGM の重ね・実験プレイの発行に限る。評価は新しいイベントへ音を割り当てること。**改訂10**: 提出 URL は既存イベントの周波数比較。実装課題は入力したイベント名を採点し、イベント名と関数を提出する。**改訂11**: 詳説は周波数・長さ・音量と soundFor の対応を説明し、聞き比べは一度に 1 項目だけ変える |
| `sfx-voice-limit` | 同時発音・重複制御 | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/sfx-voice-limit.html` | [SPEC](./sfx-voice-limit/SPEC.md) | Reject / Oldest / Quietest。学生の pickStop をテスト |
| `sfx-randomize` | SE のランダム化 | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/sfx-randomize.html` | [SPEC](./sfx-randomize/SPEC.md) | 揺らぎとバッグに加え、学生の vary をテスト |
| `sfx-spatial` | 距離・パン・空間 SE | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/sfx-spatial.html` | [SPEC](./sfx-spatial/SPEC.md) | 距離減衰。警告の音量と周期は学生の関数 |
| `audio-bus-ducking` | サウンドバスとダッキング | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/audio-bus-ducking.html` | [SPEC](./audio-bus-ducking/SPEC.md) | バス、コンプレッサー、Float の Peak / RMS、ダック包絡 |
| `bgm-loop` | BGM ループ / イントロ＋ループ | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/bgm-loop.html` | [SPEC](./bgm-loop/SPEC.md) | 再生位置は AudioContext 時刻。再生速度 |
| `sfx-material` | 材質別・衝突強度と音 | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/sfx-material.html` | [SPEC](./sfx-material/SPEC.md) | 材質と速度を音へ。学生の impactSound |
| `bgm-quantize` | 量子化（拍・小節） | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/bgm-quantize.html` | [SPEC](./bgm-quantize/SPEC.md) | 次の拍への予約を学生の nextGrid でテスト |
| `bgm-transition-compare` | BGM 切替方式の比較 | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/bgm-transition-compare.html` | [SPEC](./bgm-transition-compare/SPEC.md) | 等パワーと、切替途中からの再切替 |
| `bgm-interactive` | 拍同期・レイヤー型 BGM | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/bgm-interactive.html` | [SPEC](./bgm-interactive/SPEC.md) | 通常・警戒・戦闘。学生の layerGains |
| `audio-motion` | Motion Audio | ✅ | **一発** | 0 | 2026-11-21 | `algorithms/audio-motion.html` | [SPEC](./audio-motion/SPEC.md) | 足音と速度連動。曲線は共有モジュール |
| `audio-adaptive-lab` | Adaptive Game Audio | ✅ | **一発** | 1 | 2026-11-21 | `algorithms/audio-adaptive-lab.html` | [SPEC](./audio-adaptive-lab/SPEC.md) | 着地直前の速度、停止した発音、足音の秒、保存時の再採点 |

---

## カテゴリ: ゲーム CG (`graphics`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `gfx-gpu-concepts` | GPU パイプライン概説 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/gfx-gpu-concepts.html` | [SPEC](./gfx-gpu-concepts/SPEC.md) | 概念デモ · 実 GPU API なし |
| `gfx-sprite-2d` | 2D スプライト | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/gfx-sprite-2d.html` | [SPEC](./gfx-sprite-2d/SPEC.md) | シートフレーム · Y ソート |
| `gfx-camera` | カメラと投影（2D フォロー） | ✅ | **調整** | 10 | 2026-11-10 | `algorithms/gfx-camera.html` | [SPEC](./gfx-camera/SPEC.md) | デッドゾーン · world→screen。**改訂2**: 調整課題のための観測性改善（速度・軌跡・障害物など）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: デッドゾーン 0 が既定の 40 に置き換わっていたのを修正し、0 を 0 として扱う（入門コース改善計画 R3）。**改訂5**: 追従は「1 歩で差の何割を詰めるか」なのに 1 歩の長さが実経過 × 再生速度だったため、スロー再生や 120 Hz の画面で遅れが小さく出ていた。1 歩を 1/60 秒に固定（入門コース改善計画 §12）。**改訂6**: 用語注を追加（5 語。点線の語にホバー・フォーカス・タップで説明）。**改訂7**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂8**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す。**改訂9**: 提出課題とくわしい解説に、ゲームをあまり遊ばない受講生向けのヒントを追加。アクションは追従を大きくデッドゾーンを狭く、探索はその逆。数値の答えは書かない。**改訂10**: 場面を計測・アクション・探索で切り替える。アクションはトゲとノコの横スクロール、探索は絵が並ぶ美術館。カメラの計算と歩く速さは変えない。計測の平面はこれまでと同じ |
| `gfx-animation-vfx` | アニメーション・パーティクル | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/gfx-animation-vfx.html` | [SPEC](./gfx-animation-vfx/SPEC.md) | lifetime · 上限プール |
| `gfx-lighting-alpha` | ライティング・透明度 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/gfx-lighting-alpha.html` | [SPEC](./gfx-lighting-alpha/SPEC.md) | 点光源 · α/加算 |
| `gfx-postprocess` | ポストプロセス | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/gfx-postprocess.html` | [SPEC](./gfx-postprocess/SPEC.md) | 彩度·ビネット·ブルーム |
| `gfx-lod-culling` | LOD・カリング | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/gfx-lod-culling.html` | [SPEC](./gfx-lod-culling/SPEC.md) | フラスタム · LOD0/1/2 |
| `gfx-ui-canvas` | UI 描画（Anchor・Pivot） | ✅ | **調整** | 16 | 2026-11-13 | `algorithms/gfx-ui-canvas.html` | [SPEC](./gfx-ui-canvas/SPEC.md) | Anchor·Pivot·解像度。**改訂2**: 調整課題のための観測性改善（速度・軌跡・障害物など）。**改訂3**: 演習カード（予想→操作→確認）を追加（入門コース改善計画 P0-1）。**改訂4**: Pivot X / Y を 0 にすると既定の 0.5 に置き換わっていたのを修正し、0 を 0 として扱う（入門コース改善計画 R3）。**改訂5**: 用語注を追加（5 語。点線の語にホバー・フォーカス・タップで説明）。**改訂6**: Offset X / Y の数値入力欄と URL パラメータ（`ox`・`oy`）を追加。ドラッグ位置が URL に入らなかった（提出課題の計画書 §3）。**改訂7**: 提出課題と提出票を追加（`?course=intro` のとき。入門コース 提出課題の計画書）。**改訂8**: 目盛りが 0.1 より粗いスライダーは、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。画面にその説明を出す。**改訂9**: 仮想画面の高さは選んだ解像度の縦横比。枠はバッファと同じ正方形ピクセル。欄が狭いときだけ同じ割合で縮む。幅だけの URL は 640×360 の比のまま。**改訂10**: ボタンが画面の外に出ても橙の「ドラッグ」から Offset を変えられる。Offset X と Y はそれぞれの入力欄と同じ行。学籍番号の末尾を入れると、仮想画面に目標の枠（緑の破線）が出る。数値の答えは出さない。**改訂11**: スコア、ステータス、イベントメッセージを同時に出し、それぞれ別の Anchor・Pivot・Offset で置く。比較用の左上の箱と緑の目標枠は出さない。課題は幅が変わっても読める置き方を自分で選ぶ。Pivot と Offset の組は出さない。**改訂12**: 奥に仮のステージを描く。走る人や足場が動き、UI がどこに重なるかの参考になる。操作はできず、URL には入らない。スコアの数値は変えない。**改訂13**: Anchor プリセットを変えると、表示が画面の外に出ないよう Offset を直す。Pivot と、URL の Offset は変えない。右上の 400 / 560 / 880 と 80 px は URL のまま。**改訂14**: ページを開いたとき、スコアは画面の中に入る。ステータスとイベントメッセージの初期位置は変えない。**改訂15**: 演習の最初の右上でも、スコアは画面の中に全部入る。幅 480 / 640 / 960 の左上の x は 344 / 504 / 824、右の辺から 136 px。**改訂16**: ページを開くと 3 つは左上で重なる。置き終えた配置ではない。演習は Pivot だけを変え、中央に合わせる効果と、右のふちを画面の右に残す効果を読む |
| `gfx-mesh-uv` | メッシュ・UV・マテリアル | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/gfx-mesh-uv.html` | [SPEC](./gfx-mesh-uv/SPEC.md) | 2tris · UV · tint |
| `sprite-anim-fsm` | スプライトアニメ × FSM | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/sprite-anim-fsm.html` | [SPEC](./sprite-anim-fsm/SPEC.md) | idle/run/jump クリップ |

---

## カテゴリ: 通信・データ (`networking`)

| id | タイトル | ready | 成熟度 | 修正 | 更新 | ページ | SPEC | 改訂メモ |
|----|----------|-------|--------|------|------|--------|------|----------|
| `net-p2p-demo` | P2P 通信の観察 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/net-p2p-demo.html` | [SPEC](./net-p2p-demo/SPEC.md) | 疑似遅延・欠落・順序 |
| `net-prediction` | 補間・予測・補正 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/net-prediction.html` | [SPEC](./net-prediction/SPEC.md) | クライアント予測 · 権威補正 |
| `snapshot-interp` | スナップショット補間 | ✅ | **一発** | 0 | 2026-07-29 | `algorithms/snapshot-interp.html` | [SPEC](./snapshot-interp/SPEC.md) | 遅延バッファ · 線形補間 |
| `interest-mgmt` | 関心管理（AOI） | ✅ | **一発** | 0 | 2026-07-29 | `algorithms/interest-mgmt.html` | [SPEC](./interest-mgmt/SPEC.md) | 関心円内のみ送信 · B/s |
| `net-client-server` | クライアント・サーバ（権威） | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/net-client-server.html` | [SPEC](./net-client-server/SPEC.md) | maxSpeed クランプ |
| `net-sync-modes` | 状態同期 vs 入力同期 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/net-sync-modes.html` | [SPEC](./net-sync-modes/SPEC.md) | 帯域・誤差比較 |
| `net-anti-cheat` | サーバ権威とチート対策 | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/net-anti-cheat.html` | [SPEC](./net-anti-cheat/SPEC.md) | 速度·スコア検証 |
| `net-db-transaction` | DB とトランザクション | ✅ | **一発** | 0 | 2026-07-28 | `algorithms/net-db-transaction.html` | [SPEC](./net-db-transaction/SPEC.md) | COMMIT/ROLLBACK |

---

## 成熟度サマリ（2026-07-29·110 トピック ready）

| 成熟度 | 件数 | id |
|--------|------|-----|
| 一発 (`oneshot`) | ≈85 | 詳細は TOPIC_META（ready 110 本） |
| 調整 (`revised`) | ≈25 | bfs〜rng-seed · URL 対応トピック · input-basics / circle-collision / sfx-events 等 |
| 安定 (`stable`) | 0 | — |

Fable5 起点のコード改訂 ↔ 成熟度の対応表: [MATURITY.md](./MATURITY.md) の「Fable5 レビュー → 成熟度の突き合わせ」。

---

## カタログ外・当面未実装

本線カテゴリのデモは **一通り ready**。残る未実装は次のみ（いずれも **アイディアメモ・着手保留**）:

| id | メモ |
|----|------|
| `path-compare` | 経路の同時比較 UI（低優先） |
| `game-tree-engine` | 共通探索エンジン（低優先） |

詳細: [ROADMAP.md §5](../ROADMAP.md)。E2E / i18n も同節のバックログ。

**新規に盛り込めそうな候補**（調査メモ・未 SPEC）: [CANDIDATE_TOPICS.md](./CANDIDATE_TOPICS.md)

---

## 追加・更新手順

1. 本カタログに1行追加（ready ❌、成熟度は通常 **一発**、修正 **0**、更新は着手日）  
2. `js/platform/maturity.js` の `TOPIC_META` に `maturity` / `revisions` / `updated`  
3. `js/main.js` の `TOPICS` に同じ id・`maturity`  
4. `docs/topics/<id>/SPEC.md` を作成  
5. 実装後 ready ✅。**改訂したら** 成熟度を 調整、**修正 +1**、**更新日を今日**、改訂メモ1行  
6. 授業据え置きを決めたら **安定** へ（[MATURITY.md](./MATURITY.md) のチェック）  

詳細は [WORKFLOW.md](../WORKFLOW.md) / [TOPIC_SCAFFOLD.md](../templates/TOPIC_SCAFFOLD.md)。
