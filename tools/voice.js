// Озвучка уроков: текст урока → Gemini TTS → audio/<модуль>-<урок>.mp3 и запись в js/data-audio.js.
// Запуск: node tools/voice.js f-vasp/0 f-vasp/1   — указанные уроки
//         node tools/voice.js --next 8            — следующие 8 неозвученных или изменённых, по порядку программы
//         node tools/voice.js --check f-vasp/0    — только сверить запись с текстом
// Нужны ffmpeg и ключ Google AI Studio в voice/google-key.txt (папка voice/ в репозиторий не входит).
// После озвучки: node tools/build.js
const fs = require("fs"), path = require("path"), vm = require("vm"), { execFileSync } = require("child_process"), { createHash } = require("crypto");
const root = path.join(__dirname, ".."), at = (...p) => path.join(root, ...p);
const MODEL = "gemini-3.8-flash-tts", VOICE = "Sulafat", PART = 4000;
const STYLE = "warm, velvety low female voice, calm and confident, unhurried, like an experienced lecturer";

/* ---------- произношение ---------- */
// Читаются словом; остальные сокращения из заглавных букв — по буквам.
const WORDS = {
  VASP: "васп", CASP: "касп", FATF: "фатф", OFAC: "офак", FinCEN: "фи\u0301нсен", MiCA: "мика", MiFID: "мифид", DeFi: "дифай", GameFi: "геймфай", SAR: "сар", PEP: "пеп", DAO: "дао", DEX: "декс",
  USD: "долларов", EUR: "евро", GBP: "фунтов", CFT: "си-эф-ти", LoD: "эл-о-ди", ESMA: "эсма", AMLA: "амла", FINMA: "финма", VARA: "вара", MAS: "мас", FINTRAC: "финтрак", AUSTRAC: "аустрак", BaFin: "бафин",
  KoFIU: "кофиу", DORA: "дора", GENIUS: "джиниус", CLARITY: "кларити", TRON: "трон", TRM: "ти-ар-эм", DAI: "дай", CARF: "карф", COAF: "коаф", MASAK: "масак", SIM: "сим", SoF: "эс-о-эф", SoW: "эс-о-дабл-ю",
  PoW: "пруф-оф-ворк", PoS: "пруф-оф-стейк", DeCripto: "декрипто", UMA: "ума", SAMA: "сама", OSINT: "осинт", CoinJoin: "коинджойн", II: "два", III: "три", ART: "эй-ар-ти", STOR: "стор", AND: "энд", OR: "ор",
};
const LETTERS = { A: "эй", B: "би", C: "си", D: "ди", E: "и", F: "эф", G: "джи", H: "эйч", I: "ай", J: "джей", K: "кей", L: "эл", M: "эм", N: "эн", O: "о", P: "пи", Q: "кью", R: "ар", S: "эс", T: "ти", U: "ю", V: "ви", W: "дабл-ю", X: "экс", Y: "вай", Z: "зет" };
// Английские выражения, которые голос читает неровно.
const PHRASES = [[/counterparty due diligence/gi, "каунтерпа\u0301рти дью ди\u0301лидженс"], [/counterparty/gi, "каунтерпа\u0301рти"], [/due diligence/gi, "дью ди\u0301лидженс"], [/travel rule/gi, "трэ\u0301вел рул"], [/nested exchanges/gi, "не\u0301стед иксче\u0301йнджез"], [/self-hosted/gi, "селф-хо\u0301стед"]];
const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
function speech(t) {
  PHRASES.forEach(([re, to]) => { t = t.replace(re, to); });
  return t
    .replace(/\bR\.\s?(\d+)/g, "рекомендация $1").replace(/\bIO\.\s?(\d+)/g, "ай-о $1")
    .replace(/(?<![A-Za-z])[A-Z][A-Za-z]*[A-Z][A-Za-z]*(?![A-Za-z])/g, (w) => WORDS[w] || (/^[A-Z]+$/.test(w) ? [...w].map((c) => LETTERS[c]).join("-") : w))
    .replace(/(?<!\d)(\d{2})\.(\d{2})\.((?:19|20)\d\d)(?!\d|\s?г)/g, (m, d, mo, y) => (MONTHS[+mo - 1] ? +d + " " + MONTHS[+mo - 1] + " " + y + " года" : m))
    .replace(/\s=\s/g, " — это ").replace(/\s\+\s/g, " плюс ").replace(/§\s?/g, "параграф ")
    .replace(/[→⇒]/g, ", ").replace(/≥/g, " не меньше ").replace(/≤/g, " не больше ").replace(/≈|~/g, " примерно ").replace(/≠/g, " не равно ").replace(/ПО(?![А-ЯЁа-яё])/g, "пэ-о").replace(/ЕС(?![А-ЯЁа-яё])/g, "е-эс")
    .replace(/((?:январ|феврал|апрел|июн|июл|сентябр|октябр|ноябр|декабр)[ья]|марта?|ма[йя]|августа?)\s((?:19|20)\d\d)(?!\d|\s?г)/gi, "$1 $2 года")
    .replace(/([а-яё)])\s?\/\s?([а-яё])/gi, "$1 или $2").replace(/(^|[^а-яё])и или или/gi, "$1или").replace(/(^|[^а-яё])см\.\s/gi, "$1смотрите ").replace(/(^|[^а-яё])ст\.\s/gi, "$1статья ").replace(/<|>/g, " ").replace(/\?\./g, "?").replace(/\s+/g, " ").trim();
}

