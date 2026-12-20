/* ===== VASP Compliance Academy — application logic ===== */
(function () {
  "use strict";
  const PASS = 80;
  const STORE_KEY = "vasp-academy-v1";
  const C = window.CONTENT, V = window.VIS;
  const NOTE_MAX = 3000, REP_DAYS = [1, 3, 7, 16, 35, 90], DAY = 86400000;

  /* ---------- state ---------- */
  function defaultState() {
    return { v: 1, onboarded: false, focus: { all: true, ids: [] }, unlockAll: false, read: {}, quiz: {}, mini: {}, exam: {}, cases: {}, notes: {}, rep: {} };
  }
  /* Прогресс из localStorage или файла импорта: берём только известные поля и проверенные типы. */
  function cleanState(p) {
    if (!p || typeof p !== "object" || p.v !== 1) return null;
    const d = defaultState(), obj = (x) => (x && typeof x === "object" ? x : {});
    const pct = (x) => Math.max(0, Math.min(100, Math.round(Number(x)) || 0));
    const scores = (src, list) => { const out = {}; src = obj(src); list.forEach((x) => { const r = src[x.id]; if (r && typeof r === "object") out[x.id] = { best: pct(r.best), attempts: Math.max(0, Math.floor(Number(r.attempts)) || 0), last: pct(r.last) }; }); return out; };
    d.onboarded = p.onboarded === true; d.unlockAll = p.unlockAll === true;
    const f = obj(p.focus), ids = Array.isArray(f.ids) ? C.jurisdictions.map((j) => j.id).filter((id) => f.ids.includes(id)) : [];
    d.focus = f.all === false && ids.length ? { all: false, ids } : { all: true, ids: [] };
    const read = obj(p.read);
    C.modules.forEach((m) => { if (Array.isArray(read[m.id])) d.read[m.id] = m.lessons.map((_, i) => i).filter((i) => read[m.id].includes(i)); });
    d.quiz = scores(p.quiz, C.modules); d.mini = scores(p.mini, Object.values(C.groups || {}).flat()); d.exam = scores(p.exam, C.levels); d.cases = scores(p.cases, C.cases);
    // Заметки «своими словами» и график повторения карточек: box — ступень, due — когда повторить.
    const notes = obj(p.notes), rep = obj(p.rep);
    C.modules.forEach((m) => {
      if (typeof notes[m.id] === "string" && notes[m.id].trim()) d.notes[m.id] = notes[m.id].slice(0, NOTE_MAX);
      const r = rep[m.id]; if (r && typeof r === "object" && Number.isFinite(r.due)) d.rep[m.id] = { box: Math.max(0, Math.min(REP_DAYS.length - 1, Math.floor(Number(r.box)) || 0)), due: r.due };
    });
    return d;
  }
  let S = load();
  function load() {
    try { const raw = localStorage.getItem(STORE_KEY); if (raw) { const p = cleanState(JSON.parse(raw)); if (p) return p; } } catch (e) {}
    return defaultState();
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { toast("Не удалось сохранить прогресс (localStorage недоступен)"); } }

  /* ---------- helpers ---------- */
  const $ = (s) => document.querySelector(s);
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /* перемешивание вариантов ответа с сохранением правильного индекса */
  function shuffleOpts(x) { const order = shuffle(x.options.map((_, i) => i)); return Object.assign({}, x, { options: order.map((i) => x.options[i]), correct: order.indexOf(x.correct), order }); }
  let toastTimer;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600); }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function levelById(id) { return C.levels.find((l) => l.id === id); }
  function moduleById(id) { return C.modules.find((m) => m.id === id); }
  function caseById(id) { return C.cases.find((c) => c.id === id); }
  function isRead(id, idx) { return !!(S.read[id] && S.read[id].includes(idx)); }
  function markRead(id, idx) { if (!S.read[id]) S.read[id] = []; if (!S.read[id].includes(idx)) { S.read[id].push(idx); save(); } }
  function jurById(id) { return C.jurisdictions.find((j) => j.id === id); }
  function modulesOf(level) { return C.modules.filter((m) => m.level === level); }
  function coreOf(level) { return modulesOf(level).filter((m) => !m.jur); }
  function focusOf(level) { if (S.focus.all) return []; return modulesOf(level).filter((m) => m.jur && S.focus.ids.includes(m.jur)); }
  function groupsOf(level) {
    const core = coreOf(level); const used = new Set(); const out = [];
    ((C.groups && C.groups[level]) || []).forEach((g) => {
      const mods = g.modules.map((id) => core.find((m) => m.id === id)).filter(Boolean);
      mods.forEach((m) => used.add(m.id)); if (mods.length) out.push({ id: g.id, icon: g.icon, title: g.title, mods });
    });
    const rest = core.filter((m) => !used.has(m.id));
    if (rest.length) out.push({ id: level + "-other", icon: "📂", title: out.length ? "Другое" : "Модули", mods: rest });
    return out;
  }
  function plural(n, one, few, many) { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; }
  function groupOfModule(m) { return groupsOf(m.level).find((g) => g.mods.some((x) => x.id === m.id)); }
  /* Мини-экзамен группы открывается, когда пройдены все её модули. Экзамен уровня ждёт все мини-экзамены;
     кто уже сдавал экзамен уровня, может пересдать его без них. */
  function groupById(id) { for (const l of C.levels) { const g = groupsOf(l.id).find((x) => x.id === id); if (g) return Object.assign({ level: l.id }, g); } return null; }
  function miniPassed(id) { return !!(S.mini[id] && S.mini[id].best >= PASS); }
  function miniAvailable(g) { return g.mods.every((m) => passed(m.id)); }
  function miniReady(level) { return groupsOf(level).find((g) => miniAvailable(g) && !miniPassed(g.id)); }
  /* Следующая группа закрыта, пока не сдан мини-экзамен предыдущей. Исключения: режим эксперта, уже сдававшийся экзамен уровня
     и модули, начатые до появления этого правила. Модули юрисдикций необязательны и не закрываются. */
  const MINI_SIZE = 10, MINI_NEED = Math.ceil((MINI_SIZE * PASS) / 100);
  function blockingGroup(g, level) {
    if (S.unlockAll || S.exam[level]) return null;
    const gs = groupsOf(level), i = gs.findIndex((x) => x.id === g.id);
    return i > 0 && !miniPassed(gs[i - 1].id) ? gs[i - 1] : null;
  }
  function moduleOpen(m) {
    if (m.jur || S.quiz[m.id] || (S.read[m.id] || []).length) return true;
    return levelUnlocked(m.level) && !blockingGroup(groupOfModule(m), m.level);
  }
  function viewLocked(m) {
    const l = levelById(m.level), head = '<div class="crumb"><a href="#/program">Программа</a> / ' + esc(l.title) + "</div><h1>🔒 " + esc(m.title) + "</h1>";
    if (!levelUnlocked(m.level)) return head + '<div class="card"><p class="mt0">Модуль относится к уровню «' + esc(l.title) + '». Уровень откроется после экзамена предыдущего.</p><a class="btn" href="#/program">К программе</a></div>';
    const b = blockingGroup(groupOfModule(m), m.level), left = b.mods.filter((x) => !passed(x.id)).length;
    return head + '<div class="card"><p class="mt0">Чтобы открыть этот модуль, сдайте мини-экзамен группы «' + esc(b.title) + '»: нужно ' + MINI_NEED + " баллов из " + MINI_SIZE + "." + (left ? " Сначала пройдите модули этой группы, осталось: " + left + "." : "") + "</p>" +
      (left ? '<a class="btn" href="#/program">К программе</a>' : '<button class="btn" data-action="start-mini" data-id="' + b.id + '">🎯 Сдать мини-экзамен</button>') + "</div>";
  }
  function relevantOf(level) { return coreOf(level).concat(focusOf(level)); }
  function passed(id) { return (S.quiz[id] && S.quiz[id].best >= PASS); }
  function coreAllPassed(level) { return coreOf(level).every((m) => passed(m.id)); }
  function levelCompleted(level) { return S.exam[level] && S.exam[level].best >= PASS; }
  function levelUnlocked(level) {
    const l = levelById(level); if (!l) return false; if (l.num === 1 || S.unlockAll) return true;
    const prev = C.levels.find((x) => x.num === l.num - 1); return prev ? levelCompleted(prev.id) : true;
  }
  function examAvailable(level) { return levelUnlocked(level) && coreAllPassed(level) && (!!S.exam[level] || groupsOf(level).every((g) => miniPassed(g.id))); }
  function levelProgress(level) {
    const rel = relevantOf(level); if (!rel.length) return { done: 0, total: 0, pct: 0 };
    const done = rel.filter((m) => passed(m.id)).length; return { done, total: rel.length, pct: Math.round((done / rel.length) * 100) };
  }
  function overallProgress() {
    let done = 0, total = 0;
    C.levels.forEach((l) => { const rel = relevantOf(l.id); total += rel.length; done += rel.filter((m) => passed(m.id)).length; });
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }
  function nextModule() {
    for (const l of C.levels) { if (!levelUnlocked(l.id)) continue; const rel = relevantOf(l.id); for (const m of rel) if (!passed(m.id) && moduleOpen(m)) return m; }
    return null;
  }
  function nextCase() {
    for (const c of C.cases) { if (!levelUnlocked(c.level)) continue; const r = S.cases[c.id]; if (!r || r.best < PASS) return c; }
    return null;
  }
  function focusLabel() {
    if (S.focus.all) return "Все юрисдикции · международный фокус";
    if (!S.focus.ids.length) return "Юрисдикции не выбраны";
    return S.focus.ids.map((id) => { const j = jurById(id); return j ? j.flag + " " + j.short : id; }).join(", ");
  }
  function statusBadge(id) {
    const q = S.quiz[id];
    if (q && q.best >= PASS) return '<span class="badge pass">✓ Пройден · ' + q.best + '%</span>';
    if (q && q.attempts) return '<span class="badge fail">Тест · ' + q.best + '%</span>';
    const rd = S.read[id]; if (rd && rd.length) return '<span class="badge prog">В процессе</span>';
    return '<span class="badge new">Не начат</span>';
  }

  /* ---------- quiz / exam engine ---------- */
  let Q = null;
  function initQuiz(moduleId) {
    const m = moduleById(moduleId); if (!m) return null;
    return { mode: "quiz", id: moduleId, level: m.level, questions: m.quiz.map((x) => shuffleOpts(Object.assign({ from: m.title }, x))), idx: 0, answers: [], done: false };
  }
  function initExam(level) {
    // Сначала вопросы экзаменационного банка уровня; если их меньше 12, добираем из тестов модулей.
    // Вопрос с полем jur попадает в экзамен, только если пройдены все модули этой юрисдикции.
    const bank = shuffle(((C.exams && C.exams[level]) || []).filter((x) => !x.jur || C.modules.filter((m) => m.jur === x.jur).every((m) => passed(m.id))).map((x) => Object.assign({ from: "Экзамен" }, x)));
    let extra = [];
    coreOf(level).forEach((m) => m.quiz.forEach((x) => extra.push(Object.assign({ from: m.title }, x))));
    let pool = bank.concat(shuffle(extra)).slice(0, 12).map(shuffleOpts);
    return { mode: "exam", id: level, level, questions: pool, idx: 0, answers: [], done: false };
  }
  function initMini(groupId) {
    // 5 своих вопросов группы и по одному из тестов разных модулей; если модулей меньше пяти, берём по второму кругу.
    const g = groupById(groupId); if (!g) return null;
    const own = shuffle(((C.groupExams && C.groupExams[groupId]) || []).map((x) => Object.assign({ from: g.title }, x))).slice(0, 5);
    const decks = shuffle(g.mods.map((m) => shuffle(m.quiz.map((x) => Object.assign({ from: m.title }, x)))));
    const extra = [];
    for (let i = 0; own.length + extra.length < MINI_SIZE && decks.some((d) => d.length); i++) { const x = decks[i % decks.length].pop(); if (x) extra.push(x); }
    return { mode: "mini", id: groupId, level: g.level, title: g.title, questions: shuffle(own.concat(extra)).map(shuffleOpts), idx: 0, answers: [], done: false };
  }
  function renderQuiz() {
    if (!Q) return '<div class="empty">Тест не инициализирован.</div>';
    const total = Q.questions.length;
    if (Q.done) return renderQuizResult();
    const q = Q.questions[Q.idx];
    const answered = Q.answers[Q.idx] != null;
    let dots = "";
    for (let i = 0; i < total; i++) {
      let cls = "";
      if (i < Q.idx) cls = Q.mode !== "quiz" ? "done" : Q.answers[i] === Q.questions[i].correct ? "ok" : "bad";
      else if (i === Q.idx) cls = "cur";
      dots += '<i class="' + cls + '"></i>';
    }
    let opts = "";
    q.options.forEach((o, i) => {
      let cls = "quiz-opt", dis = "";
      if (answered) {
        dis = "disabled";
        if (Q.mode === "quiz") { if (i === q.correct) cls += " correct"; else if (i === Q.answers[Q.idx]) cls += " wrong"; else cls += " neutral"; }
        else { if (i === Q.answers[Q.idx]) cls += " chosen"; else cls += " neutral"; }
      }
      opts += '<button class="' + cls + '" ' + dis + ' data-action="quiz-answer" data-idx="' + i + '">' + esc(o) + "</button>";
    });
    let explain = "";
    if (answered && Q.mode === "quiz") {
      const ok = Q.answers[Q.idx] === q.correct;
      explain = '<div class="quiz-explain ' + (ok ? "" : "bad") + '"><b>' + (ok ? "Верно. " : "Неверно. ") + "</b>" + esc(q.explain) + "</div>";
    }
    const nextLabel = Q.idx + 1 >= total ? "Завершить" : "Далее →";
    const nextBtn = answered ? '<button class="btn" data-action="quiz-next">' + nextLabel + "</button>" : '<span class="muted small">Выберите ответ</span>';
    const title = Q.mode === "exam" ? "Экзамен · " + levelById(Q.level).title : Q.mode === "mini" ? "Мини-экзамен · " + Q.title : "Тест · " + moduleById(Q.id).title;
    return '<div class="quiz-wrap"><div class="crumb"><a href="#/program">Программа</a> / ' + esc(title) + '</div>' +
      '<div class="card"><div class="spread"><h2 class="mt0">' + esc(title) + '</h2><span class="badge">' + (Q.idx + 1) + " / " + total + '</span></div>' +
      '<div class="quiz-progress">' + dots + "</div>" +
      (Q.mode !== "quiz" ? '<p class="small muted">' + (Q.mode === "mini" ? "Мини-экзамен: разбор после завершения. Проходной балл — " + MINI_NEED + " из " + MINI_SIZE + "." : "Экзамен: обратная связь после завершения. Порог — " + PASS + "%.") + "</p>" : "") +
      '<div class="quiz-q">' + esc(q.q) + "</div>" +
      '<div class="quiz-opts">' + opts + "</div>" + explain +
      '<div class="lesson-nav"><span></span>' + nextBtn + "</div></div></div>";
  }
  function renderQuizResult() {
    const total = Q.questions.length;
    let ok = 0; Q.answers.forEach((a, i) => { if (a === Q.questions[i].correct) ok++; });
    const pct = Math.round((ok / total) * 100);
    const pass = pct >= PASS;
    let review = "";
    Q.questions.forEach((q, i) => {
      const a = Q.answers[i]; const good = a === q.correct;
      review += '<div class="review-item"><div class="q">' + (i + 1) + ". " + esc(q.q) + '</div>' +
        '<div class="a ' + (good ? "ok" : "bad") + '">Ваш ответ: ' + esc(a != null ? q.options[a] : "—") + (good ? " ✓" : " ✗") + "</div>" +
        (good ? "" : '<div class="a ok">Верно: ' + esc(q.options[q.correct]) + "</div>") +
        '<div class="ex">' + esc(q.explain) + "</div></div>";
    });
    const back = Q.mode !== "quiz" ? "#/program" : "#/module/" + Q.id;
    const retryAction = Q.mode === "exam" ? "exam-retry" : Q.mode === "mini" ? "mini-retry" : "quiz-retry";
    // Что дальше: после последнего модуля группы — мини-экзамен, после мини-экзамена — следующий модуль, мини-экзамен или экзамен уровня.
    let next = "";
    if (pass && Q.mode === "quiz") {
      const g = groupOfModule(moduleById(Q.id));
      if (g && levelUnlocked(Q.level) && miniAvailable(g) && !miniPassed(g.id)) next = '<button class="btn" data-action="start-mini" data-id="' + g.id + '">🎯 Мини-экзамен группы</button>';
    } else if (pass && Q.mode === "mini") {
      const g = miniReady(Q.level), m = coreOf(Q.level).find((x) => !passed(x.id) && moduleOpen(x));
      if (g) next = '<button class="btn" data-action="start-mini" data-id="' + g.id + '">🎯 ' + esc(g.title) + " →</button>";
      else if (m) next = '<button class="btn" data-action="open-module" data-id="' + m.id + '">Следующий модуль →</button>';
      else if (!levelCompleted(Q.level)) next = '<button class="btn" data-action="start-exam" data-id="' + Q.level + '">🎓 Экзамен уровня</button>';
    }
    return '<div class="quiz-wrap"><div class="card" style="text-align:center">' +
      '<div class="result-ring ' + (pass ? "" : "fail") + '"><span class="pct">' + pct + '%</span><span class="lbl">' + ok + " / " + total + '</span></div>' +
      "<h2>" + (pass ? (Q.mode === "exam" ? "Экзамен сдан 🎉" : Q.mode === "mini" ? "Мини-экзамен сдан 🎯" : "Тест пройден ✓") : "Пока не пройден") + "</h2>" +
      '<p class="muted">' + (pass ? (Q.mode === "mini" ? "Баллов: " + ok + " из " + total + ". Можно идти дальше." : "Отличный результат. ") : Q.mode === "mini" ? "Баллов: " + ok + " из " + total + ", нужно " + MINI_NEED + "." + (miniPassed(Q.id) ? " Ваш прежний результат сохранён." : " Следующая группа откроется после сдачи. Разберите ошибки и попробуйте снова.") : "Порог — " + PASS + "%. Разберите ошибки и попробуйте снова. ") + "</p>" +
      '<div class="row" style="justify-content:center">' + next + '<button class="btn' + (next ? " secondary" : "") + '" data-action="' + retryAction + '">Пройти ещё раз</button><a class="btn secondary" href="' + back + '">Назад</a></div>' +
      '</div><h2>Разбор ответов</h2>' + review + "</div>";
  }
  function commitQuiz() {
    const total = Q.questions.length; let ok = 0; Q.answers.forEach((a, i) => { if (a === Q.questions[i].correct) ok++; });
    const pct = Math.round((ok / total) * 100);
    if (Q.mode === "exam") {
      const p = S.exam[Q.id] || { best: 0, attempts: 0 }; S.exam[Q.id] = { best: Math.max(p.best, pct), attempts: p.attempts + 1, last: pct };
    } else if (Q.mode === "mini") {
      const p = S.mini[Q.id] || { best: 0, attempts: 0 }; S.mini[Q.id] = { best: Math.max(p.best, pct), attempts: p.attempts + 1, last: pct };
    } else {
      const p = S.quiz[Q.id] || { best: 0, attempts: 0 }; S.quiz[Q.id] = { best: Math.max(p.best, pct), attempts: p.attempts + 1, last: pct };
      if (pct >= PASS && !S.rep[Q.id]) S.rep[Q.id] = { box: 0, due: Date.now() + REP_DAYS[0] * DAY };
    }
    save();
  }

  /* ---------- карточки для повторения ---------- */
  // Карточка, которую не вспомнили, возвращается в конец стопки. Модуль повторяют через 1, 3, 7, 16, 35 и 90 дней.
  let D = null;
  function dueModules() { const now = Date.now(); return C.modules.filter((m) => S.rep[m.id] && S.rep[m.id].due <= now && passed(m.id)); }
  function cardsOf(m) {
    const c = V.comicOf(m.id), list = m.quiz.map((x) => ({ q: esc(x.q), a: esc(x.options[x.correct]), ex: esc(x.explain), from: m.title }));
    if (c) list.push({ q: '<span class="art-row">' + c.frames.map((f) => V.glyph(f.g, f.t)).join("") + "</span>Расскажите историю по рисункам. Какая у неё опорная фраза?", a: esc(c.hook), ex: c.frames.map((f) => esc(f.c)).join(" → "), from: m.title });
    return shuffle(list);
  }
  function initCards(id) {
    const m = moduleById(id), g = m ? null : groupById(id); if (!m && !g) return null;
    const list = m ? cardsOf(m) : shuffle(g.mods.filter(moduleOpen).flatMap(cardsOf)).slice(0, 20);
    return { id, title: m ? m.title : g.title, back: m ? "#/module/" + id : "#/group/" + id, single: !!m, list, total: list.length, first: 0, seen: 0, flip: false, done: !list.length };
  }
  function answerCard(ok) {
    const card = D.list.shift();
    if (!card.again && ok) D.first++;
    D.seen++; D.flip = false;
    if (!ok) { card.again = true; D.list.push(card); }
    if (D.list.length) return;
    D.done = true;
    if (!D.single) return;
    const r = S.rep[D.id], good = D.first / D.total >= PASS / 100, now = Date.now();
    if (!r || r.due <= now || !good) { const box = good ? Math.min(REP_DAYS.length - 1, r ? r.box + 1 : 1) : 0; S.rep[D.id] = { box, due: now + REP_DAYS[box] * DAY }; save(); }
  }
  function repText(id) { const r = S.rep[id]; if (!r) return ""; const d = Math.ceil((r.due - Date.now()) / DAY); return d <= 0 ? "Пора повторить сегодня." : "Следующее повторение — через " + d + " " + plural(d, "день", "дня", "дней") + "."; }
  function renderCards() {
    const head = '<div class="quiz-wrap"><div class="crumb"><a href="#/program">Программа</a> / <a href="' + D.back + '">' + esc(D.title) + "</a> / Карточки</div>";
    if (D.done) {
      const next = dueModules().find((m) => m.id !== D.id);
      return head + '<div class="card" style="text-align:center">' + V.glyph("check", "ok") + "<h2>Стопка разобрана</h2><p class=\"muted\">С первого раза вспомнили " + D.first + " из " + D.total + ". " + (D.single ? repText(D.id) : "") + '</p><div class="row" style="justify-content:center">' +
        (next ? '<button class="btn" data-action="start-cards" data-id="' + next.id + '">Следующий на сегодня →</button>' : "") + '<button class="btn secondary" data-action="start-cards" data-id="' + D.id + '">Ещё раз</button><a class="btn secondary" href="' + D.back + '">Назад</a></div></div></div>';
    }
    const c = D.list[0];
    return head + '<div class="card flash' + (D.flip ? " flip" : "") + '"><div class="spread"><span class="xs muted">' + esc(c.from) + '</span><span class="badge">осталось ' + D.list.length + '</span></div><div class="flash-q">' + c.q + "</div>" +
      (D.flip ? '<div class="flash-a"><b>' + c.a + "</b><p>" + c.ex + '</p></div><div class="row" style="justify-content:center"><button class="btn secondary" data-action="card-no">Повторить ещё</button><button class="btn" data-action="card-yes">Вспомнил(а)</button></div>'
        : '<p class="small muted">Сначала ответьте вслух, потом откройте.</p><div class="row" style="justify-content:center"><button class="btn" data-action="card-flip">Показать ответ</button></div>') + "</div></div>";
  }

  /* ---------- упражнение по комиксу: подобрать подписи, затем расставить кадры ---------- */
  let P = null;
  function initPlay(id) {
    const m = moduleById(id), c = m && V.comicOf(id); if (!c) return null;
    const perm = () => { let p; do p = shuffle([0, 1, 2, 3]); while (p.every((x, i) => x === i)); return p; };
    return { id, c, stage: "match", pics: perm(), opts: perm(), got: [], miss: 0, wrong: -1 };
  }
  function playPick(i) {
    const want = P.stage === "match" ? P.pics[P.got.length] : P.got.length;
    if (i !== want) { P.miss++; P.wrong = i; return; }
    P.got.push(i); P.wrong = -1;
    if (P.got.length < 4) return;
    if (P.stage === "match" && P.c.ordered) { P.stage = "order"; P.got = []; } else P.stage = "done";
  }
  function renderPlay() {
    const m = moduleById(P.id), head = '<div class="quiz-wrap"><div class="crumb"><a href="#/program">Программа</a> / <a href="#/module/' + P.id + '">' + esc(m.title) + "</a> / Упражнение</div>";
    if (P.stage === "done") return head + '<div class="card"><h2 class="mt0" style="text-align:center">' + (P.miss ? "Собрано. Ошибок: " + P.miss : "Собрано без ошибок 🎯") + "</h2>" + V.comic(P.id) + '<div class="row" style="justify-content:center"><button class="btn secondary" data-action="start-play" data-id="' + P.id + '">Ещё раз</button><button class="btn" data-action="start-cards" data-id="' + P.id + '">🔁 К карточкам</button><a class="btn secondary" href="#/module/' + P.id + '">К модулю</a></div></div></div>';
    const f = P.c.frames, hint = P.wrong >= 0 ? '<p class="play-hint" role="status">Не подходит, попробуйте другой вариант.</p>' : "";
    if (P.stage === "match") return head + '<div class="card"><h2 class="mt0">Подберите подпись к рисунку</h2><div class="play-pics">' +
      P.pics.map((x, i) => '<div class="pp' + (i === P.got.length ? " now" : i < P.got.length ? " ok" : "") + '">' + V.glyph(f[x].g, f[x].t) + "<span>" + (i < P.got.length ? esc(f[x].c) : i === P.got.length ? "?" : "") + "</span></div>").join("") + "</div>" + hint +
      '<div class="quiz-opts">' + P.opts.filter((x) => !P.got.includes(x)).map((x) => '<button class="quiz-opt' + (x === P.wrong ? " bad" : "") + '" data-action="play-pick" data-idx="' + x + '">' + esc(f[x].c) + "</button>").join("") + "</div></div></div>";
    return head + '<div class="card"><h2 class="mt0">Восстановите порядок</h2><p class="small muted">Нажимайте кадры от первого к последнему.</p><div class="play-pics">' +
      P.opts.map((x) => { const n = P.got.indexOf(x); return '<button class="pp' + (n >= 0 ? " ok" : x === P.wrong ? " bad" : "") + '" data-action="play-pick" data-idx="' + x + '"' + (n >= 0 ? " disabled" : "") + ">" + (n >= 0 ? '<i>' + (n + 1) + "</i>" : "") + V.glyph(f[x].g, f[x].t) + "<span>" + esc(f[x].c) + "</span></button>"; }).join("") + "</div>" + hint + "</div></div>";
  }

  /* ---------- озвучка урока: готовая запись (audio/, данные в js/data-audio.js), без неё — голос браузера ---------- */
  const RATES = [1, 1.25, 1.5, 0.8], synth = window.speechSynthesis;
  let A = { on: false, i: 0, rate: 0, run: 0 }, AU = null; // AU — проигрыватель записи
  function audioBlocks() {
    const sel = "h2,h3,p,li,tr,pre,.callout,figcaption", root = $(".lesson-body"); if (!root) return [];
    return [...root.querySelectorAll(sel)].filter((el) => { const up = el.parentElement.closest(sel); return !up || !root.contains(up); });
  }
  // Запись годится, только если урок с тех пор не менялся: сверяем число абзацев и знаков.
  function recordOf() {
    const [route, id, n] = location.hash.replace(/^#\//, "").split("/"); if (route !== "lesson" || A.noFile) return null;
    const key = id + "/" + (n || 0), r = (C.audio || {})[key]; if (!r) return null;
    const list = audioBlocks(); if (list.length !== r.t.length) return null;
    const len = list.reduce((s, el) => s + rawText(el).length, 0);
    return len === r.n ? { src: "audio/" + key.replace("/", "-") + ".mp3?v=" + r.h, t: r.t } : null;
  }
  function rawText(el) {
    if (el.dataset.h) return el.dataset.h + ".";
    return (el.tagName === "TR" ? [...el.cells].map((c) => c.textContent.trim()).join(". ") : el.textContent).replace(/\s+/g, " ").trim();
  }
  function highlight(el) {
    document.querySelectorAll(".speaking").forEach((e) => e.classList.remove("speaking")); if (!el) return;
    el.classList.add("speaking");
    const box = el.getBoundingClientRect(); if (box.top < 60 || box.bottom > innerHeight - 90) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  function playRecord(rec) {
    if (!AU) {
      const au = AU = new Audio(rec.src); let cur = -1;
      au.addEventListener("timeupdate", () => {
        if (au !== AU || !A.on) return;
        const i = rec.t.findIndex((x) => x > au.currentTime); if (i < 0 || (i === cur && $(".speaking"))) return;
        cur = i; highlight(audioBlocks()[i]);
      });
      au.addEventListener("ended", () => { if (au === AU) { AU = null; audioStop(); } });
      au.addEventListener("error", () => { if (au === AU) { AU = null; A.noFile = true; const was = A.on; audioStop(); if (was) audioPlay(); } });
    }
    A.on = true; AU.playbackRate = RATES[A.rate]; audioLabel();
    AU.play().catch((e) => { if (e.name === "NotAllowedError") audioStop(); });
  }
  function blockText(el) {
    if (el.dataset.h) return el.dataset.h + ".";
    const t = el.tagName === "TR" ? [...el.cells].map((c) => c.textContent.trim()).join(". ") : el.innerText;
    return t.replace(/[→⇒]/g, ", ").replace(/≥/g, " не меньше ").replace(/≤/g, " не больше ").replace(/\s+/g, " ").trim();
  }
  function audioStop() {
    if (synth) synth.cancel(); if (AU) AU.pause(); A.on = false; A.run++;
    document.querySelectorAll(".speaking").forEach((e) => e.classList.remove("speaking")); audioLabel();
  }
  function audioLabel() { const b = $("#audio-toggle"); if (b) b.textContent = A.on ? "⏸ Пауза" : A.i || AU ? "▶ Продолжить" : "🎧 Слушать урок"; const r = $("#audio-rate"); if (r) r.textContent = "×" + String(RATES[A.rate]).replace(".", ","); }
  function audioPlay() {
    const rec = AU ? { src: "", t: [] } : recordOf(); if (rec) return playRecord(rec);
    if (!synth) return toast("Этот браузер не умеет читать вслух");
    const voices = synth.getVoices(), ru = voices.find((v) => /^ru/i.test(v.lang));
    if (voices.length && !ru) return toast("В системе нет русского голоса. Добавьте его в настройках речи");
    synth.cancel(); A.on = true; const run = ++A.run; audioLabel();
    const step = () => {
      if (run !== A.run) return;
      const el = audioBlocks()[A.i]; if (!el) { A.i = 0; return audioStop(); }
      highlight(el);
      // Длинный текст браузеры обрывают, поэтому читаем по предложениям.
      const parts = (blockText(el).match(/[^.!?;]+[.!?;]*\s*/g) || []).reduce((a, s) => { if (a.length && (a[a.length - 1] + s).length < 180) a[a.length - 1] += s; else a.push(s); return a; }, []);
      const say = (k) => {
        if (run !== A.run) return;
        if (k >= parts.length) { A.i++; return step(); }
        const u = new SpeechSynthesisUtterance(parts[k]); u.lang = "ru-RU"; if (ru) u.voice = ru; u.rate = RATES[A.rate];
        u.onend = () => say(k + 1);
        u.onerror = (e) => { if (run === A.run && e.error !== "interrupted" && e.error !== "canceled") { audioStop(); toast("Не удалось включить озвучку"); } };
        synth.speak(u);
      };
      say(0);
    };
    step();
  }

  /* ---------- урок и модуль в картинках ---------- */
  function headsOf(html) { return [...html.matchAll(/<h2>([\s\S]*?)<\/h2>/g)].map((x) => plain(x[1])); }
  function illustrate(html, id) {
    let i = 0;
    return html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, t) => { const p = plain(t); return '<h2 data-h="' + esc(p) + '"><span class="h-ico">' + V.glyph(V.glyphFor(p, id, i++)) + "</span><span>" + t + "</span></h2>"; });
  }
  // Короткий ответ для самопроверки: начало раздела, обрезанное по предложению.
  function gist(part) {
    const t = plain(part); if (t.length <= 260) return t;
    const cut = t.slice(0, 260), dot = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    return dot > 60 ? cut.slice(0, dot + 1) : cut.slice(0, cut.lastIndexOf(" ")) + "…";
  }
  function recallBlock(html, id) {
    const parts = html.split(/(?=<h2>)/).filter((p) => p.startsWith("<h2>")); if (!parts.length) return "";
    return '<div class="card mt16 recall"><b>🧠 Вспомните без подсказки</b><p class="small muted">Не возвращаясь к тексту, скажите вслух, что помните о каждом разделе. Потом откройте и сравните.</p>' + parts.map((p, i) => {
      const h = /^<h2>([\s\S]*?)<\/h2>/.exec(p), t = plain(h[1]);
      return "<details><summary>" + V.glyph(V.glyphFor(t, id, i)) + "<span>" + esc(t) + "</span></summary><p>" + esc(gist(p.slice(h[0].length))) + "</p></details>";
    }).join("") + "</div>";
  }
  function noteBlock(id) {
    return '<div class="card mt16"><label for="note-' + id + '"><b>✍️ Своими словами</b></label><p class="small muted">Объясните тему коллеге в двух-трёх предложениях или придумайте свой пример. Текст хранится только в вашем браузере.</p><textarea class="note" id="note-' + id + '" data-note="' + id + '" maxlength="' + NOTE_MAX + '" rows="4">' + esc(S.notes[id] || "") + "</textarea></div>";
  }
  function practiceRow(id) {
    return '<div class="row practice"><button class="btn secondary" data-action="start-play" data-id="' + id + '">🧩 Собрать историю</button><button class="btn secondary" data-action="start-cards" data-id="' + id + '">🔁 Карточки</button><span class="xs muted">' + repText(id) + "</span></div>";
  }
  function leadGlyph(m) { return V.glyph(V.signOf(m.id)); }
  // Маршрут группы: модули по порядку и мини-экзамен в конце.
  function groupMap(g) {
    return '<ol class="gmap">' + g.mods.map((m, i) => {
      const st = passed(m.id) ? "done" : moduleOpen(m) ? "open" : "shut";
      return '<li class="' + st + '"><button data-action="open-module" data-id="' + m.id + '" title="' + esc(m.title) + '" aria-label="' + (i + 1) + ". " + esc(m.title) + (st === "done" ? ", пройден" : st === "shut" ? ", закрыт" : "") + '">' + leadGlyph(m) + "</button></li>";
    }).join("") + '<li class="' + (miniPassed(g.id) ? "done" : miniAvailable(g) ? "open" : "shut") + ' fin"><span title="Мини-экзамен">' + V.glyph("target") + "</span></li></ol>";
  }
  function viewGroup(id) {
    const g = groupById(id); if (!g) return '<div class="empty">Группа не найдена.</div>';
    return '<div class="crumb"><a href="#/program">Программа</a> / ' + esc(levelById(g.level).title) + '</div><div class="g-hero">' + V.glyph((C.groupArt || {})[id] || "book") + "<div><h1>" + esc(g.title) + '</h1><p class="page-sub mb0">Вся группа в картинках: пройдите взглядом маршрут, вспомните историю каждого модуля, потом проверьте себя.</p></div></div>' + groupMap(g) +
      (g.mods.some(moduleOpen) ? '<div class="row practice"><button class="btn" data-action="start-cards" data-id="' + id + '">🔁 Карточки по всей группе</button></div>' : '<p class="small muted">🔒 Карточки откроются вместе с модулями группы.</p>') +
      g.mods.map((m, i) => { const c = V.comicOf(m.id); return '<div class="g-sum" data-action="open-module" data-id="' + m.id + '"><span class="art-row">' + (c ? c.frames.map((f) => V.glyph(f.g, f.t)).join("") : "") + "</span><div><b>" + (i + 1) + ". " + esc(m.title) + "</b><div>" + esc(c ? c.hook : m.summary) + "</div></div></div>"; }).join("") +
      '<div class="mt16">' + miniRow(g) + "</div>";
  }

  /* ---------- case engine ---------- */
  let K = null;
  /* Обычный кейс идёт по шагам подряд. В кейсе с ветвлением (branch) следующий шаг зависит от ответа: next, score и replies
     заданы для исходного порядка вариантов, поэтому берём их через order. path — пройденные шаги. */
  function initCase(id) { const c = caseById(id); if (!c) return null; return { id, steps: c.steps.map(shuffleOpts), stepIdx: -1, path: [], answers: [], earned: 0, done: false, evTab: 0 }; }
  function caseTotal(c) {
    if (!c.branch) return c.steps.reduce((s, x) => s + (x.points || 10), 0);
    let sum = 0, st = c.steps[0]; // максимум даёт путь из лучших решений
    while (st) { sum += st.points; const n = st.next[st.correct]; st = c.steps.find((x) => x.id === n); }
    return sum;
  }
  function stepScore(st, a) { return st.score ? st.score[st.order[a]] : a === st.correct ? st.points || 10 : 0; }
  function nextStep(c) {
    if (!c.branch) return K.stepIdx + 1 < c.steps.length ? K.stepIdx + 1 : -1;
    const st = K.steps[K.stepIdx]; return c.steps.findIndex((x) => x.id === st.next[st.order[K.answers[K.stepIdx]]]);
  }
  function enterStep(i) {
    K.stepIdx = i; K.path.push(i);
    const c = caseById(K.id), fresh = (c.steps[i].evidence || []).length;
    if (fresh) K.evTab = caseEvidence(c).length - fresh; // сразу показать новую улику
  }
  function caseEvidence(c) { return K.path.reduce((list, i) => list.concat(c.steps[i].evidence || []), c.evidence); }
  function verdict(st, a) { const n = stepScore(st, a); return !st.score ? (n ? "Верно (+" + n + "). " : "Неверно. ") : a === st.correct ? "Лучшее решение (+" + n + "). " : n ? "Допустимо, но есть цена (+" + n + "). " : "Решение с последствиями (0). "; }
  function casePath() {
    return "<h2>Ваш путь</h2>" + K.path.map((i, n) => {
      const st = K.steps[i], a = K.answers[i], got = stepScore(st, a);
      return '<div class="review-item"><div class="q">' + (n + 1) + ". " + esc(st.q) + '</div><div class="a ' + (a === st.correct ? "ok" : got ? "part" : "bad") + '">' + esc(st.options[a]) + " · +" + got + "</div>" +
        '<div class="ex"><b>Что произошло.</b> ' + esc(st.replies[st.order[a]]) + "</div>" +
        (a === st.correct ? "" : '<div class="a ok">Сильнее: ' + esc(st.options[st.correct]) + "</div>") + "</div>";
    }).join("");
  }
  function renderCase() {
    const c = caseById(K.id); if (!c) return '<div class="empty">Кейс не найден.</div>';
    const ev = caseEvidence(c);
    const evTabs = ev.map((e, i) => '<button class="ev-tab ' + (i === K.evTab ? "active" : "") + '" data-action="ev-tab" data-idx="' + i + '">' + esc(e.label) + "</button>").join("");
    const evBody = ev[K.evTab] ? ev[K.evTab].html : "";
    const evidence = '<div class="evidence-panel"><div class="ev-tabs">' + evTabs + '</div><div class="ev-body">' + evBody + "</div></div>";
    let main;
    if (K.stepIdx === -1) {
      main = '<div class="card"><div class="crumb"><a href="#/cases">Кейсы</a> / ' + esc(c.title) + "</div>" +
        '<h1>' + esc(c.title) + '</h1><div class="art-row">' + [c.title].concat(c.evidence.map((e) => e.label)).slice(0, 5).map((t) => V.glyph(V.glyphFor(t, "", 0))).join("") + '</div><div class="row mb0" style="margin:8px 0 16px"><span class="badge">' + esc(c.difficulty) + "</span>" +
        '<span class="badge">' + levelById(c.level).icon + " " + esc(levelById(c.level).title) + "</span>" +
        (c.jur || []).map((j) => { const jj = jurById(j); return jj ? '<span class="badge focus">' + jj.flag + " " + esc(jj.short) + "</span>" : ""; }).join("") + "</div>" +
        '<div class="lesson-body">' + c.scenario + "</div>" +
        '<div class="callout"><div class="callout-title">Как работать</div>' + (c.branch ? "Это кейс с ветвлением: ваше решение меняет следующий шаг, а по ходу появляются новые улики. Ошибку часто можно исправить, но полный балл даёт только сильный путь. Пройдите кейс ещё раз и попробуйте другие решения." : "Изучите улики во вкладках, затем начните расследование. Каждый шаг — решение с экспертной обратной связью.") + ' Данные вымышлены, это учебная симуляция.</div>' +
        '<button class="btn lg" data-action="case-start">Начать расследование →</button></div>';
    } else if (K.done) {
      const total = caseTotal(c); const pct = Math.round((K.earned / total) * 100); const pass = pct >= PASS;
      main = '<div class="card" style="text-align:center"><div class="result-ring ' + (pass ? "" : "fail") + '"><span class="pct">' + pct + '%</span><span class="lbl">' + K.earned + " / " + total + '</span></div>' +
        "<h2>" + (c.branch ? esc(c.outcomes.find((o) => pct >= o.min).title) : pass ? "Расследование завершено ✓" : "Есть над чем работать") + "</h2>" +
        (c.branch ? c.outcomes.find((o) => pct >= o.min).html : "") +
        '<p class="muted">' + (pass ? "Кейс решён. " : "Порог — " + PASS + "%. Разберите ошибки. ") + "</p>" +
        '<div class="row" style="justify-content:center"><button class="btn" data-action="case-retry">Пройти ещё раз</button><a class="btn secondary" href="#/cases">К списку кейсов</a></div></div>' +
        '<div class="card mt16"><div class="lesson-body">' + c.debrief + "</div></div>" + (c.branch ? casePath() : "");
    } else {
      const st = K.steps[K.stepIdx]; const answered = K.answers[K.stepIdx] != null;
      let opts = "";
      st.options.forEach((o, i) => {
        let cls = "quiz-opt", dis = "";
        if (answered) { dis = "disabled"; if (i === st.correct) cls += " correct"; else if (i === K.answers[K.stepIdx]) cls += stepScore(st, i) ? " part" : " wrong"; else cls += " neutral"; }
        opts += '<button class="' + cls + '" ' + dis + ' data-action="case-answer" data-idx="' + i + '">' + esc(o) + "</button>";
      });
      let fb = "";
      if (answered) { const ok = K.answers[K.stepIdx] === st.correct; const a = K.answers[K.stepIdx]; fb = '<div class="quiz-explain ' + (ok ? "" : stepScore(st, a) ? "part" : "bad") + '"><b>' + verdict(st, a) + "</b>" + (st.replies ? "<p><b>Что произошло.</b> " + esc(st.replies[st.order[a]]) + "</p>" : "") + esc(st.explain) + "</div>"; }
      const nextLabel = answered && nextStep(c) < 0 ? "Завершить и разобрать" : "Следующий шаг →";
      const nextBtn = answered ? '<button class="btn" data-action="case-next">' + nextLabel + "</button>" : '<span class="muted small">Примите решение</span>';
      main = '<div class="card step-card"><div class="crumb"><a href="#/cases">Кейсы</a> / ' + esc(c.title) + "</div>" +
        '<div class="spread"><span class="step-num">' + (c.branch ? "Решение " + K.path.length : "Шаг " + (K.stepIdx + 1) + " / " + c.steps.length) + '</span><span class="case-score">Баллы: ' + K.earned + " / " + caseTotal(c) + "</span></div>" +
        '<div class="quiz-q">' + esc(st.q) + "</div>" + ((st.evidence || []).length ? '<p class="small muted">📎 Новая улика: «' + esc(st.evidence.map((e) => e.label).join("», «")) + "»</p>" : "") + "<div class=\"quiz-opts\">" + opts + "</div>" + fb +
        '<div class="lesson-nav"><span></span>' + nextBtn + "</div></div>" +
        '<div class="card mt16"><div class="small muted"><b>Сценарий:</b></div><div class="lesson-body small">' + c.scenario + "</div></div>";
    }
    return '<div class="case-layout"><div>' + main + "</div>" + evidence + "</div>";
  }
  function commitCase() {
    const c = caseById(K.id); const total = caseTotal(c); const pct = Math.round((K.earned / total) * 100);
    const p = S.cases[K.id] || { best: 0, attempts: 0 }; S.cases[K.id] = { best: Math.max(p.best, pct), attempts: p.attempts + 1, last: pct }; save();
  }

  /* ---------- views ---------- */
  function viewOnboarding() {
    const chips = C.jurisdictions.map((j) => {
      const sel = !S.focus.all && S.focus.ids.includes(j.id);
      return '<div class="jur-chip ' + (sel ? "sel" : "") + '" data-action="toggle-jur" data-id="' + j.id + '"><span class="flag">' + j.flag + '</span><span><span class="nm">' + esc(j.name) + '</span><br><span class="rg">' + esc(j.short) + '</span></span><span class="tick">✓</span></div>';
    }).join("");
    return '<div class="onb"><div class="hero"><h1>VASP Compliance Academy</h1>' +
      '<p class="muted">Обучение комплаенс-специалиста международного VASP: от нуля до уровня эксперта/Lead. Курсы по уровням, тесты с разбором, кейсы-расследования. Прогресс хранится локально в вашем браузере.</p></div>' +
      '<div class="card"><h2 class="mt0">Выберите юрисдикционный фокус</h2>' +
      '<p class="muted small">Можно выбрать одну, несколько или все. «Все» → упор на международные стандарты FATF. Фокус можно изменить в любой момент.</p>' +
      '<div class="switch-row" data-action="toggle-all"><span class="switch ' + (S.focus.all ? "on" : "") + '"></span><b>Все юрисдикции / международный фокус</b></div>' +
      '<div class="jur-grid mt16" style="' + (S.focus.all ? "opacity:.45;pointer-events:none" : "") + '">' + chips + "</div>" +
      '<div class="switch-row" data-action="toggle-unlock"><span class="switch ' + (S.unlockAll ? "on" : "") + '"></span><span>Я уже опытный специалист — открыть все уровни сразу</span></div>' +
      '<div class="onb-actions"><button class="btn lg" data-action="start">Начать обучение →</button></div>' +
      '<p class="xs dim mt16">Контент учебный, основная редакция — начало 2025 г., ключевые изменения 2025–2026 гг. обновлены в 12.2026. Конкретные требования сверяйте с первоисточниками (ссылки в модулях юрисдикций).</p></div></div>';
  }

  function viewDashboard() {
    const op = overallProgress();
    const nm = nextModule(); const nc = nextCase();
    const examsPassed = C.levels.filter((l) => levelCompleted(l.id)).length;
    const casesSolved = C.cases.filter((c) => S.cases[c.id] && S.cases[c.id].best >= PASS).length;
    const quizVals = Object.values(S.quiz); const avg = quizVals.length ? Math.round(quizVals.reduce((s, q) => s + q.best, 0) / quizVals.length) : 0;
    const levels = C.levels.map((l) => {
      const unlocked = levelUnlocked(l.id); const pr = levelProgress(l.id); const comp = levelCompleted(l.id);
      return '<div class="card level-card ' + (unlocked ? "" : "locked") + '" style="--lc:' + l.color + '" ' + (unlocked ? 'data-action="open-level" data-id="' + l.id + '"' : "") + '>' +
        '<div class="lv-art">' + V.glyph((C.levelArt || {})[l.id] || "book") + '</div><div class="level-num">Уровень ' + l.num + (comp ? " · ✓" : "") + (!unlocked ? " · 🔒" : "") + "</div>" +
        "<h3>" + esc(l.title) + '</h3><div class="desc">' + esc(l.tagline) + "</div>" +
        '<div class="pbar mt8"><i style="width:' + pr.pct + '%"></i></div>' +
        '<div class="xs muted mt8">' + pr.done + " / " + pr.total + " модулей" + (comp ? " · экзамен сдан" : "") + "</div></div>";
    }).join("");
    const readyLevel = C.levels.find((l) => levelUnlocked(l.id) && !levelCompleted(l.id) && miniReady(l.id));
    const rg = readyLevel && miniReady(readyLevel.id);
    const miniCard = rg ? '<div class="card spread mb16"><div><div class="xs muted">Обязателен, чтобы идти дальше</div><b>🎯 Мини-экзамен: ' + esc(rg.title) + '</b><div class="xs muted">' + readyLevel.icon + " " + esc(readyLevel.title) + ' · проходной балл ' + MINI_NEED + " из " + MINI_SIZE + '</div></div><button class="btn" data-action="start-mini" data-id="' + rg.id + '">Начать →</button></div>' : "";
    const cont = !nm && rg ? "" : nm ? '<div class="card spread"><div><div class="xs muted">Продолжить обучение</div><b>' + esc(nm.title) + '</b><div class="xs muted">' + levelById(nm.level).icon + " " + esc(levelById(nm.level).title) + (groupOfModule(nm) && !nm.jur ? " · " + esc(groupOfModule(nm).title) : "") + " · " + nm.lessons.length + " урока · ~" + nm.minutes + ' мин</div></div><button class="btn" data-action="open-module" data-id="' + nm.id + '">Открыть →</button></div>' : '<div class="card spread"><div><b>Все доступные модули пройдены 🎉</b><div class="xs muted">Откройте новые уровни экзаменами или пройдите кейсы.</div></div><a class="btn secondary" href="#/cases">Кейсы</a></div>';
    const due = dueModules();
    const dueCard = due.length ? '<div class="card spread mt16"><div><div class="xs muted">Повторение по графику</div><b>🔁 Пора освежить: ' + due.length + " " + plural(due.length, "модуль", "модуля", "модулей") + '</b><div class="xs muted">Начните с «' + esc(due[0].title) + '»</div></div><button class="btn secondary" data-action="start-cards" data-id="' + due[0].id + '">Повторить →</button></div>' : "";
    const caseCard = nc ? '<div class="card spread mt16"><div><div class="xs muted">Рекомендуемый кейс</div><b>🕵️ ' + esc(nc.title) + '</b><div class="xs muted">' + esc(nc.difficulty) + " · " + nc.steps.length + ' шагов</div></div><button class="btn secondary" data-action="open-case" data-id="' + nc.id + '">Расследовать →</button></div>' : "";
    return '<div class="hero"><div class="spread"><div><h1>С возвращением 👋</h1><p class="muted mb0">Фокус: <b style="color:var(--accent)">' + esc(focusLabel()) + '</b> · <a href="#/focus">изменить</a></p></div>' +
      '<div style="text-align:right"><div style="font-size:34px;font-weight:800;color:var(--accent)">' + op.pct + '%</div><div class="xs muted">общий прогресс<br>' + op.done + " / " + op.total + " модулей</div></div></div>" +
      '<div class="pbar gold mt16"><i style="width:' + op.pct + '%"></i></div></div>' +
      '<div class="grid g4"><div class="stat"><div class="v">' + op.done + '</div><div class="k">модулей пройдено</div></div><div class="stat"><div class="v">' + avg + '%</div><div class="k">средний балл тестов</div></div><div class="stat"><div class="v">' + casesSolved + " / " + C.cases.length + '</div><div class="k">кейсов решено</div></div><div class="stat"><div class="v">' + examsPassed + " / " + C.levels.length + '</div><div class="k">экзаменов сдано</div></div></div>' +
      '<h2>Продолжить</h2>' + miniCard + cont + dueCard + caseCard +
      '<h2>Уровни</h2><div class="grid g4">' + levels + "</div>" +
      '<div class="callout mt24"><div class="callout-title">Как устроено обучение</div>Урок → тест (порог ' + PASS + '%) → мини-экзамен группы (' + MINI_NEED + " из " + MINI_SIZE + ' баллов) открывает следующую группу → экзамен уровня открывает следующий. У каждого модуля есть история в рисунках, карта, озвучка, упражнение, карточки и место для заметок: выбирайте, что помогает запомнить. Юрисдикционные модули подсвечиваются по вашему фокусу. Кейсы-расследования доступны с уровня «Специалист». На уровне «Эксперт» — блок поддержания знаний.</div>';
  }

  function viewProgram() {
    let html = '<h1>Программа обучения</h1><p class="page-sub">Фокус: <b>' + esc(focusLabel()) + '</b> · <a href="#/focus">изменить</a>. Порог прохождения теста/экзамена — ' + PASS + "%.</p>";
    C.levels.forEach((l) => {
      const unlocked = levelUnlocked(l.id); const pr = levelProgress(l.id); const comp = levelCompleted(l.id);
      html += '<div class="level-section" id="level-' + l.id + '"><div class="level-head" style="--lc:' + l.color + '"><span class="dot"></span><h2>' + l.icon + " " + esc(l.title) + '</h2><span class="meta">' + pr.done + "/" + pr.total + " модулей" + (comp ? " · экзамен ✓" : "") + (!unlocked ? " · 🔒 закрыт" : "") + "</span></div>";
      if (!unlocked) {
        const prev = C.levels.find((x) => x.num === l.num - 1);
        html += '<div class="card muted small">Уровень откроется после сдачи экзамена «' + esc(prev ? prev.title : "") + '». Или включите режим эксперта в <a href="#/progress">прогрессе</a>.</div>';
      } else {
        const gs = groupsOf(l.id); const cur = gs.find((g) => !miniPassed(g.id));
        gs.forEach((g, i) => {
          const done = g.mods.filter((m) => passed(m.id)).length; const all = done === g.mods.length && miniPassed(g.id);
          const block = blockingGroup(g, l.id);
          const mins = g.mods.reduce((s, m) => s + (m.minutes || 0), 0);
          html += '<details class="mgroup' + (all ? " done" : "") + '"' + (g === cur ? " open" : "") + '><summary><span class="g-num">' + (i + 1) + '</span><span class="g-main"><span class="g-title">' + V.glyph((C.groupArt || {})[g.id] || "book") + esc(g.title) + '</span><span class="g-sub">' + g.mods.length + " " + plural(g.mods.length, "модуль", "модуля", "модулей") + " · ~" + String(Math.round(mins / 6) / 10).replace(".", ",") + ' ч · мини-экзамен</span></span><span class="g-meta">' + (all ? '<span class="badge pass">✓ пройдено</span>' : (block ? "🔒 " : "") + done + " / " + g.mods.length) + '</span></summary><div class="pbar"><i style="width:' + Math.round((done / g.mods.length) * 100) + '%;background:' + l.color + '"></i></div><div class="module-list mt8">';
          html += groupMap(g) + '<a class="small" href="#/group/' + g.id + '">🖼 Вся группа в картинках →</a>';
          if (block) html += '<div class="small muted">🔒 Группа откроется, когда вы сдадите мини-экзамен «' + esc(block.title) + '» (' + MINI_NEED + " баллов из " + MINI_SIZE + ").</div>";
          g.mods.forEach((m) => { html += moduleRow(m, false); });
          html += miniRow(g) + "</div></details>";
        });
        const fo = focusOf(l.id);
        if (fo.length) { html += '<div class="module-list mt8">'; fo.forEach((m) => { html += moduleRow(m, true); }); html += "</div>"; }
        if (l.id === "specialist" && S.focus.all) {
          html += '<details class="faq mt16"><summary>🌍 Юрисдикции — обзорный трек (модулей: ' + C.modules.filter((m) => m.jur).length + ', опционально)</summary><div class="module-list mt8">';
          modulesOf("specialist").filter((m) => m.jur).forEach((m) => { html += moduleRow(m, false, true); });
          html += "</div></details>";
        } else if (l.id === "specialist" && !S.focus.all) {
          const others = modulesOf("specialist").filter((m) => m.jur && !S.focus.ids.includes(m.jur));
          if (others.length) { html += '<details class="faq mt16"><summary>Другие юрисдикции (' + others.length + ", опционально)</summary><div class=\"module-list mt8\">"; others.forEach((m) => { html += moduleRow(m, false, true); }); html += "</div></details>"; }
        }
        // exam card
        const ex = S.exam[l.id];
        if (examAvailable(l.id)) {
          html += '<div class="card spread mt16" style="border-left:3px solid ' + l.color + '"><div><b>🎓 Экзамен уровня</b><div class="xs muted">12 случайных вопросов из экзаменационного банка: ситуации и расчёты, которых нет в тестах модулей. Порог ' + PASS + "%." + (ex ? " Лучший: " + ex.best + "%." : "") + (ex && ex.best >= PASS ? " Сдан ✓ — следующий уровень открыт." : "") + '</div></div><button class="btn" data-action="start-exam" data-id="' + l.id + '">' + (ex ? "Пересдать" : "Сдать экзамен") + "</button></div>";
        } else {
          const left = coreOf(l.id).filter((m) => !passed(m.id)).length, leftMini = gs.filter((g) => !miniPassed(g.id)).length;
          html += '<div class="card mt16 muted small">🎓 Экзамен уровня откроется, когда вы пройдёте все основные модули и мини-экзамены групп. Осталось модулей: ' + left + ", мини-экзаменов: " + leftMini + ".</div>";
        }
      }
      html += "</div>";
    });
    return html;
  }
  function miniRow(g) {
    const r = S.mini[g.id], left = g.mods.filter((m) => !passed(m.id)).length;
    const badge = miniPassed(g.id) ? '<span class="badge pass">✓ Сдан · ' + r.best + "%</span> " : r ? '<span class="badge fail">' + r.best + "%</span> " : "";
    return '<div class="card spread mini-row"><div><b>🎯 Мини-экзамен группы</b><div class="xs muted">' + (left ? "Откроется после всех модулей группы. Осталось: " + left + "." : "Обязателен, чтобы идти дальше. Проходной балл — " + MINI_NEED + " из " + MINI_SIZE + ".") + "</div></div><div class=\"row\">" + badge +
      (left ? '<span class="badge">🔒</span>' : '<button class="btn' + (miniPassed(g.id) ? " secondary" : "") + '" data-action="start-mini" data-id="' + g.id + '">' + (r ? "Пересдать" : "Начать") + "</button>") + "</div></div>";
  }
  function moduleRow(m, isFocus, optional) {
    const j = m.jur ? jurById(m.jur) : null;
    const ico = j ? j.flag : leadGlyph(m);
    const sub = m.lessons.length + " урока · ~" + m.minutes + " мин · " + m.quiz.length + " вопросов";
    return '<div class="module-row" data-action="open-module" data-id="' + m.id + '"><span class="m-ico">' + ico + '</span><span class="m-main"><span class="m-title">' + esc(m.title) + '</span><span class="m-sub">' + sub + (optional ? " · обзор" : "") + '</span></span><span class="m-side">' + (isFocus ? '<span class="badge focus">Ваш фокус</span>' : "") + (moduleOpen(m) ? statusBadge(m.id) : '<span class="badge">🔒 Закрыт</span>') + "</span></div>";
  }

  function viewModule(id) {
    const m = moduleById(id); if (!m) return '<div class="empty">Модуль не найден.</div>';
    const l = levelById(m.level); const j = m.jur ? jurById(m.jur) : null;
    const read = S.read[id] || [];
    const lessons = m.lessons.map((ls, i) => '<div class="lesson-list-item ' + (read.includes(i) ? "read" : "") + '" data-action="open-lesson" data-id="' + id + '" data-idx="' + i + '"><span class="check">✓</span><span><b>' + esc(ls.title) + '</b><div class="xs muted">Урок ' + (i + 1) + " / " + m.lessons.length + "</div></span></div>").join("");
    const q = S.quiz[id];
    const quizCard = '<div class="card spread mt16"><div><b>📝 Тест модуля</b><div class="xs muted">' + m.quiz.length + " вопросов · порог " + PASS + "% · обратная связь по каждому ответу." + (q ? " Лучший: " + q.best + "%, попыток: " + q.attempts + "." : "") + '</div></div><button class="btn" data-action="start-quiz" data-id="' + id + '">' + (q ? "Пройти ещё раз" : "Начать тест") + "</button></div>";
    const jurFacts = j ? '<div class="card mt16"><b>' + j.flag + " " + esc(j.name) + '</b><div class="small muted mt8">' + esc(j.regulator) + '</div><div class="mt8"><a href="#/focus">Сравнение юрисдикций и источники →</a></div></div>' : "";
    const rel = relevantOf(m.level); const idx = rel.findIndex((x) => x.id === id);
    const prev = idx > 0 ? rel[idx - 1] : null; const next = idx < rel.length - 1 ? rel[idx + 1] : null;
    const nav = '<div class="lesson-nav mt16">' + (prev ? '<button class="btn ghost sm" data-action="open-module" data-id="' + prev.id + '">← ' + esc(prev.title) + "</button>" : "<span></span>") + (next ? '<button class="btn ghost sm" data-action="open-module" data-id="' + next.id + '">' + (moduleOpen(next) ? "" : "🔒 ") + esc(next.title) + " →</button>" : "<span></span>") + "</div>";
    return '<div class="crumb"><a href="#/program">Программа</a> / ' + esc(l.title) + '</div><h1>' + esc(m.title) + '</h1>' +
      '<div class="row" style="margin:8px 0 14px"><span class="badge" style="border-color:' + l.color + ';color:' + l.color + '">' + l.icon + " " + esc(l.title) + "</span>" +
      (j ? '<span class="badge focus">' + j.flag + " " + esc(j.name) + "</span>" : '<span class="badge">Международное ядро</span>') +
      '<span class="badge">~' + m.minutes + ' мин</span></div><p class="page-sub">' + esc(m.summary) + "</p>" +
      "<h2>История в рисунках</h2>" + V.comic(id) + practiceRow(id) + "<h2>Уроки</h2>" + lessons + quizCard + noteBlock(id) + jurFacts +
      (sourcesOf(m).length ? '<div class="card mt16 src-list"><b>📎 Первоисточники</b>' + sourceList(m) + '<div class="xs dim">Часть документов — на английском. Адреса сверены в 12.2026.</div></div>' : "") + nav;
  }

  function viewLesson(id, idx) {
    const m = moduleById(id); if (!m) return '<div class="empty">Модуль не найден.</div>';
    idx = Math.max(0, Math.min(m.lessons.length - 1, idx | 0));
    // Урок не отмечается прочитанным при открытии: только кнопкой «Следующий урок» / «Перейти к тесту»
    // или выбором «Урок прочитан» во всплывающем окне при уходе со страницы.
    const ls = m.lessons[idx];
    const prevBtn = idx > 0 ? '<button class="btn ghost" data-action="open-lesson" data-id="' + id + '" data-idx="' + (idx - 1) + '">← Предыдущий</button>' : '<a class="btn ghost" href="#/module/' + id + '">← К модулю</a>';
    const nextBtn = idx + 1 < m.lessons.length ? '<button class="btn" data-action="lesson-next" data-id="' + id + '" data-idx="' + idx + '">Следующий урок →</button>' : '<button class="btn" data-action="lesson-to-quiz" data-id="' + id + '" data-idx="' + idx + '">Перейти к тесту →</button>';
    const readMark = isRead(id, idx) ? ' · <span class="read-mark">✓ прочитан</span>' : "";
    return '<div class="lesson-wrap"><div class="crumb"><a href="#/program">Программа</a> / <a href="#/module/' + id + '">' + esc(m.title) + "</a> / Урок " + (idx + 1) + '</div>' +
      '<h1>' + esc(ls.title) + '</h1><div class="xs muted mb0" style="margin-bottom:14px">' + esc(m.title) + " · урок " + (idx + 1) + " / " + m.lessons.length + readMark + '</div>' +
      V.lessonMap(ls.title, headsOf(ls.html), id) +
      '<div class="row audio"><button class="btn secondary sm" id="audio-toggle" data-action="audio-toggle">🎧 Слушать урок</button><button class="btn ghost sm" id="audio-rate" data-action="audio-rate" aria-label="Скорость чтения">×' + String(RATES[A.rate]).replace(".", ",") + "</button></div>" +
      '<div class="lesson-card"><div class="lesson-body">' + illustrate(ls.html, id) + "</div></div>" + recallBlock(ls.html, id) +
      (idx + 1 === m.lessons.length ? '<div class="card mt16"><b>🖼 Весь модуль в четырёх рисунках</b>' + V.comic(id) + practiceRow(id) + "</div>" + noteBlock(id) : "") +
      (sourcesOf(m).length ? '<details class="faq mt16 src-list"><summary>📎 Первоисточники по теме модуля</summary>' + sourceList(m) + "</details>" : "") +
      '<div class="lesson-nav">' + prevBtn + nextBtn + "</div></div>";
  }

  /* ---------- первоисточники модуля ---------- */
  function sourcesOf(m) {
    const own = ((C.moduleSources && C.moduleSources[m.id]) || []).map((k) => C.sources[k]);
    const j = m.jur ? jurById(m.jur) : null, seen = new Set(own.map((s) => s.url));
    return own.concat(j ? j.sources.filter((s) => !seen.has(s.url)) : []);
  }
  function sourceList(m) {
    return "<ul>" + sourcesOf(m).map((s) => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name) + "</a></li>").join("") + "</ul>";
  }

  /* ---------- поиск ---------- */
  // Запрос хранится в памяти, а не в адресе страницы: адрес уходит в счётчик посещений.
  let searchText = "", searchIndex = null, pendingHeading = null;
  const SYNONYMS = { "правило": "rule", "мост": "bridge", "порог": "threshold", "фатф": "fatf", "офак": "ofac", "финцен": "fincen", "мика": "mica", "сар": "sar", "фиу": "fiu", "кус": "kyc", "тревел": "travel", "трэвел": "travel", "рул": "rule", "миксер": "mixer", "бенефициар": "ubo", "свифт": "swift", "гдпр": "gdpr", "дефи": "defi", "битмекс": "bitmex", "бинанс": "binance", "торнадо": "tornado", "лазарус": "lazarus" };
  const norm = (s) => s.toLowerCase().replace(/ё/g, "е");
  function plain(html) { const d = new DOMParser().parseFromString(html.replace(/<figure[\s\S]*?<\/figure>/g, " ").replace(/<\/(p|li|td|th|tr|div|h[1-6])>/g, " $&"), "text/html"); return d.body.textContent.replace(/\s+/g, " ").trim(); }
  function buildSearchIndex() {
    const out = [];
    const push = (o) => { o.nTitle = norm(o.title); o.nHead = norm(o.head || ""); o.nText = norm(o.text); out.push(o); };
    C.modules.forEach((m) => {
      const where = levelById(m.level).icon + " " + levelById(m.level).title;
      push({ kind: "Модуль", href: "#/module/" + m.id, title: m.title, where, text: m.summary });
      m.lessons.forEach((ls, i) => ls.html.split(/(?=<h2>)/).forEach((part) => {
        const h = /^<h2>([\s\S]*?)<\/h2>/.exec(part), text = plain(h ? part.slice(h[0].length) : part);
        if (h || text) push({ kind: "Урок", href: "#/lesson/" + m.id + "/" + i, title: ls.title, head: h ? plain(h[1]) : "", where: m.title, text });
      }));
    });
    C.cases.forEach((c) => push({ kind: "Кейс", href: levelUnlocked(c.level) ? "#/case/" + c.id : "#/cases", title: c.title, where: levelById(c.level).title, text: plain(c.scenario) }));
    C.jurisdictions.forEach((j) => push({ kind: "Юрисдикция", href: "#/focus", title: j.name, where: j.regulator, text: j.keyFacts.join(" ") }));
    return out;
  }
  // Отбрасываем окончание, чтобы «санкции» находили и «санкций», и «санкциями».
  function stem(w) { return /^[а-я]+$/.test(w) && w.length > 4 ? w.slice(0, Math.max(4, w.length - 2)) : w; }
  function searchTerms(q) {
    return norm(q).split(/[^a-zа-я0-9%§]+/).filter((w) => w.length > 1 || /\d/.test(w)).map((w) => {
      const alt = Object.keys(SYNONYMS).filter((k) => stem(k) === stem(w)).map((k) => SYNONYMS[k]);
      return new RegExp("(^|[^a-zа-я0-9])(" + [stem(w)].concat(alt).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")");
    });
  }
  function runSearch(q) {
    const terms = searchTerms(q); if (!terms.length) return null;
    searchIndex = searchIndex || buildSearchIndex();
    const phrase = norm(q).trim(), found = [];
    searchIndex.forEach((o) => {
      let score = 0, hits = 0;
      for (const t of terms) {
        const s = (t.test(o.nTitle) ? 6 : 0) + (t.test(o.nHead) ? 8 : 0) + (t.test(o.nText) ? 1 : 0);
        if (s) { hits++; score += s; }
      }
      if (!hits) return;
      if (phrase.length > 3 && (o.nHead + " " + o.nTitle + " " + o.nText).includes(phrase)) score += 4;
      if (o.kind === "Модуль" && terms.every((t) => t.test(o.nTitle))) score += 6;
      found.push({ o, score, hits });
    });
    // Сначала то, где есть все слова; если такого нет — лучшие частичные совпадения.
    const best = Math.max(0, ...found.map((x) => x.hits));
    return { terms, partial: found.length > 0 && best < terms.length, found: found.filter((x) => x.hits === best).sort((a, b) => b.score - a.score).map((x) => x.o) };
  }
  function mark(text, terms) {
    const n = norm(text), hits = [];
    terms.forEach((t) => { const g = new RegExp(t.source, "g"); let m; while ((m = g.exec(n))) { const a = m.index + m[1].length; let b = a + m[2].length; while (b < n.length && /[a-zа-я0-9]/.test(n[b])) b++; hits.push([a, b]); g.lastIndex = b; } });
    hits.sort((x, y) => x[0] - y[0]);
    let out = "", pos = 0;
    hits.forEach(([a, b]) => { if (a < pos) return; out += esc(text.slice(pos, a)) + "<mark>" + esc(text.slice(a, b)) + "</mark>"; pos = b; });
    return out + esc(text.slice(pos));
  }
  function snippet(text, terms) {
    const n = norm(text); let at = Infinity;
    terms.forEach((t) => { const m = t.exec(n); if (m) at = Math.min(at, m.index); });
    if (at === Infinity) at = 0;
    let a = Math.max(0, at - 70); if (a) { const sp = text.indexOf(" ", a); if (sp > 0 && sp < at) a = sp + 1; else a = at; }
    return (a ? "… " : "") + mark(text.slice(a, a + 210), terms) + (a + 210 < text.length ? " …" : "");
  }
  const SEARCH_LIMIT = 40;
  function searchResults() {
    const r = runSearch(searchText);
    if (!r) return '<p class="muted small">Например: «правило 50%», «peel chain», «срок SAR», «self-hosted кошелёк», «Бразилия».</p>';
    if (!r.found.length) return '<div class="empty">Ничего не нашлось. Попробуйте одно слово или английский термин.</div>';
    const n = r.found.length;
    return (r.partial ? '<p class="small">Всех слов вместе нигде нет. Показаны частичные совпадения.</p>' : "") + '<p class="muted small">' + (n > SEARCH_LIMIT ? "Найдено " + n + ", показаны первые " + SEARCH_LIMIT + ". Уточните запрос." : "Найдено: " + n) + "</p>" +
      r.found.slice(0, SEARCH_LIMIT).map((o) => '<a class="s-hit" href="' + o.href + '"' + (o.head ? ' data-head="' + esc(o.head) + '"' : "") + '><span class="xs dim">' + o.kind + " · " + esc(o.where) + '</span><b>' + mark(o.title, r.terms) + (o.head ? ' <span class="muted">›</span> ' + mark(o.head, r.terms) : "") + '</b><span class="small muted">' + snippet(o.text, r.terms) + "</span></a>").join("");
  }
  function viewSearch() {
    return '<h1>Поиск</h1><p class="page-sub">По урокам, модулям, кейсам и юрисдикциям. Уроки закрытых уровней тоже можно читать.</p>' +
      '<input type="search" id="search-input" class="s-input" placeholder="Что найти?" aria-label="Поиск по академии" autocomplete="off" value="' + esc(searchText) + '"><div id="search-results" aria-live="polite">' + searchResults() + "</div>";
  }
  let searchTimer;
  document.addEventListener("input", function (e) {
    if (e.target.id !== "search-input") return;
    searchText = e.target.value; clearTimeout(searchTimer);
    searchTimer = setTimeout(() => { const el = $("#search-results"); if (el) el.innerHTML = searchResults(); }, 120);
  });
  document.addEventListener("click", function (e) { const a = e.target.closest(".s-hit"); if (a) pendingHeading = a.dataset.head || null; });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || !S.onboarded || $("#leave-modal.show")) return;
    e.preventDefault(); const link = $('#nav a[data-nav="search"]'); if (link) link.click();
  });

  function viewCases() {
    let html = '<h1>Кейсы-расследования</h1><p class="page-sub">Симуляции из практики 2LoD: алерт, улики, пошаговые решения с экспертной обратной связью. Данные вымышлены. Порог — ' + PASS + "%.</p>";
    html += '<div class="grid g2">';
    C.cases.forEach((c) => {
      const unlocked = levelUnlocked(c.level); const r = S.cases[c.id];
      const flags = (c.jur || []).map((j) => { const jj = jurById(j); return jj ? jj.flag : ""; }).join(" ");
      html += '<div class="card case-card ' + (unlocked ? "" : "locked") + '" ' + (unlocked ? 'data-action="open-case" data-id="' + c.id + '"' : "") + ' style="' + (unlocked ? "" : "opacity:.55;cursor:default") + '">' +
        '<div class="spread"><b>🕵️ ' + esc(c.title) + '</b><span class="badge">' + esc(c.difficulty) + "</span></div>" +
        '<div class="xs muted mt8">' + levelById(c.level).icon + " " + esc(levelById(c.level).title) + (flags ? " · " + flags : "") + " · " + (c.branch ? "путь зависит от решений" : c.steps.length + " шагов") + "</div>" +
        '<div class="mt8">' + c.tags.map((t) => '<span class="tag">' + esc(t) + "</span>").join("") + "</div>" +
        '<div class="mt8">' + (!unlocked ? '<span class="badge lock">🔒 Откроется на уровне «' + esc(levelById(c.level).title) + '»</span>' : r && r.best >= PASS ? '<span class="badge pass">✓ Решён · ' + r.best + '%</span>' : r ? '<span class="badge fail">Лучший: ' + r.best + '%</span>' : '<span class="badge new">Не пройден</span>') + "</div></div>";
    });
    html += "</div>";
    return html;
  }

  function viewFocus() {
    const chips = C.jurisdictions.map((j) => {
      const sel = !S.focus.all && S.focus.ids.includes(j.id);
      return '<div class="jur-chip ' + (sel ? "sel" : "") + '" data-action="toggle-jur" data-id="' + j.id + '"><span class="flag">' + j.flag + '</span><span><span class="nm">' + esc(j.name) + '</span><br><span class="rg">' + esc(j.regulator.split(";")[0]) + '</span></span><span class="tick">✓</span></div>';
    }).join("");
    const rows = C.jurisdictions.map((j) => {
      const hl = !S.focus.all && S.focus.ids.includes(j.id);
      return "<tr class='" + (hl ? "hl" : "") + "'><td><b>" + j.flag + " " + esc(j.name) + "</b></td><td>" + esc(j.regulator) + "</td><td>" + esc(j.license) + "</td><td>" + esc(j.travelRule) + "</td><td>" + esc(j.fiu) + "</td></tr>";
    }).join("");
    const facts = (S.focus.all ? C.jurisdictions : C.jurisdictions.filter((j) => S.focus.ids.includes(j.id))).map((j) =>
      '<div class="card"><b>' + j.flag + " " + esc(j.name) + '</b><ul class="small mt8">' + j.keyFacts.map((f) => "<li>" + esc(f) + "</li>").join("") + "</ul>" +
      '<div class="xs muted mt8">Санкции: ' + esc(j.sanctions) + "</div>" +
      '<div class="xs mt8 src-list"><b>Источники:</b><ul>' + j.sources.map((s) => '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.name) + "</a></li>").join("") + "</ul></div>" +
      '<div class="xs dim">Актуальность фактов: ' + esc(j.updated) + " · сверяйте с первоисточниками</div></div>").join("");
    const deep = S.focus.all ? "" : C.jurisdictions.filter((j) => S.focus.ids.includes(j.id)).map((j) => {
      const mods = C.modules.filter((m) => m.jur === j.id);
      return mods.length ? '<h3 class="mt16">' + j.flag + " " + esc(j.name) + '</h3><div class="module-list mt8">' + mods.map((m) => moduleRow(m, false)).join("") + "</div>" : "";
    }).join("");
    return '<h1>Юрисдикции и фокус</h1><p class="page-sub">Выберите фокус обучения. «Все» → международный трек (FATF). Выбор подсвечивает модули и кейсы.</p>' +
      '<div class="card"><div class="switch-row" data-action="toggle-all"><span class="switch ' + (S.focus.all ? "on" : "") + '"></span><b>Все юрисдикции / международный фокус</b></div>' +
      '<div class="jur-grid mt16" style="' + (S.focus.all ? "opacity:.45;pointer-events:none" : "") + '">' + chips + "</div>" +
      '<div class="xs muted mt8">Текущий фокус: <b>' + esc(focusLabel()) + "</b>. Изменения сохраняются автоматически.</div></div>" +
      (deep ? '<h2>Погружение в выбранные юрисдикции</h2><p class="small muted">Эти модули можно проходить сразу, не дожидаясь уровня «Специалист».</p>' + deep : "") +
      '<h2>Сравнительная таблица</h2><div class="table-scroll"><table class="cmp-table"><tr><th>Юрисдикция</th><th>Регулятор</th><th>Лицензирование</th><th>Travel Rule</th><th>FIU</th></tr>' + rows + "</table></div>" +
      '<h2>Ключевые факты и источники</h2><div class="grid g2">' + facts + "</div>" +
      '<div class="callout warn mt24"><div class="callout-title">Актуальность</div>Основная редакция — начало 2025 г., ключевые изменения обновлены в 12.2026. Регулирование меняется: перед применением сверяйте актуальные редакции актов по ссылкам выше. Используйте horizon scanning (модуль «Поддержание знаний эксперта»).</div>';
  }

  function viewProgress() {
    const op = overallProgress();
    let levels = "";
    C.levels.forEach((l) => {
      const pr = levelProgress(l.id); const ex = S.exam[l.id];
      levels += '<div class="card"><div class="spread"><b style="color:' + l.color + '">' + l.icon + " " + esc(l.title) + '</b><span class="badge">' + pr.done + "/" + pr.total + '</span></div><div class="pbar mt8"><i style="width:' + pr.pct + '%"></i></div>' +
        '<div class="xs muted mt8">Экзамен: ' + (ex ? ex.best + "% (попыток: " + ex.attempts + ")" : "не сдавался") + (levelCompleted(l.id) ? " · ✓ сдан" : "") + "</div></div>";
    });
    let quizRows = "";
    C.modules.forEach((m) => { const q = S.quiz[m.id]; if (!q) return; quizRows += "<tr><td>" + esc(m.title) + "</td><td>" + q.best + "%</td><td>" + q.attempts + "</td><td>" + (q.best >= PASS ? "✓" : "—") + "</td></tr>"; });
    let miniRows = "";
    C.levels.forEach((l) => groupsOf(l.id).forEach((g) => { const r = S.mini[g.id]; if (!r) return; miniRows += "<tr><td>" + l.icon + " " + esc(g.title) + "</td><td>" + r.best + "%</td><td>" + r.attempts + "</td><td>" + (r.best >= PASS ? "✓" : "—") + "</td></tr>"; }));
    let caseRows = "";
    C.cases.forEach((c) => { const r = S.cases[c.id]; if (!r) return; caseRows += "<tr><td>" + esc(c.title) + "</td><td>" + r.best + "%</td><td>" + r.attempts + "</td><td>" + (r.best >= PASS ? "✓" : "—") + "</td></tr>"; });
    return '<h1>Прогресс и настройки</h1><p class="page-sub">Общий прогресс: <b>' + op.pct + "%</b> (" + op.done + "/" + op.total + ' модулей). Прогресс хранится локально в этом браузере.</p>' +
      '<div class="grid g2">' + levels + "</div>" +
      '<div class="card mt16"><div class="switch-row" data-action="toggle-unlock"><span class="switch ' + (S.unlockAll ? "on" : "") + '"></span><span>Режим эксперта: открыть все уровни без экзаменов</span></div></div>' +
      '<h2>Результаты тестов</h2>' + (quizRows ? '<div class="table-scroll"><table class="cmp-table"><tr><th>Модуль</th><th>Лучший</th><th>Попыток</th><th>Пройден</th></tr>' + quizRows + "</table></div>" : '<div class="empty">Пока нет результатов.</div>') +
      '<h2>Мини-экзамены групп</h2>' + (miniRows ? '<div class="table-scroll"><table class="cmp-table"><tr><th>Группа</th><th>Лучший</th><th>Попыток</th><th>Сдан</th></tr>' + miniRows + "</table></div>" : '<div class="empty">Пока нет результатов.</div>') +
      '<h2>Результаты кейсов</h2>' + (caseRows ? '<div class="table-scroll"><table class="cmp-table"><tr><th>Кейс</th><th>Лучший</th><th>Попыток</th><th>Решён</th></tr>' + caseRows + "</table></div>" : '<div class="empty">Пока нет результатов.</div>') +
      '<h2>Данные</h2><div class="card"><div class="row">' +
      '<button class="btn secondary" data-action="export">⬇ Экспорт прогресса (JSON)</button>' +
      '<button class="btn secondary" data-action="import-trigger">⬆ Импорт прогресса</button>' +
      '<button class="btn danger" data-action="reset">Сбросить всё</button>' +
      '<input type="file" id="import-file" accept="application/json" style="display:none">' +
      '</div><p class="xs muted mt8">Экспорт — резервная копия или перенос между браузерами. Импорт заменит текущий прогресс.</p></div>' +
      '<div class="callout mt24"><div class="callout-title">О контенте</div>VASP Compliance Academy — учебное приложение. Контент отражает состояние регулирования на начало 2025 г. с обновлением ключевых изменений в 12.2026 и не является юридической консультацией. Конкретные пороги, сроки и статусы актов меняются — сверяйте с первоисточниками (ссылки в модулях юрисдикций). Кейсы и данные вымышлены.</div>';
  }

  /* ---------- router ---------- */
  let lastRoute = "";
  function render() {
    if (!S.onboarded) { const keep = focusKey(); $("#app").innerHTML = viewOnboarding(); makeKeyboardFriendly(); restoreFocus(keep); setNav(""); updateFocusChip(); return; }
    const h = location.hash || "#/dashboard";
    const parts = h.replace(/^#\//, "").split("/");
    const route = parts[0]; const arg = parts[1]; const arg2 = parts[2];
    let html = "", nav = route;
    audioStop(); A.i = 0; A.noFile = false; AU = null;
    const target = ["module", "lesson", "quiz", "cards", "play"].includes(route) ? moduleById(arg) : null;
    if (target && !moduleOpen(target)) { html = viewLocked(target); nav = "program"; }
    else switch (route) {
      case "program": html = viewProgram(); break;
      case "module": html = viewModule(arg); nav = "program"; break;
      case "lesson": html = viewLesson(arg, parseInt(arg2, 10) || 0); nav = "program"; break;
      case "quiz": if (!Q || Q.mode !== "quiz" || Q.id !== arg) Q = initQuiz(arg); html = Q ? renderQuiz() : '<div class="empty">Модуль не найден.</div>'; nav = "program"; break;
      case "group": html = viewGroup(arg); nav = "program"; break;
      case "cards": if (!D || D.id !== arg) D = initCards(arg); html = D ? renderCards() : '<div class="empty">Карточки не найдены.</div>'; nav = "program"; break;
      case "play": if (!P || P.id !== arg) P = initPlay(arg); html = P ? renderPlay() : '<div class="empty">Упражнение не найдено.</div>'; nav = "program"; break;
      case "mini": {
        const g = groupById(arg);
        if (!g) html = '<div class="empty">Группа не найдена.</div>';
        else if (!levelUnlocked(g.level) || !miniAvailable(g)) html = '<div class="empty">Мини-экзамен пока закрыт: сначала пройдите все модули группы «' + esc(g.title) + '». <a href="#/program">К программе</a></div>';
        else { if (!Q || Q.mode !== "mini" || Q.id !== arg) Q = initMini(arg); html = renderQuiz(); }
        nav = "program"; break;
      }
      case "exam":
        if (!levelById(arg)) html = '<div class="empty">Уровень не найден.</div>';
        else if (!examAvailable(arg)) html = '<div class="empty">Экзамен пока закрыт: сначала пройдите все основные модули уровня и мини-экзамены групп. <a href="#/program">К программе</a></div>';
        else { if (!Q || Q.mode !== "exam" || Q.id !== arg) Q = initExam(arg); html = renderQuiz(); }
        nav = "program"; break;
      case "cases": html = viewCases(); break;
      case "case": if (!K || K.id !== arg) K = initCase(arg); html = K ? renderCase() : '<div class="empty">Кейс не найден.</div>'; nav = "cases"; break;
      case "search": html = viewSearch(); break;
      case "focus": html = viewFocus(); break;
      case "progress": html = viewProgress(); break;
      default: html = viewDashboard(); nav = "dashboard";
    }
    const keep = focusKey();
    $("#app").innerHTML = html;
    makeKeyboardFriendly(); restoreFocus(keep);
    setNav(nav); updateFocusChip();
    const routeKey = route + "/" + (arg || "");
    if (routeKey !== lastRoute) {
      window.scrollTo(0, 0); lastRoute = routeKey;
      if (route === "search") { const el = $("#search-input"); el.focus(); el.select(); }
    }
    if (pendingHeading) {
      const el = [...document.querySelectorAll(".lesson-body h2")].find((h) => (h.dataset.h || h.textContent).replace(/\s+/g, " ").trim() === pendingHeading);
      pendingHeading = null; if (el) el.scrollIntoView();
    }
  }
  /* ---------- клавиатура ---------- */
  // Карточки и переключатели — не <button>, поэтому даём им роль и место в порядке Tab.
  function makeKeyboardFriendly() {
    document.querySelectorAll("#app [data-action]").forEach((el) => {
      if (el.tagName === "BUTTON") return;
      el.tabIndex = 0;
      if (el.classList.contains("switch-row")) { el.setAttribute("role", "switch"); el.setAttribute("aria-checked", String(!!el.querySelector(".switch.on"))); }
      else { el.setAttribute("role", "button"); if (el.classList.contains("jur-chip")) el.setAttribute("aria-pressed", String(el.classList.contains("sel"))); }
    });
  }
  // После перерисовки возвращаем фокус на тот же элемент, а после ответа — на кнопку «Далее».
  function focusKey() { const a = document.activeElement; return a && a.dataset && a.dataset.action && a.closest("#app") ? a.dataset : null; }
  function restoreFocus(k) {
    if (!k) return;
    const same = [...document.querySelectorAll("#app [data-action]")].find((el) => !el.disabled && el.dataset.action === k.action && el.dataset.id === k.id && el.dataset.idx === k.idx);
    const el = same || $('#app [data-action="quiz-next"], #app [data-action="case-next"], #app .quiz-opt:not(:disabled)');
    if (el) el.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    const t = e.target; if (!t.matches || !t.matches("#app [data-action]") || t.tagName === "BUTTON") return;
    e.preventDefault(); t.click();
  });
  function setNav(active) { document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("active", a.dataset.nav === active)); }
  function updateFocusChip() { const el = $("#focus-chip"); if (el) el.innerHTML = "Фокус: <b>" + esc(focusLabel()) + "</b>"; }

  document.addEventListener("input", (e) => {
    const id = e.target.dataset && e.target.dataset.note; if (!id) return;
    if (e.target.value.trim()) S.notes[id] = e.target.value.slice(0, NOTE_MAX); else delete S.notes[id];
    save();
  });

  /* ---------- actions ---------- */
  function toggleJur(id) {
    if (S.focus.all) { S.focus.all = false; S.focus.ids = [id]; }
    else { const i = S.focus.ids.indexOf(id); if (i >= 0) S.focus.ids.splice(i, 1); else S.focus.ids.push(id); if (!S.focus.ids.length) S.focus.all = true; }
    save(); render();
  }
  function toggleAll() { S.focus.all = !S.focus.all; if (S.focus.all) S.focus.ids = []; save(); render(); }
  function toggleUnlock() { S.unlockAll = !S.unlockAll; save(); render(); toast(S.unlockAll ? "Все уровни открыты" : "Уровни открываются экзаменами"); }

  /* ---------- уход с непрочитанного урока ---------- */
  // Если урок не отмечен прочитанным и пользователь уходит со страницы (к модулю, в программу,
  // в другой раздел), показываем окно: «Урок прочитан» / «Вернусь позже» / «Остаться».
  const LEAVE_ACTIONS = ["open-module", "open-level", "open-case", "start-quiz", "start-mini", "start-exam", "start-cards", "start-play"];
  let leaveBypass = false, leaveResume = null, leaveLesson = null;
  function currentLesson() {
    const p = (location.hash || "").replace(/^#\//, "").split("/");
    if (p[0] !== "lesson") return null;
    const m = moduleById(p[1]); if (!m) return null;
    const idx = Math.max(0, Math.min(m.lessons.length - 1, parseInt(p[2], 10) || 0));
    return { id: p[1], idx: idx, title: m.lessons[idx].title };
  }
  function openLeaveModal(lesson, resume) {
    leaveLesson = lesson; leaveResume = resume;
    let el = $("#leave-modal");
    if (!el) { el = document.createElement("div"); el.id = "leave-modal"; el.className = "modal-backdrop"; document.body.appendChild(el); }
    el.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="leave-title">' +
      '<h3 id="leave-title" class="mt0">Кажется, вы не закончили урок</h3>' +
      '<p class="muted">«' + esc(lesson.title) + '» ещё не отмечен прочитанным. В прогрессе модуля учитываются только прочитанные уроки.</p>' +
      '<div class="modal-actions">' +
      '<button class="btn" data-leave="read">✓ Урок прочитан</button>' +
      '<button class="btn secondary" data-leave="later">Вернусь позже</button>' +
      '<button class="btn ghost" data-leave="stay">Остаться в уроке</button>' +
      "</div></div>";
    el.classList.add("show");
    const first = el.querySelector("[data-leave=read]"); if (first) first.focus();
  }
  function closeLeaveModal(choice) {
    const el = $("#leave-modal"); if (el) el.classList.remove("show");
    const resume = leaveResume, lesson = leaveLesson; leaveResume = null; leaveLesson = null;
    if (choice === "stay" || !resume) return;
    if (choice === "read" && lesson) { markRead(lesson.id, lesson.idx); toast("Урок отмечен прочитанным"); }
    leaveBypass = true; try { resume(); } finally { leaveBypass = false; }
  }
  document.addEventListener("click", function (e) {
    const modal = e.target.closest("#leave-modal");
    if (modal) {
      const b = e.target.closest("[data-leave]");
      if (b) closeLeaveModal(b.dataset.leave);
      else if (e.target === modal) closeLeaveModal("stay");
      e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (leaveBypass) return;
    const cur = currentLesson(); if (!cur || isRead(cur.id, cur.idx)) return;
    const act = e.target.closest("[data-action]");
    const link = e.target.closest('a[href^="#"]');
    let resume = null;
    if (act && LEAVE_ACTIONS.includes(act.dataset.action)) resume = () => act.click();
    else if (link && !act) { const href = link.getAttribute("href"); if (href && href !== location.hash) resume = () => go(href); }
    if (!resume) return;
    e.preventDefault(); e.stopImmediatePropagation();
    openLeaveModal(cur, resume);
  }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && $("#leave-modal.show")) closeLeaveModal("stay");
  });

  document.addEventListener("click", function (e) {
    const t = e.target.closest("[data-action]"); if (!t) return;
    const a = t.dataset.action, id = t.dataset.id, idx = parseInt(t.dataset.idx, 10);
    switch (a) {
      case "toggle-jur": toggleJur(id); break;
      case "toggle-all": toggleAll(); break;
      case "toggle-unlock": toggleUnlock(); break;
      case "start": S.onboarded = true; save(); go("#/dashboard"); toast("Добро пожаловать в академию!"); break;
      case "open-module": go("#/module/" + id); break;
      case "open-level": go("#/program"); setTimeout(() => { const el = document.getElementById("level-" + id); if (el) el.scrollIntoView({ behavior: "smooth" }); }, 60); break;
      case "open-lesson": go("#/lesson/" + id + "/" + idx); break;
      case "lesson-next": markRead(id, idx); go("#/lesson/" + id + "/" + (idx + 1)); break;
      case "lesson-to-quiz": markRead(id, idx); Q = initQuiz(id); go("#/quiz/" + id); break;
      case "start-quiz": Q = initQuiz(id); go("#/quiz/" + id); break;
      case "quiz-answer": if (Q && Q.answers[Q.idx] == null) { Q.answers[Q.idx] = idx; render(); } break;
      case "quiz-next": if (Q) { if (Q.idx + 1 >= Q.questions.length) { Q.done = true; commitQuiz(); } else Q.idx++; render(); } break;
      case "quiz-retry": Q = initQuiz(Q.id); render(); break;
      case "start-cards": D = initCards(id); go("#/cards/" + id); break;
      case "card-flip": if (D) { D.flip = true; render(); const b = $('[data-action="card-yes"]'); if (b) b.focus({ preventScroll: true }); } break;
      case "card-yes": case "card-no": if (D && D.flip) { answerCard(a === "card-yes"); render(); const b = $('[data-action="card-flip"]'); if (b) b.focus({ preventScroll: true }); } break;
      case "start-play": P = initPlay(id); go("#/play/" + id); break;
      case "play-pick": if (P) { playPick(idx); render(); } break;
      case "audio-toggle": if (A.on) audioStop(); else audioPlay(); break;
      case "audio-rate": { A.rate = (A.rate + 1) % RATES.length; if (AU) AU.playbackRate = RATES[A.rate]; if (A.on && !AU) audioPlay(); else audioLabel(); break; }
      case "goto-section": { const h = document.querySelectorAll(".lesson-body h2")[idx]; if (h) h.scrollIntoView({ behavior: "smooth" }); break; }
      case "start-mini": Q = initMini(id); go("#/mini/" + id); break;
      case "mini-retry": Q = initMini(Q.id); render(); break;
      case "start-exam": Q = initExam(id); go("#/exam/" + id); break;
      case "exam-retry": Q = initExam(Q.id); render(); break;
      case "open-case": K = initCase(id); go("#/case/" + id); break;
      case "case-start": if (K) { enterStep(0); render(); } break;
      case "case-answer": if (K && K.answers[K.stepIdx] == null) { K.answers[K.stepIdx] = idx; K.earned += stepScore(K.steps[K.stepIdx], idx); render(); } break;
      case "case-next": if (K) { const c = caseById(K.id); const n = nextStep(c); if (n < 0) { K.done = true; commitCase(); } else enterStep(n); render(); } break;
      case "case-retry": K = initCase(K.id); render(); break;
      case "ev-tab": if (K) { K.evTab = idx; render(); } break;
      case "export": doExport(); break;
      case "import-trigger": { const f = $("#import-file"); if (f) f.click(); break; }
      case "reset": if (confirm("Сбросить весь прогресс? Это действие необратимо.")) { S = defaultState(); save(); go("#/dashboard"); render(); toast("Прогресс сброшен"); } break;
    }
  });
  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "import-file") {
      const file = e.target.files[0]; if (!file) return;
      const rd = new FileReader();
      rd.onload = function () { try { const p = cleanState(JSON.parse(rd.result)); if (p) { S = p; Q = null; K = null; D = null; P = null; save(); render(); toast("Прогресс импортирован"); } else toast("Неверный формат файла"); } catch (err) { toast("Ошибка чтения файла"); } };
      rd.readAsText(file); e.target.value = "";
    }
  });
  function doExport() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "vasp-academy-progress.json"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); toast("Прогресс экспортирован");
  }

  window.addEventListener("hashchange", render);
  render();
})();
