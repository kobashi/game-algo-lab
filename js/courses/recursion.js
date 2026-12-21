// Coins(3) の呼び出しと、足し算を再開する時点のスタックを記録する。
const steps = [];
const frames = [];

function coins(n) {
  frames.push(n);
  steps.push({
    frames: [...frames],
    note: n === 1 ? "1階に着きました。1を返すと、どの階の足し算が再開するでしょう？"
      : `${n}階の${n}枚を覚えて、下の階の合計を Coins(${n - 1}) にたずねます。`,
  });
  const result = n === 1 ? 1 : n + coins(n - 1);
  frames.pop();
  const parent = frames.at(-1);
  steps.push({
    frames: [...frames],
    result,
    note: parent ? `Coins(${n}) が ${result} を返しました。${parent}階の足し算を再開し、${parent} + ${result} = ${parent + result} を返します。`
      : `Coins(${n}) が ${result} を返しました。スタックは空になり、合計は${result}枚です。`,
  });
  return result;
}

coins(3);

const stack = document.getElementById("stack");
const total = document.getElementById("total");
const prev = document.getElementById("prev");
const next = document.getElementById("next");
const reset = document.getElementById("reset");
let index = 0;

function show(i) {
  index = i;
  const step = steps[i];
  stack.replaceChildren();
  for (const n of step.frames) {
    const row = document.createElement("li");
    const waiting = n !== step.frames.at(-1);
    const addition = n === 1 ? "1" : `${n} + ${waiting ? "?" : step.result ?? "?"}`;
    row.textContent = `Coins(${n})　${addition}`;
    const state = document.createElement("span");
    state.textContent = waiting ? "待機中" : "実行中";
    row.append(state);
    stack.append(row);
  }
  total.hidden = step.frames.length > 0;
  total.textContent = total.hidden ? "" : `計算完了　合計 ${step.result} 枚`;
  document.getElementById("trace-note").textContent = `${i + 1} / ${steps.length}　${step.note}`;
  prev.disabled = reset.disabled = i === 0;
  next.disabled = i === steps.length - 1;
}

prev.addEventListener("click", () => show(index - 1));
next.addEventListener("click", () => show(index + 1));
reset.addEventListener("click", () => show(0));
show(0);
document.getElementById("trace").hidden = false;