/* ---------- блоки урока: те же, что подсвечивает приложение ---------- */
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: "\u00a0", laquo: "«", raquo: "»", mdash: "—", ndash: "–", hellip: "…" };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] || m);
const VOID = /^(br|hr|img|input|col|path|line|rect|circle)$/i;
function blocks(html) {
  const out = []; let cur = null, depth = 0;
  for (const m of html.matchAll(/<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/gi)) {
    const [, close, tag, attrs, text] = m;
    if (text !== undefined) { if (cur) cur.text += decode(text); continue; }
    if (cur) {
      if (cur.tag === "tr" && close && /^t[dh]$/i.test(tag)) cur.text += "\u0001";
      if (VOID.test(tag) || /\/$/.test(attrs)) continue;
      if (close && cur.title) { cur.text += "\u0002"; cur.title = false; }
      depth += close ? -1 : 1;
      if (!depth) { out.push(cur); cur = null; }
    } else if (!close && (/^(h2|h3|p|li|tr|pre|figcaption)$/i.test(tag) || /class="[^"]*\bcallout\b(?!-)/.test(attrs))) { cur = { tag: tag.toLowerCase(), text: "" }; depth = 1; }
    if (cur && !close && /callout-title/.test(attrs)) cur.title = true;
  }
  return out.map((b) => {
    if (b.tag === "tr") b.text = b.text.split("\u0001").slice(0, -1).map((c) => c.trim()).join(". ");
    const t = b.text.replace(/\s+/g, " ").trim();
    return b.tag === "h2" ? t + "." : t;
  });
}

/* ---------- данные ---------- */
const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
for (const m of fs.readFileSync(at("index.html"), "utf8").matchAll(/src="(js\/data-[^"?]+)/g)) if (fs.existsSync(at(m[1]))) vm.runInContext(fs.readFileSync(at(m[1]), "utf8"), ctx);
const C = ctx.CONTENT, audio = C.audio || {};
const ordered = C.levels.flatMap((l) => (C.groups[l.id] || []).flatMap((g) => g.modules)).concat(C.modules.filter((m) => m.jur).map((m) => m.id));
const lessons = ordered.flatMap((id) => C.modules.find((m) => m.id === id).lessons.map((l, i) => {
  const marked = blocks(l.html), b = marked.map((t) => t.replace(/\u0002/g, "")), said = marked.map((t) => speech(t.replace(/([.!?:]?)\u0002/g, (_, p) => (p || ".") + " ")));
  return { key: id + "/" + i, b, said, n: b.reduce((s, t) => s + t.length, 0), h: createHash("md5").update(VOICE + MODEL + STYLE + said.join("\n")).digest("hex").slice(0, 8) };
}));
function saveIndex() {
  const keys = lessons.map((l) => l.key).filter((k) => audio[k]);
  fs.writeFileSync(at("js/data-audio.js"), "/* Создаёт tools/voice.js, вручную не править. h — версия записи, n — знаков в уроке, t — секунда, на которой кончается каждый абзац. */\nCONTENT.audio = {\n" + keys.map((k) => "  " + JSON.stringify(k) + ": " + JSON.stringify(audio[k])).join(",\n") + "\n};\n");
}

