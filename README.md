# Viksit Bharat 2047 · Mission Readiness Forecast

An interactive web portal that estimates how likely India is to meet the Viksit Bharat 2047 targets, using the research brief (`Viksit Bharat Research.pdf`).

**Run it:** open `index.html` in a browser. There is no build step and nothing to install, and it works offline.

## Pages
| Page | What it shows |
|---|---|
| Overview | Success gauge, countdown to 15 Aug 2047, the 5 targets with projections, past growth vs required growth, model vs NITI/PHDCCI/Bain |
| Scenario Lab | 8 policy levers, a growth engine and risk inputs, with live fan charts, per-target odds, score spread and a sensitivity chart |
| Indicators | Recorded history, the projection, and historical vs required vs scenario pace for each target |
| Pillars | Yuva / Garib / Mahilayen / Annadata readiness, the 5 themes, the 6 pillars and the national programmes |
| Risks | Stress tests for each challenge in the doc, plus a middle-income-trap watch |
| Method | Targets, weights, assumptions, expert views and sources |

## Model (`assets/js/model.js`)
A seeded Monte Carlo simulation with 1,500 runs per scenario:
- **Growth:** each year draws real growth from the underlying trend plus the levers, plus structural uncertainty and annual volatility. A gradual convergence slowdown and random crisis years pull it down. USD GDP = real growth + a dollar-terms premium.
- **Social indicators:** poverty, literacy and life expectancy close their gaps at rates set by the levers and by growth. Crisis years reverse progress for that year.
- **Scoring:** each run's readiness score is the weighted progress toward the 5 targets (0–100). Success tests: Standard ≥ 90, Strict = all 5 targets met, Lenient ≥ 80.

Every run uses the same random seed, so differences between scenarios come only from the inputs.

## Files
- `assets/js/data.js`: every figure from the PDF, plus the presets, levers, stress tests and pillars. Edit this file to update the data.
- `assets/js/model.js`: the forecasting engine
- `assets/js/charts.js`: a small SVG chart kit with no dependencies
- `assets/js/app.js`: routing, controls and rendering
- `assets/css/styles.css`: design tokens with light and dark themes

Values that are not in the PDF are labelled as assumptions in the UI: population path, literacy baseline (~80%), life-expectancy ceiling (90) and the high-income line (~$14k, +2%/yr).
