/* ==========================================================================
   Viksit Bharat 2047 — forecasting engine
   A seeded Monte Carlo simulation. Each run draws a growth path year by year
   (structural uncertainty + annual volatility + random crisis years), then
   moves the social indicators along gap-closing curves that respond to the
   policy levers and to growth. Same seed every run (common random numbers),
   so differences between scenarios come from the inputs, not from noise.
   ========================================================================== */
window.VB = window.VB || {};

VB.Model = (function () {
  const D = VB.DATA;
  const KEYS = ["gdp", "pci", "pov", "lit", "le"];

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(r) {
    let u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  const L = (x) => (x - 50) / 50; // lever 0..100 -> -1..1
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  /** Derived, deterministic drivers from a scenario. */
  function drivers(p) {
    const lv = p.levers;
    const growthMean =
      p.baseGrowth / 100 +
      0.006 * L(lv.mfg) + 0.005 * L(lv.infra) + 0.004 * L(lv.hc) +
      0.004 * L(lv.innov) + 0.005 * L(lv.gov) + 0.001 * L(lv.incl);
    return {
      growthMean,
      shockProb: clamp((p.risk.shock / 100) * (1 - 0.3 * L(lv.green)), 0, 0.5),
      shockSize: 0.045 * (1 - 0.25 * L(lv.gov)),
      vol: (p.risk.vol / 100) * (1 - 0.15 * L(lv.gov)),
      drag: p.risk.drag / 10000,
      usd: p.risk.usd / 100,
      povRate: 0.0769 + 0.03 * L(lv.incl) + 0.01 * L(lv.gov) + 0.008 * L(lv.health),
      litRate: 0.035 + 0.03 * L(lv.hc) + 0.005 * L(lv.incl),
      leRate: 0.0192 + 0.012 * L(lv.health) + 0.003 * L(lv.incl),
    };
  }

  function attainment(key, v) {
    const ind = D.indicators[key];
    const b = ind.baseline.value, t = ind.target.value;
    return ind.target.dir === "down" ? clamp((b - v) / (b - t), 0, 1) : clamp((v - b) / (t - b), 0, 1);
  }
  function met(key, v) {
    const ind = D.indicators[key];
    return ind.target.dir === "down" ? v <= ind.target.value : v >= ind.target.value;
  }
  function pct(sorted, q) {
    const i = (sorted.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i);
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (i - lo);
  }

  /**
   * Run the simulation.
   * opts.sims, opts.paths (keep yearly percentiles; off for quick sensitivity runs)
   */
  function run(p, opts) {
    opts = opts || {};
    const sims = opts.sims || D.assumptions.sims;
    const keepPaths = opts.paths !== false;
    const d = drivers(p);
    const A = D.assumptions;
    const Y0 = 2023, Y1 = D.endYear, NY = Y1 - Y0 + 1;
    const r = rng(20470815);

    // population path (deterministic)
    const pop = new Float64Array(NY);
    pop[2025 - Y0] = A.population2025;
    for (let y = 2026; y <= Y1; y++) {
      const f = (y - 2025) / (Y1 - 2025);
      pop[y - Y0] = pop[y - 1 - Y0] * (1 + A.popGrowthStart + (A.popGrowthEnd - A.popGrowthStart) * f);
    }

    const series = {};
    if (keepPaths) KEYS.forEach((k) => (series[k] = Array.from({ length: NY }, () => new Float64Array(sims))));
    const finals = { gdp: new Float64Array(sims), pci: new Float64Array(sims), pov: new Float64Array(sims), lit: new Float64Array(sims), le: new Float64Array(sims) };
    const composite = new Float64Array(sims);
    const growthAvg = new Float64Array(sims);
    const metCount = { gdp: 0, pci: 0, pov: 0, lit: 0, le: 0 };
    let allMet = 0, succ = 0, hiIncome = 0, crisisTotal = 0;
    const bar = p.successBar || "standard";
    const IND = D.indicators;

    for (let s = 0; s < sims; s++) {
      const zG = gauss(r) * 0.006, zP = gauss(r) * 0.012, zL = gauss(r) * 0.006, zE = gauss(r) * 0.003;
      let gdp = IND.gdp.baseline.value, pov = IND.pov.baseline.value;
      let litGap = 100 - IND.lit.baseline.value, leGap = A.leCeiling - IND.le.baseline.value;
      let gSum = 0, gN = 0;
      for (let y = Y0; y <= Y1; y++) {
        const i = y - Y0;
        if (y > Y0) {
          const shock = r() < d.shockProb;
          const pandemic = shock && r() < 0.35;
          const g = d.growthMean + zG - d.drag * Math.max(0, y - 2025) + gauss(r) * d.vol - (shock ? d.shockSize : 0);
          if (y > 2025) {
            const fx = gauss(r) * 0.012 - (shock ? 0.02 : 0);
            gdp *= 1 + g + d.usd + fx;
            gSum += g; gN++;
            if (shock) crisisTotal++;
          }
          const pr = shock ? -0.04 : clamp(d.povRate + zP + 0.5 * (g - 0.07), -0.05, 0.3);
          pov = Math.max(0.1, pov * (1 - pr));
          litGap *= 1 - clamp(d.litRate + zL, 0.002, 0.2);
          const lr = clamp(d.leRate + zE + 0.15 * (g - 0.07), 0.001, 0.08);
          leGap = leGap * (1 - lr) + (pandemic ? 2.0 : 0);
        }
        if (keepPaths) {
          series.gdp[i][s] = y >= 2025 ? gdp : NaN;
          series.pci[i][s] = y >= 2025 ? (gdp * 1e12) / (pop[i] * 1e9) : NaN;
          series.pov[i][s] = pov;
          series.lit[i][s] = 100 - litGap;
          series.le[i][s] = A.leCeiling - leGap;
        }
      }
      const v = { gdp, pci: (gdp * 1e12) / (pop[NY - 1] * 1e9), pov, lit: 100 - litGap, le: A.leCeiling - leGap };
      let comp = 0, all = true;
      KEYS.forEach((k) => {
        finals[k][s] = v[k];
        comp += IND[k].weight * attainment(k, v[k]);
        if (met(k, v[k])) metCount[k]++; else all = false;
      });
      composite[s] = comp * 100;
      growthAvg[s] = gN ? gSum / gN : 0;
      if (all) allMet++;
      const ok = bar === "strict" ? all : bar === "lenient" ? comp >= 0.8 : comp >= 0.9;
      if (ok) succ++;
      const threshold = 14000 * Math.pow(1.02, Y1 - 2025); // WB high-income line, indexed (assumption)
      if (v.pci >= threshold) hiIncome++;
    }

    const out = {
      params: JSON.parse(JSON.stringify(p)),
      drivers: d,
      sims,
      success: succ / sims,
      allMet: allMet / sims,
      highIncome: hiIncome / sims,
      hiThreshold: 14000 * Math.pow(1.02, Y1 - 2025),
      crisisPerRun: crisisTotal / sims,
      prob: {},
      final: {},
      composite: {},
      growth: {},
      years: [],
      bands: {},
    };
    KEYS.forEach((k) => {
      out.prob[k] = metCount[k] / sims;
      const srt = Array.from(finals[k]).sort((a, b) => a - b);
      out.final[k] = { p10: pct(srt, 0.1), p25: pct(srt, 0.25), p50: pct(srt, 0.5), p75: pct(srt, 0.75), p90: pct(srt, 0.9) };
    });
    const cs = Array.from(composite).sort((a, b) => a - b);
    out.composite = { p10: pct(cs, 0.1), p50: pct(cs, 0.5), p90: pct(cs, 0.9), hist: histogram(composite, 0, 100, 20) };
    const gs = Array.from(growthAvg).sort((a, b) => a - b);
    out.growth = { p10: pct(gs, 0.1) * 100, p50: pct(gs, 0.5) * 100, p90: pct(gs, 0.9) * 100 };

    if (keepPaths) {
      for (let y = Y0; y <= Y1; y++) out.years.push(y);
      KEYS.forEach((k) => {
        out.bands[k] = series[k].map((arr, i) => {
          const y = Y0 + i;
          if (isNaN(arr[0])) return null;
          const srt = Array.from(arr).sort((a, b) => a - b);
          return { year: y, p10: pct(srt, 0.1), p25: pct(srt, 0.25), p50: pct(srt, 0.5), p75: pct(srt, 0.75), p90: pct(srt, 0.9) };
        }).filter(Boolean);
      });
    }
    return out;
  }

  function histogram(arr, lo, hi, n) {
    const bins = new Array(n).fill(0), w = (hi - lo) / n;
    for (let i = 0; i < arr.length; i++) bins[Math.min(n - 1, Math.max(0, Math.floor((arr[i] - lo) / w)))]++;
    return bins.map((c, i) => ({ lo: lo + i * w, hi: lo + (i + 1) * w, share: c / arr.length }));
  }

  /** Change in success probability when each lever moves +/- step points. */
  function sensitivity(p, step) {
    step = step || 20;
    const base = run(p, { paths: false, sims: 800 }).success;
    return D.levers.map((lv) => {
      const up = clone(p); up.levers[lv.key] = clamp(up.levers[lv.key] + step, 0, 100);
      const dn = clone(p); dn.levers[lv.key] = clamp(dn.levers[lv.key] - step, 0, 100);
      return {
        key: lv.key, name: lv.name,
        up: run(up, { paths: false, sims: 800 }).success - base,
        down: run(dn, { paths: false, sims: 800 }).success - base,
      };
    }).sort((a, b) => (b.up - b.down) - (a.up - a.down));
  }

  function stress(p) {
    const base = run(p, { paths: false });
    return D.stressTests.map((t) => {
      const q = clone(p); t.apply(q);
      const res = run(q, { paths: false });
      return { ...t, success: res.success, delta: res.success - base.success, prob: res.prob, baseProb: base.prob };
    });
  }

  /** Required compound growth to go from a to b in n years. */
  function cagr(a, b, n) { return Math.pow(b / a, 1 / n) - 1; }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  return { run, sensitivity, stress, drivers, cagr, clone, attainment, KEYS };
})();
