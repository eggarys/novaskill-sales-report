# Design Document: NovaSkill Interactive Sales Department Report

**Date:** 2026-12-22  
**Project:** Interactive executive landing-report for NovaSkill (Task №1) + GitHub Pages publication + Google Sheet deliverable («Задание №1»)

---

## 1. Intent & Why

The Commercial Director of EdTech company **NovaSkill** needs to decide within 30–40 seconds whether to transition from an outsourced sales team to an in-house sales department, why, how to execute the transition, and what headcount is required.

The deliverable is a **working, responsive, single-page interactive web dashboard** (not a slide deck or static mockup) grounded strictly in the fictional June–August 2026 dataset from the brief, published publicly without registration via **GitHub Pages** (`eggarys`), and logged into a structured **Google Sheet** with first tab `Задание №1` (`eggar4356@gmail.com`).

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **30–40 second executive scannability:** Clear visual hierarchy — verdict and key numbers are immediately readable on the first screen; supporting evidence flows logically below.
- **5–7 substantive blocks:** Exactly 6 focused sections covering executive verdict, lead/hot-request dynamics, evening peak vs outsource SLA, conversion funnel, interactive staffing calculator, and transition roadmap.
- **Zero numerical contradictions:** Every KPI, chart label, funnel projection, and headcount formula derives from a single shared data/calculation module verified by automated unit tests (`node --test`).
- **4 fully functional required interactives (zero dead buttons):**
  1. **Period switcher** (`Июнь` / `Июль` / `Август`) updating Hero KPIs, dynamic trend chart focus, growth deltas, and daily funnel estimates.
  2. **Funnel switcher** (`Тёплые контакты` / `Горячие заявки`) updating conversion bars, step-to-step conversion rates, and daily paid-order estimates.
  3. **Scenario slider + preset buttons** (`Менеджеров в смене`, range `4–12`) recalculating load per manager (hours & % of 7h norm), daily hour surplus/deficit vs 48h demand, scenario roster size, and status badge (`Дефицит` / `Баланс` / `Резерв`).
  4. **`Показать рекомендацию` button** opening an accessible modal dialog with the complete executive recommendation, 3-stage transition plan, and key launch-peak controls.
- **Responsive layout:** Clean, overflow-free layout on desktop (1280px+) and small mobile screens (~360px width).
- **Turnkey delivery:**
  - Public GitHub repository under `eggarys` (`novaskill-sales-report`).
  - Live public GitHub Pages URL accessible without registration (`https://eggarys.github.io/novaskill-sales-report/`).
  - Google Sheet created under `eggar4356@gmail.com` with first tab titled `Задание №1` containing all 4 required items.

### Non-Goals
- No backend, database, authentication, or real CRM/telephony integrations.
- No financial P&L model, salary benchmarks, or external market research.
- No copying LENIVIN.AI visual style or building a multi-page brandbook.

### Anti-Goals (Failure Conditions)
- Decorative buttons or non-functional controls.
- Contradictory numbers between charts, text, and calculator.
- Fabricated synthetic data points not present in the brief.
- Horizontal scrolling, clipped text, or unusable controls at `360px` viewport width.

---

## 3. Source Data & Analytical Reconciliation

All numbers come strictly from the brief (June–August 2026, 7 days/week):

### 3.1 Lead Flow & Peaks
| Period | Warm contacts / day | Hot requests / day | Warm per 1 Hot | Warm growth vs Jun | Hot growth vs Jun |
|---|---:|---:|---:|---:|---:|
| Июнь | 92 | 9 | 10.2 | — | — |
| Июль | 127 | 14 | 9.1 | +38% | +56% |
| Август | 176 | 18 | 9.8 | +91% | +100% |

- Live launch days (typically **2 days**): average **420** new contacts/day, max peak **690** contacts/day, peak hot requests **86**/day.
- Timing: **64%** of contacts arrive in the evening window **18:30–22:30** (`4` hours → `16.0%/hr` average density); the remaining **36%** arrive across the other `20` hours (`1.8%/hr` average density) — an **`8.9×`** evening concentration. Department operates **7 days/week**.
- Section 3's 24-hour demand profile SVG renders this strictly **data-faithful 24h step-density timeline** (`1.8%/hr` vs `16.0%/hr`, `8.9×` evening peak).

