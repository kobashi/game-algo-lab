# 共通基盤仕様（教材プラットフォーム）

最終更新: 2026-09-03

全トピックで揃える **見た目・操作・ファイル配置・用語** と、  
**共有コード（`js/platform`）** の境界。  
新しいデモはアルゴリズム差分だけを書き、基盤は再利用する。

スキャフォールド: [templates/TOPIC_SCAFFOLD.md](./templates/TOPIC_SCAFFOLD.md)

---

## 1. 技術制約

| 項目 | 規約 |
|------|------|
| 配布 | 静的サイト。GitHub Pages（`main` ルート） |
| 言語 | HTML / CSS / ES modules（JS）。ビルド不要 |
| ローカル確認 | `python3 -m http.server 8080`（`file://` 非推奨） |
| C# サンプル | `samples/`。デモと 1:1 厳密対応は不要だが、トピックの核は示す |
| 依存 | 外部 CDN や npm は原則使わない（追加するなら SPEC で理由を書く） |

---

## 2. ディレクトリ規約

```
algorithms/<id>.html       # デモページ
courses/intro.html         # 入門コース入口（デモではない導線）
js/<id>.js                 # トピック固有ロジックのみ
js/platform/               # ★ 共通基盤（dom / playback / rng / tree-layout …）
js/ds-viz.js               # データ構造パネル共通
js/map-format.js           # 経路探索グリッド地図パーサ
js/maps/                   # 初期データ（地図・木・設定）
js/courses/                # コース固有データ（段構成・課題カード。描画の副作用なし）
js/main.js                 # トップの TOPICS（category 付き）
samples/<PascalCase>Example.cs
css/style.css              # 共通スタイル
docs/topics/<id>/SPEC.md
docs/templates/            # SPEC / スキャフォールド
```

- **id**: 英小文字・ハイフン（例: `alpha-beta`, `best-first`）  
- トップ掲載: `js/main.js` の `TOPICS`（`category` / `badge` / `ready` / `maturity`）  
- 成熟度 UI: `js/platform/maturity.js`（`TOPIC_MATURITY`・ラベル）＋ トップ凡例・デモ `.page-header`  
- 未完成は `ready: false`

### 層の責務（分離の原則）

| 層 | 置いてよいもの | 置いてはいけないもの |
|----|----------------|----------------------|
| `js/platform/*` | 複数トピックで使う UI 制御・乱数・木レイアウト | 特定アルゴリズムの step 本体 |
| `js/ds-viz.js` | Queue/Stack/木など **表示部品** | 探索アルゴリズム |
| `js/map-format.js` | 地図記号のパース | 描画・再生ループ |
| `js/<id>.js` | そのトピックの状態・step・draw | ステータス更新や PRNG の再実装 |
| `css/style.css` | 共有トークン・レイアウト | （巨大なトピック専用はコメント区切りで可） |

**新規トピックで「また同じコードを書きそう」→ まず platform に API を足す。**

### `js/platform` の API（概要）

