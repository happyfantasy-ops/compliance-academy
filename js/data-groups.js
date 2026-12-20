/* Тематические группы модулей внутри уровней.
   Порядок групп и модулей в них задаёт порядок прохождения.
   Новый модуль нужно добавить в подходящую группу; не попавший ни в одну группу
   основной модуль покажется в группе «Другое» в конце уровня.
   Модули юрисдикций (jur) в группы не входят — у них свой трек. */
CONTENT.groups = {
  foundation: [
    { id: "f-g-aml", icon: "📘", title: "Основы AML/CFT",
      modules: ["f-vasp", "f-aml", "f-kyc", "f-sanctions", "f-3lod", "f-crypto-reg-evolution"] },
    { id: "f-g-btc", icon: "₿", title: "Bitcoin",
      modules: ["f-btc-history", "f-btc-protocol", "f-btc-utxo", "f-btc-wallets", "f-btc-tx"] },
    { id: "f-g-eth", icon: "Ξ", title: "Ethereum и токены",
      modules: ["f-eth-history", "f-eth-accounts", "f-eth-contracts", "f-eth-tokens"] },
    { id: "f-g-services", icon: "🧩", title: "DeFi и криптосервисы",
      modules: ["f-defi-intro", "f-web3-wallets", "f-crypto-yield", "f-dex", "f-bridges", "f-stablecoins", "f-cex", "f-hosted-wallets", "f-merchant"] },
    { id: "f-g-illicit", icon: "⚠️", title: "Незаконная деятельность",
      modules: ["f-tf-crypto", "f-darknet", "f-mixers", "f-ransomware", "f-exploits", "f-pump-dump", "f-scams"] },
    { id: "f-g-analytics", icon: "🔎", title: "Блокчейн-аналитика и расследования",
      modules: ["f-explorers", "f-clustering", "f-analytics-platform", "f-vasp-investigations", "f-le-investigations", "f-legal-requests-seizure"] },
    { id: "f-g-cca", icon: "🏛️", title: "Комплаенс-аналитик VASP",
      modules: ["f-vasp-compliance-intro", "f-aml-pillars", "f-crypto-kyc", "f-sanctions-screening", "f-str-workflow", "f-rba-vasp", "f-kyt-workflow", "f-alert-decisioning", "f-entity-monitoring"] },
    { id: "f-g-infosec", icon: "🛡️", title: "Информационная безопасность",
      modules: ["f-sec-phishing", "f-sec-ai", "f-sec-bec", "f-sec-hygiene", "f-sec-vasp"] }
  ],
  specialist: [
    { id: "s-g-process", icon: "🔧", title: "Процессы комплаенса",
      modules: ["s-edd", "s-monitoring", "s-travelrule", "s-screening", "s-sar"] },
    { id: "s-g-risks", icon: "🎯", title: "Специальные риски",
      modules: ["s-marketabuse", "s-fraud", "s-tf-social", "s-tax", "s-tbml", "s-dnfbp", "s-ubo", "s-channels"] },
    { id: "s-g-intl", icon: "🌐", title: "Международные стандарты",
      modules: ["s-fatf40", "s-fatf-recs", "s-intl-arch"] },
    { id: "s-g-frontier", icon: "🔭", title: "Новые темы и технологии",
      modules: ["s-stablecoin-cbdc", "s-defi-nft-rules", "s-crossborder", "s-compliance-future"] }
  ],
  senior: [
    { id: "i-g-method", icon: "🧭", title: "Методология и инструменты",
      modules: ["i-tracing", "i-techmin", "i-method", "i-lawenforcement"] },
    { id: "i-g-typologies", icon: "🚩", title: "Типологии и признаки",
      modules: ["i-typologies", "i-redflags", "i-tf-invest", "i-sanctions-adv", "i-trafficking"] },
    { id: "i-g-defi", icon: "🔬", title: "DeFi-расследования",
      modules: ["i-defi-anatomy", "i-defi-offramps", "i-defi-mixers", "i-defi-bridges", "i-defi-dex", "i-defi-lending", "i-defi-mev", "i-defi-staking", "i-defi-games", "i-defi-casework"] }
  ],
  expert: [
    { id: "e-g-program", icon: "🏗️", title: "Управление программой",
      modules: ["e-governance", "e-metrics", "e-dataprotection"] },
    { id: "e-g-people", icon: "👥", title: "Люди и поставщики",
      modules: ["e-team", "e-training-audit", "e-kye", "e-vendors"] },
    { id: "e-g-strategy", icon: "♟️", title: "Стратегия и риски бизнеса",
      modules: ["e-regstrategy", "e-products", "e-firm-investigation", "e-knowledge"] },
    { id: "e-g-practice", icon: "🧮", title: "Практикумы руководителя",
      modules: ["e-prac-ewra", "e-prac-monitoring", "e-prac-docs"] }
  ]
};

// Упорядочить модули по группам (стабильно): сначала группы по порядку, затем «Другое», затем юрисдикции.
(function () {
  const rank = {};
  Object.values(CONTENT.groups).forEach((gs) => gs.forEach((g, gi) => g.modules.forEach((id, mi) => { rank[id] = gi * 1000 + mi; })));
  const orig = new Map(CONTENT.modules.map((m, i) => [m, i]));
  const key = (m) => (m.jur ? 2e6 : rank[m.id] !== undefined ? rank[m.id] : 1e6);
  CONTENT.modules.sort((a, b) => key(a) - key(b) || orig.get(a) - orig.get(b));
})();
