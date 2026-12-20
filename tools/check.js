// Проверка данных курса перед сборкой. Запуск: node tools/check.js (вызывается и из tools/build.js).
// Ошибки останавливают сборку, предупреждения — нет.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const LIMIT = 80; // порог теста в приложении, %

const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const m of index.matchAll(/src="(js\/data-[^"?]+)/g)) vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx, { filename: m[1] });
const C = ctx.CONTENT, errors = [], warnings = [];

// Уникальность id, уровни, юрисдикции и группы
const jurs = new Set(C.jurisdictions.map((j) => j.id)), levels = new Set(C.levels.map((l) => l.id)), ids = new Set();
[...C.modules, ...C.cases].forEach((x) => {
  if (ids.has(x.id)) errors.push('повторный id: ' + x.id);
  ids.add(x.id);
  if (!levels.has(x.level)) errors.push(x.id + ': неизвестный уровень ' + x.level);
});
C.modules.forEach((m) => { if (m.jur && !jurs.has(m.jur)) errors.push(m.id + ': неизвестная юрисдикция ' + m.jur); });
const grouped = new Set();
Object.entries(C.groups).forEach(([level, groups]) => groups.forEach((g) => g.modules.forEach((id) => {
  if (grouped.has(id)) errors.push('модуль в двух группах: ' + id);
  grouped.add(id);
  const m = C.modules.find((x) => x.id === id);
  if (!m || m.level !== level) errors.push('группа ' + g.id + ': нет модуля ' + id + ' на уровне ' + level);
})));
const groupIds = Object.values(C.groups).flat().map((g) => g.id);
groupIds.forEach((id) => { if (((C.groupExams || {})[id] || []).length < 5) errors.push('мини-экзамен: меньше 5 вопросов: ' + id); });
Object.keys(C.groupExams || {}).forEach((id) => { if (!groupIds.includes(id)) errors.push('мини-экзамен без группы: ' + id); });
C.modules.forEach((m) => { if (!m.jur && !grouped.has(m.id)) errors.push('модуль без группы: ' + m.id); });

// У каждой записи озвучки есть урок и файл
Object.keys(C.audio || {}).forEach((k) => {
  const [id, i] = k.split('/'), m = C.modules.find((x) => x.id === id);
  if (!m || !m.lessons[i]) errors.push('озвучка без урока: ' + k);
  if (!fs.existsSync(path.join(root, 'audio', id + '-' + i + '.mp3'))) errors.push('нет файла озвучки: ' + k);
});

// Комикс и опорная фраза есть у каждого модуля, рисунок — у каждой группы и уровня
vm.runInContext(fs.readFileSync(path.join(root, 'js/visuals.js'), 'utf8'), ctx, { filename: 'js/visuals.js' });
C.modules.forEach((m) => {
  const c = ctx.VIS.comicOf(m.id);
  if (!c || !c.hook || c.frames.length !== 4) { errors.push('нет комикса из четырёх кадров: ' + m.id); return; }
  c.frames.forEach((f) => { if (!ctx.VIS.has(f.g)) errors.push(m.id + ': нет рисунка ' + f.g); if (!f.c || f.c.length > 50) errors.push(m.id + ': подпись пустая или длиннее 50 знаков: ' + f.c); });
  if (new Set(c.frames.map((f) => f.c)).size < 4) errors.push(m.id + ': подписи кадров повторяются');
});
Object.keys(C.comics).forEach((id) => { if (!C.modules.some((m) => m.id === id)) errors.push('комикс без модуля: ' + id); });
groupIds.forEach((id) => { if (!ctx.VIS.has(C.groupArt[id] || '')) errors.push('нет рисунка группы: ' + id); });
levels.forEach((id) => { if (!ctx.VIS.has(C.levelArt[id] || '')) errors.push('нет рисунка уровня: ' + id); });