/* ---------- синтез ---------- */
async function synth(text, key) {
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODEL, input: [{ type: "user_input", content: [{ type: "text", text, annotations: [{ type: "speech_metadata", style: STYLE }] }] }], response_format: { type: "audio" }, generation_config: { speech_config: [{ voice: VOICE }] } }),
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 429) throw Object.assign(Error("Бесплатный лимит на сейчас исчерпан, продолжите завтра. " + ((j.error && j.error.message) || "")), { limit: true });
  if (!r.ok) throw Error("Google: " + ((j.error && j.error.message) || "ответ " + r.status));
  const a = (j.steps || []).filter((x) => x.type === "model_output").flatMap((x) => x.content || []).filter((x) => x.type === "audio").pop();
  if (!a || !a.data) throw Error("Google ответил без звука");
  return Buffer.from(a.data, "base64");
}
// Звук без заголовка: 24 кГц, моно, 16 бит.
const pcmOf = (wav) => wav.subarray(wav.indexOf("data") + 8);
const RATE = 24000;
// Паузы: участки тише порога не короче 0,15 с.
function pauses(pcm) {
  const step = RATE / 100, out = []; let from = -1; const n = Math.floor(pcm.length / 2 / step);
  for (let i = 0; i <= n; i++) {
    let e = 1; if (i < n) { e = 0; for (let k = 0; k < step; k++) { const v = pcm.readInt16LE(2 * (i * step + k)) / 32768; e += v * v; } e = Math.sqrt(e / step); }
    if (e < 0.006) { if (from < 0) from = i; } else { if (from >= 0 && i - from >= 15) out.push({ at: i / 100, len: (i - from) / 100 }); from = -1; }
  }
  return out;
}
// Конец абзаца ищем среди пауз: ближе к ожидаемому месту и подлиннее.
function ends(said, pcm) {
  const total = pcm.length / 2 / RATE, ps = pauses(pcm), w = said.map((t) => t.length + 9), sum = w.reduce((a, b) => a + b, 0);
  let acc = 0; const want = w.slice(0, -1).map((x) => ((acc += x) / sum) * total);
  // best[j] — лучшая сумма, если текущая граница стоит на паузе j
  let best = null; const back = [];
  want.forEach((x, i) => {
    const prevX = i ? want[i - 1] : 0, cur = [], from = [];
    let m = Infinity, mj = -1;
    ps.forEach((p, j) => {
      if (best && j && best[j - 1] < m) { m = best[j - 1]; mj = j - 1; }
      const base = i ? m : 0;
      let seg = Infinity, sj = -1;
      if (i) { for (let k = 0; k < j; k++) { const d = p.at - ps[k].at - (x - prevX), c = best[k] + (d * d) / (x - prevX + 0.5); if (c < seg) { seg = c; sj = k; } } }
      else { const d = p.at - x; seg = (d * d) / (x + 0.5); }
      cur[j] = base === Infinity ? Infinity : seg - Math.min(p.len, 1.2) * 2.5; from[j] = sj;
    });
    best = cur; back.push(from);
  });
  if (!want.length) return [total];
  let j = best.reduce((b, v, k) => (v < best[b] ? k : b), 0);
  if (!isFinite(best[j])) return want.concat(total);
  const res = []; for (let i = want.length - 1; i >= 0; i--) { res.unshift(ps[j].at); j = back[i][j]; }
  return res.concat(total);
}

