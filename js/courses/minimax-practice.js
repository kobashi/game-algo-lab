// 練習盤面では手 L＝2、手 M＝1、応手 R1＝5、葉 R2b＝0 を固定する。
const lower = document.getElementById("practice-lower");
const raise = document.getElementById("practice-raise");
const [replyLine, moveLine, rootLine] = document.querySelectorAll("#practice-trace li");
const initialScore = 4;
let score = initialScore;

function showScore(nextScore) {
  score = nextScore;
  const reply = Math.max(score, 0);
  const right = Math.min(5, reply);
  const root = Math.max(2, 1, right);
  const candidates = Object.entries({ L: 2, M: 1, R: right })
    .filter(([, value]) => value === root)
    .map(([move]) => move);
  replyLine.textContent = `葉 R2a＝${score}。応手 R2（MAX）は max(${score}, 0)＝${reply}。`;
  moveLine.textContent = `手 R（MIN）は min(5, ${reply})＝${right}。`;
  rootLine.textContent = `根（MAX）は max(L＝2, M＝1, R＝${right})＝${root}。最善手の候補は ${candidates.join("・")}。`;
  lower.disabled = score === 0;
  raise.disabled = score === initialScore;
}

lower.addEventListener("click", () => showScore(score - 1));
raise.addEventListener("click", () => showScore(score + 1));
