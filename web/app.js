const messages = {
  en: {
    englishTitle: "English Learning", englishTab: "English Learning",
    heroIntro: "Explore letters, numbers, and new interests at your own pace.",
    englishIntro: "Start with the alphabet, then learn words and speak along.", mathTitle: "Mental math practice", mathTab: "Math Learning",
    newRound: "Start new round", startLesson: "Start 30-minute lesson", resumeTutorial: n => `Resume · Level ${n} lesson`,
    mathIntro: "Practice numbers, addition, subtraction, and more.",
    resumeMath: (position, count) => `Resume · Question ${position} of ${count}`,
    resumeEnglish: lesson => `Resume · ${lesson}`, roundExpired: "That round has expired. You can start a new one.",
    brand: "kidsgarden", language: "Language", practice: "Practice", stats: "Statistics",
    history: "Practice log", title: "Learn, play, and explore",
    settings: "Settings", difficulty: "Difficulty",
    wrongBook: "Wrong Book", install: "Install app",
    streakTarget: "Correct answers in a row", save: "Save", saved: "Saved",
    streakHelp: "A mistake resets the streak. The target applies on the next correct retry.",
    bookIntro: n => `Review each missed problem once per pass. Get each one right ${n} ${n === 1 ? "time" : "times"} in a row to clear it.`,
    bookEmpty: "No missed problems to review.",
    streak: (n, total) => `${n}/${total} correct in a row`,
    startReview: "Start review", finishReview: "Finish review", bookPassDone: "Review complete.",
    backToBook: "Back to Wrong Book", resume: "Resume practice",
    mastered: "You cleared this problem!", changedItem: "This problem was updated on another device. Continue to the next one.",
    offline: "Connect to the kidsgarden server to continue.",
    statsTab: "Stats", historyTab: "Log", navigation: "Main navigation",
    automatic: n => `Automatic · ${n}`,
    roundConfig: (count, level) => `${count} ${count === 1 ? "question" : "questions"} · ${level}`,
    daily: "Daily practice", dailyRange: "Last 7 days · UTC", operations: "Accuracy by operation",
    allRounds: "All completed rounds", noAnswers: "No answers yet",
    correctLabel: "Correct", incorrectLabel: "Incorrect",
    dailyDetail: (day, rounds, correct, total) =>
      `${day} · ${rounds} ${rounds === 1 ? "round" : "rounds"} · ${correct}/${total} correct`,
    operationNames: { "+": "Addition", "−": "Subtraction", "×": "Multiplication", "÷": "Division", mixed: "Two-step addition and subtraction" },
    count: "Number of questions", start: "Start practice", startNew: "Start new practice",
    yourAnswer: "Your answer", check: "Check answer", next: "Next question", finish: "See results",
    complete: "Round complete!", again: "Practice again", progress: "Level progress",
    previous: "Previous page", older: "Next page", level: n => `Level ${n}`,
    rule: "Get at least 80% right in a round of 5 or more questions at your current progression level to advance to the next level.",
    finalLevel: "Automatic difficulty is at the highest level.",
    position: (n, total) => `Question ${n} of ${total}`, good: "That's right!",
    correction: n => `The correct answer is ${n}.`,
    score: (n, total) => `You got ${n} out of ${total} correct.`,
    unlocked: n => `You advanced to level ${n}!`,
    rounds: "Rounds completed", answered: "Questions answered", accuracy: "Accuracy",
    empty: "Your completed rounds will appear here.",
    review: (prompt, value, expected) => value === expected
      ? `${prompt} = ${value} ✓`
      : `${prompt} = ${expected} · Your answer: ${value}`,
    failed: "Something went wrong. Please try again.",
    invalid: "Enter a whole number from 0 to 999999999.",
    levels: [
      "Add and subtract within 10", "Add and subtract within 20", "Two-step addition and subtraction below 20",
      "Add and subtract within 100", "Multiplication and exact division through 5",
      "Mixed arithmetic, with times tables through 10",
    ],
  },
  "zh-CN": {
    englishTitle: "英语学习", englishTab: "英语学习",
    heroIntro: "按自己的节奏认识字母和数字，发现新的兴趣。",
    englishIntro: "从字母开始，学单词、练开口。", mathTitle: "口算练习", mathTab: "数学学习",
    newRound: "开始新一轮", startLesson: "开始 30 分钟课程", resumeTutorial: n => `继续 · 第 ${n} 关课程`,
    mathIntro: "练习数字、加减法和更多运算。",
    resumeMath: (position, count) => `继续 · 第 ${position}/${count} 题`,
    resumeEnglish: lesson => `继续 · ${lesson}`, roundExpired: "这轮练习已过期，请开始新一轮。",
    brand: "kidsgarden", language: "语言", practice: "练习", stats: "统计", history: "练习记录",
    title: "快乐学习，自由探索",
    settings: "设置", difficulty: "难度",
    wrongBook: "错题本", install: "安装应用",
    streakTarget: "连续答对次数", save: "保存", saved: "已保存",
    streakHelp: "答错会重新计数。新目标将在下一次答对时生效。",
    bookIntro: n => `每轮复习每道错题一次。连续答对 ${n} 次后，这道题就会从错题本移除。`,
    bookEmpty: "暂时没有需要复习的错题。",
    streak: (n, total) => `已连续答对 ${n}/${total} 次`,
    startReview: "开始复习", finishReview: "完成复习", bookPassDone: "本轮复习已完成。",
    backToBook: "返回错题本", resume: "继续练习",
    mastered: "这道题已经掌握了！", changedItem: "这道题的进度已在其他设备更新，请继续。",
    offline: "请连接童趣花园服务器后继续。",
    statsTab: "统计", historyTab: "记录", navigation: "主导航",
    automatic: n => `自动 · ${n}`,
    roundConfig: (count, level) => `${count} 道题 · ${level}`,
    daily: "每日练习", dailyRange: "最近 7 天 · 世界协调时间（UTC）", operations: "各运算正确率",
    allRounds: "所有已完成的练习", noAnswers: "暂无答题",
    correctLabel: "正确", incorrectLabel: "错误",
    dailyDetail: (day, rounds, correct, total) => `${day} · ${rounds} 轮 · 答对 ${correct}/${total} 题`,
    operationNames: { "+": "加法", "−": "减法", "×": "乘法", "÷": "除法", mixed: "两步加减法" },
    count: "题目数量", start: "开始练习", startNew: "开始新一轮练习",
    yourAnswer: "你的答案", check: "检查答案", next: "下一题", finish: "查看结果",
    complete: "本轮完成！", again: "再练一轮", progress: "关卡进度",
    previous: "上一页", older: "下一页", level: n => `第 ${n} 关`,
    rule: "在进度所在关卡完成至少 5 道题且正确率达到 80%，即可升到下一关。",
    finalLevel: "自动难度已到达最高关卡。",
    position: (n, total) => `第 ${n} 题，共 ${total} 题`, good: "答对了！",
    correction: n => `正确答案是 ${n}。`,
    score: (n, total) => `一共 ${total} 道题，你答对了 ${n} 道。`,
    unlocked: n => `你升到了第 ${n} 关！`,
    rounds: "已完成轮数", answered: "已答题数", accuracy: "正确率",
    empty: "已完成的练习会显示在这里。",
    review: (prompt, value, expected) => value === expected
      ? `${prompt} = ${value} ✓`
      : `${prompt} = ${expected} · 你的答案：${value}`,
    failed: "暂时无法完成操作，请重试。",
    invalid: "请输入 0 到 999999999 之间的整数。",
    levels: ["10 以内加减法", "20 以内加减法", "20 以内两步加减法", "100 以内加减法", "5 以内乘法口诀和整除", "四则混合练习，乘法口诀到 10"],
  },
};