| export | 用途 |
|--------|------|
| `createStatus` | `#status` への1行ログ |
| `createResultPanel` | 結果 HTML の show/hide |
| `createPseudocode` | 疑似コード行のハイライト同期（`#pseudo-panel` 等） |
| `loadTextSample` | C# 等のテキスト fetch |
| `createPlayback` | 再生 / 一時停止 / 速度付き onTick |
| `runChunked` | ジェネレータを時間分割で駆動（重い解析で UI を固めない。`chunked-run.js`、4×4オセロで新設） |
| `mulberry32` / `randomIndex` | シード付き乱数 |
| `layoutTree` / `applySvgSize` / `existingChildIds` | ゲーム木の水平配置。`children` に無い節点へは座標も枝も作らない。`applySvgSize` は既定で viewBox + 親幅フィット（横スクロール抑制） |
| `bindMapPaint` 等 | 経路探索の塗り |
| `drawPathfindingGrid` / `createGridOps` | グリッド下地・幾何 |
| `mountTopicShellFromDataset` | 共通ヘッダー + フッター + 成熟度バッジ + 演習節 + コース内ナビ（該当トピックのみ） |
| `TOPIC_MATURITY` / `createMaturityBadge` | 修正状況（成熟度）表示 |
| `mountExercises` | 演習節（課題カード）の描画。`js/courses/intro-exercises.js` のカードを HTML に変換して挿入 |
| 詳説ページのリンク（`mountTopicShellFromDataset` 内） | `js/courses/intro-guides.js` の `GUIDES` にあるトピックは、ページ見出しのリードの下に「くわしい解説（中学生向け・図つき）」へのリンクを出す。コース入口（`js/courses-intro.js`）も段ごとに同じ一覧からリンクを出す |
| C# 解説のリンク（`mountTopicShellFromDataset` 内） | `js/courses/intro-csharp.js` の `CS_GUIDES` にあるトピックは、「C# 実装例」の欄（ツールバーの下、無ければコードの直前）に「このコードの解説（C 言語の経験者向け）」へのリンクを出す。コース入口も段ごとに同じ一覧からリンクを出す |
| `mountSubmission` / `currentShareUrl` | 提出票。`?course=intro` のとき演習節の下に提出課題（正本 `js/courses/intro-assignments.js`）と提出票を出す。「今の設定を入れる」は `currentShareUrl()`（そのページの `mountShareLink` に渡した spec から「この設定のURLをコピー」と同じ URL を作る）。下書きは localStorage だけ |
| `mountGlossary` / `termHtml` / `GLOSSARY` | 用語注。`<span class="term" data-term="キー">語</span>` にホバー・フォーカス・タップで説明を出す。説明文は `js/platform/glossary-terms.js`（全トピック共通の辞書）。1 ブロックにつき最初の 1 回だけ印を付ける |
| `mountCourseNav` / `computeCourseNav` | `?course=intro` のときだけ出すコース内ナビ（n/14・前後）。段の順序は `js/courses/intro-stages.js` |
| `drawScorePair` | 探索マスの大/小ラベル |
| `escapeHtml` / `escapeXml` | エスケープ |
| `applyParamsToControls` / `buildShareUrl` / `mountShareLink` | URL クエリで初期コントロールを指定し、共有 URL をコピーする（`url-params.js`） |
| `drawTrailDots` / `readSpeedScale` / `resolveCircleAabbReflect` | 観測用軌跡・再生速度・円と矩形（重なり時だけ反射、非重なりはすり抜け） |

詳細: [js/platform/README.md](../js/platform/README.md)

### URL パラメータ

授業課題で学生ごとに初期値を配るための任意機能。**自動では URL を書き換えない**（コピーボタン押下時だけ生成）。

| 項目 | 方針 |
|------|------|
| モジュール | `js/platform/url-params.js` |
| 適用対象 | `rng-seed` / `tic-tac-toe` / `coyote-time` / `game-loop` / `velocity-motion` / `accel-gravity` / `gfx-ui-canvas` / `gfx-camera` / `input-basics` / `circle-collision` / `sfx-events` / `minimax` / `fsm` |
| `kind` | `"number"` / `"range"` / `"checkbox"` / `"select"` / `"text"` |
| キーが無い | ページの既定値を保つ |
| 不正値 | **clamp しない**。却下して `#status` に日本語警告。`number`/`range` は min〜max 外に加え、`step` に合わない値も却下（属性が数値のときのみ。`"any"`・未指定は検査しない） |
| 適用順 | spec のキー順。preset 系 select は個別パラメータより前に並べる |
| 共有 | `#btn-copy-url`（「この設定のURLをコピー」）。既定値と同じキーは付けない。例外: `circle-collision` の位置 `ax,ay,bx,by,boxx,boxy` と、`coyote-time` の足場 `x1,y1,x2,y2,x3,y3` は既定と同じでも残す（配置が課題の答えになる）。`rng-seed` は、LCG のとき `seed,n,a,c,m`、XorShift のとき `seed,n,xa,xb,xc` を、既定と同じでも残す（`shareAlways`。プリセット適用で上書きされるため）。`tic-tac-toe` の `board` は、画面の盤面を常に残す。`board` が無い URL はプリセットの盤面を開く。`alpha-beta` の `src` は、葉の元の位置が既定と違うときだけ残す |
| checkbox のオフ | 既定がオンでも `?coyote=0` は残す（既定と異なるため） |
| `course` | トピック固有の spec には含めない。コースから開かれた URL（`?course=intro`）は `buildShareUrl` がそのまま残す。コース外から開いた URL には付けない |

```
http://localhost:8080/algorithms/rng-seed.html?algo=lcg&a=13&c=5&m=24&seed=0&n=64
```

クリップボードが使えない環境では、読み取り専用の入力欄に URL を出して選択できるようにする。

### シェル HTML 規約

