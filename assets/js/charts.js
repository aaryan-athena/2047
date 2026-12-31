/* ==========================================================================
   Viksit Bharat 2047 — tiny SVG chart kit (no dependencies)
   ========================================================================== */
window.VB = window.VB || {};

VB.Charts = (function () {
  const NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function svgRoot(container, h) {
    container.innerHTML = "";
    const w = Math.max(280, container.clientWidth || 600);
    const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, class: "chart-svg", role: "img", preserveAspectRatio: "xMidYMid meet" }, container);
    return { svg, w, h };
  }
  function scale(d0, d1, r0, r1) {
    const f = (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);
    f.domain = [d0, d1]; f.range = [r0, r1];
    return f;
  }
  function niceTicks(lo, hi, n) {
    const span = hi - lo, step0 = span / Math.max(1, n);
    const mag = Math.pow(10, Math.floor(Math.log10(step0)));
    const err = step0 / mag;
    const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }

  /* ---- Tooltip ---------------------------------------------------------- */
  let tip, activeClear = null;
  function tooltip() {
    if (!tip) {
      tip = document.createElement("div"); tip.className = "viz-tip"; tip.setAttribute("role", "status"); document.body.appendChild(tip);
      // Touch screens never send "mouseleave", so dismiss on scroll, on a tap
      // outside any chart, on resize and on page change.
      window.addEventListener("scroll", hideTip, { passive: true, capture: true });
      window.addEventListener("resize", hideTip);
      window.addEventListener("hashchange", hideTip);
      document.addEventListener("touchstart", (e) => { if (!e.target.closest || !e.target.closest(".chart-svg")) hideTip(); }, { passive: true });
    }
    return tip;
  }
  /** clear: optional callback that removes the chart's own hover marks. */
  function showTip(html, x, y, clear) {
    const t = tooltip();
    if (activeClear && activeClear !== clear) activeClear();
    activeClear = clear || null;
    t.innerHTML = html; t.style.opacity = "1";
    const r = t.getBoundingClientRect();
    let left = x + 14, top = y - r.height - 12;
    if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
    if (left < 8) left = 8;
    if (top < 8) top = y + 16;
    t.style.transform = `translate(${left}px, ${top}px)`;
  }
  function hideTip() {
    if (tip) tip.style.opacity = "0";
    if (activeClear) { const c = activeClear; activeClear = null; c(); }
  }

  /* ---- Fan chart: history dots + projection bands + target --------------- */
  function fan(container, cfg) {
    const H = cfg.height || 300;
    const { svg, w, h } = svgRoot(container, H);
    const m = { t: 16, r: cfg.compact ? 12 : 64, b: 28, l: cfg.compact ? 40 : 52 };
    const x0 = cfg.from || 2010, x1 = 2047;
    const bands = cfg.bands;
    const hist = (cfg.history || []).filter((p) => p.year >= x0);
    let lo = Infinity, hi = -Infinity;
    bands.forEach((b) => { lo = Math.min(lo, b.p10); hi = Math.max(hi, b.p90); });
    hist.forEach((p) => { lo = Math.min(lo, p.value); hi = Math.max(hi, p.value); });
    if (cfg.target) { lo = Math.min(lo, cfg.target.value); hi = Math.max(hi, cfg.target.upper || cfg.target.value); }
    if (cfg.yMin !== undefined) lo = cfg.yMin;
    const pad = (hi - lo) * 0.08; hi += pad; lo = cfg.yMin !== undefined ? lo : Math.max(0, lo - pad);
    const X = scale(x0, x1, m.l, w - m.r), Y = scale(lo, hi, h - m.b, m.t);
    const fmt = cfg.axisFmt || ((v) => v);

    // grid + y ticks
    const g = el("g", { class: "grid" }, svg);
    niceTicks(lo, hi, cfg.compact ? 3 : 5).forEach((v) => {
      el("line", { x1: m.l, x2: w - m.r, y1: Y(v), y2: Y(v), class: "gridline" }, g);
      const t = el("text", { x: m.l - 8, y: Y(v) + 4, class: "tick", "text-anchor": "end" }, g); t.textContent = fmt(v);
    });
    const xt = cfg.compact ? [x0, 2030, 2047] : niceTicks(x0, x1, 6).filter((v) => v < 2045).concat([2047]);
    xt.forEach((v) => {
      const t = el("text", { x: X(v), y: h - 8, class: "tick", "text-anchor": "middle" }, g); t.textContent = v;
    });
    el("line", { x1: m.l, x2: w - m.r, y1: h - m.b, y2: h - m.b, class: "baseline" }, g);

    // target band / line
    if (cfg.target) {
      const tg = el("g", { class: "target" }, svg);
      if (cfg.target.upper) {
        el("rect", { x: m.l, width: w - m.r - m.l, y: Y(cfg.target.upper), height: Y(cfg.target.value) - Y(cfg.target.upper), class: "target-band" }, tg);
      }
      el("line", { x1: m.l, x2: w - m.r, y1: Y(cfg.target.value), y2: Y(cfg.target.value), class: "target-line" }, tg);
      if (!cfg.compact) {
        const t = el("text", { x: w - m.r + 6, y: Y(cfg.target.upper || cfg.target.value) - 6, class: "target-label" }, tg);
        t.textContent = cfg.target.tag || "Target";
      }
    }
    // "today" marker
    const nowX = X(2025);
    el("line", { x1: nowX, x2: nowX, y1: m.t, y2: h - m.b, class: "now-line" }, svg);
    if (!cfg.compact) { const t = el("text", { x: nowX + 4, y: m.t + 10, class: "tick" }, svg); t.textContent = "Today"; }

    // bands
    const area = (a, b) => "M" + bands.map((d) => `${X(d.year)},${Y(d[a])}`).join("L") + "L" + bands.slice().reverse().map((d) => `${X(d.year)},${Y(d[b])}`).join("L") + "Z";
    el("path", { d: area("p90", "p10"), class: "band-outer" }, svg);
    el("path", { d: area("p75", "p25"), class: "band-inner" }, svg);
    const line = "M" + bands.map((d) => `${X(d.year)},${Y(d.p50)}`).join("L");
    el("path", { d: line, class: "median-line" }, svg);

    // compare scenario median
    if (cfg.compare) {
      el("path", { d: "M" + cfg.compare.map((d) => `${X(d.year)},${Y(d.p50)}`).join("L"), class: "compare-line" }, svg);
    }

    // history
    if (hist.length > 1) el("path", { d: "M" + hist.map((p) => `${X(p.year)},${Y(p.value)}`).join("L"), class: "history-line" }, svg);
    hist.forEach((p) => el("circle", { cx: X(p.year), cy: Y(p.value), r: 4.5, class: "history-dot" }, svg));

    // end label
    const last = bands[bands.length - 1];
    if (!cfg.compact && last) {
      el("circle", { cx: X(last.year), cy: Y(last.p50), r: 4.5, class: "median-dot" }, svg);
      const t = el("text", { x: X(last.year) + 8, y: Y(last.p50) + 4, class: "end-label" }, svg);
      t.textContent = cfg.valueFmt(last.p50);
    }

    // hover layer
    const cross = el("line", { y1: m.t, y2: h - m.b, class: "crosshair", visibility: "hidden" }, svg);
    const dot = el("circle", { r: 5, class: "median-dot", visibility: "hidden" }, svg);
    const hit = el("rect", { x: m.l, y: m.t, width: w - m.l - m.r, height: h - m.t - m.b, fill: "transparent" }, svg);
    const clearMarks = () => { cross.setAttribute("visibility", "hidden"); dot.setAttribute("visibility", "hidden"); };
    const move = (ev) => {
      const pt = svg.getBoundingClientRect();
      const cx = (ev.clientX - pt.left) * (w / pt.width);
      const yr = Math.round(x0 + ((cx - m.l) / (w - m.l - m.r)) * (x1 - x0));
      const b = bands.find((d) => d.year === yr);
      const hp = (cfg.history || []).find((d) => d.year === yr);
      if (!b && !hp) { hideTip(); clearMarks(); return; }
      cross.setAttribute("x1", X(yr)); cross.setAttribute("x2", X(yr)); cross.setAttribute("visibility", "visible");
      let html = `<div class="tip-h">${yr}</div>`;
      if (hp) html += `<div class="tip-row"><span class="sw sw-hist"></span>Recorded<b>${hp.label}</b></div>`;
      if (b) {
        dot.setAttribute("cx", X(yr)); dot.setAttribute("cy", Y(b.p50)); dot.setAttribute("visibility", "visible");
        html += `<div class="tip-row"><span class="sw sw-med"></span>Median<b>${cfg.valueFmt(b.p50)}</b></div>
                 <div class="tip-row"><span class="sw sw-band"></span>Likely range<b>${cfg.valueFmt(b.p10)} – ${cfg.valueFmt(b.p90)}</b></div>`;
      } else dot.setAttribute("visibility", "hidden");
      if (cfg.target) html += `<div class="tip-row muted">Target ${cfg.target.label}</div>`;
      showTip(html, ev.clientX, ev.clientY, clearMarks);
    };
    hit.addEventListener("mousemove", move);
    hit.addEventListener("mouseleave", hideTip);
    svg.setAttribute("aria-label", cfg.aria || "Projection chart");
  }

  /* ---- Gauge (semicircle meter) ------------------------------------------ */
  function gauge(container, value, opts) {
    opts = opts || {};
    const v = Math.max(0.004, Math.min(1, value));
    const existing = container.querySelector(".gauge-fill");
    if (existing) { // update in place so the arc animates between scenarios
      existing.setAttribute("class", "gauge-fill " + (opts.cls || ""));
      existing.style.strokeDasharray = `${v} 2`;
      container.querySelector("svg").setAttribute("aria-label", `Success probability ${Math.round(value * 100)}%`);
      return;
    }
    const size = opts.size || 260, h = size * 0.62;
    container.innerHTML = "";
    const svg = el("svg", { viewBox: `0 0 ${size} ${h}`, class: "gauge-svg", role: "img", "aria-label": `Success probability ${Math.round(value * 100)}%` }, container);
    const cx = size / 2, cy = size * 0.54, R = size * 0.42, sw = size * 0.075;
    const p = (a) => [cx + R * Math.cos(Math.PI * (1 - a)), cy - R * Math.sin(Math.PI * (1 - a))];
    const [x0, y0] = p(0), [x1, y1] = p(1);
    const d = `M${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1}`;
    el("path", { d, class: "gauge-track", "stroke-width": sw, fill: "none", "stroke-linecap": "round" }, svg);
    const fg = el("path", { d, pathLength: 1, class: "gauge-fill " + (opts.cls || ""), "stroke-width": sw, fill: "none", "stroke-linecap": "round" }, svg);
    fg.style.strokeDasharray = "0.001 2";
    requestAnimationFrame(() => requestAnimationFrame(() => { fg.style.strokeDasharray = `${v} 2`; }));
    setTimeout(() => { fg.style.strokeDasharray = `${v} 2`; }, 50);
  }

  /* ---- Column chart with a reference line -------------------------------- */
  function columns(container, data, cfg) {
    const { svg, w, h } = svgRoot(container, cfg.height || 240);
    const m = { t: 20, r: 16, b: 30, l: 40 };
    const hi = Math.max(cfg.max || 0, ...data.map((d) => d.value)) * 1.1;
    const Y = scale(0, hi, h - m.b, m.t);
    const bw = (w - m.l - m.r) / data.length;
    niceTicks(0, hi, 4).forEach((v) => {
      el("line", { x1: m.l, x2: w - m.r, y1: Y(v), y2: Y(v), class: "gridline" }, svg);
      const t = el("text", { x: m.l - 8, y: Y(v) + 4, class: "tick", "text-anchor": "end" }, svg); t.textContent = v + (cfg.unit || "");
    });
    data.forEach((d, i) => {
      const x = m.l + i * bw + bw * 0.22, bwi = bw * 0.56, y = Y(d.value), y0 = Y(0);
      const r = Math.min(4, bwi / 2);
      const path = `M${x},${y0} V${y + r} Q${x},${y} ${x + r},${y} H${x + bwi - r} Q${x + bwi},${y} ${x + bwi},${y + r} V${y0} Z`;
      const bar = el("path", { d: path, class: "col " + (d.cls || "") }, svg);
      const t = el("text", { x: x + bwi / 2, y: y - 6, class: "col-label", "text-anchor": "middle" }, svg); t.textContent = d.value.toFixed(1) + (cfg.unit || "");
      const xl = el("text", { x: x + bwi / 2, y: h - 10, class: "tick", "text-anchor": "middle" }, svg); xl.textContent = d.label;
      const hitR = el("rect", { x: m.l + i * bw, y: m.t, width: bw, height: h - m.t - m.b, fill: "transparent" }, svg);
      hitR.addEventListener("mousemove", (ev) => { bar.classList.add("hover"); showTip(`<div class="tip-h">${d.label}</div><div class="tip-row">${cfg.tipLabel || "Value"}<b>${d.value.toFixed(2)}${cfg.unit || ""}</b></div>${d.note ? `<div class="tip-row muted">${d.note}</div>` : ""}`, ev.clientX, ev.clientY, () => bar.classList.remove("hover")); });
      hitR.addEventListener("mouseleave", hideTip);
    });
    el("line", { x1: m.l, x2: w - m.r, y1: Y(0), y2: Y(0), class: "baseline" }, svg);
    (cfg.refs || []).forEach((ref) => {
      el("line", { x1: m.l, x2: w - m.r, y1: Y(ref.value), y2: Y(ref.value), class: "ref-line " + (ref.cls || "") }, svg);
      const t = el("text", { x: m.l + 6, y: Y(ref.value) - 6, class: "ref-label", "text-anchor": "start" }, svg); t.textContent = ref.label;
    });
  }

  /* ---- Histogram --------------------------------------------------------- */
  function histogram(container, bins, cfg) {
    const { svg, w, h } = svgRoot(container, cfg.height || 180);
    const m = { t: 12, r: 12, b: 26, l: 12 };
    const hi = Math.max(...bins.map((b) => b.share)) * 1.1 || 1;
    const X = scale(0, 100, m.l, w - m.r), Y = scale(0, hi, h - m.b, m.t);
    bins.forEach((b) => {
      const x = X(b.lo) + 1, bw = X(b.hi) - X(b.lo) - 2, y = Y(b.share), y0 = Y(0);
      if (b.share <= 0) return;
      const r = Math.min(3, bw / 2, (y0 - y) / 2);
      const path = `M${x},${y0} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${y0} Z`;
      const bar = el("path", { d: path, class: "col " + (b.lo >= cfg.bar ? "col-pass" : "col-muted") }, svg);
      bar.addEventListener("mousemove", (ev) => showTip(`<div class="tip-h">Score ${b.lo}–${b.hi}</div><div class="tip-row">Share of simulations<b>${(b.share * 100).toFixed(1)}%</b></div>`, ev.clientX, ev.clientY));
      bar.addEventListener("mouseleave", hideTip);
    });
    el("line", { x1: m.l, x2: w - m.r, y1: Y(0), y2: Y(0), class: "baseline" }, svg);
    [0, 25, 50, 75, 100].forEach((v) => { const t = el("text", { x: X(v), y: h - 8, class: "tick", "text-anchor": v === 0 ? "start" : v === 100 ? "end" : "middle" }, svg); t.textContent = v; });
    el("line", { x1: X(cfg.bar), x2: X(cfg.bar), y1: m.t, y2: h - m.b, class: "ref-line" }, svg);
    const t = el("text", { x: X(cfg.bar) - 6, y: m.t + 10, class: "ref-label", "text-anchor": "end" }, svg); t.textContent = "Success bar";
  }

  /* ---- Range dots (institutional projections vs model) ------------------- */
  function ranges(container, rows, cfg) {
    const rowH = 44;
    const { svg, w, h } = svgRoot(container, rows.length * rowH + 34);
    const m = { l: Math.min(170, w * 0.36), r: 24, t: 8 };
    const X = scale(cfg.min, cfg.max, m.l, w - m.r);
    niceTicks(cfg.min, cfg.max, 5).forEach((v) => {
      el("line", { x1: X(v), x2: X(v), y1: m.t, y2: h - 26, class: "gridline" }, svg);
      const t = el("text", { x: X(v), y: h - 8, class: "tick", "text-anchor": "middle" }, svg); t.textContent = cfg.fmt(v);
    });
    if (cfg.target) {
      el("rect", { x: X(cfg.target.value), width: X(cfg.target.upper) - X(cfg.target.value), y: m.t, height: h - 26 - m.t, class: "target-band" }, svg);
    }
    rows.forEach((r, i) => {
      const y = m.t + i * rowH + rowH / 2;
      const lab = el("text", { x: 0, y: y + 4, class: "row-label" + (r.model ? " strong" : "") }, svg); lab.textContent = r.label;
      if (r.high > r.low) el("line", { x1: X(r.low), x2: X(r.high), y1: y, y2: y, class: r.model ? "range-model" : "range-line" }, svg);
      if (r.mid !== undefined) el("circle", { cx: X(r.mid), cy: y, r: 6, class: r.model ? "median-dot" : "range-dot" }, svg);
      else { el("circle", { cx: X(r.low), cy: y, r: 5, class: "range-dot" }, svg); if (r.high > r.low) el("circle", { cx: X(r.high), cy: y, r: 5, class: "range-dot" }, svg); }
      const hitR = el("rect", { x: 0, y: y - rowH / 2, width: w, height: rowH, fill: "transparent" }, svg);
      hitR.addEventListener("mousemove", (ev) => showTip(`<div class="tip-h">${r.label}</div><div class="tip-row">2047 GDP<b>${r.text}</b></div>`, ev.clientX, ev.clientY));
      hitR.addEventListener("mouseleave", hideTip);
    });
  }

  return { fan, gauge, columns, histogram, ranges, showTip, hideTip };
})();