const $ = id => document.getElementById(id);
let language = navigator.language.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
try {
  const saved = learningStorage.getItem("language");
  if (Object.hasOwn(messages, saved)) language = saved;
} catch {}
let count = 10;
let difficulty = "auto";
try {
  const savedCount = Number(learningStorage.getItem("questionCount"));
  let savedDifficulty = learningStorage.getItem("difficulty");
  if (!learningStorage.getItem("difficultyOrder")) {
    const movedLevels = { "3": "4", "4": "5", "5": "6", "6": "3" };
    savedDifficulty = movedLevels[savedDifficulty] ?? savedDifficulty;
    if (savedDifficulty !== null) learningStorage.setItem("difficulty", savedDifficulty);
    learningStorage.setItem("difficultyOrder", "1");
  }
  if (Number.isInteger(savedCount) && savedCount >= 1 && savedCount <= 100) count = savedCount;
  const availableDifficulties = messages.en.levels.map((_, index) => String(index + 1));
  if (["auto", ...availableDifficulties].includes(savedDifficulty)) difficulty = savedDifficulty;
} catch {}
let view = "home";
let selectedDay = null;
const roundKey = "kidsGarden.mathRound.v1";
let round = null;
try {
  const saved = JSON.parse(learningStorage.getItem(roundKey));
  if (Number.isInteger(saved?.id) && saved.index >= 0 && saved.index < saved.count) round = saved;
} catch {}

