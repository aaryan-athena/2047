/* ==========================================================================
   Viksit Bharat 2047 — data layer
   Every recorded figure below comes from the project research document
   ("Viksit Bharat Research.pdf") unless marked `assumption: true`.
   ========================================================================== */
window.VB = window.VB || {};

VB.DATA = {
  startYear: 2025,
  endYear: 2047,
  missionDate: "2047-08-15T00:00:00+05:30",

  /* ---- The five measurable targets --------------------------------------- */
  indicators: {
    gdp: {
      key: "gdp",
      name: "GDP",
      unit: "USD trillion",
      short: "$T",
      fmt: (v) => "$" + v.toFixed(v < 10 ? 2 : 1) + "T",
      baseline: { year: 2025, value: 3.9, note: "USD 3.5–4.0T (FY24–25); ~$4T now" },
      target: { value: 30, upper: 40, label: "$30–40 trillion", dir: "up" },
      weight: 0.2,
      theme: "Economy",
      history: [
        { year: 1960, value: 0.03703, label: "$37.03B" },
        { year: 2022, value: 3.5, label: "$3,500B" },
      ],
      story:
        "GDP grew ~94.5× between 1960 and 2022. Reaching $30–40T needs an 8–10× jump in about 22 years — faster than any growth rate India has sustained.",
    },
    pci: {
      key: "pci",
      name: "Per capita income",
      unit: "USD",
      short: "$",
      fmt: (v) => "$" + Math.round(v).toLocaleString("en-US"),
      baseline: { year: 2025, value: 2670, note: "about $2,700 (2024)" },
      target: { value: 15000, upper: 18000, label: "$15,000–18,000", dir: "up" },
      weight: 0.25,
      theme: "Economy",
      history: [
        { year: 1981, value: 274, label: "$274" },
        { year: 1991, value: 306, label: "$306" },
        { year: 2024, value: 2700, label: "≈$2,700" },
      ],
      story:
        "Per capita income rose ~10× in 43 years (1981–2024). The 2047 goal needs a further 6–7× in 22 years.",
    },
    pov: {
      key: "pov",
      name: "Multidimensional poverty",
      unit: "% of population",
      short: "%",
      fmt: (v) => v.toFixed(v < 10 ? 1 : 1) + "%",
      baseline: { year: 2023, value: 11.28, note: "11.28% (2022–23)" },
      target: { value: 5, label: "Below 5%", dir: "down" },
      weight: 0.2,
      theme: "Inclusion",
      history: [
        { year: 2014, value: 29.17, label: "29.17% (2013–14)" },
        { year: 2023, value: 11.28, label: "11.28% (2022–23)" },
      ],
      story:
        "24.82 crore people left multidimensional poverty between 2013–14 and 2022–23. If the 2015–21 pace (10.66%/yr decline) holds, this target is on track.",
    },
    lit: {
      key: "lit",
      name: "Literacy rate",
      unit: "%",
      short: "%",
      fmt: (v) => v.toFixed(1) + "%",
      baseline: { year: 2023, value: 80, note: "73% (2011 Census); PLFS 2022–23 higher — ~80% assumed", assumption: true },
      target: { value: 95, label: "Universal (≥95%)", dir: "up", display: 100 },
      weight: 0.15,
      theme: "Human capital",
      history: [
        { year: 1951, value: 18.33, label: "18.33% (1951)" },
        { year: 2011, value: 73.0, label: "73.00% (2011 Census)" },
      ],
      story:
        "Literacy rose from 18% to 73% in six decades. Closing the last 20–27 points is the hardest stretch, because it depends on reaching adults outside the school system.",
    },
    le: {
      key: "le",
      name: "Life expectancy",
      unit: "years",
      short: "yrs",
      fmt: (v) => v.toFixed(1) + " yrs",
      baseline: { year: 2023, value: 72.0, note: "72.0 years (2023)" },
      target: { value: 80, label: "Above 80 years", dir: "up" },
      weight: 0.2,
      theme: "Health",
      history: [
        { year: 1950, value: 41, label: "41 yrs (1950)" },
        { year: 1990, value: 59.6, label: "59.6 yrs (1990)" },
        { year: 2019, value: 70.8, label: "70.8 yrs (2019)" },
        { year: 2021, value: 67.3, label: "67.3 yrs (2021, Covid)" },
        { year: 2023, value: 72.0, label: "72.0 yrs (2023)" },
      ],
      story:
        "Life expectancy rose by 31 years since 1950, but gains slow as it climbs. Adding another 8+ years takes faster improvement than the 1990–2019 pace.",
    },
  },

  /* ---- Historical growth (decade averages, real GDP) ---------------------- */
  decadeGrowth: [
    { label: "1980s", value: 5.7 },
    { label: "1990s", value: 5.8 },
    { label: "2000s", value: 6.3 },
    { label: "2010s", value: 6.6 },
    { label: "2022–26", value: 7.7, note: "excl. Covid years" },
  ],

  /* ---- Institutional projections ----------------------------------------- */
  projections: [
    { source: "NITI Aayog", low: 30, high: 30, label: "~$30T" },
    { source: "PHDCCI", low: 34.7, high: 34.7, label: "$34.7T" },
    { source: "Bain & Company", low: 23, high: 35, label: "$23–35T" },
  ],
  requiredGrowth: [
    { source: "NITI Aayog", label: "7–10% for 2–3 decades" },
    { source: "Economic Survey 2024–25", label: "~8% for 10–20 years" },
    { source: "World Bank", label: "7.8% average for 22 years" },
    { source: "Arvind Panagariya (16th FC)", label: "7.3% per capita income growth (USD)" },
  ],

  /* ---- Model assumptions (shown on the Methodology page) ----------------- */
  assumptions: {
    population2025: 1.46, // billion, UN WPP-style estimate
    popGrowthStart: 0.0085,
    popGrowthEnd: 0.002,
    leCeiling: 90, // asymptotic life-expectancy ceiling used for gap-closing
    sims: 1500,
  },

  /* ---- Policy levers (from the doc's "Recommendations / Way Forward") ---- */
  levers: [
    { key: "mfg", name: "Manufacturing & exports", hint: "Make in India, global manufacturing hub, export competitiveness", icon: "factory" },
    { key: "infra", name: "Infrastructure & capex", hint: "PM Gati Shakti, highways, ports, PPPs, DPI", icon: "road" },
    { key: "hc", name: "Education & skilling", hint: "NEP 2020, Skill India, adult literacy", icon: "book" },
    { key: "health", name: "Healthcare access", hint: "Ayushman Bharat, universal affordable care", icon: "heart" },
    { key: "innov", name: "Innovation & R&D", hint: "Technology adoption, Digital India, sunrise sectors", icon: "spark" },
    { key: "gov", name: "Governance & ease of business", hint: "DBT, GeM, less red tape, rule of law", icon: "scale" },
    { key: "incl", name: "Inclusion & equity", hint: "Garib, Mahilayen, Annadata; rural–urban divide", icon: "people" },
    { key: "green", name: "Green transition", hint: "Renewables, net-zero path, climate resilience", icon: "leaf" },
  ],

  /* ---- Scenario presets --------------------------------------------------- */
  presets: {
    trajectory: {
      name: "Current trajectory",
      desc: "Today's policy effort continues; growth near its 2010s–2020s average.",
      baseGrowth: 7.3, levers: { mfg: 50, infra: 55, hc: 50, health: 50, innov: 50, gov: 50, incl: 50, green: 50 },
      risk: { shock: 5, vol: 1.0, drag: 2, usd: 2.0 },
    },
    viksit: {
      name: "Viksit path",
      desc: "The doc's full reform agenda: manufacturing push, human capital, governance.",
      baseGrowth: 7.3, levers: { mfg: 75, infra: 75, hc: 80, health: 80, innov: 70, gov: 75, incl: 70, green: 65 },
      risk: { shock: 5, vol: 0.9, drag: 2, usd: 2.0 },
    },
    trap: {
      name: "Middle-income trap",
      desc: "Reform fatigue, slower investment and an early growth slowdown.",
      baseGrowth: 6.5, levers: { mfg: 35, infra: 40, hc: 40, health: 40, innov: 35, gov: 35, incl: 40, green: 40 },
      risk: { shock: 7, vol: 1.3, drag: 6, usd: 1.5 },
    },
    green: {
      name: "Green & inclusive",
      desc: "Focuses on equity, health and climate resilience; moderate industrial push.",
      baseGrowth: 7.0, levers: { mfg: 55, infra: 60, hc: 75, health: 85, innov: 60, gov: 65, incl: 90, green: 90 },
      risk: { shock: 4, vol: 0.9, drag: 3, usd: 2.0 },
    },
  },

  /* ---- Stress tests (the doc's "Challenges and Obstacles") --------------- */
  stressTests: [
    { key: "trap", name: "Middle-income trap", group: "Economic", desc: "Growth slows 0.08 pp more each year as income rises.", apply: (p) => { p.risk.drag += 8; } },
    { key: "recession", name: "Repeated global shocks", group: "Economic", desc: "Crisis years twice as likely (pandemics, financial crises).", apply: (p) => { p.risk.shock *= 2; } },
    { key: "inflation", name: "Inflation & rupee weakness", group: "Economic", desc: "USD-terms growth premium falls by 1.5 pp.", apply: (p) => { p.risk.usd -= 1.5; } },
    { key: "jobless", name: "Weak job creation & skilling", group: "Social", desc: "Education & skilling lever drops 30 points.", apply: (p) => { p.levers.hc = Math.max(0, p.levers.hc - 30); } },
    { key: "inequality", name: "Widening inequality", group: "Social", desc: "Inclusion lever drops 30 points; growth benefits concentrate.", apply: (p) => { p.levers.incl = Math.max(0, p.levers.incl - 30); } },
    { key: "climate", name: "Climate stress", group: "Environmental", desc: "Crisis probability +3 pp and the green lever drops 25 points.", apply: (p) => { p.risk.shock += 3; p.levers.green = Math.max(0, p.levers.green - 25); } },
    { key: "governance", name: "Policy uncertainty", group: "Governance", desc: "Governance lever drops 30 points; volatility +0.5 pp.", apply: (p) => { p.levers.gov = Math.max(0, p.levers.gov - 30); p.risk.vol += 0.5; } },
  ],

  /* ---- Pillars ------------------------------------------------------------ */
  pillars: [
    { key: "yuva", name: "Yuva", en: "Youth", drivers: { hc: 0.4, innov: 0.3, mfg: 0.3 }, indicator: "lit", desc: "Skills, jobs and innovation for the world's largest young workforce." },
    { key: "garib", name: "Garib", en: "Poor", drivers: { incl: 0.5, gov: 0.3, health: 0.2 }, indicator: "pov", desc: "Zero poverty through inclusive growth, DBT and financial empowerment." },
    { key: "mahila", name: "Mahilayen", en: "Women", drivers: { incl: 0.4, health: 0.3, hc: 0.3 }, indicator: "le", desc: "Health, education and economic participation for women." },
    { key: "anna", name: "Annadata", en: "Farmers", drivers: { incl: 0.35, infra: 0.35, green: 0.3 }, indicator: "pci", desc: "Rural incomes, market access and climate-resilient agriculture." },
  ],
  themes: [
    { name: "Empowered Indians", drivers: ["hc", "health", "incl"] },
    { name: "Thriving & Sustainable Economy", drivers: ["mfg", "infra", "green"] },
    { name: "Innovation, Science & Technology", drivers: ["innov", "hc"] },
    { name: "Good Governance & Security", drivers: ["gov"] },
    { name: "India in the World", drivers: ["mfg", "innov", "gov"] },
  ],
  sixPillars: [
    "Global manufacturing hub",
    "Reviving Indian knowledge systems",
    "Global presence of Indian products",
    "Powering green energy",
    "Expanding tourism",
    "Inclusive global development",
  ],

  /* ---- Expert perspectives ------------------------------------------------ */
  experts: [
    { who: "NITI Aayog", stance: "Confident", text: "Confident, but stresses the need for high growth plus structural reforms." },
    { who: "World Bank", stance: "Conditional", text: "High-income status is possible with 7.8% average growth and faster reforms." },
    { who: "IMF", stance: "Conditional", text: "Acknowledges strong performance; urges structural reform." },
    { who: "Deloitte India", stance: "Confident", text: "Achievable with a focus on manufacturing and services, plus inflation control." },
    { who: "Arvind Panagariya", stance: "Confident", text: "A “realisable ambition” with consistent per capita income growth." },
    { who: "Other experts", stance: "Cautious", text: "The focus should include quality of life, not just GDP growth." },
  ],

  sources: [
    "bis.org/review/r260302d.pdf",
    "tradingeconomics.com/india",
    "static.pib.gov.in",
    "website.rbi.org.in",
    "dataforindia.com/literacy-in-india",
    "fred.stlouisfed.org/series/SPDYNLE00ININD",
    "dataforindia.com/life-expectancy",
    "outlookmoney.com",
    "ianslive.in",
    "business-standard.com",
  ],
};