// Сверка записи с текстом: другая модель слушает файл и перечисляет расхождения.
async function check(l, key) {
  const body = { contents: [{ parts: [{ inlineData: { mimeType: "audio/mp3", data: fs.readFileSync(at("audio", l.key.replace("/", "-") + ".mp3")).toString("base64") } },
    { text: "Сравни запись с текстом. Перечисли только то, что слышно отчётливо: пропущенные, лишние или заменённые слова, неверные ударения, искажения звука. Формат строки: [м:сс] в тексте «…» — слышно «…». Сокращения намеренно записаны русскими буквами, это не ошибка. Если расхождений нет, ответь: НЕТ.\n\n" + l.said.join("\n") }] }], generationConfig: { temperature: 0 } };
  for (const m of ["gemini-3.7-flash", "gemini-flash-latest", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"]) {
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + m + ":generateContent", { method: "POST", headers: { "x-goog-api-key": key, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(90000) }).catch(() => null);
    if (!r || !r.ok) continue;
    const j = await r.json().catch(() => null); if (!j || !j.candidates || !j.candidates[0].content) continue;
    return j.candidates[0].content.parts.map((p) => p.text || "").join("").trim();
  }
  return "сверить не удалось: модель недоступна";
}

async function voice(l, key) {
  const parts = [[]]; let len = 0;
  l.said.forEach((t) => { if (len + t.length > PART) { parts.push([]); len = 0; } parts[parts.length - 1].push(t); len += t.length; });
  const dir = at("voice", "lessons"); fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(at("audio"), { recursive: true });
  const name = l.key.replace("/", "-"), pcm = [], t = []; let shift = 0;
  for (const [k, p] of parts.entries()) {
    const raw = path.join(dir, name + "-" + l.h + "-" + k + ".wav"); // уже полученное повторно не запрашиваем
    if (!fs.existsSync(raw)) {
      if (voice.last) await new Promise((ok) => setTimeout(ok, Math.max(0, 21000 - (Date.now() - voice.last)))); // не больше трёх запросов в минуту
      voice.last = Date.now(); fs.writeFileSync(raw, await synth(p.map((x) => (/[.!?:;…]$/.test(x) ? x : x + ".")).join("\n\n"), key));
    }
    const a = pcmOf(fs.readFileSync(raw)), sec = a.length / 2 / RATE, chars = p.join("").length;
    if (chars / sec > 25 || chars / sec < 6) throw Error(l.key + ": странная длина записи (" + sec.toFixed(0) + " с на " + chars + " знаков), проверьте " + raw);
    ends(p, a).forEach((x) => t.push(+(x + shift).toFixed(1))); shift += sec; pcm.push(a);
  }
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "s16le", "-ar", String(RATE), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-18:TP=-2:LRA=11", "-ar", String(RATE), "-c:a", "libmp3lame", "-b:a", "40k", at("audio", name + ".mp3")], { input: Buffer.concat(pcm) });
  audio[l.key] = { h: l.h, n: l.n, t }; saveIndex();
  console.log("готово: " + l.key + ", " + Math.round(shift) + " с");
}

module.exports = { lessons, speech, blocks };
if (require.main === module) (async () => {
  const args = process.argv.slice(2).filter((a) => a !== "--check"), checkOnly = process.argv.includes("--check"), next = args[0] === "--next" ? +args[1] || 8 : 0;
  const fresh = (l) => audio[l.key] && audio[l.key].h === l.h && fs.existsSync(at("audio", l.key.replace("/", "-") + ".mp3"));
  const todo = next ? lessons.filter((l) => !fresh(l)).slice(0, next) : args.filter((a) => a !== "--text").map((a) => lessons.find((l) => l.key === a) || (console.error("нет урока " + a), process.exit(1)));
  if (args.includes("--text")) return todo.forEach((l) => console.log(l.said.join("\n\n")));
  if (!todo.length) return console.log("Озвучивать нечего.");
  const f = at("voice", "google-key.txt"), key = fs.existsSync(f) ? fs.readFileSync(f, "utf8").replace(/^\uFEFF/, "").trim() : "";
  if (!key) { console.error("Нет ключа в voice/google-key.txt"); process.exit(1); }
  if (checkOnly) { for (const l of todo) console.log(l.key + ": " + await check(l, key)); return; }
  for (const l of todo) { try { await voice(l, key); console.log("сверка: " + await check(l, key)); } catch (e) { console.error(l.key + ": " + e.message); process.exitCode = 1; if (e.limit) break; } }
  console.log("Озвучено уроков: " + lessons.filter(fresh).length + " из " + lessons.length);
})();