// Первоисточники: ключи существуют, адреса https, у каждого модуля есть хотя бы один
const jurSources = {}; C.jurisdictions.forEach((j) => { jurSources[j.id] = j.sources.length; });
const used = new Set();
Object.entries(C.moduleSources).forEach(([id, keys]) => {
  if (!ids.has(id)) errors.push('источники: нет модуля ' + id);
  if (new Set(keys).size !== keys.length) errors.push('источники: повтор в ' + id);
  keys.forEach((k) => { used.add(k); if (!C.sources[k]) errors.push('источники: нет ключа ' + k + ' (' + id + ')'); });
});
Object.entries(C.sources).forEach(([k, s]) => {
  if (!/^https:\/\//.test(s.url)) errors.push('источник ' + k + ': нужен адрес https');
  if (!used.has(k)) warnings.push('источник ' + k + ' нигде не используется');
});
C.modules.forEach((m) => { if (!(C.moduleSources[m.id] || []).length && !jurSources[m.jur]) errors.push('модуль без первоисточников: ' + m.id); });

// Формат вопросов
function checkQuestion(key, q) {
  if (!q.q || !Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options).size !== 4) errors.push(key + ': нужны 4 разных варианта');
  else if (!Number.isInteger(q.correct) || !q.options[q.correct]) errors.push(key + ': неверный correct');
  if (!q.explain) errors.push(key + ': нет разбора');
  if (q.jur && !jurs.has(q.jur)) errors.push(key + ': неизвестная юрисдикция ' + q.jur);
}

// Кейсы с ветвлением: связи целы, тупиков и циклов нет, максимум даёт только путь из лучших решений
C.cases.filter((c) => c.branch).forEach((c) => {
  const byId = new Map(c.steps.map((s) => [s.id, s])), seen = new Set(), before = errors.length;
  if (byId.size !== c.steps.length) errors.push(c.id + ': повторный id шага');
  c.steps.forEach((s) => {
    const key = c.id + '/' + s.id;
    ['score', 'next', 'replies'].forEach((f) => { if (!Array.isArray(s[f]) || s[f].length !== s.options.length) errors.push(key + ': ' + f + ' должен быть задан для каждого варианта'); });
    s.next.forEach((n) => { if (n !== null && !byId.has(n)) errors.push(key + ': нет шага ' + n); });
    if (s.score.filter((n) => n === s.points).length !== 1 || s.score[s.correct] !== s.points) errors.push(key + ': лучшее решение должно быть одно');
  });
  if (!c.outcomes || !c.outcomes.length || c.outcomes[c.outcomes.length - 1].min !== 0 || c.outcomes.some((o, i) => i && o.min >= c.outcomes[i - 1].min)) errors.push(c.id + ': outcomes идут от большего min к 0');
  if (errors.length > before) return;
  // наибольшая сумма баллов от шага до конца; open — шаги текущего пути, чтобы поймать цикл
  const best = (id, open) => {
    if (id === null) return 0;
    if (open.includes(id)) { errors.push(c.id + ': цикл через шаг ' + id); return 0; }
    seen.add(id); const s = byId.get(id);
    return Math.max(...s.next.map((n, i) => s.score[i] + best(n, open.concat(id))));
  };
  const max = best(c.steps[0].id, []);
  if (errors.length > before) return;
  let ideal = 0; for (let s = c.steps[0]; s; s = byId.get(s.next[s.correct])) ideal += s.points;
  if (max > ideal) errors.push(c.id + ': обходной путь даёт ' + max + ' баллов, а лучший — ' + ideal);
  c.steps.forEach((s) => { if (!seen.has(s.id)) errors.push(c.id + ': недостижимый шаг ' + s.id); });
});

// Доля баллов, если всегда выбирать самый короткий (или самый длинный) вариант
function guess(questions, pick) {
  let sum = 0;
  questions.forEach((q) => {
    const len = q.options.map((o) => o.length), target = pick(...len);
    const same = len.filter((n) => n === target).length;
    if (len[q.correct] === target) sum += 1 / same;
  });
  return Math.round((sum / questions.length) * 100);
}
const sets = [
  ...C.modules.map((m) => [m.id, m.quiz]),
  ...C.cases.map((c) => [c.id, c.steps]),
  ...Object.entries(C.exams).map(([level, qs]) => ['экзамен ' + level, qs]),
  ...Object.entries(C.groupExams).map(([id, qs]) => ['мини-экзамен ' + id, qs]),
];
sets.forEach(([name, qs]) => {
  const before = errors.length;
  qs.forEach((q, i) => checkQuestion(name + '#' + i, q));
  if (errors.length > before) return;
  [['короткий', Math.min], ['длинный', Math.max]].forEach(([label, pick]) => {
    const p = guess(qs, pick);
    if (p >= LIMIT) errors.push(name + ': тест сдаётся выбором самого ' + (label === 'короткий' ? 'короткого' : 'длинного') + ' варианта (' + p + '%)');
    else if (p > 40) warnings.push(name + ': самый ' + label + ' вариант верен в ' + p + '%');
  });
});

warnings.forEach((w) => console.log('предупреждение: ' + w));
if (errors.length) { errors.forEach((e) => console.error('ОШИБКА: ' + e)); process.exit(1); }
console.log('проверка данных: ошибок нет, предупреждений ' + warnings.length);
