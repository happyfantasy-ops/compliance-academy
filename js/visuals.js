/* Иллюстрации: набор рисунков в одном стиле и всё, что из них собирается — комикс модуля, карта урока, маршрут группы.
   Рисунок — строка фигур через «;» в поле 64×64: «M…» — контур, «*» впереди — с заливкой, «o x y r» — круг.
   Имя вида «#80%» рисует крупное число, «@EU» — код страны, «$₿» — монету со знаком. */
window.VIS = (function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const G = {
    person: "*o32 20 9;*M14 55c0-12 8-18 18-18s18 6 18 18z",
    team: "*o22 22 7;*o43 22 7;*M8 52c0-10 6-15 14-15s14 5 14 15z;M40 38c10-2 17 4 17 14H42",
    hacker: "*M32 8C20 8 15 18 15 30v10h34V30C49 18 44 8 32 8z;M23 29h6M35 29h6;M28 35h8;M10 56c1-9 7-14 14-16M54 56c-1-9-7-14-14-16",
    police: "*M18 18l14-8 14 8-3 5H21z;M23 23c0 16 18 16 18 0;*M12 56c1-12 9-16 20-16s19 4 20 16z;M32 46v5M29 48.5h6",
    gavel: "*M22 12l18 18-9 9-18-18z;M35 34l20 20;M9 56h28;M14 49h18",
    bank: "*M8 24L32 9l24 15z;M14 30v18M26 30v18M38 30v18M50 30v18;M8 54h48",
    exchange: "*M10 10h44v44H10z;M20 26h24l-6-6M44 38H20l6 6",
    wallet: "*M8 18h42v34H8z;M8 18l34-8v8;*M40 30h16v11H40z;M47 35.5h1",
    key: "*o20 32 11;M31 32h25M48 32v9M55 32v7;o20 32 3",
    lock: "*M14 29h36v26H14z;M21 29V20c0-14 22-14 22 0v9;M32 39v7",
    unlock: "*M14 29h36v26H14z;M21 29V19c0-13 19-14 22-3;M32 39v7",
    shield: "*M32 7l20 8v15c0 14-9 22-20 27-11-5-20-13-20-27V15z;M23 32l7 7 12-14",
    eye: "*M5 32s10-16 27-16 27 16 27 16-10 16-27 16S5 32 5 32z;o32 32 8;*o32 32 3",
    search: "*o27 27 16;M39 39l16 16",
    doc: "*M15 7h24l11 11v39H15z;M39 7v11h11;M23 29h19M23 37h19M23 45h12",
    docs: "M20 13V7h24l10 10v32h-7;*M10 15h24l11 11v31H10z;M18 36h18M18 44h18",
    list: "*M12 8h40v48H12z;M19 21l3 3 5-6M33 21h12M19 34l3 3 5-6M33 34h12M19 47l3 3 5-6M33 47h12",
    mail: "*M7 15h50v34H7z;M7 15l25 20 25-20",
    phone: "*M20 6h24v52H20z;M20 15h24M20 47h24;M30 52.5h4",
    chat: "*M7 12h38v26H22L12 47v-9H7z;M50 22h7v24h-5v8l-9-8H28",
    laptop: "*M13 13h38v27H13z;M6 50h52l-7-10H13z",
    server: "*M12 8h40v14H12z;*M12 25h40v14H12z;*M12 42h40v14H12z;M19 15h2M19 32h2M19 49h2M34 15h11M34 32h11M34 49h11",
    code: "*M7 11h50v42H7z;M7 21h50;M25 30l-8 7 8 7M39 30l8 7-8 7M35 28l-6 18",
    contract: "*M15 7h24l11 11v39H15z;M39 7v11h11;M28 29l-7 7 7 7M37 29l7 7-7 7",
    mixer: "*o32 32 24;M32 32c0-8 12-8 12 2 0 13-22 13-22-2 0-19 30-19 30 2",
    bridge: "M4 46h56;M14 46V18M50 46V18;*M14 18c8 22 28 22 36 0v28H14z;M23 33v13M32 35v11M41 33v13",
    split: "*o12 32 6;*o52 12 6;*o52 32 6;*o52 52 6;M18 32h28M17 29l29-15M17 35l29 15",
    merge: "*o52 32 6;*o12 12 6;*o12 32 6;*o12 52 6;M18 32h28M18 14l29 15M18 50l29-15",
    network: "*o32 32 7;*o12 14 5;*o52 14 5;*o12 50 5;*o52 50 5;M27 27L16 18M37 27l11-9M27 37l-11 9M37 37l11 9",
    blocks: "*M4 24h15v16H4z;*M24.5 24h15v16h-15z;*M45 24h15v16H45z;M19 32h5.5M39.5 32H45",
    swap: "M10 24h42l-9-9M54 40H12l9 9",
    arrow: "*M8 25h28V13l20 19-20 19V39H8z",
    clock: "*o32 32 24;M32 17v15l11 7",
    calendar: "*M9 13h46v43H9z;M9 25h46M21 7v11M43 7v11;M19 35h6M30 35h6M41 35h6M19 46h6M30 46h6",
    chart: "M8 8v48h48;*M16 38h8v18h-8z;*M30 26h8v30h-8z;*M44 14h8v42h-8z",
    up: "M8 8v48h48;M15 46l12-12 9 6 17-22;M43 18h10v10",
    down: "M8 8v48h48;M15 17l12 12 8-5 18 22;M43 46h10V36",
    scales: "M32 9v46M20 55h24M10 17h44;*M3 37l9-20 9 20c-3 7-15 7-18 0z;*M43 37l9-20 9 20c-3 7-15 7-18 0z",
    globe: "*o32 32 24;M8 32h48;M32 8c-16 14-16 34 0 48 16-14 16-34 0-48",
    flag: "M14 6v52;*M14 9h34l-8 11 8 11H14z",
    pin: "*M32 58S12 38 12 25a20 20 0 0140 0c0 13-20 33-20 33z;o32 25 7",
    alert: "*M32 7l27 48H5z;M32 24v15M32 46v1.5",
    stop: "*M21 7h22l14 14v22L43 57H21L7 43V21z;M18 32h28",
    check: "*o32 32 24;M20 33l8 8 16-18",
    cross: "*o32 32 24;M23 23l18 18M41 23L23 41",
    snow: "M32 6v52M9 19l46 26M55 19L9 45M26 10l6 6 6-6M26 54l6-6 6 6",
    bomb: "*o28 38 18;M40 25l8-8M48 17c2-6 8-3 8-9",
    fire: "*M32 6c4 12 18 17 18 33a18 18 0 01-36 0c0-9 6-12 8-20 5 3 6 6 6 9 5-6 6-13 4-22z",
    ship: "*M6 38h52l-8 17H14z;*M14 24h12v14H14z;*M28 24h12v14H28z;*M28 10h12v14H28z;M48 38V22",
    house: "*M8 30L32 9l24 21v26H8z;M26 56V38h12v18",
    dice: "*M10 10h44v44H10z;*o21 21 3;*o43 21 3;*o32 32 3;*o21 43 3;*o43 43 3",
    card: "*M6 14h52v36H6z;M6 25h52;M13 40h14",
    cash: "*M5 17h54v30H5z;o32 32 8;M12 24v16M52 24v16",
    atm: "*M14 6h36v52H14z;M21 13h22v12H21z;M21 34h22;*M25 34h14v15H25z",
    target: "*o32 32 24;o32 32 15;*o32 32 6",
    chip: "*M17 17h30v30H17z;M26 26h12v12H26z;M24 17V8M40 17V8M24 56v-9M40 56v-9M17 24H8M17 40H8M56 24h-9M56 40h-9",
    stairs: "*M6 56V44h13V32h13V20h13V8h13v48z",
    funnel: "*M7 10h50L38 33v21l-12-7V33z",
    hook: "M42 11v27c0 22-28 22-28 2l8 8M14 40l-6 8;o42 8 3",
    mask: "*M7 20c16-6 34-6 50 0 0 18-8 28-16 28-5 0-6-7-9-7s-4 7-9 7c-8 0-16-10-16-28z;M17 29h10M37 29h10",
    bell: "*M14 46c5-6 5-12 5-20 0-17 26-17 26 0 0 8 0 14 5 20z;M27 52c2 6 8 6 10 0",
    horn: "*M8 25h10l30-15v44L18 39H8z;M18 39l4 16h8l-5-14",
    book: "*M6 12c9-3 18-2 26 4v40c-8-6-17-7-26-4z;*M58 12c-9-3-18-2-26 4v40c8-6 17-7 26-4z",
    cap: "*M32 12L4 25l28 13 28-13z;M14 31v14c10 9 26 9 36 0V31;M60 25v16",
    hands: "*M6 20h15l11 9 11-9h15v20H46L32 54 18 40H6z;M32 29l-9 9M27 46l9-9",
    vote: "*M10 28h44v28H10z;*M23 8h18v20H23z;M27 17l4 4 7-8",
    pool: "M6 20c9-9 17 9 26 0s17 9 26 0;*M6 34c9-9 17 9 26 0s17 9 26 0v20H6z",
    gas: "*M10 8h26v48H10z;M16 15h14v12H16z;M36 30h7v16c0 7 9 7 9 0V22l-8-8;M6 56h34",
    tornado: "M8 12h48M14 21h38M20 30h28M24 39h18M28 48h9M32 56h2",
    question: "*o32 32 24;M24 25c0-11 17-10 17 0 0 7-9 7-9 14M32 46v1.5",
    face: "*o32 28 10;M20 52c2-9 22-9 24 0;M8 18V8h10M46 8h10v10M56 46v10H46M18 56H8V46",
    idcard: "*M6 13h52v38H6z;o20 28 6;M12 43c1-8 15-8 16 0;M36 25h15M36 33h15M36 41h9",
    org: "*M24 7h16v12H24z;*M6 43h16v12H6z;*M24 43h16v12H24z;*M42 43h16v12H42z;M32 19v24M14 43V31h36v12",
    gear: "*o32 32 14;o32 32 5;M32 8v10M32 46v10M8 32h10M46 32h10M15 15l7 7M42 42l7 7M49 15l-7 7M22 42l-7 7",
    plane: "*M6 34l52-24-18 46-12-16z;M28 40L58 10",
    box: "*M8 20L32 8l24 12v26L32 58 8 46z;M8 20l24 12 24-12M32 32v26",
    heart: "*M32 55S8 40 8 24c0-15 19-17 24-4 5-13 24-11 24 4 0 16-24 31-24 31z",
    exit: "*M8 8h28v48H8z;M26 32h30l-10-10M56 32L46 42",
    pen: "*M10 54l4-14L42 12l10 10-28 28z;M36 18l10 10",
    coffer: "*M8 12h48v38H8z;o32 31 10;M32 21v-3M32 41v3M22 31h-3M42 31h3;M14 50v6M50 50v6",
  };
  const circle = (x, y, r) => "M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0";
  function inner(name) {
    const big = (t, r) => {
      const size = Math.min(34, Math.round(((r ? 34 : 58) / Math.max(1, t.length)) * 1.75));
      return (r ? '<path class="f" d="' + circle(32, 32, 24) + '"/>' : "") + '<text x="32" y="' + (32 + size * 0.35).toFixed(1) + '" font-size="' + size + '">' + esc(t) + "</text>";
    };
    if (name.includes("_")) { // «#10_дней» — число и единица под ним
      const [raw, unit] = name.slice(1).split("_"), n = raw.replace(/^(\d{2,3})(\d{3})$/, "$1\u00a0$2"), size = Math.min(32, Math.round(100 / n.length));
      return '<text x="32" y="36" font-size="' + size + '">' + esc(n) + '</text><text x="32" y="54" font-size="' + Math.min(16, Math.round(100 / unit.length)) + '">' + esc(unit) + "</text>";
    }
    if (name[0] === "#") return big(name.slice(1), false);
    if (name[0] === "@" || name[0] === "$") return big(name.slice(1), true);
    if (!G[name]) throw new Error("нет рисунка: " + name);
    return G[name].split(";").map((p) => {
      const fill = p[0] === "*"; if (fill) p = p.slice(1);
      const d = p[0] === "o" ? circle(...p.slice(1).split(" ").map(Number)) : p;
      return "<path" + (fill ? ' class="f"' : "") + ' d="' + d + '"/>';
    }).join("");
  }
  /* tone: "" — нейтральный, bad, warn, ok */
  function glyph(name, tone) { return '<svg class="gl ' + (tone || "") + '" viewBox="0 0 64 64" aria-hidden="true">' + inner(name) + "</svg>"; }

  /* ---------- комикс модуля ---------- */
  const TONES = { "-": "bad", "~": "warn", "+": "ok" };
  // «hacker- Украл ключи» → { g: "hacker", t: "bad", c: "Украл ключи" }
  function frame(s) {
    const i = s.indexOf(" "); let g = s.slice(0, i); const t = TONES[g.slice(-1)];
    if (t && g.length > 1) g = g.slice(0, -1);
    return { g, t: t || "", c: s.slice(i + 1) };
  }
  const comics = {};
  function comicOf(id) {
    if (comics[id]) return comics[id];
    const raw = (CONTENT.comics || {})[id]; if (!raw) return null;
    const same = raw[0][0] === "="; // «=» — кадры не образуют последовательность
    return (comics[id] = { hook: raw[0].slice(same ? 1 : 0), ordered: !same, frames: raw.slice(1).map(frame) });
  }
  function comic(id) {
    const c = comicOf(id); if (!c) return "";
    return '<figure class="comic"><ol class="' + (c.ordered ? "seq" : "") + '">' + c.frames.map((f) => '<li class="' + f.t + '"><div class="pic">' + glyph(f.g, f.t) + "</div><span>" + esc(f.c) + "</span></li>").join("") +
      '</ol><figcaption><b>Опорная фраза</b>' + esc(c.hook) + "</figcaption></figure>";
  }

  /* ---------- рисунок к заголовку раздела: по словам, иначе — из комикса модуля ---------- */
  const WORDS = [
    [/значит для компла|компла.*делат|что делать/, "shield"], [/границы|пределы|чего.*не /, "flag"], [/провер(ьте|ка) себя|практикум|пример|разбор|упражн/, "pen"],
    [/кейс|дело |дела |суд|enforcement|штраф|наказан|ответственн/, "gavel"], [/хронолог|истори|что менял|что изменил|этапы/, "calendar"], [/срок|когда|время|(^|[^а-яё])час(а|ов|ы)?(?![а-яё])/, "clock"],
    [/travel rule/, "plane"], [/санкц|sdn|ofac|50%/, "stop"], [/террор|(^|[^а-яё])фт(?![а-яё])|экстрем/, "alert"], [/миксер|coinjoin|анонимн|приватн/, "mixer"], [/мост|chain.?hop|кросс/, "bridge"],
    [/стейбл|usdt|usdc/, "$₮"], [/bitcoin|utxo|btc/, "$₿"], [/ethereum|evm|eth\b/, "$Ξ"], [/кошел|кастод|хранен|seed/, "wallet"], [/ключ|подпис|парол|mfa/, "key"],
    [/смарт.?контракт|контракт/, "contract"], [/dex|обмен|своп|swap|биржа|биржи/, "exchange"], [/пул|ликвидн/, "pool"], [/(^|[^а-яё])газ(а|ом)?(?![а-яё])|комисс/, "gas"], [/токен|nft|монет/, "$T"],
    [/майнинг|(^|[^а-яё])блок(и|а|ов)?(?![а-яё])|блокчейн|реестр/, "blocks"], [/взлом|атак|эксплойт|вымогат/, "bomb"], [/фишинг|обман|мошенн|скам|scam/, "hook"], [/дипфейк|(^|[^а-яё])ии(?![а-яё])|\bai\b|искусств/, "chip"],
    [/жертв/, "heart"], [/наличн|криптомат|банкомат/, "cash"], [/хавал|msb|корреспонд|банк/, "bank"], [/торгов|tbml|товар|груз/, "ship"], [/недвиж/, "house"], [/казино|игр/, "dice"],
    [/бенефиц|ubo|владел|траст|собствен/, "org"], [/kyc|cdd|edd|идентиф|верифик|клиент/, "idcard"], [/pep\b/, "person"], [/алерт|сигнал|признак|флаг|индикатор/, "bell"], [/мониторинг|наблюд/, "eye"],
    [/sar\b|str\b|сообщен|отчёт|отчет/, "mail"], [/расслед|трассир|кластер|атрибуц|эвристик|анализ|поиск/, "search"], [/граф|связ|сеть|сети|схем/, "network"], [/запрос|полици|правоохран|следств/, "police"],
    [/замороз|изъят|конфиск|ареств?/, "snow"], [/обучен|экзамен|навык|професс/, "cap"], [/команд|сотрудник|линии|роли|люди|персонал/, "team"], [/поставщик|аутсорс|партн|контрагент/, "hands"],
    [/риск|оценк/, "scales"], [/порог|формул|расчёт|цифр|метрик|статист|kpi|kri/, "chart"], [/цена|курс|доход|прибыл|рынок|рынк/, "up"], [/лиценз|авториз|регистрац|допуск/, "doc"],
    [/закон|правил|режим|регламент|директив|требован|стандарт|r\.\d|mica|bsa|amlr/, "book"], [/регулятор|надзор|орган|fca|finma|mas\b|vara/, "bank"], [/fiu|фиу|финразвед|egmont/, "server"],
    [/стран|международ|юрисдик|глобал|трансгранич/, "globe"], [/данн|gdpr|хранить|запис/, "server"], [/инструмент|программ|систем|процедур|процесс/, "gear"], [/ошибк|нельзя|запрет/, "cross"],
    [/шаг|порядок|как это работа|как работа|цикл|алгоритм/, "stairs"], [/решен|вывод|итог/, "check"], [/вид|тип|групп|состоит|карта/, "org"], [/почему|зачем|что такое|вопрос/, "question"], [/деньги|средств|платеж|платёж/, "cash"],
  ];
  function glyphFor(text, moduleId, i) {
    const t = text.toLowerCase(); const hit = WORDS.find(([re]) => re.test(t)); if (hit) return hit[1];
    const c = comicOf(moduleId); return c ? c.frames[i % c.frames.length].g : "book";
  }

  /* ---------- карта урока: главная мысль в центре, от неё — разделы ---------- */
  function lessonMap(title, heads, moduleId) {
    if (heads.length < 2) return '<div class="mb16">' + comic(moduleId) + "</div>"; // разделов нет — показываем историю модуля
    return '<nav class="lmap" aria-label="Карта урока"><div class="root">' + glyph(glyphFor(title, moduleId, 0)) + "<b>" + esc(title) + "</b></div><ul>" +
      heads.map((h, i) => '<li><button data-action="goto-section" data-idx="' + i + '">' + glyph(glyphFor(h, moduleId, i)) + "<span>" + esc(h) + "</span></button></li>").join("") + "</ul></nav>";
  }

  // Знак модуля: у соседей по группе он разный.
  let signs = null;
  function signOf(id) {
    if (!signs) {
      signs = {};
      Object.values(CONTENT.groups).flat().forEach((g) => { const used = {}; g.modules.forEach((m) => { const c = comicOf(m); if (!c) return; const f = c.frames.find((x) => !used[x.g]) || c.frames[0]; used[f.g] = 1; signs[m] = f.g; }); });
    }
    return signs[id] || (comicOf(id) || { frames: [{ g: "book" }] }).frames[0].g;
  }

  return { signOf, glyph, comic, comicOf, glyphFor, lessonMap, esc, has: (n) => /^[#@$]./.test(n) || !!G[n] };
})();