function saveRound() {
  try {
    if (round && !round.done) learningStorage.setItem(roundKey, JSON.stringify(round));
    else learningStorage.removeItem(roundKey);
  } catch {}
}
let stats = null;
let progressionLevel = 1;
let history = null;
let offset = 0;
let issue = null;
let pending = false;
let requestNumber = 0;
let book = null;
let bookOffset = 0;
let review = null;
let reviewCompleted = false;
let streakTarget = 3;
let settingsSaved = false;
const bookPageSize = 12;

const timeKey = "kidsGarden.studyTime.v1";
const studyTime = { english: 0, math: 0 };
try {
  const saved = JSON.parse(learningStorage.getItem(timeKey));
  for (const subject of ["english", "math"]) {
    if (Number.isFinite(saved?.[subject]) && saved[subject] >= 0) studyTime[subject] = saved[subject];
  }
} catch {}
let timingSubject;
let timingStart;
let timingInterval;

function saveStudyTime() {
  try { learningStorage.setItem(timeKey, JSON.stringify(studyTime)); } catch {}
}

function showStudyTime() {
  if (!timingSubject) return;
  const elapsed = studyTime[timingSubject] + performance.now() - timingStart;
  const remaining = Math.max(0, 1800 - Math.floor(elapsed / 1000));
  const time = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
  const display = $(`${timingSubject}-time`);
  display.textContent = language === "zh-CN" ? `剩余学习时间 ${time}` : `${time} of study time left`;
  display.hidden = false;
}

function syncLessonClock(pause = false) {
  const active = pause || document.hidden ? undefined
    : view === "english" && englishCourse.inSession ? "english"
    : view === "math" && (mathLesson.current || round && !round.done) ? "math" : undefined;
  if (active === timingSubject) {
    showStudyTime();
    return;
  }
  if (timingSubject) {
    studyTime[timingSubject] += performance.now() - timingStart;
    saveStudyTime();
    $(`${timingSubject}-time`).hidden = true;
  }
  clearInterval(timingInterval);
  timingSubject = active;
  if (active) {
    timingStart = performance.now();
    showStudyTime();
    timingInterval = setInterval(showStudyTime, 1000);
  }
}

function resetLessonClock(subject) {
  if (timingSubject === subject) timingStart = performance.now();
  studyTime[subject] = 0;
  saveStudyTime();
}

document.addEventListener("visibilitychange", () => syncLessonClock());
window.addEventListener("pagehide", () => syncLessonClock(true));
window.addEventListener("pageshow", () => syncLessonClock());