### 3.2 Current Outsource Team & SLA
- Contractor roster: **12** managers; average on shift: **9.2** managers.
- Per manager/day: **96** call attempts, **118** messages, **128 min** total phone time (incl. rings), **6.2 hours** logged activity (`9.2 × 6.2 = 57.0h` logged vs `48h` useful demand).
- Processing speed: **8 h 40 min** median first touch, **6%** answered within 15 min, **34%** answered within 3 working hours, **65%** of incoming messages initially receive automation only (human joins later or never).

### 3.3 Conversion Funnel (per 100 leads)
| Stage | Warm contacts (per 100) | Hot requests (per 100) |
|---|---:|---:|
| Начали диалог | 64 | 82 |
| Оформили заказ или внесли деньги | 18 | 61 |
| Полностью оплатили за 14 дней | 7 | 43 |

- Hot requests convert to full payment **6.1×** better than warm contacts (`43%` vs `7%`).

### 3.4 Staffing Math & Schedule Reconciliation
Section 5 separates two explicitly labeled layers:
1. **Baseline Staffing Summary (fixed to August 48 h/day = 336 h/week demand):**
   - **Расчётная потребность в смене:** `48 / 7 = 6.86` → **`7` чел. в смене**.
   - **Базовый штат при графике 5/2 (5 смен = 35 ч/нед):** `Math.ceil(336 / 35)` → **`10` чел.** *(Справочно при графике 6/1 из допущений, 42 ч/нед: `336 / 42 = 8.0` → **`8` чел.**).*
   - **Штат с резервом (+20% на отпуска, болезни и 2-дневные пики запусков):** `12` чел. при 5/2 (`12–13` с усилением на пики); `10` чел. при 6/1.
2. **Interactive Scenario Simulator (`N` managers on shift, slider `4..12`, default `7`, presets `6 / 7 / 8 / 9 / 10`, schedule toggle `5/2` default / `6/1`):**
   - `hoursPerManager = 48 / N`, `utilizationPct = (hoursPerManager / 7) * 100`, `capacityDeltaHours = N * 7 - 48`.
   - Status: `Дефицит` (`N <= 6`), `Баланс` (`N === 7 || N === 8`), `Резерв` (`N >= 9`).
   - Scenario roster for `N` integer shifts every day: `scenarioBaseRoster = Math.ceil((N * 7) / shiftsPerWeek)`, `scenarioReserveRoster = Math.ceil(scenarioBaseRoster * 1.2)`.

### 3.5 Executive Conclusion
- **Decision:** Да — переходить на собственный отдел продаж поэтапно (гибридный переход за 4–6 недель).
- **How:** Недели 1–2 (4–5 чел. на вечерние горячие заявки `18:00–23:00`, SLA <15 мин) → Недели 3–4 (базовый штат `10` чел. при 5/2, `7–8` в смене на весь поток `48 ч/день`) → Недели 5–6 (резерв `12–13` чел. под отпуска, болезни и 2-дневные запуски до `86` горячих/день, отключение аутсорса).

---

## 4. Approaches Considered & Decision
- **Approach A (Selected):** Pure Static Web App (HTML + CSS + ES Modules JS + Custom SVG + `node --test`) deployed to GitHub Pages.
- **Approach B (Rejected):** Vite + React + TypeScript + Recharts.

---

## 5. Deployment & Google Sheet Deliverable
1. Public GitHub repo `eggarys/novaskill-sales-report` + GitHub Pages (`main` / `/`) verified live at `https://eggarys.github.io/novaskill-sales-report/`.
2. Private Google Sheet `NovaSkill — Тестовое задание (Отдел продаж)` under `eggar4356@gmail.com` with tab `Задание №1` containing all 4 required deliverable fields.
