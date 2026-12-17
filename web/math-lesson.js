const mathLesson = (() => {
  const key = "kidsGarden.mathLesson.v1";
  const panel = document.getElementById("math-lesson");
  const plans = mathPlans;
  const copy = {
    en: {
      phases: ["Warm up", "Learn with examples", "Practice", "Check what you know"],
      see: "Show how", next: "Next", check: "Check answer", start: "Start the test",
      correct: "You got it!", tryAgain: "Try again.", answer: "Your answer",
      ready: "Use the strategy you practiced. You’ll see your results after the test.",
      warm: "Try these from memory. Say how you got each answer.",
      drill: "Work each one out, then explain your strategy aloud or with objects.",
      level: level => `Level ${level}`, progress: (step, total) => `${step} of ${total}`,
      step: (first, next) => `Work from left to right. First make ${first}, then ${next}.`,
      add: (a, b) => Number(b) < 10
        ? `Start at ${a} and count forward ${b} steps.`
        : `Start at ${a}. Add the tens first, then the ones.`,
      sub: (a, b) => Number(b) < 10
        ? `Start at ${a} and count back ${b} steps.`
        : `Start at ${a}. Subtract the tens first, then the ones.`,
      times: (groups, size) => `Make ${groups} equal groups. Put ${size} in each group. Count the total.`,
      divide: (total, groups) => `Share ${total} equally among ${groups} groups. How many does each group get?`,
      inverse: equation => `Check by multiplying: ${equation}.`,
      tens: (groups, size) => `Split ${size} into ${size - 5} and 5. Multiply both by ${groups} and add the results.`,
    },
    "zh-CN": {
      phases: ["热身复习", "看例题学方法", "动手练习", "学习检测"],
      see: "看解法", next: "下一题", check: "检查答案", start: "开始测试",
      correct: "答对了！", tryAgain: "再试一次。", answer: "你的答案",
      ready: "用刚刚学过的方法答题。测试结束后可以查看结果。",
      warm: "试着凭记忆解答，再说说你是怎么算的。",
      drill: "先算一算，再用语言或小物件展示你的方法。",
      level: level => `第 ${level} 关`, progress: (step, total) => `第 ${step} / ${total} 题`,
      step: (first, next) => `从左往右算。先算出 ${first}，再${next}。`,
      add: (a, b) => Number(b) < 10
        ? `从 ${a} 开始，往前数 ${b} 步。`
        : `从 ${a} 开始，先加上整十的部分，再加上剩下的个位数。`,
      sub: (a, b) => Number(b) < 10
        ? `从 ${a} 开始，往回数 ${b} 步。`
        : `从 ${a} 开始，先减去整十的部分，再减去剩下的个位数。`,
      times: (groups, size) => `摆出 ${groups} 个相等的小组，每组放 ${size} 个。数数一共有多少个。`,
      divide: (total, groups) => `把 ${total} 个物品平均分成 ${groups} 组。每组分到几个？`,
      inverse: equation => `用乘法验算：${equation}。`,
      tens: (groups, size) => `把 ${size} 拆成 ${size - 5} 和 5。分别乘以 ${groups}，再把两个结果加起来。`,
    },
  };
  const minutes = [5, 10, 10, 5];
  let state;
  try {
    const saved = JSON.parse(learningStorage.getItem(key));
    if (plans[saved?.level - 1] && saved.phase >= 0 && saved.phase <= 3 &&
        Number.isInteger(saved.step) && Array.isArray(saved.warm)) state = saved;
  } catch {}
  let language;
  let onTest;
  let shown = false;

  function save() {
    try {
      if (state) learningStorage.setItem(key, JSON.stringify(state));
      else learningStorage.removeItem(key);
    } catch {}
  }

  function calculate(prompt) {
    const [a, ...parts] = prompt.split(" ");
    let result = Number(a);
    for (let i = 0; i < parts.length; i += 2) {
      const value = Number(parts[i + 1]);
      switch (parts[i]) {
        case "+": result += value; break;
        case "−": result -= value; break;
        case "×": result *= value; break;
        case "÷": result /= value; break;
        default: return NaN;
      }
    }
    return result;
  }

  function groups(amount, size) {
    const matrix = node("div", undefined, "math-groups");
    matrix.setAttribute("aria-hidden", "true");
    for (let i = 0; i < amount; i++) {
      const row = node("span", "● ".repeat(size).trim());
      matrix.append(row);
    }
    return matrix;
  }

  function explain(prompt, t) {
    const [a, op, b, nextOp, c] = prompt.split(" ");
    const answer = calculate(prompt);
    const details = node("div", undefined, "math-example");
    if (op === "×") {
      details.append(groups(Number(a), Number(b)), node("p", t.times(a, b)));
      if (Number(b) > 5) details.append(node("p", t.tens(a, Number(b))));
    } else if (op === "÷") {
      details.append(groups(Number(b), answer), node("p", t.divide(a, b)),
        node("p", t.inverse(`${b} × ${answer} = ${a}`)));
    } else if (nextOp) {
      details.append(node("p", t.step(calculate(`${a} ${op} ${b}`), `${nextOp} ${c}`)));
    } else details.append(node("p", op === "+" ? t.add(a, b) : t.sub(a, b)));
    details.append(node("strong", `${prompt} = ${answer}`));
    return details;
  }

  function advance(last) {
    if (last) { state.phase++; state.step = 0; }
    else state.step++;
    state.solved = false;
    save();
    render(true);
  }

  function render(focus = false) {
    const t = copy[language];
    const { level, phase, step } = state;
    const plan = plans[level - 1];
    const steps = [state.warm, plan.examples, plan.drill][phase];
    const title = node("h2", `${t.level(level)} · ${t.phases[phase]}`);
    title.tabIndex = -1;
    const minutesText = new Intl.NumberFormat(language, { style: "unit", unit: "minute" });
    const agenda = node("ol", undefined, "lesson-agenda");
    t.phases.forEach((name, index) => {
      const item = node("li", `${name} · ${minutesText.format(minutes[index])}`);
      if (index === phase) item.setAttribute("aria-current", "step");
      agenda.append(item);
    });
    panel.replaceChildren(title, agenda);
    if (!steps) {
      const start = node("button", t.start, "primary");
      start.type = "button";
      start.addEventListener("click", () => onTest(start, level, state.count));
      panel.append(node("p", t.ready), start);
      if (focus) title.focus();
      return;
    }
    const prompt = steps[step];
    const last = step + 1 === steps.length;
    panel.append(node("p", t.progress(step + 1, steps.length), "muted"),
      node("h3", `${prompt} = ?`, "math-task"));
    const next = node("button", t.next, "primary");
    next.type = "button";
    next.addEventListener("click", () => advance(last));
    if (phase === 1) {
      panel.append(explain(prompt, t), next);
    } else {
      const form = node("form", undefined, "math-drill");
      const input = document.createElement("input");
      input.id = "math-drill-answer";
      input.inputMode = "numeric";
      input.pattern = "[0-9０-９]+";
      input.required = true;
      const label = node("label", t.answer);
      label.htmlFor = input.id;
      const check = node("button", t.check, "primary");
      const status = node("p", undefined, "math-feedback");
      status.setAttribute("role", "status");
      const hint = document.createElement("details");
      hint.append(node("summary", t.see), explain(prompt, t));
      form.append(label, input, check);
      form.hidden = state.solved;
      next.hidden = !state.solved;
      if (state.solved) status.textContent = t.correct;
      form.addEventListener("submit", event => {
        event.preventDefault();
        normalizeAnswer({ target: input });
        if (!input.value) return;
        if (Number(input.value) !== calculate(prompt)) {
          status.textContent = t.tryAgain;
          hint.open = true;
          input.select();
          return;
        }
        state.solved = true;
        save();
        status.textContent = t.correct;
        celebrateCorrect(t.correct);
        form.hidden = true;
        next.hidden = false;
        next.focus();
      });
      panel.append(node("p", phase === 0 ? t.warm : t.drill), form, status, hint, next);
    }
    if (focus) title.focus();
  }

  return {
    get current() { return state; },
    start(level, count, mistakes) {
      const plan = plans[level - 1];
      const weak = mistakes.filter(item => {
        const [a, op, b] = item.prompt.split(" ").map((part, i) => i === 1 ? part : Number(part));
        const answer = calculate(item.prompt);
        if (!Number.isInteger(answer) || answer < 0) return false;
        if (level === 6) return true;
        if (level === 5) return op === "×" && a <= 5 && b <= 5 ||
          op === "÷" && b <= 5 && answer <= 5;
        if (op !== "+" && op !== "−") return false;
        const limit = level === 1 ? 10 : level < 4 ? 20 : 100;
        return Math.max(a, b, answer) <= limit && (level >= 3 || item.prompt.split(" ").length === 3);
      }).sort((a, b) => a.streak - b.streak).slice(0, 4).map(item => item.prompt);
      state = { level, count, phase: 0, step: 0, solved: false, warm: [...new Set([...weak, ...plan.warm])] };
      save();
      shown = false;
    },
    show(locale, begin) {
      if (!shown || language !== locale) {
        language = locale;
        onTest = begin;
        render();
        shown = true;
      }
    },
    finish() { state = undefined; shown = false; save(); },
  };
})();