async function api(path, body, method = "POST") {
  const response = await accountFetch(path, body === undefined ? {} : {
    method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 409) throw new Error("changedItem");
    if (response.status === 404) throw new Error("missing");
    throw new Error(response.statusText);
  }
  return response.json();
}

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function renderCharts(t, format, accuracy) {
  const shortDate = new Intl.DateTimeFormat(language, { day: "numeric", month: "numeric", timeZone: "UTC" });
  const longDate = new Intl.DateTimeFormat(language, { day: "numeric", month: "long", timeZone: "UTC" });
  const maximum = Math.max(1, ...stats.daily.map(day => day.total));
  const describe = day => t.dailyDetail(longDate.format(new Date(day.day)),
    format.format(day.rounds), format.format(day.correct), format.format(day.total));
  const activeDay = stats.daily.find(day => day.day === selectedDay) ?? stats.daily.at(-1);
  $("daily-detail").textContent = activeDay ? describe(activeDay) : "";
  $("daily-chart").replaceChildren(...stats.daily.map(day => {
    const button = node("button", undefined, "chart-day");
    button.type = "button";
    button.setAttribute("aria-label", describe(day));
    button.setAttribute("aria-pressed", day === activeDay);
    const track = node("span", undefined, "day-track");
    const correct = node("span", undefined, "bar-correct");
    const incorrect = node("span", undefined, "bar-incorrect");
    correct.style.height = `${day.correct / maximum * 100}%`;
    incorrect.style.height = `${(day.total - day.correct) / maximum * 100}%`;
    track.append(incorrect, correct);
    button.append(node("span", format.format(day.total), "day-total"), track,
      node("span", shortDate.format(new Date(day.day)), "day-label"));
    button.addEventListener("click", () => {
      selectedDay = day.day;
      $("daily-chart").querySelector('[aria-pressed="true"]')?.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-pressed", "true");
      $("daily-detail").textContent = describe(day);
    });
    return button;
  }));
  $("operation-chart").replaceChildren(...Object.entries(t.operationNames).map(([symbol, name]) => {
    const operation = stats.operations[symbol];
    const rate = operation?.total ? operation.correct / operation.total : 0;
    const row = node("div", undefined, "operation-row");
    const header = node("div", undefined, "operation-header");
    header.append(node("span", symbol === "mixed" ? name : `${symbol} ${name}`), node("strong", operation?.total
      ? `${accuracy.format(rate)} · ${format.format(operation.correct)}/${format.format(operation.total)}`
      : t.noAnswers));
    const bar = node("div", undefined, "operation-track");
    bar.setAttribute("aria-hidden", "true");
    const fill = node("span", undefined, "bar-correct");
    fill.style.width = `${rate * 100}%`;
    bar.append(fill);
    row.append(header, bar);
    return row;
  }));
}

let burstTimer;
function celebrateCorrect(message) {
  const burst = $("correct-burst");
  clearTimeout(burstTimer);
  const rays = Array.from({ length: 8 }, (_, index) => {
    const ray = node("i", undefined, "burst-ray");
    ray.style.setProperty("--angle", `${index * 45}deg`);
    return ray;
  });
  burst.replaceChildren(...rays, node("strong", message));
  burst.hidden = false;
  burstTimer = setTimeout(() => { burst.hidden = true; }, 1050);
}

function renderBook(t) {
  $("book-intro").textContent = t.bookIntro(streakTarget);
  $("book-list").hidden = !!review;
  $("book-quiz").hidden = !review;
  if (review) {
    const { items, index, reply } = review;
    const item = items[index];
    $("book-problem").textContent = `${item.prompt} = ?`;
    $("book-streak").textContent = t.streak(reply?.streak ?? item.streak, streakTarget);
    $("book-position").textContent = t.position(index + 1, items.length);
    $("book-answer").hidden = !!reply;
    $("book-feedback").hidden = !reply;
    $("book-feedback").classList.toggle("correct", !!reply?.correct);
    $("book-feedback").textContent = reply?.stale ? t.changedItem : reply?.mastered ? t.mastered
      : reply?.correct ? t.good : reply ? t.correction(reply.expected) : "";
    $("next-review").hidden = !reply;
    $("next-review").textContent = index + 1 < items.length ? t.next : t.finishReview;
    return;
  }
  $("book-pass-done").hidden = !reviewCompleted;
  $("start-review").hidden = !book?.length;
  if (!book) return;
  $("book-prev").hidden = bookOffset === 0;
  $("book-next").hidden = bookOffset + bookPageSize >= book.length;
  $("wrong-items").replaceChildren(...(book.length ? book.slice(bookOffset, bookOffset + bookPageSize).map(item => {
    const card = node("div", undefined, "card wrong-item");
    card.append(node("strong", `${item.prompt} = ?`), node("small", t.streak(item.streak, streakTarget)));
    return card;
  }) : [node("p", t.bookEmpty, "card")]));
}

