/* ==========================================================================
   Viksit Bharat 2047 — application
   ========================================================================== */
(function () {
  const D = VB.DATA, M = VB.Model, C = VB.Charts;
  const KEYS = M.KEYS;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- formatting ---------- */
  const pct = (p) => (p >= 0.995 && p < 1 ? ">99" : p > 0 && p < 0.005 ? "<1" : Math.round(p * 100)) + "%";
  const pp = (d) => { const v = Math.round(d * 100); return (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v) + " pp"; };
  const AXIS = {
    gdp: (v) => "$" + v + "T",
    pci: (v) => "$" + (v >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + "k" : v),
    pov: (v) => v + "%",
    lit: (v) => v + "%",
    le: (v) => v,
  };
  const FROM = { gdp: 1990, pci: 1980, pov: 2010, lit: 1950, le: 1950 };
  const BARS = {
    standard: { name: "Standard", hint: "Success = a readiness score of 90 or more: near-complete progress on all five targets, weighted.", line: 90 },
    strict: { name: "Strict", hint: "Success = every one of the five targets fully met by 2047.", line: 100 },
    lenient: { name: "Lenient", hint: "Success = a readiness score of 80 or more: most of the distance covered.", line: 80 },
  };

  /* ---------- icons ---------- */
  const ICON = {
    factory: '<path d="M3 21V10l6 4V10l6 4V6h6v15H3Z"/><path d="M7 17h2M12 17h2M17 17h1"/>',
    road: '<path d="M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v2"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
    heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
    scale: '<path d="M12 3v18M5 21h14M5 7h14M7 7l-3 7a3 3 0 0 0 6 0L7 7ZM17 7l-3 7a3 3 0 0 0 6 0l-3-7Z"/>',
    people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20a6 6 0 0 1 12 0M14 20a4.5 4.5 0 0 1 7 0"/>',
    leaf: '<path d="M5 19c0-9 6-14 15-14 0 9-5 15-14 15"/><path d="M5 19 13 11"/>',
    check: '<path d="M5 12.5 10 17l9-10"/>',
    alert: '<path d="M12 7v6M12 17h.01"/><circle cx="12" cy="12" r="9"/>',
    x: '<path d="M7 7l10 10M17 7 7 17"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    gap: '<path d="M4 20V10M10 20V4M16 20v-6M22 20H2"/>',
  };
  const svgIcon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n] || ""}</svg>`;

  function status(p) {
    if (p >= 0.7) return { cls: "good", label: "On track", icon: "check" };
    if (p >= 0.3) return { cls: "warn", label: "At risk", icon: "alert" };
    return { cls: "crit", label: "Off track", icon: "x" };
  }
  function scoreStatus(s) {
    if (s >= 70) return { cls: "good", label: "Strong", icon: "check" };
    if (s >= 45) return { cls: "warn", label: "Moderate", icon: "alert" };
    return { cls: "crit", label: "Weak", icon: "x" };
  }
  const badge = (st, sm) => `<span class="status ${st.cls}${sm ? " sm" : ""}">${svgIcon(st.icon)}${st.label}</span>`;

  /* ---------- state ---------- */
  const state = {
    params: null,
    preset: "trajectory",
    route: "overview",
    labInd: "gdp",
    res: null,
    base: null,
    baseKey: "",
    sens: null,
    stress: null,
    heavyKey: "",
  };

  function presetParams(key) {
    const p = M.clone(D.presets[key]);
    delete p.name; delete p.desc;
    p.successBar = state.params ? state.params.successBar : "standard";
    return p;
  }
  function matchPreset() {
    const cur = JSON.stringify({ b: state.params.baseGrowth, l: state.params.levers, r: state.params.risk });
    for (const k in D.presets) {
      const p = D.presets[k];
      if (JSON.stringify({ b: p.baseGrowth, l: p.levers, r: p.risk }) === cur) return k;
    }
    return "custom";
  }

  function loadInitial() {
    try {
      const q = new URLSearchParams(location.search).get("s");
      if (q) {
        const p = JSON.parse(atob(q));
        if (p && p.levers && p.risk) return p;
      }
    } catch (e) { /* ignore bad links */ }
    try {
      const saved = localStorage.getItem("vb-scenario");
      if (saved) { const p = JSON.parse(saved); if (p && p.levers && p.risk) return p; }
    } catch (e) { /* ignore */ }
    return null;
  }

  /* ---------- compute ---------- */
  let computeTimer, heavyTimer;
  function compute(immediate) {
    clearTimeout(computeTimer);
    const go = () => {
      state.res = M.run(state.params);
      const bk = state.params.successBar;
      if (state.baseKey !== bk) {
        const bp = presetParams("trajectory"); bp.successBar = bk;
        state.base = M.run(bp); state.baseKey = bk;
      }
      state.preset = matchPreset();
      try { localStorage.setItem("vb-scenario", JSON.stringify(state.params)); } catch (e) { /* ignore */ }
      renderRoute();
      scheduleHeavy();
    };
    if (immediate) go(); else computeTimer = setTimeout(go, 40);
  }
  function scheduleHeavy() {
    clearTimeout(heavyTimer);
    const key = JSON.stringify(state.params);
    if (key === state.heavyKey) return;
    if (state.route !== "lab" && state.route !== "risks") return;
    heavyTimer = setTimeout(() => {
      state.sens = M.sensitivity(state.params, 20);
      state.stress = M.stress(state.params);
      state.heavyKey = key;
      if (state.route === "lab") renderTornado();
      if (state.route === "risks") renderRisks();
    }, 280);
  }

  /* ---------- routing ---------- */
  function setRoute() {
    const r = (location.hash || "#overview").slice(1).split("/")[0];
    const valid = ["overview", "lab", "indicators", "pillars", "risks", "method"];
    state.route = valid.includes(r) ? r : "overview";
    $$(".view").forEach((v) => (v.hidden = v.dataset.view !== state.route));
    $$(".tabs a").forEach((a) => a.classList.toggle("active", a.dataset.route === state.route));
    window.scrollTo(0, 0);
    renderRoute();
    scheduleHeavy();
    const sub = (location.hash || "").split("/")[1];
    if (sub) setTimeout(() => { const t = document.getElementById("ind-" + sub); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
  }

  function renderRoute() {
    if (!state.res) return;
    renderChrome();
    ({ overview: renderOverview, lab: renderLab, indicators: renderIndicators, pillars: renderPillars, risks: renderRisks, method: renderMethod })[state.route]();
  }

  /* ---------- shared chrome ---------- */
  function renderChrome() {
    const name = state.preset === "custom" ? "Custom scenario" : D.presets[state.preset].name;
    $("#scenarioPill").textContent = name;
    $$("[data-preset]").forEach((b) => {
      const on = b.dataset.preset === state.preset;
      b.setAttribute(b.classList.contains("preset-chip") ? "aria-checked" : "aria-pressed", on);
    });
  }

  /* ================================================================
     OVERVIEW
     ================================================================ */
  function renderOverview() {
    const r = state.res;
    const st = status(r.success);
    C.gauge($("#heroGauge"), r.success, { cls: st.cls, size: 280 });
    $("#heroProb").innerHTML = pct(r.success).replace("%", "<small>%</small>");
    $("#heroStatus").outerHTML = `<div class="status ${st.cls}" id="heroStatus">${svgIcon(st.icon)}${st.cls === "good" ? "Likely" : st.cls === "warn" ? "Within reach" : "Unlikely"}</div>`;
    $("#heroScore").textContent = Math.round(r.composite.p50);
    $("#heroAll").textContent = pct(r.allMet);
    $("#heroGrowth").textContent = r.growth.p50.toFixed(1) + "%";
    $("#barChip").textContent = BARS[state.params.successBar].name + " test";
    $("#heroVerdict").textContent = verdict(r);

    // KPI cards
    $("#kpiGrid").innerHTML = KEYS.map((k) => {
      const ind = D.indicators[k], p = r.prob[k], s = status(p);
      return `<a class="card kpi" href="#indicators/${k}" aria-label="${ind.name} details">
        <div class="kpi-top"><div><div class="kpi-name">${ind.name}</div><div class="kpi-theme">${ind.theme}</div></div>${badge(s, true)}</div>
        <div><div class="kpi-val">${ind.fmt(r.final[k].p50)}</div><div class="kpi-sub">2047 median · target <b>${ind.target.label}</b></div></div>
        <div class="chart" id="spark-${k}"></div>
        <div class="kpi-sub">Today <b>${ind.fmt(ind.baseline.value)}</b></div>
        <div class="prob-mini"><span>Chance</span><div class="meter ${s.cls}"><i style="width:${p * 100}%"></i></div><b>${pct(p)}</b></div>
      </a>`;
    }).join("");
    KEYS.forEach((k) => {
      const ind = D.indicators[k];
      C.fan($("#spark-" + k), { bands: r.bands[k], history: ind.history, target: ind.target, compact: true, height: 96, from: 2010, valueFmt: ind.fmt, axisFmt: AXIS[k], aria: ind.name + " projection" });
    });

    // growth chart
    const g = growthNeeds(r);
    C.columns($("#growthChart"), D.decadeGrowth.map((d) => ({ ...d, cls: "col-hist" })).concat([{ label: "Scenario", value: r.growth.p50, cls: "col-model", note: "Median average real growth, 2026–2047" }]), {
      unit: "%", max: g.real40 + 0.5, tipLabel: "Avg. real growth", height: 250,
      refs: [{ value: g.real30, label: `Needed for $30T: ${g.real30.toFixed(1)}%` }, { value: g.real40, label: `$40T: ${g.real40.toFixed(1)}%`, cls: "alt" }],
    });
    $("#growthFoot").textContent = `Hitting $30T from ~$3.9T by 2047 takes ${(g.nom30 * 100).toFixed(1)}% a year in dollar terms. Under this scenario's ${state.params.risk.usd.toFixed(1)} pp dollar premium, that means ${g.real30.toFixed(1)}% real growth every year, above any decade India has sustained.`;

    // range chart
    const f = r.final.gdp;
    const rows = D.projections.map((p) => ({ label: p.source, low: p.low, high: p.high, text: p.label })).concat([{ label: "This model", low: f.p10, high: f.p90, mid: f.p50, model: true, text: `$${f.p50.toFixed(1)}T median ($${f.p10.toFixed(1)}–${f.p90.toFixed(1)}T)` }]);
    C.ranges($("#rangeChart"), rows, { min: 0, max: Math.max(45, Math.ceil(f.p90 / 5) * 5 + 5), fmt: (v) => "$" + v + "T", target: { value: 30, upper: 40 } });

    // insights
    const sorted = KEYS.slice().sort((a, b) => r.prob[a] - r.prob[b]);
    const weak = D.indicators[sorted[0]], strong = D.indicators[sorted[sorted.length - 1]];
    const gap = g.real30 - r.growth.p50;
    $("#insights").innerHTML = [
      { ic: "gap", h: `Biggest gap: ${low(weak.name)}`, p: `Only ${pct(r.prob[sorted[0]])} of futures reach ${weak.target.label}. Median 2047 outcome: ${weak.fmt(r.final[sorted[0]].p50)}.` },
      { ic: "trend", h: gap > 0 ? `Growth is ${gap.toFixed(1)} pp short` : "Growth clears the bar", p: gap > 0 ? `This scenario averages ${r.growth.p50.toFixed(1)}% real growth; the $30T goal needs ~${g.real30.toFixed(1)}%. Per capita income is the more reachable economic goal (${pct(r.prob.pci)}).` : `At ${r.growth.p50.toFixed(1)}% median real growth, the $30T GDP target is within the likely range.` },
      { ic: "target", h: `Most secure: ${low(strong.name)}`, p: `${pct(r.prob[sorted[sorted.length - 1]])} chance of reaching ${strong.target.label}. ${sorted[sorted.length - 1] === "pov" ? "The 2015–21 pace of poverty decline is enough if it holds." : ""}` },
    ].map((i) => `<div class="card insight"><span class="ic">${svgIcon(i.ic)}</span><div><h4>${i.h}</h4><p>${i.p}</p></div></div>`).join("");
  }

  function growthNeeds(r) {
    const n = D.endYear - 2025, usd = state.params.risk.usd;
    const nom30 = M.cagr(3.9, 30, n), nom40 = M.cagr(3.9, 40, n);
    return { nom30, nom40, real30: nom30 * 100 - usd, real40: nom40 * 100 - usd };
  }

  function verdict(r) {
    const lag = KEYS.filter((k) => r.prob[k] < 0.3).map((k) => low(D.indicators[k].name));
    const list = lag.length ? lag.slice(0, -1).join(", ") + (lag.length > 1 ? " and " : "") + lag[lag.length - 1] : "";
    if (r.success >= 0.7) return `Developed-nation status looks likely on this path.${lag.length ? " Watch " + list + "." : " All five targets are in reach."}`;
    if (r.success >= 0.4) return `Within reach, but not yet secure.${lag.length ? " " + cap(list) + " " + (lag.length > 1 ? "are" : "is") + " holding the score back." : ""}`;
    if (r.success >= 0.15) return `An uphill climb.${lag.length ? " " + cap(list) + " " + (lag.length > 1 ? "lag" : "lags") + " the targets." : ""} Try the Viksit path preset to see what changes it.`;
    return `Unlikely on this path.${lag.length ? " " + cap(list) + " fall well short." : ""} The levers in the Scenario Lab show what would change the outcome.`;
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const low = (s) => (s === "GDP" ? s : s.toLowerCase());

  /* ================================================================
     SCENARIO LAB
     ================================================================ */
  function buildControls() {
    // presets
    const presetHTML = (cls, attr) => Object.entries(D.presets).map(([k, p]) =>
      cls === "preset-chip"
        ? `<button class="preset-chip" role="radio" data-preset="${k}" ${attr}="false">${p.name}</button>`
        : `<button class="preset-btn" data-preset="${k}" ${attr}="false" title="${p.desc}">${p.name}<small>${p.desc.split(";")[0].split(".")[0]}</small></button>`).join("");
    $("#heroPresets").innerHTML = presetHTML("preset-chip", "aria-checked");
    $("#labPresets").innerHTML = presetHTML("preset-btn", "aria-pressed");
    $$("[data-preset]").forEach((b) => b.addEventListener("click", () => applyPreset(b.dataset.preset)));

    $("#growthCtrl").innerHTML = slider({ id: "baseGrowth", name: "Underlying real growth", min: 5, max: 9, step: 0.1, fmt: (v) => v.toFixed(1) + "%", hint: "Trend growth before levers, slowdown and shocks" }) +
      `<div class="derived"><span>Expected after levers</span><b id="derivedGrowth">–</b></div>`;
    $("#leverCtrls").innerHTML = D.levers.map((l) => slider({ id: "lv-" + l.key, name: l.name, icon: l.icon, min: 0, max: 100, step: 5, fmt: (v) => v, hint: l.hint })).join("");
    $("#riskCtrls").innerHTML = [
      slider({ id: "rk-shock", name: "Crisis probability per year", min: 0, max: 15, step: 1, fmt: (v) => v + "%", hint: "Covid-style or financial shock: −4.5 pp growth that year" }),
      slider({ id: "rk-vol", name: "Growth volatility", min: 0.3, max: 2.5, step: 0.1, fmt: (v) => "±" + v.toFixed(1) + " pp", hint: "Year-to-year swings in growth" }),
      slider({ id: "rk-drag", name: "Convergence slowdown", min: 0, max: 12, step: 1, fmt: (v) => (v / 100).toFixed(2) + " pp/yr", hint: "Growth fades as income rises (middle-income trap)" }),
      slider({ id: "rk-usd", name: "Dollar-terms premium", min: -1, max: 4, step: 0.1, fmt: (v) => (v >= 0 ? "+" : "") + v.toFixed(1) + " pp", hint: "Inflation minus rupee depreciation, adds to USD growth" }),
    ].join("");
    $("#barSeg").innerHTML = Object.entries(BARS).map(([k, b]) => `<button data-bar="${k}" aria-pressed="false">${b.name}</button>`).join("");
    $$("#barSeg button").forEach((b) => b.addEventListener("click", () => { state.params.successBar = b.dataset.bar; syncControls(); compute(true); }));
    $("#labIndTabs").innerHTML = KEYS.map((k) => `<button role="tab" data-ind="${k}" aria-selected="false">${({ gdp: "GDP", pci: "Per capita", pov: "Poverty", lit: "Literacy", le: "Life expectancy" })[k]}</button>`).join("");
    $$("#labIndTabs button").forEach((b) => b.addEventListener("click", () => { state.labInd = b.dataset.ind; renderLab(); }));

    $$(".controls input[type=range]").forEach((inp) => inp.addEventListener("input", () => {
      const v = parseFloat(inp.value), id = inp.id;
      if (id === "baseGrowth") state.params.baseGrowth = v;
      else if (id.startsWith("lv-")) state.params.levers[id.slice(3)] = v;
      else if (id.startsWith("rk-")) state.params.risk[id.slice(3)] = v;
      paintSlider(inp);
      compute();
    }));
    $("#resetBtn").addEventListener("click", () => applyPreset("trajectory"));
    $("#shareBtn").addEventListener("click", share);
  }

  const FMTS = {};
  function slider(o) {
    FMTS[o.id] = o.fmt;
    return `<div class="slider">
      <div class="slider-top"><label class="slider-name" for="${o.id}">${o.icon ? svgIcon(o.icon) : ""}${o.name}</label><span class="slider-val" id="${o.id}-v"></span></div>
      <input type="range" id="${o.id}" min="${o.min}" max="${o.max}" step="${o.step}" />
      <div class="slider-hint">${o.hint}</div></div>`;
  }
  const fmtFor = (inp) => FMTS[inp.id] || String;
  function paintSlider(inp) {
    const min = +inp.min, max = +inp.max, v = +inp.value;
    inp.style.setProperty("--p", ((v - min) / (max - min)) * 100 + "%");
    const out = document.getElementById(inp.id + "-v");
    if (out) out.textContent = fmtFor(inp)(v);
    if (inp.id === "baseGrowth" || inp.id.startsWith("lv-")) {
      const d = M.drivers(state.params);
      $("#derivedGrowth").textContent = (d.growthMean * 100).toFixed(2) + "% / yr";
    }
  }
  function syncControls() {
    const p = state.params;
    const set = (id, v) => { const el = document.getElementById(id); if (el) { el.value = v; paintSlider(el); } };
    set("baseGrowth", p.baseGrowth);
    D.levers.forEach((l) => set("lv-" + l.key, p.levers[l.key]));
    ["shock", "vol", "drag", "usd"].forEach((k) => set("rk-" + k, p.risk[k]));
    $$("#barSeg button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.bar === p.successBar));
    $("#barHint").textContent = BARS[p.successBar].hint;
  }
  function applyPreset(k) {
    state.params = presetParams(k);
    syncControls();
    compute(true);
    toast(`Scenario: ${D.presets[k].name}`);
  }
  function share() {
    const url = location.origin + location.pathname + "?s=" + btoa(JSON.stringify(state.params)) + "#" + state.route;
    const done = () => toast("Share link copied");
    if (navigator.clipboard && location.protocol !== "file:") navigator.clipboard.writeText(url).then(done, () => prompt("Copy this link", url));
    else { history.replaceState(null, "", url); prompt("Copy this link", url); }
  }

  function renderLab() {
    const r = state.res, b = state.base;
    const dS = r.success - b.success, dC = r.composite.p50 - b.composite.p50;
    const dcls = (d) => (Math.abs(d) < 0.005 ? "delta-flat" : d > 0 ? "delta-up" : "delta-down");
    const isBase = state.preset === "trajectory";
    $("#labStats").innerHTML = `
      <div class="stat hero-stat"><div class="label">Chance of success</div><div class="stat-val">${pct(r.success)}${isBase ? "" : `<small class="${dcls(dS)}">${pp(dS)}</small>`}</div><div class="stat-sub">${BARS[state.params.successBar].name} test${isBase ? "" : " · vs current trajectory"}</div></div>
      <div class="stat"><div class="label">Readiness score</div><div class="stat-val">${Math.round(r.composite.p50)}${isBase ? "" : `<small class="${dcls(dC / 100)}">${dC >= 0 ? "+" : "−"}${Math.abs(Math.round(dC))}</small>`}</div><div class="stat-sub">Median · range ${Math.round(r.composite.p10)}–${Math.round(r.composite.p90)}</div></div>
      <div class="stat"><div class="label">All 5 targets met</div><div class="stat-val">${pct(r.allMet)}</div><div class="stat-sub">Every indicator clears its bar</div></div>
      <div class="stat"><div class="label">Crosses high-income line</div><div class="stat-val">${pct(r.highIncome)}</div><div class="stat-sub">World Bank line indexed to ~$${Math.round(r.hiThreshold / 100) / 10}k</div></div>`;

    $$("#labIndTabs button").forEach((x) => x.setAttribute("aria-selected", x.dataset.ind === state.labInd));
    const k = state.labInd, ind = D.indicators[k];
    C.fan($("#labFan"), { bands: r.bands[k], history: ind.history, target: ind.target, compare: isBase ? null : b.bands[k], height: 340, from: 2010, valueFmt: ind.fmt, axisFmt: AXIS[k], aria: ind.name + " projection to 2047" });

    $("#labProbs").innerHTML = KEYS.map((key) => {
      const i = D.indicators[key], p = r.prob[key], s = status(p);
      return `<div class="prob-row"><div class="pr-name">${i.name}<small>Median ${i.fmt(r.final[key].p50)} · target ${i.target.label}</small></div>
        <div class="pr-right">${badge(s, true)}<span class="pr-pct">${pct(p)}</span></div>
        <div class="meter ${s.cls}"><i style="width:${p * 100}%"></i></div></div>`;
    }).join("");

    const line = BARS[state.params.successBar].line;
    C.histogram($("#labHist"), r.composite.hist, { bar: line, height: 200 });
    const above = r.composite.hist.filter((h) => h.lo >= line).reduce((a, h) => a + h.share, 0);
    $("#labHistFoot").textContent = state.params.successBar === "strict"
      ? `Strict test: only runs where every target is fully met count (${pct(r.allMet)}).`
      : `${pct(above)} of simulated futures score ${line} or more.`;

    if (state.sens && state.heavyKey === JSON.stringify(state.params)) renderTornado();
    else $("#tornado").innerHTML = '<div class="skeleton"></div>';
  }

  function renderTornado() {
    const s = state.sens; if (!s) return;
    const max = Math.max(0.01, ...s.map((x) => Math.max(Math.abs(x.up), Math.abs(x.down))));
    $("#tornado").innerHTML = `<div class="tor-head"><span>Lever</span><span>−20 points</span><span>+20 points</span><span></span></div>` +
      s.map((x) => `<div class="tor-row" title="${x.name}: ${pp(x.down)} if lowered, ${pp(x.up)} if raised">
        <div class="tor-name">${x.name}</div>
        <div class="tor-neg"><i style="width:calc(${(Math.abs(Math.min(0, x.down)) / max) * 100}% - 2px)"></i></div>
        <div class="tor-pos"><i style="width:calc(${(Math.max(0, x.up) / max) * 100}% - 2px)"></i></div>
        <div class="tor-val">${pp(x.up)}</div></div>`).join("") +
      `<p class="foot">Blue: gain if the lever is raised 20 points. Red: loss if it is cut 20 points. Levers at 0 or 100 can only move one way.</p>`;
  }

  /* ================================================================
     INDICATORS
     ================================================================ */
  function paces(k, r) {
    const n = 24, ind = D.indicators[k], f = r.final[k].p50;
    if (k === "gdp") { const g = growthNeeds(r); return { unit: "% real growth / yr", hist: { v: 6.6, l: "2010s average" }, req: { v: g.real30, l: "for $30T" }, model: { v: r.growth.p50, l: "scenario median" } }; }
    if (k === "pci") return { unit: "% / yr in USD", hist: { v: M.cagr(306, 2700, 33) * 100, l: "1991–2024" }, req: { v: M.cagr(2670, 15000, 22) * 100, l: "for $15,000" }, model: { v: M.cagr(2670, f, 22) * 100, l: "scenario median" } };
    if (k === "pov") return { unit: "% decline / yr", hist: { v: 10.66, l: "2015–16 to 2019–21" }, req: { v: (1 - Math.pow(5 / 11.28, 1 / n)) * 100, l: "for <5%" }, model: { v: (1 - Math.pow(f / 11.28, 1 / n)) * 100, l: "scenario median" } };
    if (k === "lit") return { unit: "points / yr", hist: { v: (73 - 18.33) / 60, l: "1951–2011" }, req: { v: (95 - ind.baseline.value) / n, l: "for ≥95%" }, model: { v: (f - ind.baseline.value) / n, l: "scenario median" } };
    return { unit: "years gained / yr", hist: { v: (70.8 - 59.6) / 29, l: "1990–2019" }, req: { v: (80 - 72) / n, l: "for 80 yrs" }, model: { v: (f - 72) / n, l: "scenario median" } };
  }

  function renderIndicators() {
    const r = state.res;
    const host = $("#indicatorDetail");
    host.innerHTML = KEYS.map((k) => {
      const ind = D.indicators[k], p = r.prob[k], s = status(p), f = r.final[k], pc = paces(k, r);
      const mx = Math.max(pc.hist.v, pc.req.v, pc.model.v) * 1.1;
      const bar = (o, cls, name) => `<div class="pace-row"><span>${name} <span class="muted">· ${o.l}</span></span><b>${o.v.toFixed(2)}</b><div class="pace-bar"><i class="${cls}" style="width:${Math.max(0, (o.v / mx) * 100)}%"></i></div></div>`;
      return `<article class="card ind-section" id="ind-${k}">
        <div class="ind-side">
          <div class="kpi-top"><div><h3>${ind.name}</h3><div class="kpi-theme">${ind.theme} · ${ind.unit}</div></div>${badge(s, true)}</div>
          <p class="ind-story">${ind.story}</p>
          <table class="mini-table">
            <tr><td>Today</td><td>${ind.fmt(ind.baseline.value)}</td></tr>
            <tr><td>2047 target</td><td>${ind.target.label}</td></tr>
            <tr><td>2047 median</td><td>${ind.fmt(f.p50)}</td></tr>
            <tr><td>80% range</td><td>${ind.fmt(f.p10)} – ${ind.fmt(f.p90)}</td></tr>
            <tr><td>Chance of target</td><td>${pct(p)}</td></tr>
          </table>
          <div class="pace"><div class="label" style="margin-top:10px">Pace · ${pc.unit}</div>
            ${bar(pc.hist, "p-hist", "Historical")}${bar(pc.req, "p-req", "Required")}${bar(pc.model, "p-model", "Scenario")}
          </div>
          <p class="foot">${ind.baseline.note}${ind.baseline.assumption ? ' <span class="tag-assume">assumption</span>' : ""}</p>
        </div>
        <div class="ind-main">
          <div class="card-head"><div><h3>Recorded history and projection</h3><p>Hover the chart for yearly values. Dots are recorded data points from the research document.</p></div>
            <div class="legend"><span><i class="lg lg-hist"></i>Recorded</span><span><i class="lg lg-med"></i>Median</span><span><i class="lg lg-band"></i>Range</span><span><i class="lg lg-target"></i>Target</span></div></div>
          <div class="chart" id="ind-chart-${k}"></div>
          <table class="mini-table">${ind.history.map((h) => `<tr><td>${h.year}</td><td>${h.label}</td></tr>`).join("")}</table>
        </div>
      </article>`;
    }).join("");
    KEYS.forEach((k) => {
      const ind = D.indicators[k];
      C.fan($("#ind-chart-" + k), { bands: r.bands[k], history: ind.history, target: ind.target, height: 320, from: FROM[k], valueFmt: ind.fmt, axisFmt: AXIS[k], aria: ind.name + " long view" });
    });
  }

  /* ================================================================
     PILLARS
     ================================================================ */
  const leverName = (k) => D.levers.find((l) => l.key === k).name;
  function renderPillars() {
    const r = state.res, lv = state.params.levers;
    $("#pillarGrid").innerHTML = D.pillars.map((p) => {
      const leverScore = Object.entries(p.drivers).reduce((a, [k, w]) => a + w * lv[k], 0);
      const score = Math.round(0.6 * leverScore + 0.4 * r.prob[p.indicator] * 100);
      const s = scoreStatus(score);
      return `<article class="card pillar">
        <div class="kpi-top"><div><div class="p-name">${p.name}</div><div class="p-en">${p.en}</div></div>${badge(s, true)}</div>
        <p class="p-desc">${p.desc}</p>
        <div class="p-score"><b>${score}</b><span>/ 100 readiness</span></div>
        <div class="meter ${s.cls}" style="margin-top:8px"><i style="width:${score}%"></i></div>
        <div class="p-drivers">${Object.keys(p.drivers).map((k) => `<span>${leverName(k)} · ${lv[k]}</span>`).join("")}<span>${D.indicators[p.indicator].name}: ${pct(r.prob[p.indicator])}</span></div>
      </article>`;
    }).join("");
    $("#themeList").innerHTML = D.themes.map((t) => {
      const v = Math.round(t.drivers.reduce((a, k) => a + lv[k], 0) / t.drivers.length), s = scoreStatus(v);
      return `<div class="theme-row"><span>${t.name} <span class="muted" style="font-weight:500;font-size:12.5px">· ${t.drivers.map(leverName).join(", ")}</span></span><b>${v}</b><div class="meter ${s.cls}"><i style="width:${v}%"></i></div></div>`;
    }).join("");
    $("#sixList").innerHTML = D.sixPillars.map((s) => `<li>${s}</li>`).join("");
    const progs = [
      { n: "Make in India / Aatmanirbhar Bharat", d: "Domestic manufacturing, fewer imports", k: "mfg" },
      { n: "Digital India", d: "Internet access, digital literacy, e-governance", k: "innov" },
      { n: "Skill India Mission", d: "Employability for young people", k: "hc" },
      { n: "PM Gati Shakti", d: "Integrated infrastructure master plan", k: "infra" },
      { n: "NEP 2020", d: "National education reforms", k: "hc" },
      { n: "Ayushman Bharat", d: "Affordable healthcare delivery", k: "health" },
      { n: "Direct Benefit Transfer", d: "Benefits reach people directly", k: "incl" },
      { n: "Government e-Marketplace", d: "Transparent public procurement", k: "gov" },
      { n: "Union Budget capex", d: "Capital spending on infrastructure", k: "infra" },
      { n: "Jan Bhagidhari", d: "People's participation, Youth Parliament, MyGov ideas", k: "gov" },
    ];
    $("#programGrid").innerHTML = progs.map((p) => `<div class="program"><h4>${p.n}</h4><p>${p.d}</p><span class="tag">${leverName(p.k)} · ${lv[p.k]}</span></div>`).join("");
  }

  /* ================================================================
     RISKS
     ================================================================ */
  function renderRisks() {
    const r = state.res;
    const ready = state.stress && state.heavyKey === JSON.stringify(state.params);
    const worst = ready ? state.stress.slice().sort((a, b) => a.delta - b.delta)[0] : null;
    $("#riskStats").innerHTML = `
      <div class="stat hero-stat"><div class="label">Chance of success now</div><div class="stat-val">${pct(r.success)}</div><div class="stat-sub">${BARS[state.params.successBar].name} test</div></div>
      <div class="stat"><div class="label">Most damaging risk</div><div class="stat-val" style="font-size:20px">${worst ? worst.name : "…"}</div><div class="stat-sub">${worst ? pp(worst.delta) + " to the chance of success" : "Calculating"}</div></div>
      <div class="stat"><div class="label">Crisis years expected</div><div class="stat-val">${r.crisisPerRun.toFixed(1)}</div><div class="stat-sub">Average per simulated 2026–2047</div></div>
      <div class="stat"><div class="label">Median avg. growth</div><div class="stat-val">${r.growth.p50.toFixed(1)}%</div><div class="stat-sub">80% range ${r.growth.p10.toFixed(1)}–${r.growth.p90.toFixed(1)}%</div></div>`;
    $("#riskSub").textContent = `Each risk is applied on its own to the active scenario (${state.preset === "custom" ? "custom" : D.presets[state.preset].name}).`;
    if (!ready) { $("#stressList").innerHTML = '<div class="skeleton"></div>'; scheduleHeavy(); }
    else {
      const list = state.stress.slice().sort((a, b) => a.delta - b.delta);
      const max = Math.max(0.01, ...list.map((x) => Math.abs(x.delta)));
      $("#stressList").innerHTML = list.map((x) => `<div class="stress-row">
        <div><div class="s-group">${x.group}</div><div class="s-name">${x.name}</div><div class="s-desc">${x.desc}</div></div>
        <div class="s-bar-wrap"><div class="s-bar"><i style="width:${(Math.abs(Math.min(0, x.delta)) / max) * 100}%"></i></div><div class="s-after">Success ${pct(r.success)} → ${pct(x.success)}</div></div>
        <div class="s-val">${pp(x.delta)}</div></div>`).join("");
    }
    // trap watch
    const f = r.final.pci;
    $("#trapWatch").innerHTML = `<div class="trap-row">
        <div><span class="label">2047 median income</span><b>${D.indicators.pci.fmt(f.p50)}</b><small>per person, USD</small></div>
        <div><span class="label">High-income line</span><b>$${Math.round(r.hiThreshold).toLocaleString("en-US")}</b><small>~$14k today, +2%/yr</small></div>
        <div><span class="label">Chance of crossing</span><b>${pct(r.highIncome)}</b><small>in 2047</small></div>
      </div><div class="chart" id="trapChart"></div>
      <p class="foot">The high-income line moves up each year, so a fixed $15,000 target may not be enough to leave the middle-income group by 2047. Indexing at 2% a year is a model assumption.</p>`;
    C.fan($("#trapChart"), { bands: r.bands.pci, history: D.indicators.pci.history, target: { value: r.hiThreshold, label: "World Bank high-income line (indexed)", tag: "High income" }, height: 230, from: 2015, valueFmt: D.indicators.pci.fmt, axisFmt: AXIS.pci, aria: "Per capita income against the high-income threshold" });
  }

  /* ================================================================
     METHOD
     ================================================================ */
  let methodBuilt = false;
  function renderMethod() {
    const bar = state.params.successBar;
    $("#targetTable").innerHTML = `<tr><th>Indicator</th><th>Today</th><th>2047 target</th><th>Weight</th></tr>` +
      KEYS.map((k) => { const i = D.indicators[k]; return `<tr><td>${i.name}</td><td class="num">${i.fmt(i.baseline.value)}${i.baseline.assumption ? '<span class="tag-assume">assumed</span>' : ""}</td><td>${i.target.label}</td><td class="num">${Math.round(i.weight * 100)}%</td></tr>`; }).join("") +
      `<tr><td colspan="4" class="muted">Readiness score = weighted share of the distance from today to each target, capped at 100%. Active success test: <b>${BARS[bar].name}</b>. ${BARS[bar].hint}</td></tr>`;
    if (methodBuilt) return;
    methodBuilt = true;
    const A = D.assumptions, row = (a, b, assume) => `<tr><td>${a}</td><td class="num">${b}${assume ? '<span class="tag-assume">assumption</span>' : ""}</td></tr>`;
    $("#assumpTable").innerHTML = `<tr><th>Input</th><th>Value</th></tr>` +
      row("Starting GDP (2025)", "$3.9 trillion") +
      row("Population (2025 → 2047)", `${A.population2025}B, growth easing ${(A.popGrowthStart * 100).toFixed(2)}% → ${(A.popGrowthEnd * 100).toFixed(1)}%`, true) +
      row("Crisis-year growth hit", "−4.5 pp (less with strong governance)", true) +
      row("Poverty decline base rate", "7.69%/yr (2005–16 pace), more with levers") +
      row("Literacy: starting point / bar", "~80% today; ≥95% counts as universal", true) +
      row("Life expectancy ceiling", `${A.leCeiling} years (gains slow as it nears the ceiling)`, true) +
      row("High-income line", "~$14,000 today, +2%/yr", true) +
      row("Simulations per scenario", `${A.sims.toLocaleString("en-US")}, fixed seed`);
    $("#expertGrid").innerHTML = D.experts.map((e) => `<div class="expert"><div class="expert-top"><b>${e.who}</b><span class="stance">${e.stance}</span></div><p>${e.text}</p></div>`).join("");
    $("#reqList").innerHTML = D.requiredGrowth.map((g) => `<li><span>${g.source}</span><b>${g.label}</b></li>`).join("") +
      D.projections.map((p) => `<li><span>${p.source} · 2047 GDP</span><b>${p.label}</b></li>`).join("");
    $("#sourceList").innerHTML = D.sources.map((s) => `<li>${s}</li>`).join("");
  }

  /* ---------- misc ---------- */
  function countdown() {
    const end = new Date(D.missionDate).getTime(), now = Date.now();
    let ms = Math.max(0, end - now);
    const days = Math.floor(ms / 864e5), years = Math.floor(days / 365.25), remDays = Math.floor(days - years * 365.25);
    const hours = Math.floor((ms % 864e5) / 36e5), mins = Math.floor((ms % 36e5) / 6e4);
    $("#countdown").innerHTML = [[years, "years"], [remDays, "days"], [hours, "hours"], [mins, "minutes"]]
      .map(([v, l]) => `<div class="cd-item"><b>${v}</b><span>${l}</span></div>`).join("") + `<span class="cd-note">until 15 August 2047, 100 years of independence</span>`;
  }
  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 1800);
  }
  function initTheme() {
    $("#themeBtn").addEventListener("click", () => {
      const root = document.documentElement;
      const cur = root.getAttribute("data-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = cur === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("vb-theme", next); } catch (e) { /* ignore */ }
      renderRoute();
    });
  }

  /* ---------- boot ---------- */
  function init() {
    $("#simCount").textContent = D.assumptions.sims.toLocaleString("en-US");
    const loaded = loadInitial();
    state.params = loaded || presetParams("trajectory");
    if (!state.params.successBar) state.params.successBar = "standard";
    buildControls();
    syncControls();
    initTheme();
    countdown(); setInterval(countdown, 30000);
    window.addEventListener("hashchange", setRoute);
    let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(renderRoute, 150); });
    setRoute();
    compute(true);
  }
  document.addEventListener("DOMContentLoaded", init);
})();
