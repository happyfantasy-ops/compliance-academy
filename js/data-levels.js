/* Уровни обучения + метаданные юрисдикций */
window.CONTENT = window.CONTENT || { levels: [], jurisdictions: [], modules: [], cases: [] };

CONTENT.levels = [
  { id: "foundation", num: 1, title: "Фундамент", tagline: "С нуля: VASP, блокчейн, AML/CFT, FATF, KYC, санкции", color: "#4ade80", icon: "🌱" },
  { id: "specialist", num: 2, title: "Специалист", tagline: "Практика: CDD/EDD, мониторинг, Travel Rule, скрининг, SAR", color: "#60a5fa", icon: "⚙️" },
  { id: "senior", num: 3, title: "Расследователь · 2LoD", tagline: "Трассировка, типологии, расследования, контроль качества 1LoD", color: "#fb923c", icon: "🕵️" },
  { id: "expert", num: 4, title: "Эксперт · Lead", tagline: "Governance, регуляторная стратегия, метрики, поддержание знаний", color: "#f87171", icon: "👑" }
];

CONTENT.jurisdictions = [
  {
    id: "eu", name: "Европейский союз", flag: "🇪🇺", short: "ЕС",
    regulator: "Надзор за AML — национальные регуляторы + AMLA (Франкфурт); лицензирование CASP — национальные компетентные органы (NCA) по MiCA",
    license: "MiCA (Regulation (EU) 2023/1114): авторизация CASP, полностью с 30.12.2024; правила для ART/EMT (стейблкоинов) — с 30.06.2024. Паспортизация услуг по всему ЕС. Переходный период закончился 01.07.2026: без авторизации работать нельзя.",
    amlLaws: ["AMLR (EU) 2024/1624 — единый свод AML-правил, применение с 10.07.2027", "AMLA Regulation (EU) 2024/1620 — создание AMLA", "Directive (EU) 2024/1640 — национальные системы ПОД/ФТ", "6AMLD (EU) 2018/1673 — уголовно-правовые меры", "TFR recast (EU) 2023/1113 — Travel Rule для криптотрансферов"],
    travelRule: "TFR: без порога de minimis — правила применяются ко ВСЕМ криптотрансферам (с 30.12.2024). Для переводов на self-hosted кошельки > 1000 EUR — проверка владения кошельком (с риск-оговорками).",
    fiu: "Национальные FIU (например, TRACFIN во Франции, FIU-Netherlands, BKA/FIU в Германии); координация через AMLA",
    sar: "STR в национальную FIU по правилам страны; tipping off запрещён",
    sanctions: "Санкции ЕС (консолидированный список CFSP); заморозка активов и запрет предоставления средств; тест владения/контроля (>50% или контроль) по руководствам ЕС",
    keyFacts: [
      "CASP = Crypto-Asset Service Provider по MiCA (10 видов услуг)",
      "AMLR: CDD для разовых операций от 1 000 EUR; запрет анонимных крипто-счетов",
      "Общеевропейский лимит наличных платежей 10 000 EUR (AMLR)",
      "AMLA начнёт прямой надзор за отобранными трансграничными obliged entities с 2028 г.",
      "Переходный период MiCA закончился во всём ЕС 01.07.2026 (в ряде стран раньше)",
      "DORA применяется к CASP с 17.01.2025; EBA Guidelines по санкциям — с 30.12.2025; DAC8 — с 01.01.2026"
    ],
    sources: [
      { name: "MiCA — Regulation (EU) 2023/1114", url: "https://eur-lex.europa.eu/eli/reg/2023/1114/oj" },
      { name: "TFR — Regulation (EU) 2023/1113", url: "https://eur-lex.europa.eu/eli/reg/2023/1113/oj" },
      { name: "AMLR — Regulation (EU) 2024/1624", url: "https://eur-lex.europa.eu/eli/reg/2024/1624/oj" },
      { name: "AMLA", url: "https://www.amla.europa.eu/" },
      { name: "EBA guidelines on ML/TF risk factors", url: "https://www.eba.europa.eu/" }
    ],
    updated: "12.2026"
  },
  {
    id: "us", name: "США", flag: "🇺🇸", short: "США",
    regulator: "FinCEN (BSA/AML), OFAC (санкции), SEC/CFTC (рынки), штаты (например, NYDFS)",
    license: "Федеральной VASP-лицензии нет: регистрация MSB в FinCEN + лицензии штатов (money transmitter licenses, ~49 штатов); NYDFS BitLicense или limited purpose trust charter в Нью-Йорке.",
    amlLaws: ["Bank Secrecy Act (BSA)", "31 CFR 1022.210 — AML-программа для MSB", "31 CFR 1010.410(f) — Travel Rule (порог $3 000)", "USA PATRIOT Act, Bank Secrecy Act amendments", "GENIUS Act (подписан 18.07.2025, в силе с 18.01.2027) — эмитенты стейблкоинов как финансовые учреждения по BSA"],
    travelRule: "Порог $3 000 (FinCEN funds transmittal rule); применяется к конвертируемым виртуальным валютам. Ниже порога — упрощённые требования, но запись данных сохраняется.",
    fiu: "FinCEN (BSA E-Filing)",
    sar: "SAR для MSB: от $2 000 (подозрительные операции); CTR: наличные > $10 000 за день (агрегация); срок подачи SAR для MSB — 30 календарных дней (продление до 60 дней — только для банков); continuing SAR — каждые 90 дней",
    sanctions: "OFAC: SDN List, strict liability (ответственность без вины), 50% rule (суммарное владение), блокировка активов; крипто-адреса в SDN; отчёты о блокировках — в течение 10 рабочих дней; записи OFAC — 10 лет (с 2025 г.)",
    keyFacts: [
      "VASP = MSB (money services business) по FinCEN; регистрация обновляется каждые 2 года",
      "Tornado Cash: санкции OFAC 08.2022 → судебное оспаривание (Van Loon v. Treasury, 2024) → снятие с SDN в 2025; урок о санкциях против смарт-контрактов",
      "Garantex: санкции OFAC (2022), инфраструктура изъята в марте 2025 (США + Europol)",
      "FinCEN proposed rule (2023) о CVC mixing как primary money laundering concern отозван 06.10.2026 вместе с правилом о некастодиальных кошельках",
      "Записи BSA — 5 лет, записи OFAC — 10 лет; tipping off запрещён",
      "2025: SEC прекратила ряд дел против бирж, но уголовные дела продолжаются (Samourai — 5 и 4 года; Шторм — осуждён по одной статье, повторный процесс 04.2027)",
      "FinCEN §311: Huione Group отрезана от финсистемы США (с 17.11.2025)"
    ],
    sources: [
      { name: "FinCEN — MSB / virtual currency", url: "https://www.fincen.gov/" },
      { name: "OFAC — Sanctions List Service", url: "https://ofac.treasury.gov/" },
      { name: "31 CFR Chapter X", url: "https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X" },
      { name: "NYDFS BitLicense (23 NYCRR 200)", url: "https://www.dfs.ny.gov/" }
    ],
    updated: "12.2026"
  },
  {
    id: "uk", name: "Великобритания", flag: "🇬🇧", short: "UK",
    regulator: "FCA (регистрация cryptoasset businesses по MLR 2017), HM Treasury (политика), NCA (FIU), OFSI (санкции)",
    license: "Регистрация в FCA по Money Laundering Regulations 2017 (с 10.01.2020); режим финансового промоушена криптоактивов с 08.10.2023. Новый режим авторизации FCA (FSMA (Cryptoassets) Regulations 2026): окно заявок 30.09.2026–28.02.2027, начало действия 25.10.2027.",
    amlLaws: ["Money Laundering Regulations 2017 (MLR 2017)", "Proceeds of Crime Act 2002 (POCA)", "Terrorism Act 2000", "Sanctions and Anti-Money Laundering Act 2018 (SAMLA)", "Economic Crime and Corporate Transparency Act 2023"],
    travelRule: "Правила FCA с 01.09.2023: криптотрансферы от эквивалента 1 000 EUR — полные данные плательщика/получателя (сверяйте актуальную редакцию правил FCA).",
    fiu: "NCA (National Crime Agency) — UKFIU",
    sar: "SAR в NCA; режим DAML (Defence Against Money Laundering): запрос согласия, 7 рабочих дней notice period + 31 день moratorium; исключения без DAML (ECCTA 2023): выход из отношений с выплатой и смешанная собственность, порог s.339A — £3 000 с 2025 г.; tipping off — уголовная ответственность",
    sanctions: "OFSI Consolidated List; финансовые санкции, заморозка активов; отчётность о подозрениях по designated persons; крипто-бизнес обязан сообщать OFSI",
    keyFacts: [
      "FCA registration ≠ полноценная лицензия: фокус на AML-контролях, не на conduct",
      "Высокий процент отказов FCA в регистрации crypto-бизнесов",
      "DAML: подача SAR не даёт автоматического иммунитета — нужно согласие NCA для совершения операции",
      "POCA: основные offences — concealing, arranging, acquisition/use/possession; максимальный срок 14 лет",
      "Failure to prevent fraud (ECCTA 2023) — корпоративная ответственность крупных организаций"
    ],
    sources: [
      { name: "FCA — Cryptoassets", url: "https://www.fca.org.uk/firms/cryptoassets" },
      { name: "NCA — Submit a SAR", url: "https://www.nationalcrimeagency.gov.uk/" },
      { name: "OFSI", url: "https://www.gov.uk/government/organisations/office-of-financial-sanctions-implementation" },
      { name: "MLR 2017", url: "https://www.legislation.gov.uk/uksi/2017/692/contents" }
    ],
    updated: "12.2026"
  },
  {
    id: "ch", name: "Швейцария", flag: "🇨🇭", short: "CH",
    regulator: "FINMA; для небольших посредников — членство в SRO (self-regulatory organization, например VQF)",
    license: "Финансовый посредник по AMLA: банковская лицензия, fintech-лицензия (депозиты до 100 млн CHF без процентов), DLT trading facility (DLT-закон, с 01.08.2021) либо членство в SRO. Реформа FinIA (консультация 10.2025–02.2026, не принята): лицензии payment instrument institution (вместо fintech, для эмитентов стейблкоинов) и crypto-institution (торговля и хранение криптоактивов под надзором FINMA).",
    amlLaws: ["Anti-Money Laundering Act (AMLA/GwG)", "AMLO-FINMA (постановление FINMA)", "DLT Act (2021) — адаптация законодательства к DLT", "FINMA Guidance 02/2019 «Payments on the blockchain» (+дополнения)", "FINMA Guidance 06/2024 — стейблкоины", "Закон о прозрачности юридических лиц и новая редакция AMLA (с 01.10.2026): федеральный реестр бенефициаров"],
    travelRule: "Без порога (позиция FINMA, Guidance 02/2019): данные сторон для всех крипто-переводов, подтверждение владения внешними кошельками. 1 000 CHF — порог идентификации при обменных операциях (ст. 51a AMLO-FINMA).",
    fiu: "MROS (Money Laundering Reporting Office Switzerland, при fedpol)",
    sar: "Сообщение в MROS по ст. 9 AMLA при обоснованном подозрении; заморозка — при передаче MROS в прокуратуру (с 2023 г. не автоматическая); tipping off запрещён",
    sanctions: "Ордонансы Федерального совета (SECO); во многом синхронизированы с санкциями ЕС; заморозка активов, запрет предоставления средств",
    keyFacts: [
      "Швейцария — одна из первых юрисдикций с чёткими правилами для крипто-посредников (FINMA с 2018–2019)",
      "Анонимные счета запрещены; крипто-кастодиальные сервисы — финансовые посредники",
      "DLT trading facility: торговля DLT-ценными бумагами и криптоактивами для розницы",
      "Crypto Valley (Цуг): кантональные практики приёма крипто-платежей",
      "FINMA enforcement: дела против крипто-банков/брокеров за нарушения AML",
      "С 01.10.2026 — федеральный реестр конечных бенефициаров юрлиц",
      "CARF: правовая база с 01.01.2026, применение отложено, первый обмен — не ранее 2027 г.",
      "Стейблкоины: эмитент идентифицирует всех держателей (FINMA Guidance 06/2024)"
    ],
    sources: [
      { name: "FINMA — Blockchain / DLT", url: "https://www.finma.ch/en/" },
      { name: "AMLA (GwG)", url: "https://www.fedlex.admin.ch/eli/cc/1998/1101_1101_1101/en" },
      { name: "MROS", url: "https://www.fedpol.admin.ch/" },
      { name: "SECO — Sanctions", url: "https://www.seco.admin.ch/" }
    ],
    updated: "12.2026"
  },
  {
    id: "sg", name: "Сингапур", flag: "🇸🇬", short: "SG",
    regulator: "MAS (Monetary Authority of Singapore)",
    license: "Payment Services Act 2019 (PS Act): DPT-сервисы — лицензия SPI (в пределах порогов оборота) или MPI; с 30.06.2025 — режим DTSP (FSMA Part 9) для обслуживающих только зарубежных клиентов. Поправки 2024 г. расширили охват: трансферы, кастодиальное хранение, трансграничные DPT-услуги.",
    amlLaws: ["Payment Services Act 2019", "MAS Notice PSN02 — AML/CFT для DPT-сервисов", "Corruption, Drug Trafficking and Other Serious Crimes (Confiscation of Benefits) Act (CDSA)", "Terrorism (Suppression of Financing) Act (TSOFA)"],
    travelRule: "Порог 1 500 SGD для DPT-трансферов (PSN02): полные данные originator/beneficiary; ниже — упрощённый набор.",
    fiu: "STRO (Suspicious Transaction Reporting Office, Commercial Affairs Department)",
    sar: "STR в STRO по CDSA; отчётность о террористической собственности по TSOFA; tipping off запрещён",
    sanctions: "MAS Regulations (UN Act), автономные режимы MAS; заморозка активов designated persons",
    keyFacts: [
      "Один из самых строгих режимов: низкий процент одобрения лицензий DPT",
      "MAS запрещает DPT-провайдерам стимулировать розничную торговлю (кредитование, стейкинг для retail)",
      "Требования к хранению клиентских активов (custody) и раскрытию рисков",
      "Сингапур — хаб для институциональных крипто-бизнесов (project Guardian, MAS)",
      "После краха Three Arrows Capital и др. MAS ужесточил требования к стабильности и AML",
      "DTSP (FSMA Part 9) с 30.06.2025: обслуживание только зарубежных клиентов без лицензии запрещено, лицензии — в исключительных случаях",
      "Законопроект о стейблкоинах (консультация 09–10.2026): лицензия эмитента, метка «MAS-regulated stablecoin»"
    ],
    sources: [
      { name: "MAS — Payment Services Act", url: "https://www.mas.gov.sg/regulation/payments" },
      { name: "MAS Notice PSN02", url: "https://www.mas.gov.sg/regulation/notices/psn02" },
      { name: "STRO", url: "https://www.police.gov.sg/" }
    ],
    updated: "12.2026"
  },
  {
    id: "ae", name: "ОАЭ", flag: "🇦🇪", short: "UAE",
    regulator: "VARA (Дубай), FSRA (ADGM), DFSA (DIFC), CBUAE и SCA (оншор)",
    license: "Мультиюрисдикционная модель: VARA (Dubai Virtual Assets Regulatory Authority, Law No. 4 of 2022) — 7 лицензируемых активностей; ADGM FSRA — режим crypto-бизнеса; оншор — CBUAE/SCA. Стейблкоины: CBUAE Payment Token Services Regulation (2024).",
    amlLaws: ["Federal Decree-Law No. 10 of 2025 (AML/CFT/CPF, с 14.10.2025; заменил 20/2018)", "Исполнительный регламент (ранее Cabinet Decision No. 10/2019 — сверяйте)", "VARA Rulebooks: Company, Compliance & Risk Management, Activity Rulebooks", "Cabinet Decision No. 74/2020 (TFS/санкции)"],
    travelRule: "Порог около 3 500 AED (≈1 000 USD) для полных данных трансфера; детали — в Compliance & Risk Management Rulebook VARA и федеральном регламенте (сверяйте актуальную редакцию).",
    fiu: "UAE FIU; отчётность через систему goAML",
    sar: "STR/SAR через goAML в UAE FIU; сроки — по регламенту; tipping off запрещён",
    sanctions: "Локальный террористический список + резолюции СБ ООН (TFS); заморозка без промедления; de facto учёт OFAC/EU для долларовой инфраструктуры",
    keyFacts: [
      "ОАЭ выведены из серого списка FATF в феврале 2024 г.",
      "VARA — первый в мире специализированный регулятор виртуальных активов (2022)",
      "VARA enforcement: штрафы и предписания нелицензированным/нарушающим VASP (2024–2025)",
      "Дубай и Абу-Даби — разные режимы: VARA vs FSRA (ADGM), не путать",
      "Оншор-стейблкоины: только AED-обеспеченные (CBUAE, 2024)",
      "Закон о ЦБ No. 6 of 2025: платёжные услуги с VA, включая DeFi, — под лицензией CBUAE (переход до 16.09.2026)"
    ],
    sources: [
      { name: "VARA", url: "https://www.vara.ae/" },
      { name: "ADGM FSRA", url: "https://www.adgm.com/" },
      { name: "CBUAE", url: "https://www.centralbank.ae/" },
      { name: "UAE FIU / goAML", url: "https://www.uaefiu.gov.ae/" }
    ],
    updated: "12.2026"
  },
  {
    id: "hk", name: "Гонконг", flag: "🇭🇰", short: "HK",
    regulator: "SFC (VATP), HKMA (стейблкоины, банки)",
    license: "SFC: лицензирование VATP по AMLO с 01.06.2023 (обязательное, переходный период завершён). HKMA: Stablecoins Ordinance (Cap. 656, с 01.08.2025) — лицензирование эмитентов фиат-стейблкоинов; первые лицензии 10.04.2026 (HSBC, Anchorpoint Financial). Законопроект о лицензировании дилеров, консультантов, управляющих и кастодианов VA (Virtual Asset Services Legislation (Amendment) Bill 2026) внесён в LegCo 02.12.2026.",
    amlLaws: ["Anti-Money Laundering and Counter-Terrorist Financing Ordinance (AMLO, Cap. 615)", "SFC Guidelines for VATP", "OSCO (Cap. 455), DTROP (Cap. 405), UNATMO (Cap. 575)"],
    travelRule: "Порог 8 000 HKD для криптотрансферов (правила SFC); полные данные сторон выше порога.",
    fiu: "JFIU (Joint Financial Intelligence Unit)",
    sar: "STR в JFIU; согласие (consent regime) для совершения операций с подозрительными средствами; tipping off запрещён",
    sanctions: "Имплементация резолюций СБ ООН (UNO); автономного широкого режима нет; de facto compliance с OFAC/EU для USD-расчётов",
    keyFacts: [
      "Розничная торговля на лицензированных VATP разрешена с дополнительными safeguards (token admission review)",
      "Стейблкоины: HKMA-режим с 08.2025, резервы и аудит",
      "Круговые письма HKMA/SFC о банковских отношениях с VATP (2023–2024)",
      "Гонконг позиционируется как регулируемый крипто-хаб для Азии",
      "Нелицензированные VATP — уголовное преследование (режим mandatory licensing)",
      "Дорожная карта SFC ASPIRe (02.2025): стейкинг на VATP (04.2025), общая книга заявок с зарубежными аффилиатами (11.2025)",
      "Розничным клиентам — только стейблкоины лицензированных эмитентов"
    ],
    sources: [
      { name: "SFC — Virtual Asset Trading Platforms", url: "https://www.sfc.hk/" },
      { name: "HKMA — Stablecoins", url: "https://www.hkma.gov.hk/" },
      { name: "JFIU", url: "https://www.jfiu.gov.hk/" }
    ],
    updated: "12.2026"
  },
  {
    id: "ru", name: "Россия", flag: "🇷🇺", short: "RU",
    regulator: "Банк России (ЦФА, ЭПР), Росфинмониторинг (ПОД/ФТ), ФНС (майнинг)",
    license: "Операторы ЦФА — в реестре Банка России (259-ФЗ). 282-ФЗ «О цифровых валютах и цифровых правах» (04.08.2026, в силе с 01.09.2026): организации обмена и цифровые депозитарии — в реестрах Банка России; брокеры, управляющие, организаторы торговли; переходный период в основном до 01.09.2027. Майнинг — реестр ФНС (с 2024).",
    amlLaws: ["115-ФЗ «О противодействии легализации (отмыванию) доходов…»", "259-ФЗ «О цифровых финансовых активах…» (2021)", "Законы августа 2024 г. о майнинге и ЭПР для трансграничных расчётов", "УК РФ ст. 174, 174.1 (легализация)"],
    travelRule: "С 01.09.2026 — ст. 7.2-1 115-ФЗ (283-ФЗ): цифровые депозитарии и операторы ИС передают данные плательщика и получателя; свыше 60 000 ₽ — полный набор (адрес, дата рождения, ИНН), до 60 000 ₽ — ФИО и адрес-идентификатор. Без сведений — отказ в исполнении.",
    fiu: "Росфинмониторинг (Федеральная служба по финансовому мониторингу)",
    sar: "Сообщения об операциях, подлежащих обязательному контролю (ст. 6 115-ФЗ; базовый порог 1 000 000 ₽ с 07.2022, недвижимость — 5 000 000 ₽; сверяйте редакцию), и о подозрительных операциях; личный кабинет на портале Росфинмониторинга",
    sanctions: "Контрсанкционные указы РФ; параллельно российские площадки под санкциями OFAC/ЕС/UK (Garantex и др.) — ключевой фактор для международного комплаенса",
    keyFacts: [
      "Оплата товаров/услуг криптовалютой внутри РФ запрещена (ст. 14 259-ФЗ)",
      "ЦФА ≠ криптовалюта: ЦФА — цифровые права в информационной системе оператора",
      "Август 2024: легализация майнинга (реестр ФНС, лимиты энергопотребления) и ЭПР для трансграничных крипто-расчётов",
      "Garantex: SDN OFAC (2022), санкции ЕС (2025), изъятие инфраструктуры (март 2025); преемник Grinex и стейблкоин A7A5 — под санкциями ЕС (19-й пакет, 10.2025)",
      "282-ФЗ: розница — тест и годовой лимит, установленный Банком России; цифровой анализ адресов до сделки (ст. 35); хранение данных 10 лет",
      "Росфинмониторинг: инструмент «Прозрачный блокчейн» для трассировки",
      "Российские P2P-площадки — частый элемент типологий обхода санкций"
    ],
    sources: [
      { name: "Росфинмониторинг", url: "https://fedsfm.ru/" },
      { name: "Банк России — ЦФА", url: "https://cbr.ru/" },
      { name: "115-ФЗ", url: "https://www.consultant.ru/document/cons_doc_LAW_32834/" },
      { name: "259-ФЗ", url: "https://www.consultant.ru/document/cons_doc_LAW_358753/" }
    ],
    updated: "12.2026"
  },
  {
    id: "kz", name: "Казахстан", flag: "🇰🇿", short: "KZ",
    regulator: "AFSA (AIFC, Международный финансовый центр «Астана»), Национальный Банк РК (вне МФЦА, с 01.05.2026); АФМ — Агентство по финансовому мониторингу (ПОД/ФТ)",
    license: "Закон РК «О цифровых активах» (06.02.2023, в силе с 01.04.2023): лицензирование крипто-бирж в МФЦА под надзором AFSA. С 01.05.2026 (закон № 259-VIII от 16.01.2026) — рынок вне МФЦА: лицензия Нацбанка для обменников необеспеченных цифровых активов, учётная регистрация торговых платформ. Майнинг — лицензирование/регистрация (закон 2022 г.).",
    amlLaws: ["Закон РК «О противодействии легализации (отмыванию) доходов, полученных преступным путём, и финансированию терроризма»", "Закон № 259-VIII от 16.01.2026: крипто-провайдеры — субъекты финмониторинга с 01.05.2026", "Правила ПОД/ФТ AFSA для digital asset service providers", "Закон «О цифровых активах» (2023)"],
    travelRule: "Правила AFSA для провайдеров цифровых активов включают требования к данным трансферов (имплементация FATF R.16); пороги — сверяйте актуальные AML Rules AFSA.",
    fiu: "Агентство РК по финансовому мониторингу (АФМ), с 2021 г.",
    sar: "Сообщения о подозрительных операциях в АФМ (без порога); пороговый мониторинг по ст. 4 закона о ПОД/ФТ — операции с необеспеченными цифровыми активами и с крипто-провайдерами от 5 000 000 тенге",
    sanctions: "Имплементация резолюций СБ ООН; учёт санкционных рисков РФ-коридоров (ЕАЭС)",
    keyFacts: [
      "МФЦА (AIFC) — английское право, отдельный регулятор AFSA",
      "Binance Kazakhstan получила лицензию AFSA (2023–2024) — пример институционализации",
      "Цифровой тенге (CBDC) — пилот Нацбанка с 2023 г.",
      "Казахстан — крупный хаб майнинга (после запрета в Китае, 2021)",
      "Нелицензированные крипто-обменники — административная/уголовная ответственность",
      "С 01.05.2026 провайдеры цифровых активов вне МФЦА — субъекты финансового мониторинга; два реестра лицензиатов: AFSA и Нацбанк"
    ],
    sources: [
      { name: "AFSA (AIFC)", url: "https://afsa.aifc.kz/" },
      { name: "Национальный Банк РК", url: "https://nationalbank.kz/" },
      { name: "АФМ РК", url: "https://www.gov.kz/memleket/entities/afm" }
    ],
    updated: "12.2026"
  },
  {
    id: "uz", name: "Узбекистан", flag: "🇺🇿", short: "UZ",
    regulator: "НАПП (Национальное агентство перспективных проектов)",
    license: "Лицензирование крипто-бирж и обменников НАПП (с 2019–2020): торговля криптоактивами разрешена только через лицензированные domestic-площадки; иностранные биржи без лицензии — вне закона.",
    amlLaws: ["Закон РУз «О противодействии легализации доходов, полученных от преступной деятельности, финансированию терроризма и финансированию распространения оружия массового уничтожения»", "Указы Президента о регулировании крипто-активов (2018–2022)", "Правила НАПП для крипто-площадок"],
    travelRule: "Требования к идентификации участников крипто-операций установлены правилами НАПП; анонимные операции запрещены. Детали Travel Rule — сверяйте актуальные правила НАПП.",
    fiu: "Департамент по борьбе с экономическими преступлениями при Генеральной прокуратуре РУз",
    sar: "Сообщения о подозрительных операциях в FIU при Генпрокуратуре; обязательный контроль по закону о ПОД/ФТ",
    sanctions: "Имплементация резолюций СБ ООН; контроль трансграничных переводов",
    keyFacts: [
      "Одна из первых стран СНГ, легализовавших крипто-торговлю (2018–2019), но в «закрытом» контуре лицензированных площадок",
      "Анонимность и нелицензированные обменники запрещены; P2P вне площадок — серая/запретная зона",
      "Первая лицензированная биржа — UzNEX (2019), лицензия отозвана в 05.2026; статус лицензиатов — по реестру НАПП",
      "Майнинг: регулирование с 2022 г., лицензирование/регистрация, тарифы на электроэнергию",
      "НАПП совмещает функции регулятора крипто-рынка и контроля операций",
      "С 2026 г. — специальный режим для стейблкоинов: полное фиатное обеспечение, резервы в ЦБ, одобрение НАПП",
      "С 01.10.2026 продажа долей и смена руководителей провайдера — с одобрения лицензирующего органа (поправки № 3380-3)"
    ],
    sources: [
      { name: "НАПП", url: "https://napp.uz/" },
      { name: "Генпрокуратура РУз", url: "https://prokuratura.uz/" },
      { name: "Lex.uz — законодательство", url: "https://lex.uz/" }
    ],
    updated: "12.2026"
  },
  {
    id: "br", name: "Бразилия", flag: "🇧🇷", short: "BR",
    regulator: "Banco Central do Brasil (BCB) — регулятор VASP; COAF (FIU); Receita Federal (налоговая отчётность)",
    license: "Lei 14.478/2022 (Marco Legal das Criptomoedas, в силе с 06.2023) + Decreto 11.563/2023: BCB уполномочен регулировать и авторизовать VASP; Resolução BCB 519–521 (11.2025, в силе с 02.02.2026): режим SPSAV — авторизация, требования к деятельности, ПОД/ФТ, валютный режим для крипто.",
    amlLaws: ["Lei 9.613/1998 (AML-закон)", "Lei 14.478/2022 (крипто-закон)", "Regras BCB для VASP (авторизация, ПОД/ФТ)", "IN RFB 1.888/2019 — отчётность крипто-операций в Receita Federal"],
    travelRule: "Данные сторон трансферов требуются крипто-законом и правилами BCB; порог и формат — сверяйте актуальные Resolução BCB (имплементация FATF R.16).",
    fiu: "COAF (Conselho de Controle de Atividades Financeiras)",
    sar: "Comunicação de operações suspeitas в COAF (Lei 9.613); наличные операции свыше установленных порогов — обязательная отчётность; IN 1.888: крипто-операции > 30 000 BRL/мес — ежемесячная отчётность в Receita Federal",
    sanctions: "Имплементация резолюций СБ ООН; автономные режимы ограничены; учёт OFAC для USD-инфраструктуры",
    keyFacts: [
      "Крипто-закон 2022 г. определил виртуальные активы и VASP, ввёл уголовную ответственность за мошенничество с крипто (ст. 171 УК, aggravated)",
      "BCB — регулятор с 2023 г.; режим SPSAV действует с 02.02.2026",
      "IN RFB 1.888/2019: отчётность даже по операциям на иностранных биржах (порог 30 000 BRL/мес)",
      "Бразилия — крупнейший крипто-рынок Латинской Америки; P2P и Pix-схемы — ключевые типологии",
      "COAF: отчётность о подозрениях без порога суммы"
    ],
    sources: [
      { name: "BCB — Criptoativos", url: "https://www.bcb.gov.br/" },
      { name: "Lei 14.478/2022", url: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2022/lei/l14478.htm" },
      { name: "COAF", url: "https://www.gov.br/coaf/" },
      { name: "Receita Federal — IN 1.888", url: "https://www.gov.br/receitafederal/" }
    ],
    updated: "12.2026"
  }
];