function render() {
  const t = messages[language];
  document.documentElement.lang = language;
  updateAccountLabels(language);
  document.title = t.brand;
  $("language").value = language;
  $("navigation").setAttribute("aria-label", t.navigation);
  document.querySelectorAll("[data-t]").forEach(element => {
    element.textContent = t[element.dataset.t];
  });
  document.querySelectorAll("[data-view]").forEach(button => {
    if (button.dataset.view === (view === "math" || view === "english" ? "home" : view)) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  $("page-error").hidden = !issue;
  $("page-error").textContent = issue ? t[issue] : "";
  $("home").hidden = view !== "home";
  $("english").hidden = view !== "english";
  englishCourse.setReviewTarget(streakTarget);
  if (view === "english") englishCourse.show(language);
  syncLessonClock();
  $("settings").hidden = view !== "settings";
  const englishResume = englishCourse.resumeTitle(language);
  $("home-english-progress").textContent = englishResume ? t.resumeEnglish(englishResume) : englishCourse.progressLabel(language);
  $("home-new-english").hidden = !englishResume;
  $("home-new-math").hidden = !mathLesson.current && (!round || round.done);
  $("home-math-progress").textContent = round && !round.done
    ? t.resumeMath(round.index + 1, round.count)
    : mathLesson.current ? t.resumeTutorial(mathLesson.current.level) : t.level(progressionLevel);
  $("math-header").hidden = view !== "math";
  $("setup").hidden = view !== "math" || !!round || !!mathLesson.current;
  $("math-lesson").hidden = view !== "math" || !!round || !mathLesson.current;
  if (!$("math-lesson").hidden) mathLesson.show(language, startMathTest);
  $("quiz").hidden = view !== "math" || !round || round.done;
  $("summary").hidden = view !== "math" || !round?.done;
  $("stats").hidden = view !== "stats";
  $("history").hidden = view !== "history";
  $("wrong-book").hidden = view !== "wrong-book";
  $("save-status").hidden = !settingsSaved;
  if (view === "wrong-book") renderBook(t);
  if (["stats", "history", "wrong-book"].includes(view)) englishCourse.renderActivity(view, language, streakTarget, !!review);

  const level = progressionLevel;
  $("level-rule").textContent = level === t.levels.length ? t.finalLevel : t.rule;
  const picker = $("difficulty");
  const options = [new Option(t.automatic(t.level(level)), "auto"),
    ...t.levels.map((name, index) => new Option(`${t.level(index + 1)} · ${name}`, index + 1))];
  if (options.some((option, index) => option.text !== picker.options[index]?.text)) {
    picker.replaceChildren(...options);
  }
  picker.value = difficulty;
  const practiceLevel = difficulty === "auto" ? level : Number(difficulty);
  $("round-config").textContent = t.roundConfig(count, t.levels[practiceLevel - 1]);

  if (round) {
    const { index, count, prompt, reply } = round;
    $("quiz-level").textContent = t.level(round.level);
    $("position").textContent = t.position(index + 1, count);
    $("progress").max = count;
    $("progress").value = index + Number(!!reply);
    $("progress").setAttribute("aria-label", t.position(index + 1, count));
    $("problem").textContent = `${prompt} = ?`;
    $("answer").hidden = !!reply;
    $("value").readOnly = round.pendingValue !== undefined;
    if ($("value").readOnly) $("value").value = round.pendingValue;
    $("feedback").hidden = !reply;
    $("feedback").classList.toggle("correct", !!reply?.correct);
    $("feedback").textContent = reply ? (reply.correct ? t.good : t.correction(reply.expected)) : "";
    $("next").hidden = !reply;
    $("next").textContent = reply?.next ? t.next : t.finish;
    if (round.done) {
      $("result").textContent = t.score(reply.score, count);
      $("promotion").hidden = !reply.unlocked;
      $("promotion").textContent = reply.unlocked ? t.unlocked(reply.unlocked) : "";
    }
  }

  if (view === "stats" && stats) {
    const format = new Intl.NumberFormat(language);
    const accuracy = new Intl.NumberFormat(language, { style: "percent" });
    $("metrics").replaceChildren(...[
      [t.rounds, format.format(stats.rounds)],
      [t.answered, format.format(stats.total)],
      [t.accuracy, stats.total ? accuracy.format(stats.correct / stats.total) : "—"],
    ].map(([label, value]) => {
      const card = node("div", label, "card metric");
      card.append(node("strong", value));
      return card;
    }));
    renderCharts(t, format, accuracy);
    $("levels").replaceChildren(...t.levels.map((name, index) => {
      const item = node("li", name);
      if (index + 1 === level) item.setAttribute("aria-current", "step");
      return item;
    }));
  }

  if (view === "history" && history) {
    const date = new Intl.DateTimeFormat(language, { dateStyle: "medium", timeStyle: "short" });
    const open = new Set([...$("entries").querySelectorAll("details[open]")].map(item => item.id));
    $("entries").replaceChildren(...(history.sessions.length ? history.sessions.map(session => {
      const item = node("details", undefined, "card");
      item.id = `round-${session.id}`;
      item.open = open.has(item.id);
      const title = `${date.format(new Date(session.date))} · ${t.level(session.level)} · ${session.correct}/${session.total}`;
      const list = node("ol", undefined, "review");
      list.append(...session.answers.map(answer =>
        node("li", t.review(answer.prompt, answer.answer, answer.expected))));
      item.append(node("summary", title), list);
      return item;
    }) : [node("p", t.empty, "card")]));
  }
  $("previous-page").hidden = !history || offset === 0;
  $("next-page").hidden = !history?.more;
}

async function refresh() {
  const request = ++requestNumber;
  const requestedView = view;
  try {
    if (requestedView === "history") {
      const result = await api(`/api/history?offset=${offset}`);
      if (request === requestNumber) history = result;
    } else if (requestedView === "wrong-book") {
      const result = await api("/api/wrong-book");
      if (request === requestNumber) {
        streakTarget = result.target;
        book = result.items;
        bookOffset = Math.min(bookOffset, Math.max(0, Math.floor((book.length - 1) / bookPageSize) * bookPageSize));
      }
    } else if (requestedView === "stats") {
      const result = await api("/api/stats");
      if (request === requestNumber) {
        stats = result;
        progressionLevel = result.level;
      }
    } else if (requestedView === "home" || requestedView === "math" || requestedView === "settings") {
      const result = await api("/api/progress");
      if (request === requestNumber) {
        progressionLevel = result.level;
        streakTarget = result.streakTarget;
        const input = $("streak-target");
        if (input.value === input.defaultValue) input.value = streakTarget;
        input.defaultValue = streakTarget;
      }
    }
  } catch (error) {
    if (request === requestNumber) issue = error instanceof TypeError ? "offline" : "failed";
  }
  if (request === requestNumber) render();
}

function selectView(nextView) {
  const changed = nextView !== view;
  if (changed && view === "settings") commitCount();
  if (changed && view === "english") englishCourse.leave();
  if (changed && view === "wrong-book") englishCourse.stopWrongReview();
  if (changed) $("correct-burst").hidden = true;
  view = nextView;
  issue = null;
  render();
  if (changed) {
    if (view === "math" && round && !round.done) {
      if (!round.reply) $("value").value = round.pendingValue ?? "";
      $(round.reply ? "next" : "value").focus({ preventScroll: true });
    } else $("main").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  refresh();
}

async function submit(button, action) {
  if (pending) return;
  pending = button.disabled = true;
  issue = null;
  $("page-error").hidden = true;
  try {
    await action();
  } catch (error) {
    issue = error instanceof TypeError ? "offline" : "failed";
    render();
  } finally {
    pending = button.disabled = false;
  }
}

function syncPresets() {
  document.querySelectorAll("[data-count]").forEach(button => {
    button.setAttribute("aria-pressed", Number($("count").value) === Number(button.dataset.count));
  });
}

$("language").addEventListener("change", event => {
  language = event.target.value;
  try { learningStorage.setItem("language", language); } catch {}
  render();
});
document.addEventListener("click", event => {
  const control = event.target.closest("[data-view]");
  if (!control || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  selectView(control.dataset.view);
});
function saveCount(value) {
  count = value;
  try { learningStorage.setItem("questionCount", String(count)); } catch {}
  syncPresets();
}
$("count").addEventListener("input", () => {
  if ($("count").validity.valid) saveCount(Number($("count").value));
  else syncPresets();
});
function commitCount() {
  const input = $("count");
  if (input.validity.valid && input.valueAsNumber !== count) saveCount(input.valueAsNumber);
  input.value = count;
  syncPresets();
}
$("count").addEventListener("blur", commitCount);
document.querySelectorAll("[data-count]").forEach(button => {
  button.addEventListener("click", () => {
    $("count").value = button.dataset.count;
    saveCount(Number(button.dataset.count));
  });
});
$("difficulty").addEventListener("change", event => {
  difficulty = event.target.value;
  try { learningStorage.setItem("difficulty", difficulty); } catch {}
  render();
});

function beginMathLesson(button) {
  const level = difficulty === "auto" ? progressionLevel : Number(difficulty);
  const questions = count;
  const requestedView = view;
  submit(button, async () => {
    const mistakes = await api("/api/wrong-book").then(result => result.items).catch(() => []);
    resetLessonClock("math");
    mathLesson.start(level, questions, mistakes);
    round = null;
    saveRound();
    if (view === requestedView) selectView("math");
    else render();
  });
}

$("start").addEventListener("submit", event => {
  event.preventDefault();
  beginMathLesson(event.submitter);
});
$("home-new-math").addEventListener("click", event => beginMathLesson(event.currentTarget));
$("home-new-english").addEventListener("click", () => {
  englishCourse.startNew();
  selectView("english");
});

function startMathTest(button, level, count) {
  submit(button, async () => {
    const started = await api("/api/start", { count, level });
    round = { ...started, count, index: 0, reply: null, done: false };
    saveRound();
    mathLesson.finish();
    $("value").value = "";
    render();
    if (view === "math") $("value").focus();
  });
}

function normalizeAnswer(event) {
  event.target.value = event.target.value.replace(/[０-９]/g, digit =>
    String(digit.charCodeAt(0) - "０".charCodeAt(0))).replace(/[^0-9]/g, "");
}
$("value").addEventListener("input", normalizeAnswer);
$("book-value").addEventListener("input", normalizeAnswer);
$("answer").addEventListener("submit", event => {
  event.preventDefault();
  if (!round || round.reply || pending) return;
  const value = round.pendingValue ?? Number($("value").value);
  if (value > 999999999) {
    issue = "invalid";
    render();
    return;
  }
  submit(event.submitter, async () => {
    round.pendingValue = value;
    saveRound();
    try {
      round.reply = await api(`/api/answer/${round.id}`, { index: round.index, value });
    } catch (error) {
      if (!["missing", "changedItem"].includes(error.message)) throw error;
      round = null;
      saveRound();
      issue = "roundExpired";
      render();
      return;
    }
    delete round.pendingValue;
    saveRound();
    if (!round.reply.correct && view === "wrong-book") refresh();
    if (!round.reply.next) {
      progressionLevel = round.reply.unlocked ?? progressionLevel;
      stats = null;
      history = null;
      offset = 0;
      if (view === "stats" || view === "history") refresh();
    }
    render();
    if (view === "math") {
      if (round.reply.correct) celebrateCorrect(messages[language].good);
      $("next").focus();
    }
  });
});
$("next").addEventListener("click", () => {
  if (round.reply.next) {
    round.prompt = round.reply.next;
    round.index++;
    round.reply = null;
    saveRound();
    $("value").value = "";
    render();
    $("value").focus();
  } else {
    round.done = true;
    saveRound();
    render();
    $("again").focus();
    refresh();
  }
});
$("again").addEventListener("click", () => {
  round = null;
  saveRound();
  offset = 0;
  history = null;
  selectView("math");
  $("start").querySelector("button").focus();
});
function historyPage(direction) {
  offset += direction * 10;
  history = null;
  $("entries").replaceChildren();
  selectView("history");
}
$("previous-page").addEventListener("click", () => historyPage(-1));
$("next-page").addEventListener("click", () => historyPage(1));

$("streak-target").addEventListener("input", () => {
  settingsSaved = false;
  $("save-status").hidden = true;
});
$("streak-settings").addEventListener("submit", event => {
  event.preventDefault();
  const input = $("streak-target");
  submit(event.submitter, async () => {
    const saved = await api("/api/wrong-book/settings", { target: Number(input.value) }, "PUT");
    streakTarget = saved.target;
    input.defaultValue = streakTarget;
    settingsSaved = Number(input.value) === streakTarget;
    if (view === "wrong-book") refresh();
    render();
  });
});
$("start-review").addEventListener("click", () => {
  if (!book?.length || pending) return;
  issue = null;
  reviewCompleted = false;
  review = { items: book, index: 0, reply: null };
  showReviewQuestion();
});
function showReviewQuestion() {
  $("book-value").value = "";
  render();
  $("book-value").focus();
}
$("book-answer").addEventListener("submit", event => {
  event.preventDefault();
  if (!review || review.reply || pending) return;
  const pass = review;
  const item = pass.items[pass.index];
  const value = Number($("book-value").value);
  submit(event.submitter, async () => {
    try {
      pass.reply = await api(`/api/wrong-book/${item.id}`, { revision: item.revision, value });
      streakTarget = pass.reply.target;
    } catch (error) {
      if (error.message !== "changedItem") throw error;
      pass.reply = { stale: true };
    }
    if (view === "wrong-book" && review === pass) {
      render();
      if (pass.reply.correct) celebrateCorrect(messages[language].good);
      $("next-review").focus();
    }
  });
});
$("next-review").addEventListener("click", () => {
  if (!review?.reply) return;
  review.index++;
  if (review.index < review.items.length) {
    review.reply = null;
    showReviewQuestion();
  } else {
    returnToBook(true);
  }
});
function returnToBook(completed) {
  review = null;
  reviewCompleted = completed;
  book = null;
  $("wrong-items").replaceChildren();
  $("book-prev").hidden = $("book-next").hidden = true;
  selectView("wrong-book");
  $("main").focus({ preventScroll: true });
}
$("back-to-book").addEventListener("click", () => returnToBook(false));
$("book-prev").addEventListener("click", () => {
  bookOffset -= bookPageSize;
  render();
});
$("book-next").addEventListener("click", () => {
  bookOffset += bookPageSize;
  render();
});

let installPrompt = null;
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  $("install-app").hidden = false;
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  $("install-app").hidden = true;
});
$("install-app").addEventListener("click", async () => {
  const prompt = installPrompt;
  if (!prompt) return;
  installPrompt = null;
  $("install-app").hidden = true;
  try { await prompt.prompt(); } catch {}
});
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(error => console.warn("Service worker:", error));
}

$("count").value = count;
syncPresets();
render();
refresh();
