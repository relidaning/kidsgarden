const $ = id => document.getElementById(id);
const keys = [
  "kidsGarden.mathRound.v1", "kidsGarden.mathLesson.v1", "kidsGarden.studyTime.v1",
  "englishGarden.completed.v1", "englishGarden.activity.v1", "englishGarden.resume.v1",
  "language", "questionCount", "difficulty", "difficultyOrder",
];
const translations = {
  en: {
    connecting: "Connecting to kidsgarden…", login: "Sign in", register: "Create an account",
    username: "Username", password: "Password", logout: "Sign out", retry: "Retry",
    reload: "Reload", import: "Import learning records from this browser",
    unavailable: "Could not connect to kidsgarden. Reload to try again.",
    save: "Learning records haven’t synced. Check your connection and retry.",
    conflict: "This record changed on another device. Reload to use the saved version and discard unsynced changes.",
    expired: "Your session changed. Reload to sign in again. Unsynced changes will be discarded.",
    invalid: "The username or password is incorrect.", taken: "That username is already taken.",
    credentials: "Use 3–32 letters, numbers, hyphens, or underscores for the username and at least 8 characters for the password.",
  },
  "zh-CN": {
    connecting: "正在连接 kidsgarden…", login: "登录", register: "创建账号",
    username: "用户名", password: "密码", logout: "退出登录", retry: "重试",
    reload: "重新加载", import: "导入此浏览器中的学习记录",
    unavailable: "无法连接 kidsgarden。请重新加载。",
    save: "学习记录尚未同步。请检查网络连接后重试。",
    conflict: "记录已在其他设备上更新。重新加载将使用已保存的版本，并丢弃未同步的更改。",
    expired: "登录状态已变化。请重新加载并登录。未同步的更改将丢失。",
    invalid: "用户名或密码不正确。", taken: "该用户名已被使用。",
    credentials: "用户名需包含 3 至 32 个字母、数字、连字符或下划线，密码至少需要 8 个字符。",
  },
};
let language = navigator.language.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
let account;
let registering = false;
let loading = false;
let switching = false;
let problem;
let syncProblem;
let syncing;
const values = new Map();
const revisions = new Map();
const pending = new Map();
const form = $("account-form");

function labels(locale = language) {
  language = locale;
  const t = translations[locale];
  for (const id of ["account-title", "account-submit"]) $(id).textContent = t[registering ? "register" : "login"];
  $("account-switch").textContent = t[registering ? "login" : "register"];
  $("username-label").textContent = t.username;
  $("password-label").textContent = t.password;
  $("import-label").textContent = t.import;
  $("sign-out").textContent = account ? `${t.logout} · ${account.username}` : t.logout;
  $("account-status").textContent = problem ? t[problem] : "";
  $("sync-notice").hidden = !syncProblem;
  $("sync-status").textContent = syncProblem ? t[syncProblem] : "";
  $("sync-action").textContent = t[syncProblem === "save" ? "retry" : "reload"];
}
window.updateAccountLabels = labels;

function showForm() {
  form.hidden = false;
  $("import-option").hidden = !registering || !keys.some(key => {
    try { return localStorage.getItem(key) !== null; } catch { return false; }
  });
  $("password").autocomplete = registering ? "new-password" : "current-password";
  $("password").minLength = registering ? 8 : 1;
  labels();
}

function showSyncProblem(next) {
  syncProblem = next;
  labels();
}

window.accountFetch = async (path, options = {}) => {
  const headers = new Headers(options.headers);
  headers.set("X-Kidsgarden-Account", String(account.id));
  const response = await fetch(path, { ...options, headers });
  if (response.status === 401) showSyncProblem("expired");
  return response;
};