```html
<header class="site-header" id="site-header" data-nav="pathfinding" data-active="bfs"></header>
…
<footer class="site-footer" id="site-footer" data-note="任意注記"></footer>
```

| 属性 | 意味 |
|------|------|
| `data-nav` | `pathfinding` \| `game-tree` \| `explain` \| `course` \| ほかカテゴリ \| `default` |
| `data-active` | ナビ内の現在 id（フッター関連リンクにも使用） |
| `data-note` | フッター注記（省略時はナビ系列の既定文） |

各デモ JS の先頭で `mountTopicShellFromDataset()` を呼ぶ。

入門の学び順は `courses/intro.html`（`data-nav="course"`）。カード文言は `js/main.js` の `TOPICS` を参照し、デモ本体は変更しない。
段の構成（id・順序）は `js/courses/intro-stages.js` が正。トピックページは `?course=intro` で開かれたときだけ、
`mountTopicShellFromDataset()` がコース内ナビ（n/14・前後）を自動で出す（`js/platform/course-nav.js`）。
課題カードの文言は `js/courses/intro-exercises.js` が正で、同じく `mountTopicShellFromDataset()` から
`js/platform/exercises.js` の `mountExercises` が全14トピックに自動描画する（HTML への直書きはしない）。
クエリ付きの設定リンク（`` `xxx.html?…` ``）は、表示する文面はそのまま、href に `#sim` を付ける。
開いたページはシミュレーション（`.gl-layout` / `.demo-workspace` / `.fsm-layout`）の上端が固定ヘッダーの直下に来る。
クエリの無いリンクはページの先頭で開く。
くわしい解説（`courses/guide-*.html`）も同じで、`course` 以外のクエリが付いたデモリンクの href に `#sim` を付ける。
`?course=intro` だけのリンクはページの先頭で開く。

### 移行状況（段階的）

| 領域 | platform 利用 |
|------|----------------|
| 全 ready デモ | ヘッダー + フッター **済み** |
| ゲーム木 / MC / バンディット | layout・status・playback・C# 等 **済み** |
| 経路探索（BFS〜A*） | playback・塗り・グリッド下地・C# **済み**（`drawScorePair` は BFS/Dijkstra で使用） |
| AABB / FSM | status・playback・C# **済み** |

Phase B の主要項目は完了。

### スモークテスト

```bash
python3 scripts/smoke-platform.py
# Node がある場合は続けて scripts/smoke-platform.mjs も実行される
```

構造・export・ページ実在の確認用。**ブラウザ E2E は導入しない**（今後の課題として [ROADMAP.md](./ROADMAP.md) のバックログに記載）。  
**i18n も当面なし**（UI は日本語。同様に ROADMAP バックログ）。

---

## 3. 学習体験の統一

どのデモも、だいたい次の骨格にする。

1. **タイトル + 短いリード**（何を学ぶか1〜2文）  
2. **可視化キャンバス / 盤面**（メイン）  
3. **操作**（再生 / 1ステップ / リセット系）— 盤面と同じ「ゲーム群」に置く  
4. **データ構造パネル**（キュー・スタック・集合・木など）  
5. **折りたたみ解説**（`<details>`）  
6. **C# サンプル**（`<pre>` または fetch）  
7. **結果・比較**（任意。弱点の可視化など）

### レイアウト

- **縦長**: ゲーム群の下に DS  
- **横長**: 左ゲーム群 | 右 DS  
- クラス名の慣習: `.demo-game-group`, `.ds-section`, `.demo-controls`  
- 操作パネル自体はスクロール不要。長い結果比較だけスクロール可  
- 再生中に DS が増えても **Map をウィンドウ追従で押し出さない**（新しい要素は上、疑似コードはパネル内スクロール）  

### 操作行（経路探索デモの標準）

| 行 | 内容 |
|----|------|
| 1 | 再生 / 1ステップ / 地図再読込、速度、式（あれば） |
| 2 | 塗りツール（コスト・壁・ゴールなど） |

トピックがグリッドでない場合（ゲーム木・AABB など）は、**同等の役割**（再生・ステップ・リセット・パラメータ）を同じ位置感で置く。

#### 非マップ系の例

| 種別 | UI 方針 |
|------|---------|
| ゲーム木 | SVG 木 + コールスタック |
| AABB 等の物理 | **説明特化レイアウト**（2D ステージ + 軸投影 + 式チェックリスト）。経路探索グリッドを流用しない |
| ステートマシン | **状態図 + イベント + 遷移表 + 履歴**。経路探索グリッドを流用しない |

