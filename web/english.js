const englishCourse = (() => {
  const get = id => document.getElementById(id);
  const content = get("english-content");
  const menu = get("english-menu");
  const labels = {
    en: {
      stages: ["Alphabet", "Letter sounds", "Everyday words", "First phrases"],
      intro: ["Meet four letters at a time. Listen, look, and say each one.",
        "Hear the letters in words and practice reading short words.",
        "Learn words for things you see every day.", "Practice saying short sentences out loud."],
      total: (done, all) => `${done} of ${all} lessons completed`,
      position: (card, all) => `${card} of ${all}`,
      start: "Start here", resume: "Next lesson", continueLesson: "Resume lesson", all: "All lessons", listenLetter: "Hear the letter",
      listen: "Listen", speak: "Say it out loud", record: "Record my voice", stop: "Stop recording",
      recording: "Recording…", playback: "Listen to yourself", micFailed: "Microphone unavailable. You can still say it out loud.",
      audioFailed: "Audio is unavailable right now. Tap Listen to try again.",
      back: "Back", next: "Next", check: "Try a quick check", see: "Show the word",
      findLetter: "Pick the matching lowercase letter.", findPicture: "Listen and pick the picture.",
      good: "You got it!", again: "Try another.", finish: "Finish lesson", done: "Lesson complete!",
      repeat: "Practice again", review: "Quick check",
      phases: ["Warm up", "Listen and learn", "Practice aloud", "Check what you know"],
      slow: "Listen slowly", begin: "Start learning", apply: "Start speaking practice",
      warmIntro: "Point to a picture and say what you see in any language. Use a finger to trace each large letter or shape in the air.",
      weak: "Try these again. Start with the ones you have found hardest.",
      warmReady: "Say the answer before touching the screen, then check it.",
      trace: "Say the letter. Trace the big and small forms in the air, then write each three times.",
      sayWord: "Say the word slowly, then say it normally. Cover the word and name the picture.",
      sayPhrase: "Listen to the whole sentence. Say it back, then look away and say it again.",
      applyLetter: "Say the letter, write both forms, then pick the matching capital.",
      applyWord: "Name the picture out loud. Then pick the word or sentence that goes with it.",
      practiceAgain: "Listen without looking. Say what you heard, then pick the match. Try teaching it to someone beside you.",
      mastery: n => `${n} items ready for review`,
      rounds: "Checks completed", accuracy: "First-try accuracy", activityEmpty: "Completed checks will appear here.",
      wrongEmpty: "No missed English questions to review.", wrongStart: "Review English mistakes",
      wrongDone: "English review complete.", wrongStreak: (n, all) => `${n}/${all} correct in a row`,
      score: (n, all) => `${n}/${all} on the first try`, more: "Show more English checks",
    },
    "zh-CN": {
      stages: ["英文字母", "字母发音", "日常单词", "开口说英语"],
      intro: ["每次学几个字母。听一听，看一看，再跟着说。",
        "听字母在单词里的发音，练习拼读短单词。", "学习生活中常见的单词。", "开口练习说简短的句子。"],
      total: (done, all) => `已完成 ${done} / ${all} 课`,
      position: (card, all) => `第 ${card} / ${all} 张`,
      start: "从这里开始", resume: "下一课", continueLesson: "继续本课", all: "全部课程", listenLetter: "听字母名",
      listen: "听一听", speak: "大声跟读", record: "录下我的声音", stop: "停止录音",
      recording: "正在录音…", playback: "听我的录音", micFailed: "麦克风无法使用。你仍然可以大声跟读。",
      audioFailed: "暂时无法播放。请再点一次「听一听」。",
      back: "上一张", next: "下一张", check: "做个小练习", see: "显示英文",
      findLetter: "选出对应的小写字母。", findPicture: "听一听，选出对应的图片。",
      good: "答对了！", again: "再试一个。", finish: "完成本课", done: "本课完成！",
      repeat: "再练一次", review: "小练习",
      phases: ["热身复习", "听一听，学一学", "开口练习", "学习检测"],
      slow: "慢速播放", begin: "开始学习", apply: "开始开口练习",
      warmIntro: "指一指图片，用自己熟悉的语言说说看到了什么。用手指在空中描出字母或形状。",
      weak: "再练一练，先复习之前觉得最难的内容。",
      warmReady: "先说出答案，再点屏幕检查。",
      trace: "先读字母，在空中描出大小写，再各写三遍。",
      sayWord: "先慢慢说，再用正常速度说。遮住单词，看图说出来。",
      sayPhrase: "听完整句话，跟读一遍，再移开视线说一遍。",
      applyLetter: "读出字母，写下大小写，再选出对应的大写。",
      applyWord: "看图大声说，再选出对应的单词或句子。",
      practiceAgain: "先不看屏幕，听完说出来，再选答案。试着教给身边的人。",
      mastery: n => `有 ${n} 项可以复习`,
      rounds: "已完成的小练习", accuracy: "首次答对率", activityEmpty: "完成的小练习会显示在这里。",
      wrongEmpty: "暂时没有需要复习的英语错题。", wrongStart: "复习英语错题",
      wrongDone: "英语错题复习完成。", wrongStreak: (n, all) => `已连续答对 ${n}/${all} 次`,
      score: (n, all) => `首次答对 ${n}/${all} 题`, more: "显示更多英语练习",
    },
  };

  let t = labels.en;
  let locale = 0;
  const storageKey = "englishGarden.completed.v1";
  const completed = new Set();
  try {
    const saved = JSON.parse(learningStorage.getItem(storageKey));
    if (Array.isArray(saved)) {
      saved.filter(id => Number.isInteger(id) && englishLessons[id]).forEach(id => completed.add(id));
    }
  } catch {}

  const activityKey = "englishGarden.activity.v1";
  let activity = { checks: [], mistakes: {}, mastery: {} };
  try {
    const saved = JSON.parse(learningStorage.getItem(activityKey));
    if (Array.isArray(saved?.checks) && saved.mistakes) activity = saved;
  } catch {}

  // Remove test results through the December 17, 2026 cleanup cutoff on each browser.
  const cleanupStart = Date.parse("2026-12-16T16:00:00Z");
  const cleanupEnd = Date.parse("2026-12-17T03:18:28Z");
  const retainedChecks = activity.checks.filter(check => check.time < cleanupStart || check.time >= cleanupEnd);
  if (retainedChecks.length !== activity.checks.length) {
    activity.checks = retainedChecks;
    saveActivity();
  }

  const day = 86_400_000;
  function recordMastery(key, correct, now = Date.now()) {
    const old = activity.mastery[key];
    if (old && old.time > now) return;
    const streak = correct ? (old?.streak ?? 0) + 1 : 0;
    const interval = [0, 1, 3, 7, 14, 30][Math.min(streak, 5)];
    activity.mastery[key] = { streak, time: now, due: now + day * interval };
  }

  if (!activity.mastery) {
    activity.mastery = {};
    for (const check of activity.checks) {
      check.answers.forEach((correct, index) => recordMastery(`${check.lesson}:${index}`, correct, check.time));
    }
  }

  function reviewQueue() {
    const now = Date.now();
    const keys = [...new Set([...Object.keys(activity.mistakes), ...Object.keys(activity.mastery)])];
    return keys.filter(key => findMistake(key)[1] &&
        (key in activity.mistakes && !(activity.mistakes[key] > 0) || (activity.mastery[key]?.due ?? 0) <= now))
      .sort((a, b) => (activity.mastery[a]?.streak ?? 0) - (activity.mastery[b]?.streak ?? 0) ||
        (activity.mastery[a]?.due ?? 0) - (activity.mastery[b]?.due ?? 0));
  }

  function recordReview(key, correct) {
    recordMastery(key, correct);
    if (!correct) activity.mistakes[key] = 0;
    else if (key in activity.mistakes) {
      const streak = activity.mistakes[key] + 1;
      if (streak >= target) delete activity.mistakes[key];
      else activity.mistakes[key] = streak;
    }
    saveActivity();
  }

  function saveActivity() {
    try { learningStorage.setItem(activityKey, JSON.stringify(activity)); } catch {}
  }

  const resumeKey = "englishGarden.resume.v1";
  let bookmark;
  try {
    const saved = JSON.parse(learningStorage.getItem(resumeKey));
    const lesson = englishLessons[saved?.lesson];
    if (lesson && Array.isArray(saved.firstTries) && (
      ["learn", "review"].includes(saved.mode) && lesson.cards[saved.position] ||
      saved.mode === "apply" && Number.isInteger(saved.position) && saved.position >= 0 && saved.position < lesson.cards.length * 2 ||
      saved.mode === "warmup" && Array.isArray(saved.reviewKeys) && saved.reviewKeys.every(key => findMistake(key)[1])
        && Number.isInteger(saved.position) && saved.position >= 0 && saved.position < Math.max(1, saved.reviewKeys.length)
    )) bookmark = saved;
  } catch {}

  let firstTries = [];
  let reviewKeys = [];
  let attempted = false;
  let solved = false;
  let entered = false;
  let wrongPass;
  let wrongDone = false;
  let target = 3;
  let historyLimit = 20;
  let lessonIndex = -1;
  let position = 0;
  let mode = "list";
  let rendered = false;
  let focusTarget;
  let answerOrder = [];
  let audioContext;
  let audioBuffer;
  let source;
  let audioRequest = 0;
  let recordingRequest = 0;
  let recording;
  let recordingUrl;

  function element(tag, value, className) {
    const item = document.createElement(tag);
    if (value) item.textContent = value;
    if (className) item.className = className;
    return item;
  }

  function button(label, action, className) {
    const item = element("button", label, className);
    item.type = "button";
    item.addEventListener("click", action);
    return item;
  }

  function heading(tag, value, className) {
    const item = element(tag, value, className);
    item.tabIndex = -1;
    focusTarget = item;
    return item;
  }

  function stopAudio() {
    audioRequest++;
    source?.stop();
    source = undefined;
  }

  async function play(key, status, speed = 1) {
    stopAudio();
    if (recording || get("english-record")?.disabled) clearRecording();
    get("english-recording")?.pause();
    status.textContent = "";
    const request = audioRequest;
    try {
      await playClip(key, request, speed);
    } catch {
      if (request === audioRequest) status.textContent = t.audioFailed;
    }
  }

  async function playClip(key, request, speed) {
    audioContext ??= new AudioContext();
    await audioContext.resume();
    audioBuffer ??= fetch("/english-voice.flac")
      .then(response => {
        if (!response.ok) throw new Error("Audio request failed");
        return response.arrayBuffer();
      })
      .then(bytes => audioContext.decodeAudioData(bytes))
      .catch(error => {
        audioBuffer = undefined;
        throw error;
      });
    const buffer = await audioBuffer;
    if (request !== audioRequest) return;
    const [offset, duration] = englishClips[key];
    const clip = audioContext.createBufferSource();
    clip.buffer = buffer;
    clip.playbackRate.value = speed;
    clip.connect(audioContext.destination);
    clip.onended = () => { if (source === clip) source = undefined; };
    clip.start(0, offset / 24000, duration / 24000);
    source = clip;
  }

  function stopRecording(session) {
    clearTimeout(session.timeout);
    if (session.recorder.state !== "inactive") session.recorder.stop();
    session.stream.getTracks().forEach(track => track.stop());
    if (recording === session) recording = undefined;
  }

  function clearRecording() {
    recordingRequest++;
    if (recording) stopRecording(recording);
    if (recordingUrl) {
      URL.revokeObjectURL(recordingUrl);
      recordingUrl = undefined;
    }
    const player = get("english-recording");
    if (player) {
      player.pause();
      player.removeAttribute("src");
      player.hidden = true;
    }
    const control = get("english-record");
    if (control) {
      control.disabled = false;
      control.textContent = t.record;
    }
  }

  async function record(control, player, status) {
    if (recording) {
      stopRecording(recording);
      return;
    }
    stopAudio();
    clearRecording();
    const request = recordingRequest;
    control.disabled = true;
    status.textContent = "";
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (request !== recordingRequest) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      const session = { stream, recorder };
      recorder.ondataavailable = event => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onstop = () => {
        if (request !== recordingRequest) return;
        status.textContent = chunks.length ? "" : t.micFailed;
        control.textContent = t.record;
        if (chunks.length) {
          recordingUrl = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
          player.src = recordingUrl;
          player.hidden = false;
        }
      };
      recorder.onerror = () => {
        if (request !== recordingRequest) return;
        clearRecording();
        status.textContent = t.micFailed;
      };
      recorder.start();
      recording = session;
      session.timeout = setTimeout(() => stopRecording(session), 12000);
      control.disabled = false;
      control.textContent = t.stop;
      status.textContent = t.recording;
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      if (request === recordingRequest) {
        control.disabled = false;
        status.textContent = t.micFailed;
      }
    }
  }

  function saveBookmark() {
    if (["warmup", "learn", "apply", "review"].includes(mode)) {
      bookmark = { lesson: lessonIndex, mode, position, firstTries: firstTries.slice(), solved, reviewKeys, attempted };
    } else if (mode === "done") bookmark = undefined;
    try {
      if (bookmark) learningStorage.setItem(resumeKey, JSON.stringify(bookmark));
      else learningStorage.removeItem(resumeKey);
    } catch {}
  }

  const lessonOrder = englishLessons.map((_, index) => index)
    .sort((a, b) => englishLessons[a].stage - englishLessons[b].stage);

  function arrangeAnswers() {
    const lesson = mode === "warmup" && reviewKeys.length ? findMistake(reviewKeys[position])[0] : englishLessons[lessonIndex];
    answerOrder = lesson.cards.slice();
    for (let index = answerOrder.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [answerOrder[index], answerOrder[other]] = [answerOrder[other], answerOrder[index]];
    }
  }

  function change(nextMode, nextPosition = 0) {
    stopAudio();
    clearRecording();
    mode = nextMode;
    position = nextPosition;
    solved = attempted = false;
    if (["warmup", "apply", "review"].includes(mode)) arrangeAnswers();
    saveBookmark();
    render();
    syncLessonClock();
    focusTarget.focus();
    window.scrollTo(0, 0);
  }

  function open(index) {
    resetLessonClock("english");
    lessonIndex = index;
    firstTries = [];
    reviewKeys = reviewQueue().slice(0, 8);
    change("warmup");
  }

  function restoreBookmark() {
    ({ lesson: lessonIndex, mode, position, solved } = bookmark);
    firstTries = bookmark.firstTries.slice();
    reviewKeys = bookmark.reviewKeys ?? [];
    attempted = bookmark.attempted ?? false;
    if (["warmup", "apply", "review"].includes(mode)) arrangeAnswers();
  }

  function courseList() {
    const next = lessonOrder.find(index => !completed.has(index)) ?? -1;
    const lead = element("div", undefined, "english-start");
    lead.append(heading("h2", bookmark ? englishLessons[bookmark.lesson].title[locale]
      : next < 0 ? t.done : englishLessons[next].title[locale]));
    if (bookmark) lead.append(button(t.continueLesson, () => {
      restoreBookmark();
      render();
      syncLessonClock();
      focusTarget.focus();
    }, "primary"));
    else if (next >= 0) lead.append(button(next === 0 ? t.start : t.resume, () => open(next), "primary"));
    const due = reviewQueue().length;
    if (due) lead.append(element("p", t.mastery(due), "muted"));
    const stages = element("div", undefined, "english-stages");
    t.stages.forEach((name, stage) => {
      const group = element("section", undefined, "card english-stage");
      const lessons = element("div", undefined, "english-lesson-grid");
      englishLessons.forEach((lesson, index) => {
        if (lesson.stage !== stage) return;
        lessons.append(button(`${lesson.title[locale]}${completed.has(index) ? " ✓" : ""}`, () => open(index)));
      });
      group.append(element("h2", name), element("p", t.intro[stage], "muted"), lessons);
      stages.append(group);
    });
    return [lead, stages];
  }

  function lessonCard(lesson, card) {
    const panel = element("section", undefined, "card english-panel");
    const status = element("p", undefined, "english-status");
    status.setAttribute("role", "status");
    status.id = "english-card-status";
    const art = element("div", card.picture, "english-picture");
    art.setAttribute("aria-hidden", "true");
    const word = heading("h3", card.word, "english-word");
    word.lang = "en";
    if (card.highlight) {
      const index = card.word.indexOf(card.highlight);
      word.replaceChildren(card.word.slice(0, index), element("mark", card.highlight), card.word.slice(index + card.highlight.length));
    }
    const actions = element("div", undefined, "english-controls");
    if (card.letter) {
      const letter = element("div", `${card.letter} ${card.letter.toLowerCase()}`, "english-letter");
      letter.lang = "en";
      panel.append(letter);
      actions.append(button(`♪ ${t.listenLetter}`, () => play(`letter-${card.letter}`, status)));
    }
    actions.append(button(`♪ ${t.listen}`, () => play(card.word, status), "primary"));
    actions.append(button(t.slow, () => play(card.letter ? `letter-${card.letter}` : card.word, status, 0.77)));
    panel.append(art, word);
    if (locale === 1) panel.append(element("p", card.meaning, "muted"));
    panel.append(actions, element("p", card.letter ? t.trace : lesson.stage === 3 ? t.sayPhrase : t.sayWord, "english-say"));
    if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined") {
      const player = element("audio");
      player.id = "english-recording";
      player.controls = true;
      player.hidden = true;
      player.setAttribute("aria-label", t.playback);
      const control = button(t.record, () => record(control, player, status));
      control.id = "english-record";
      panel.append(control, player);
    }
    panel.append(status);
    const footer = element("div", undefined, "english-controls english-footer");
    const last = position === lesson.cards.length - 1;
    if (position > 0) footer.append(button(t.back, () => change("learn", position - 1)));
    footer.append(button(last ? t.apply : t.next, () => change(last ? "apply" : "learn", last ? 0 : position + 1), "primary"));
    panel.append(footer);
    return panel;
  }

  function reviewCard(card, choicesInOrder, onFirstAnswer, onNext, last, saved = {}) {
    const panel = element("section", undefined, "card english-panel");
    const apply = saved.apply;
    panel.append(heading("h3", apply ? (card.letter ? t.applyLetter : t.applyWord) : (card.letter ? t.findLetter : t.findPicture)));
    const feedback = element("p", undefined, "english-status");
    feedback.setAttribute("role", "status");
    const audioStatus = element("p", undefined, "english-status");
    audioStatus.setAttribute("role", "status");
    panel.append(button(`♪ ${t.listen}`, () => play(card.letter ? `letter-${card.letter}` : card.word, audioStatus), "primary"));
    const clue = element("p", apply ? (card.letter?.toLowerCase() || card.picture) : card.letter || card.word,
      apply && !card.letter ? "english-picture" : "english-clue");
    clue.lang = "en";
    clue.hidden = !apply && !card.letter;
    if (clue.hidden) panel.append(button(t.see, event => {
      clue.hidden = false;
      clue.tabIndex = -1;
      clue.focus();
      event.currentTarget.hidden = true;
    }));
    panel.append(clue, audioStatus);
    const choices = element("div", undefined, "english-controls english-choices");
    const next = button(saved.nextLabel ?? (last ? t.finish : t.next), onNext, "primary");
    next.hidden = !saved.solved;
    let answered = saved.answered ?? false;
    if (saved.solved) feedback.textContent = t.good;
    const options = choicesInOrder.map(option => {
      const choice = button(apply ? option.letter || option.word : option.letter?.toLowerCase() || option.picture, () => {
        if (!answered) {
          answered = true;
          onFirstAnswer(option === card);
        }
        if (option !== card) {
          choice.disabled = true;
          feedback.textContent = t.again;
          const available = options.slice(options.indexOf(choice) + 1).concat(options);
          available.find(item => !item.disabled)?.focus();
          return;
        }
        feedback.textContent = t.good;
        celebrateCorrect(t.good);
        saved.onSolved?.();
        choice.classList.add("english-correct");
        options.forEach(item => { item.disabled = true; });
        next.hidden = false;
        next.focus();
      });
      if (saved.solved) {
        choice.disabled = true;
        if (option === card) choice.classList.add("english-correct");
      }
      if (apply) choice.lang = "en";
      if (!apply && !option.letter) choice.setAttribute("aria-label", locale === 1 ? option.meaning : option.word);
      return choice;
    });
    if (apply && !card.letter) choices.classList.add("english-word-choices");
    choices.append(...options);
    panel.append(choices, feedback, next);
    return panel;
  }

  function render() {
    get("english-total").textContent = t.total(completed.size, englishLessons.length);
    menu.hidden = mode === "list";
    menu.textContent = t.all;
    if (mode === "list") {
      content.replaceChildren(...courseList());
      return;
    }
    const lesson = englishLessons[lessonIndex];
    if (mode === "done") {
      const panel = element("section", undefined, "card english-panel");
      const actions = element("div", undefined, "english-controls");
      actions.append(button(t.repeat, () => open(lessonIndex)));
      const next = lessonOrder[lessonOrder.indexOf(lessonIndex) + 1];
      if (next !== undefined) {
        actions.append(button(t.resume, () => open(next), "primary"));
      }
      panel.append(heading("h2", t.done), actions);
      content.replaceChildren(panel);
      return;
    }
    const phases = ["warmup", "learn", "apply", "review"];
    const agenda = element("ol", undefined, "lesson-agenda");
    const minutes = new Intl.NumberFormat(locale ? "zh-CN" : "en", { style: "unit", unit: "minute" });
    t.phases.forEach((name, index) => {
      const item = element("li", `${name} · ${minutes.format([5, 10, 10, 5][index])}`);
      if (mode === phases[index]) item.setAttribute("aria-current", "step");
      agenda.append(item);
    });
    const title = element("h2", lesson.title[locale]);
    if (mode === "warmup" && !reviewKeys.length) {
      const intro = element("section", undefined, "card english-panel");
      intro.append(heading("h3", t.phases[0]),
        element("div", lesson.cards.map(card => card.picture).join(" "), "english-picture warmup-pictures"),
        element("p", t.warmIntro), button(t.begin, () => change("learn"), "primary"));
      content.replaceChildren(title, agenda, intro);
      return;
    }

    const warmup = mode === "warmup";
    const apply = mode === "apply";
    const key = warmup ? reviewKeys[position] : `${lessonIndex}:${position % lesson.cards.length}`;
    const [sourceLesson, card] = findMistake(key);
    const total = warmup ? reviewKeys.length : lesson.cards.length * (apply ? 2 : 1);
    const step = element("p", t.position(position + 1, total), "muted");
    const last = position + 1 === total;
    const panel = mode === "learn" ? lessonCard(sourceLesson, card) : reviewCard(card, answerOrder, correct => {
      if (mode === "review") firstTries[position] = correct;
      attempted = true;
      saveBookmark();
      if (warmup) recordReview(key, correct);
      else if (!apply) {
        recordMastery(key, correct);
        if (!correct) activity.mistakes[key] = 0;
        saveActivity();
      }
    }, () => {
      if (warmup || apply) {
        change(last ? (warmup ? "learn" : "review") : mode, last ? 0 : position + 1);
        return;
      }
      if (last) {
        completed.add(lessonIndex);
        activity.checks.push({ lesson: lessonIndex, time: Date.now(), answers: firstTries });
        saveActivity();
        try { learningStorage.setItem(storageKey, JSON.stringify([...completed])); } catch {}
      }
      change(last ? "done" : "review", position + 1);
    }, last, {
      apply: apply && position < lesson.cards.length, answered: attempted || (mode === "review" && position < firstTries.length), solved,
      nextLabel: last && (warmup || apply) ? (warmup ? t.begin : t.review) : undefined,
      onSolved() { solved = true; saveBookmark(); },
    });
    if (warmup) panel.prepend(element("p", `${t.weak} ${t.warmReady}`, "muted"));
    if (apply && position >= lesson.cards.length) panel.prepend(element("p", t.practiceAgain, "muted"));
    content.replaceChildren(title, agenda, step, panel);
  }

  function setLocale(language) {
    t = labels[language];
    locale = language === "zh-CN" ? 1 : 0;
  }

  function renderStats() {
    const totals = activity.checks.reduce((result, check) => {
      result.total += check.answers.length;
      result.correct += check.answers.filter(Boolean).length;
      return result;
    }, { total: 0, correct: 0 });
    const accuracy = new Intl.NumberFormat(locale ? "zh-CN" : "en", { style: "percent" });
    const metrics = element("div", undefined, "metrics");
    for (const [label, value] of [
      [t.rounds, activity.checks.length],
      [t.accuracy, totals.total ? accuracy.format(totals.correct / totals.total) : "—"],
      [t.total(completed.size, englishLessons.length), `${completed.size}/${englishLessons.length}`],
    ]) {
      const metric = element("div", label, "card metric");
      metric.append(element("strong", String(value)));
      metrics.append(metric);
    }
    get("english-stats").replaceChildren(element("h2", activityTitle()), metrics);
  }

  function activityTitle() {
    return locale ? "英语学习" : "English Learning";
  }

  function renderLog() {
    const date = new Intl.DateTimeFormat(locale ? "zh-CN" : "en", { dateStyle: "medium", timeStyle: "short" });
    const panel = get("english-log");
    const open = new Set([...panel.querySelectorAll("details[open]")].map(item => item.id));
    panel.replaceChildren(element("h2", activityTitle()));
    if (!activity.checks.length) panel.append(element("p", t.activityEmpty, "card"));
    const recent = activity.checks.slice(-historyLimit).reverse();
    recent.forEach((check, index) => {
      const lesson = englishLessons[check.lesson];
      const entry = element("details", undefined, "card");
      entry.id = `english-check-${activity.checks.length - index}`;
      entry.open = open.has(entry.id);
      const score = t.score(check.answers.filter(Boolean).length, check.answers.length);
      const list = element("ol", undefined, "review");
      check.answers.forEach((correct, cardIndex) => {
        const card = lesson.cards[cardIndex];
        list.append(element("li", `${card.letter || card.word} · ${correct ? t.good : t.again}`));
      });
      entry.append(element("summary", `${date.format(check.time)} · ${lesson.title[locale]} · ${score}`), list);
      panel.append(entry);
    });
    if (historyLimit < activity.checks.length) {
      panel.append(button(t.more, () => { historyLimit += 20; renderLog(); }));
    }
  }

  function findMistake(key) {
    const [lesson, card] = key.split(":").map(Number);
    return [englishLessons[lesson], englishLessons[lesson]?.cards[card]];
  }

  function renderWrongBook() {
    const panel = get("english-wrong");
    panel.classList.toggle("english-review-active", !!wrongPass);
    panel.replaceChildren(element("h2", activityTitle()));
    if (wrongPass) {
      const key = wrongPass.keys[wrongPass.index];
      const [lesson, card] = findMistake(key);
      const choiceIndex = (wrongPass.index + wrongPass.rotation) % lesson.cards.length;
      const choices = [...lesson.cards.slice(choiceIndex), ...lesson.cards.slice(0, choiceIndex)];
      const last = wrongPass.index + 1 === wrongPass.keys.length;
      panel.append(element("p", t.position(wrongPass.index + 1, wrongPass.keys.length), "muted"),
        reviewCard(card, choices, correct => {
          recordReview(key, correct);
        }, () => {
          stopAudio();
          if (last) {
            wrongPass = undefined;
            wrongDone = true;
          } else wrongPass.index++;
          renderWrongBook();
          (last ? panel.querySelector("h2") : focusTarget).focus();
        }, last));
      const heading = panel.firstElementChild;
      heading.tabIndex = -1;
      return;
    }
    panel.firstElementChild.tabIndex = -1;
    const keys = Object.keys(activity.mistakes).filter(key => findMistake(key)[1]);
    if (wrongDone) panel.append(element("p", t.wrongDone));
    if (!keys.length) {
      panel.append(element("p", t.wrongEmpty, "card"));
      return;
    }
    panel.append(button(t.wrongStart, () => {
      wrongDone = false;
      wrongPass = { keys, index: 0, rotation: Math.floor(Math.random() * 5) };
      renderWrongBook();
      focusTarget.focus();
    }, "primary"));
    const list = element("ul", undefined, "english-mistakes");
    for (const key of keys) {
      const [lesson, card] = findMistake(key);
      const item = element("li", undefined, "card wrong-item");
      item.append(element("strong", `${card.letter || card.word} · ${lesson.title[locale]}`),
        element("small", t.wrongStreak(activity.mistakes[key], target)));
      list.append(item);
    }
    panel.append(list);
  }

  menu.addEventListener("click", () => change("list"));
  window.addEventListener("pagehide", () => {
    stopAudio();
    clearRecording();
  });

  let courseLanguage;
  return {
    get inSession() { return ["warmup", "learn", "apply", "review"].includes(mode); },
    startNew() {
      open(bookmark?.lesson ?? lessonOrder.find(index => !completed.has(index)) ?? lessonOrder[0]);
    },
    setReviewTarget(value) { target = value; },
    resumeTitle(language) {
      return bookmark ? englishLessons[bookmark.lesson].title[language === "zh-CN" ? 1 : 0] : null;
    },
    progressLabel(language) {
      return labels[language].total(completed.size, englishLessons.length);
    },
    renderActivity(view, language, streakTarget, mathReview) {
      setLocale(language);
      if (view === "stats") renderStats();
      if (view === "history") renderLog();
      if (view === "wrong-book") {
        target = streakTarget;
        get("english-wrong").hidden = mathReview;
        get("english-wrong").classList.toggle("english-review-active", !!wrongPass);
        if (!wrongPass || !get("english-wrong").querySelector(".english-panel")) renderWrongBook();
      }
    },
    stopWrongReview() {
      if (wrongPass) {
        wrongPass = undefined;
        get("english-wrong").replaceChildren();
      }
      stopAudio();
    },
    show(language) {
      setLocale(language);
      if (!entered && bookmark) {
        restoreBookmark();
        rendered = false;
      }
      entered = true;
      if (!rendered || courseLanguage !== language) {
        courseLanguage = language;
        render();
        rendered = true;
      }
    },
    leave() {
      entered = false;
      stopAudio();
      clearRecording();
      const status = get("english-card-status");
      if (status) status.textContent = "";
    },
  };
})();