function flush() {
  if (syncing || syncProblem || !pending.size) return syncing;
  syncing = (async () => {
    while (pending.size && !syncProblem) {
      const [key, value] = pending.entries().next().value;
      try {
        const body = JSON.stringify({ value, revision: revisions.get(key) ?? 0 });
        const response = await accountFetch(`/api/records/${encodeURIComponent(key)}`, {
          method: "PUT", headers: { "Content-Type": "application/json" }, body,
          keepalive: new Blob([body]).size <= 48_000,
        });
        if (response.status === 409) {
          showSyncProblem("conflict");
          break;
        }
        if (!response.ok) throw new Error();
        revisions.set(key, (await response.json()).revision);
        if (pending.get(key) === value) pending.delete(key);
      } catch {
        if (!syncProblem) showSyncProblem("save");
      }
    }
  })().finally(() => { syncing = undefined; });
  return syncing;
}

function setRecord(key, value) {
  if ((values.get(key) ?? null) === value) return;
  values.set(key, value);
  pending.set(key, value);
  flush();
}
window.learningStorage = {
  getItem: key => values.get(key) ?? null,
  setItem: (key, value) => setRecord(key, value),
  removeItem: key => setRecord(key, null),
};

$("sync-action").addEventListener("click", () => {
  if (syncProblem !== "save") {
    switching = true;
    location.reload();
    return;
  }
  showSyncProblem(undefined);
  flush();
});
window.addEventListener("online", () => {
  if (syncProblem === "save") {
    showSyncProblem(undefined);
    flush();
  }
});
window.addEventListener("beforeunload", event => {
  if (pending.size && !switching) event.preventDefault();
});
window.addEventListener("pageshow", event => {
  if (event.persisted) location.reload();
});

async function readJson(path) {
  const response = await (path.startsWith("/api/") ? accountFetch(path) : fetch(path));
  if (!response.ok) throw new Error();
  return response.json();
}

async function load(importBrowserRecords = false) {
  const [records, english, clips, math] = await Promise.all([
    readJson("/api/records"), readJson("/materials/english-lessons"),
    readJson("/materials/english-clips"), readJson("/materials/math-plans"),
  ]);
  for (const [key, { value, revision }] of Object.entries(records)) {
    values.set(key, value);
    revisions.set(key, revision);
  }
  if (importBrowserRecords) {
    for (const key of keys) {
      let value;
      try { value = localStorage.getItem(key); } catch { continue; }
      if (!values.has(key) && value !== null) setRecord(key, value);
    }
  }
  Object.assign(window, { englishLessons: english, englishClips: clips, mathPlans: math });
  for (const path of ["/english.js", "/math-lesson.js", "/app.js"]) {
    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = path;
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
  }
  $("account-panel").hidden = true;
  $("main").hidden = false;
  $("navigation").hidden = false;
  $("sign-out").hidden = false;
  labels();
}

$("account-switch").addEventListener("click", () => {
  if (loading) return;
  registering = !registering;
  problem = undefined;
  showForm();
});
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (loading) return;
  loading = true;
  $("account-submit").disabled = true;
  problem = undefined;
  labels();
  const data = new FormData(form);
  try {
    const response = await fetch(`/api/account/${registering ? "register" : "login"}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: data.get("username"), password: data.get("password") }),
    });
    if (!response.ok) {
      problem = { 400: "credentials", 401: "invalid", 409: "taken" }[response.status] ?? "unavailable";
      return;
    }
    account = await response.json();
    form.reset();
    form.hidden = true;
    problem = "connecting";
    labels();
    await load(registering && data.has("import"));
  } catch {
    problem = "unavailable";
  } finally {
    loading = false;
    $("account-submit").disabled = false;
    labels();
  }
});
$("sign-out").addEventListener("click", async () => {
  const button = $("sign-out");
  button.disabled = true;
  try {
    if (typeof syncLessonClock === "function") syncLessonClock(true);
    await flush();
    if (pending.size) return;
    const response = await accountFetch("/api/account/logout", { method: "POST" });
    if (!response.ok) throw new Error();
    switching = true;
    location.reload();
  } catch {
    if (!syncProblem) showSyncProblem("save");
  } finally {
    button.disabled = false;
  }
});

problem = "connecting";
labels();
try {
  const response = await fetch("/api/account");
  problem = undefined;
  if (response.status === 401) showForm();
  else if (response.ok) {
    account = await response.json();
    await load();
  } else throw new Error();
} catch {
  problem = "unavailable";
  labels();
}