---

## 4. 経路探索系の共通データ

### 地図記号（`js/map-format.js`）

| 記号 | 意味 |
|------|------|
| `S` | スタート（1つのみ） |
| `G` | ゴール（**複数可**。いずれか到達で成功） |
| `#` | 壁 |
| `.` | コスト 1 |
| `0` `1` `2` | 通行コスト |
| `n` / `-` | コスト -1 |

- 初期地図の正本は **エディタ上の `js/maps/*-map.js`**  
- ブラウザの塗りは「試す用」。再読込でファイル内容に戻る  

### ペイント

- モード: コスト / 壁 / G（複数ゴールの追加・削除）  
- スタート上には書けない  
- ゴールは最低1つ  

### ヒューリスティック（複数ゴール時）

- マンハッタン等は **最も近い G まで** の距離を使う  

---

## 5. データ構造可視化（`ds-viz.js`）

使える部品の例:

- キュー / 集合 / 優先度付きオープン  
- 親ポインタ: リスト + ツリー（HTML にタブ固定、中身だけ更新）  
- コールスタック（DFS など）  

各ブロックはタイトルをクリックして **折りたたみ**（`<details>`）。開閉は `data-ds-key` でページ内に保持し、再生の再描画でも戻さない。

**再生中のスクロール**: 集合・リスト・親ポインタリスト・コールスタックは **新しい要素が上**（直近が先頭）。キューは FIFO のため左が先頭（取り出し）のまま、折り返さず横スクロール。疑似コードの行同期は **パネル内だけ** スクロールし、ウィンドウ（Map）は動かさない。

新規 DS 表現が必要なら `ds-viz.js` に汎用 API を足し、トピック固有の描画は `js/<id>.js` に閉じる。

---

## 6. 用語（教材内で揃える）

| 用語 | 意味 |
|------|------|
| 歩数 | マスを何回進んだか（BFS が最小化する対象） |
| 経路コスト g | 通過マスのコスト累積 |
| ヒューリスティック h | ゴールまでの見積り |
| f | g + h（A*） |
| オープン / クローズド | 未展開候補 / 展開済み |
| バックトラック | 行き止まりから戻る |

新しい用語は SPEC の「用語」節に定義する。

---

## 7. UI コピー（文言）のトーン

- です・ます調、短文  
- 警告は「⚠」＋原因と次に試す操作のヒント  
- 状態ログは1行で状況がわかる（座標、g、キュー長など）  

---

## 8. アクセシビリティ（最低ライン）

- ボタンに意味のわかるラベル  
- 塗りツールは `aria-pressed`  
- ステータスは `role="status"`  

---

## 9. プラットフォーム変更の扱い

`css/style.css` / `js/platform/*` / `ds-viz.js` / `map-format.js` / レイアウト骨格を変える PR は:

1. 既存の `ready: true` デモを壊さない  
2. 本ドキュメントと `js/platform/README.md` を同じ PR で更新する  
3. WORKFLOW の「基盤変更」チェックを通す  
4. 可能なら **1 デモを先に載せ替えてから** 他へ広げる  

---

## 10. 新規トピックの最短パス

1. [templates/TOPIC_SCAFFOLD.md](./templates/TOPIC_SCAFFOLD.md) に沿ってファイル作成  
2. SPEC を書く → UI 型（pathfinding / game-tree / explain）を決める  
3. `platform` + 必要なら `ds-viz` / `map-format` を import  
4. `TOPICS` + CATALOG 登録（最初は `ready: false` でも可）  
5. 動作確認後 `ready: true`

---

## 改訂履歴

| 日付 | 内容 |
|------|------|
| 2026-12-12 | `tic-tac-toe` の共有 URL は `board` を常に残す。`board` が無い URL はプリセットの盤面を開く。`alpha-beta` の `src` は、葉の元の位置が既定と違うときだけ残す |
| 2026-11-27 | `rng-seed` の共有 URL は、LCG の `seed,n,a,c,m` と XorShift の `seed,n,xa,xb,xc` を、ページ初期値と同じときも残す（`ParamEntry.shareAlways`） |
| 2026-10-13 | コヨーテタイムの足場 `x1,y1,x2,y2,x3,y3` は、既定の配置でも共有 URL に残す（円と AABB の位置と同じ例外） |
| 2026-10-13 | 入門14本のスライダー: 目盛りが 0.1 より粗いものは step を 0.1 にし、矢印キーで 0.1 ずつ動く。0.1 より細かい目盛りはそのまま。説明をスライダーのそばに出す（`js/platform/range-fine.js`）。コヨーテ・カメラ・円と AABB は、入力欄にフォーカスがあるあいだ矢印キーでキャラや図形を動かさない |
| 2026-09-29 | くわしい解説の、`course` 以外のクエリが付いたデモリンクにも `#sim` を付け、シミュレーションを頭出しする |
| 2026-09-29 | 演習カードのクエリ付きリンクは href に `#sim` を付け、シミュレーションを固定ヘッダーの直下へ頭出しする。表示する URL の文面は変えない |
| 2026-09-27 | 入門14本のヘッダーは `NAV_GROUPS.intro`（その14本だけ、コース順）。フッターとリードも前後の入門トピックだけ。コース外へのリンクは置かない |
| 2026-09-27 | 入門14本のリードとフッターの「前段 / 次」を、`intro-stages.js` の順に繋ぎ直した（`?course=intro`）。コース外の隣は「前段 / 次」から外し、関連として残す |
| 2026-09-28 | 入門コースの詳説ページ（中学生向け）を新設: `courses/guide-*.html` 4 本（game-loop・input-basics・velocity-motion・accel-gravity）、共通スクリプト `js/courses/guide.js`、一覧 `js/courses/intro-guides.js`。smoke でリンク先とデモ URL のキーを検査 |
| 2026-09-28 | 入門コースの詳説ページの残り 10 本（circle-collision〜tic-tac-toe）を追加し、`js/courses/intro-guides.js` を 14 本すべてに。ページ送りは 1 → 14 で連続 |
| 2026-09-28 | 入門コースの C# 解説（C 言語の既修得者向け）を新設: `courses/cs-*.html` 14 本、一覧 `js/courses/intro-csharp.js`。文法は初出の回でだけ説明。`js/courses/guide.js` が `pre[data-sample]` にサンプル全体を読み込む。smoke で抜き出しコードとサンプルの一致・ページ送り・リンク先を検査。サンプルのコンパイルエラー 3 件を修正し、`SfxEventsExample.cs` を動く例にした |
| 2026-09-28 | `submission.js`（提出票）と `js/courses/intro-assignments.js`（提出課題 14 本）を新設。`url-params.js` に `currentShareUrl` |
| 2026-09-27 | 用語注を入門コースの 14 本すべてに展開（辞書 95 語）。各ページのリード・学ぶこと・操作まわりで、最初の 1 回だけ印を付ける |
| 2026-09-27 | `glossary.js`・`glossary-terms.js`（用語注）を新設。最初は game-loop に適用。smoke で `data-term` のキーが辞書にあるか検査 |
| 2026-09-26 | `course-nav.js`（`?course=intro` のときのコース内ナビ）・`exercises.js`（課題カードの描画）を新設。`js/courses/intro-stages.js`・`js/courses/intro-exercises.js` を追加し、入門コースを14本に（alpha-beta を追加）。`buildShareUrl` が `course` パラメータを維持するように変更（入門コース改善計画 P0-1・P0-3） |
| 2026-09-04 | `observe.js`（軌跡点・速度スケール・円と矩形のすり抜け検出） |
| 2026-09-03 | URL パラメータ: `kind: "text"`（カンマ区切りなど）。`minimax` の葉評価・深さ制限、`fsm` のデモ脚本 |
| 2026-09-03 | URL パラメータ: `step` に合わない値を却下（黙ってスナップしない） |
| 2026-09-03 | 入門コース入口 `courses/intro.html`。`NAV_GROUPS.course` を追加 |
| 2026-09-03 | `url-params.js` を新設。rng-seed / tic-tac-toe / coyote-time で URL クエリから初期コントロールを指定（授業課題の個別配布） |
| 2026-08-22 | 探索再生で Map がスクロールアウトしないよう、DS は新しい要素を上へ・疑似コードはパネル内スクロールのみ |
| 2026-07-17 | 初版（経路探索実績を一般化。複数ゴールを明記） |
| 2026-07-17 | `js/platform` 分離、層の責務、スキャフォールド、移行状況を追加 |
| 2026-07-17 | E2E / i18n は今後の課題（ROADMAP バックログ）と明記 |
| 2026-07-20 | `js/platform/chunked-run.js`（`runChunked`）を新設。4×4オセロ実装で重い解析を UI ブロックなしに実行する必要があり、ジェネレータ駆動のトピック非依存ロジックとして抽出 |
