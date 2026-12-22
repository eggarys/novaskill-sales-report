# NovaSkill Interactive Sales Report Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build, test, publish on GitHub Pages (`eggarys/novaskill-sales-report`), and log in a formatted Google Sheet (`Задание №1`) a responsive 6-block interactive landing-report helping NovaSkill's Commercial Director decide on building an in-house sales team.

**Architecture:** Zero-dependency static web application (semantic HTML5, responsive CSS, native ES Modules JS) with pure, unit-tested data/calculation (`src/data.js`, `src/calculations.js`) and SVG chart builder (`src/charts.js`) modules wired cleanly by `src/app.js`. All paths are relative so the repo root deploys directly to GitHub Pages subpath `/novaskill-sales-report/`.

**Tech Stack:** HTML5, CSS3, ES2022 Modules (browser + Node.js), custom SVG charts, `node --test` + `node:assert/strict`, `gh` CLI (GitHub plugin), `gsheets` CLI (Google Sheets plugin).

**Spec:** `docs/superpowers/specs/2026-12-22-novaskill-sales-report-design.md`

## Global Constraints

- Strictly use only the June–August 2026 numbers from the brief; never fabricate synthetic hourly data or external benchmarks.
- Maximum 5–7 substantive blocks on the page (locked to 6 blocks); executive verdict scannable within 30–40 seconds.
- Zero decorative or non-functional buttons: every interactive control must mutate visible state, scroll to a section, or open/close the modal.
- Responsive without horizontal overflow on desktop (`1280px+`) and mobile (`360px`).
- All asset and ES module paths in HTML/JS must be relative (`./styles.css`, `./src/app.js`) so GitHub Pages subpath hosting works without 404s.
- All user-visible text in Russian, matching the brief's terminology (`тёплые контакты`, `горячие заявки`, `дефицит`, `баланс`, `резерв`, `Показать рекомендацию`).
- Google Sheet stays private to `eggar4356@gmail.com` (never auto-publish public Drive sharing).

## Review Focus

- Out-of-range, decimal, or `NaN` values passed to `getShiftScenario(managersOnShift, scheduleId)` must clamp cleanly to `[4, 12]` integer and fall back to `'5/2'` without returning `NaN`/`Infinity` (pinned in Task 1 tests).
- Unknown `periodId` or `funnelType` must throw a clear error or fall back deterministically (pinned as explicit `RangeError` in Task 1 tests).
- Changing period (`Июнь`/`Июль`/`Август`) AND funnel (`Тёплые`/`Горячие`) in any order must keep Hero KPIs, trend SVG highlight, and funnel daily projections 100% synchronized (pinned in Task 1 + Task 2 + Task 3 verification).
- Subpath asset loading on GitHub Pages (`/novaskill-sales-report/`) must have zero root-relative `/...` asset paths and zero console errors (pinned in Task 3 + Task 4 verification).
- Mobile `360px` viewport must have `document.documentElement.scrollWidth <= window.innerWidth`, touch-friendly controls, and accessible modal close via `Escape`, backdrop click, and close button (pinned in Task 3 browser verification).

---

### Task 1: Project Scaffold, Immutable Dataset & Pure Calculations (TDD)

**Files:**
- Create: `package.json`
- Create: `src/data.js`
- Create: `src/calculations.js`
- Test: `tests/calculations.test.js`

**Interfaces:**
- Consumes: none (root foundation module)
- Produces (`src/data.js`):
  - `PERIODS`: frozen array of `{ id: 'june'|'july'|'august', label: string, shortLabel: string, warmPerDay: number, hotPerDay: number }`
  - `LAUNCH_PEAKS`: frozen `{ avgWarm: 420, maxWarm: 690, maxHot: 86, durationDays: 2 }`
  - `TIMING`: frozen `{ eveningSharePct: 64, eveningWindow: '18:30–22:30', eveningHours: 4, restHours: 20, workDaysPerWeek: 7 }`
  - `OUTSOURCE`: frozen `{ roster: 12, avgOnShift: 9.2, callsPerManager: 96, messagesPerManager: 118, phoneMinutesPerDay: 128, loggedHoursPerManager: 6.2, medianFirstTouch: '8 ч 40 мин', medianFirstTouchMinutes: 520, reply15MinPct: 6, reply3HoursPct: 34, autoFirstReplyPct: 65 }`
  - `FUNNELS`: frozen `{ warm: { id: 'warm', label: 'Тёплые контакты', stages: [...] }, hot: { id: 'hot', label: 'Горячие заявки', stages: [...] } }`
  - `STAFFING_ASSUMPTIONS`: frozen `{ dailyUsefulHours: 48, usefulHoursPerShift: 7, workDaysPerWeek: 7, reserveMultiplier: 1.2, minManagersOnShift: 4, maxManagersOnShift: 12, defaultManagersOnShift: 7, schedules: { '5/2': { id: '5/2', label: '5/2 (5 смен/нед)', shiftsPerWeek: 5 }, '6/1': { id: '6/1', label: '6/1 (6 смен/нед)', shiftsPerWeek: 6 } } }`
- Produces (`src/calculations.js`):
  - `getPeriodSnapshot(periodId)` → `{ id, label, warmPerDay, hotPerDay, warmPerHot, warmGrowthPct, hotGrowthPct, launchAvgWarmMultiple, launchPeakWarmMultiple, launchPeakHotMultiple }`
  - `getTimingConcentration()` → `{ eveningSharePct: 64, restSharePct: 36, eveningRatePerHour: 16.0, restRatePerHour: 1.8, concentrationMultiple: 8.9 }`
  - `getFunnelMetrics(funnelType, periodId)` → `{ type, label, periodId, periodLabel, dailyEntry, dailyDialogs, dailyOrders, dailyPaid, hotVsWarmMultiple, stages: [{ id, label, per100, pctOfEntry, pctOfPrev, dailyCount }] }`
  - `getBaselineStaffing()` → `{ dailyHours: 48, hoursPerShift: 7, daysPerWeek: 7, weeklyHours: 336, exactShiftNeed: 6.86, minShiftsPerDay: 7, schedules: { '5/2': { shiftsPerWeek: 5, hoursPerWeek: 35, exactRoster: 9.6, baseRoster: 10, reserveRoster: 12 }, '6/1': { shiftsPerWeek: 6, hoursPerWeek: 42, exactRoster: 8.0, baseRoster: 8, reserveRoster: 10 } } }`
  - `getShiftScenario(managersOnShift, scheduleId = '5/2')` → `{ managersOnShift, scheduleId, scheduleLabel, hoursPerManager, utilizationPct, dailyCapacityHours, capacityDeltaHours, status: 'deficit'|'balance'|'reserve', statusLabel: 'Дефицит'|'Баланс'|'Резерв', statusHint, scenarioBaseRoster, scenarioReserveRoster }`

- [ ] **Step 1: Initialize git repo and `package.json`**

Initialize git in `C:\Users\user\.gemini\antigravity\scratch\novaskill-sales-report` (`git init -b main`) and create `package.json` with `"type": "module"` and `"scripts": { "test": "node --test" }`.

- [ ] **Step 2: Write the failing unit tests in `tests/calculations.test.js`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPeriodSnapshot,
  getTimingConcentration,
  getFunnelMetrics,
  getBaselineStaffing,
  getShiftScenario,
} from '../src/calculations.js';

test('getPeriodSnapshot matches brief numbers and growth deltas', () => {
  const jun = getPeriodSnapshot('june');
  assert.equal(jun.warmPerDay, 92);
  assert.equal(jun.hotPerDay, 9);
  assert.equal(jun.warmGrowthPct, 0);
  assert.equal(jun.hotGrowthPct, 0);

  const jul = getPeriodSnapshot('july');
  assert.equal(jul.warmPerDay, 127);
  assert.equal(jul.hotPerDay, 14);
  assert.equal(jul.warmGrowthPct, 38);
  assert.equal(jul.hotGrowthPct, 56);

  const aug = getPeriodSnapshot('august');
  assert.equal(aug.warmPerDay, 176);
  assert.equal(aug.hotPerDay, 18);
  assert.equal(aug.warmPerHot, 9.8);
  assert.equal(aug.warmGrowthPct, 91);
  assert.equal(aug.hotGrowthPct, 100);
  assert.equal(aug.launchPeakHotMultiple, 4.8);
});

test('getTimingConcentration derives exact 8.9x evening density from 64% / 4h', () => {
  const t = getTimingConcentration();
  assert.equal(t.eveningSharePct, 64);
  assert.equal(t.restSharePct, 36);
  assert.equal(t.eveningRatePerHour, 16);
  assert.equal(t.restRatePerHour, 1.8);
  assert.equal(t.concentrationMultiple, 8.9);
});

test('getFunnelMetrics computes per-100 stages, 6.1x ratio, and active-period daily counts', () => {
  const warmAug = getFunnelMetrics('warm', 'august');
  assert.equal(warmAug.dailyEntry, 176);
  assert.deepEqual(warmAug.stages.map((s) => s.per100), [100, 64, 18, 7]);
  assert.equal(warmAug.hotVsWarmMultiple, 6.1);
  assert.equal(warmAug.dailyPaid, 12.3);

  const hotAug = getFunnelMetrics('hot', 'august');
  assert.equal(hotAug.dailyEntry, 18);
  assert.deepEqual(hotAug.stages.map((s) => s.per100), [100, 82, 61, 43]);
  assert.equal(hotAug.dailyPaid, 7.7);

  const hotJun = getFunnelMetrics('hot', 'june');
  assert.equal(hotJun.dailyEntry, 9);
  assert.equal(hotJun.dailyPaid, 3.9);
});

test('getBaselineStaffing reconciles 5/2 and 6/1 schedules cleanly', () => {
  const base = getBaselineStaffing();
  assert.equal(base.weeklyHours, 336);
  assert.equal(base.exactShiftNeed, 6.9);
  assert.equal(base.minShiftsPerDay, 7);
  assert.equal(base.schedules['5/2'].baseRoster, 10);
  assert.equal(base.schedules['5/2'].reserveRoster, 12);
  assert.equal(base.schedules['6/1'].baseRoster, 8);
  assert.equal(base.schedules['6/1'].reserveRoster, 10);
});

test('getShiftScenario classifies deficit, balance, reserve and computes integer-shift rosters', () => {
  const s6 = getShiftScenario(6, '5/2');
  assert.equal(s6.status, 'deficit');
  assert.equal(s6.statusLabel, 'Дефицит');
  assert.equal(s6.hoursPerManager, 8);
  assert.equal(s6.capacityDeltaHours, -6);

  const s7 = getShiftScenario(7, '5/2');
  assert.equal(s7.status, 'balance');
  assert.equal(s7.statusLabel, 'Баланс');
  assert.equal(s7.hoursPerManager, 6.9);
  assert.equal(s7.capacityDeltaHours, 1);
  assert.equal(s7.scenarioBaseRoster, 10);
  assert.equal(s7.scenarioReserveRoster, 12);

  const s7SixOne = getShiftScenario(7, '6/1');
  assert.equal(s7SixOne.scenarioBaseRoster, 9);
  assert.equal(s7SixOne.scenarioReserveRoster, 11);

  const s8 = getShiftScenario(8, '5/2');
  assert.equal(s8.status, 'balance');
  assert.equal(s8.hoursPerManager, 6);
  assert.equal(s8.capacityDeltaHours, 8);

  const s9 = getShiftScenario(9, '5/2');
  assert.equal(s9.status, 'reserve');
  assert.equal(s9.statusLabel, 'Резерв');
  assert.equal(s9.hoursPerManager, 5.3);
  assert.equal(s9.capacityDeltaHours, 15);
});

test('review focus: clamps out-of-range/decimal/NaN shift inputs and rejects unknown ids', () => {
  assert.equal(getShiftScenario(0, '5/2').managersOnShift, 4);
  assert.equal(getShiftScenario(99, '5/2').managersOnShift, 12);
  assert.equal(getShiftScenario(7.6, '5/2').managersOnShift, 8);
  assert.equal(getShiftScenario(Number.NaN, 'invalid').managersOnShift, 7);
  assert.equal(getShiftScenario(Number.NaN, 'invalid').scheduleId, '5/2');

  assert.throws(() => getPeriodSnapshot('september'), RangeError);
  assert.throws(() => getFunnelMetrics('cold', 'august'), RangeError);
});
```

- [ ] **Step 3: Run tests to verify they fail**

Run: `npm test`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../src/calculations.js`.

- [ ] **Step 4: Implement `src/data.js` and `src/calculations.js`**

- Create `src/data.js` with `Object.freeze` constants matching all brief values exactly.
- Create `src/calculations.js` implementing all 5 exported functions with consistent 1-decimal rounding helper `round1(n) = Math.round(n * 10) / 10` and integer percentage helper `Math.round(...)`.

- [ ] **Step 5: Run tests to verify all pass**

Run: `npm test`
Expected: PASS (6/6 tests passing, 0 failures).

- [ ] **Step 6: Commit**

```bash
git add package.json docs/ src/data.js src/calculations.js tests/calculations.test.js
git commit -m "feat: add NovaSkill dataset, staffing calculations, and unit tests"
```

---

### Task 2: Pure SVG Visualization & Funnel Markup Builders (TDD)

**Files:**
- Create: `src/charts.js`
- Test: `tests/charts.test.js`

**Interfaces:**
- Consumes: `PERIODS`, `LAUNCH_PEAKS` from `src/data.js`; `getTimingConcentration`, `getFunnelMetrics` from `src/calculations.js`
- Produces (`src/charts.js`):
  - `renderTrendChartSvg(activePeriodId)` → SVG string (`<svg role="img" ... viewBox="0 0 640 260">`) showing monthly warm contacts bars (`92`, `127`, `176`), hot requests overlay series (`9`, `14`, `18`), clickable period groups (`data-period="june|july|august"`), and visual highlight (`data-active="true"`) on `activePeriodId`.
  - `renderEveningPeakSvg()` → SVG string (`<svg role="img" ... viewBox="0 0 600 185">`) showing the data-faithful 24-hour step-density timeline (`00:00–18:30`, highlighted `18:30–22:30` block with `64%` / `16,0%/ч` / `8,9×`, `22:30–24:00`).
  - `renderFunnelBarsHtml(funnelMetrics)` → HTML string rendering the 4 funnel stages (`Входящий поток (100)` → `Начали диалог` → `Оформили заказ / внесли деньги` → `Полностью оплатили за 14 дней`) with proportional widths (`style="width: ...%"`), step-to-step conversion badges, and daily expected count for the active period.

- [ ] **Step 1: Write failing tests in `tests/charts.test.js`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  renderTrendChartSvg,
  renderEveningPeakSvg,
  renderFunnelBarsHtml,
} from '../src/charts.js';
import { getFunnelMetrics } from '../src/calculations.js';

test('renderTrendChartSvg outputs valid SVG with all brief values and highlights active period', () => {
  const svg = renderTrendChartSvg('july');
  assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
  assert.ok(!svg.includes('NaN') && !svg.includes('undefined'));
  for (const val of ['92', '127', '176', '9', '14', '18']) {
    assert.ok(svg.includes(val), `expected value ${val} in trend SVG`);
  }
  assert.ok(svg.includes('data-period="july" data-active="true"'));
  assert.ok(svg.includes('data-period="august" data-active="false"'));
});

test('renderEveningPeakSvg renders data-faithful 64% evening block and 8.9x density', () => {
  const svg = renderEveningPeakSvg();
  assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
  assert.ok(!svg.includes('NaN') && !svg.includes('undefined'));
  assert.ok(svg.includes('18:30–22:30'));
  assert.ok(svg.includes('64%'));
  assert.ok(svg.includes('8,9×'));
});

test('renderFunnelBarsHtml renders all 4 stages with exact counts and no NaN', () => {
  const html = renderFunnelBarsHtml(getFunnelMetrics('hot', 'august'));
  assert.ok(!html.includes('NaN') && !html.includes('undefined'));
  for (const val of ['100', '82', '61', '43']) {
    assert.ok(html.includes(val));
  }
  assert.ok(html.includes('7,7'));
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm test`
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../src/charts.js`.

- [ ] **Step 3: Implement `src/charts.js`**

Implement `renderTrendChartSvg`, `renderEveningPeakSvg`, and `renderFunnelBarsHtml` using crisp Russian number formatting (comma decimal separator via a local `fmtRu` helper), explicit `viewBox` dimensions, semantic ARIA labels, and zero hardcoded contradictions.

- [ ] **Step 4: Run tests to verify all pass**

Run: `npm test`
Expected: PASS (all calculation + chart tests passing).

- [ ] **Step 5: Commit**

```bash
git add src/charts.js tests/charts.test.js
git commit -m "feat: add pure SVG trend, evening-peak, and funnel builders"
```

---

### Task 3: Executive UI (`index.html`, `styles.css`, `src/app.js`, `README.md`) & Live Browser Verification

**Files:**
- Create: `index.html`
- Create: `styles.css`
- Create: `src/app.js`
- Create: `README.md`

**Interfaces:**
- Consumes: `src/data.js`, `src/calculations.js`, `src/charts.js`
- Produces: Complete 6-section interactive single-page landing report with zero dead buttons, accessible recommendation modal, and responsive layout (`360px` to `1440px`).

- [ ] **Step 1: Build semantic `index.html`**

Create the 6-block executive page with relative links (`./styles.css`, `./src/app.js`):
1. **Hero & Executive Verdict** (title, verdict banner, 4 reactive KPI cards, `Показать рекомендацию` primary button, `К расчёту штата` anchor button).
2. **Динамика потока и пики запусков** (Period switcher `Июнь | Июль | Август`, trend SVG container, contextual ratio/growth badges, 2-day launch peak strip `420 / 690 / 86`).
3. **Вечерний пик и диагностика аутсорса** (24h step-density SVG `64%` in `18:30–22:30` + `7 дней` + `2 дня`; Outsource activity grid vs SLA metrics `8 ч 40 мин`, `6%`, `34%`, `65%`).
4. **Воронка конверсии** (Funnel switcher `Тёплые контакты | Горячие заявки`, `6,1×` badge, funnel bars container, dynamic daily paid-order projection synced to active month).
5. **Калькулятор загрузки и расчёта штата** (Interactive shift simulator: range slider `4–12`, presets `6/7/8/9/10`, schedule toggle `5/2` vs `6/1`, live status badge `Дефицит`/`Баланс`/`Резерв`, load gauge, hours/manager, capacity delta, scenario roster; PLUS clearly separated 3 static August baseline cards answering `Потребность в смене: 7`, `Базовый штат 5/2: 10` [6/1: 8], `Штат с резервом: 12`).
6. **Управленческий вывод и план перехода** (Outsource vs In-house summary table, 3-stage 4–6 week rollout, second `Показать рекомендацию` CTA).
- Plus accessible Recommendation Modal (`role="dialog"`, `aria-modal="true"`, `hidden` by default, backdrop click + close button + `Escape` handler).

- [ ] **Step 2: Craft executive `styles.css`**

Design an editorial analytics aesthetic (warm alabaster canvas `#F6F7FA`, crisp white cards `#FFFFFF`, 1px cool-slate borders `#E2E8F0`, deep ink `#0F172A`, cobalt `#1D4ED8`, amber/coral `#D97706`/`#DC2626`, emerald `#059669`), `font-variant-numeric: tabular-nums`, clean system + Inter font stack, accessible focus rings, smooth state transitions, and responsive breakpoints down to `360px` with zero horizontal overflow.

- [ ] **Step 3: Wire reactive state and accessibility in `src/app.js`**

Manage central state `{ periodId: 'august', funnelType: 'hot', managersOnShift: 7, scheduleId: '5/2', modalOpen: false }`:
- Bind Period Switcher buttons AND clickable month columns in the trend SVG.
- Bind Funnel Switcher buttons.
- Bind Scenario range slider, preset buttons (`6, 7, 8, 9, 10`), and schedule toggle (`5/2`, `6/1`).
- Bind both `Показать рекомендацию` buttons, modal close button, backdrop click, `Escape` key, and focus return to triggering element.
- Re-render all affected views deterministically from pure calculation & chart functions.

- [ ] **Step 4: Write `README.md`**

Document project purpose, live GitHub Pages URL (`https://eggarys.github.io/novaskill-sales-report/`), local preview command, and `npm test`.

- [ ] **Step 5: Run unit tests + verify live UI in browser at `1280×800` and `360×800`**

- Run `npm test` (expect 100% pass).
- Verify no root-absolute `/styles.css` or `/src/` links exist in `index.html`.
- Start a brief local static server and verify via browser subagent (or Playwright/headless check) at both desktop (`1280px`) and mobile (`360px`) viewports:
  - Zero console errors, zero 404s.
  - `scrollWidth <= innerWidth` on `360px`.
  - Exercise all 4 interactives (switch `Июнь`→`Август`, switch `Тёплые`→`Горячие`, move slider across `6`→`7`→`9` verifying `Дефицит`→`Баланс`→`Резерв`, open and close `Показать рекомендацию` modal).

- [ ] **Step 6: Commit**

```bash
git add index.html styles.css src/app.js README.md
git commit -m "feat: build responsive 6-block NovaSkill landing report with all interactives"
```

---

### Task 4: Publish to GitHub & Enable GitHub Pages

**Files:**
- None (GitHub remote & Pages configuration)

**Interfaces:**
- Consumes: Clean verified `main` branch in `C:\Users\user\.gemini\antigravity\scratch\novaskill-sales-report`
- Produces:
  - Public repository URL: `https://github.com/eggarys/novaskill-sales-report`
  - Public GitHub Pages URL: `https://eggarys.github.io/novaskill-sales-report/`

- [ ] **Step 1: Verify `gh` authentication via GitHub plugin launcher**

Run: `& "C:\Users\user\.gemini\config\plugins\github\skills\github\scripts\gh.cmd" api user --jq .login`
Expected: `eggarys`

- [ ] **Step 2: Create public repo `eggarys/novaskill-sales-report` and push `main`**

- Create repo with `gh repo create novaskill-sales-report --public --description "NovaSkill — интерактивный лендинг-отчёт для решения о собственном отделе продаж"`.
- Push local `main` branch to `https://github.com/eggarys/novaskill-sales-report.git` (or upload via `gh` / git).

- [ ] **Step 3: Enable GitHub Pages on `main` branch root `/`**

Run: `gh api -X POST repos/eggarys/novaskill-sales-report/pages -f source[branch]=main -f source[path]=/`
Poll Pages status (`gh api repos/eggarys/novaskill-sales-report/pages --jq .status`) until built, then verify live URL `https://eggarys.github.io/novaskill-sales-report/` loads with HTTP 200 and renders cleanly without console errors.

---

### Task 5: Create & Format Google Sheet Deliverable («Задание №1»)

**Files:**
- None (Google Sheet created via `gsheets` CLI under `eggar4356@gmail.com`)

**Interfaces:**
- Consumes: Verified live GitHub Pages URL & GitHub repository URL from Task 4
- Produces: Formatted Google Sheet `NovaSkill — Тестовое задание (Отдел продаж)` with tab `Задание №1` containing all 4 required deliverable rows.

- [ ] **Step 1: Check `gsheets` CLI availability**

Run: `gsheets --version` (or initialize once via skill script if not yet on PATH).

- [ ] **Step 2: Create spreadsheet and rename default tab to `Задание №1`**

- `gsheets mutate create --title "NovaSkill — Тестовое задание (Отдел продаж)"`
- `gsheets mutate rename-sheet <SPREADSHEET_ID> --sheet-id 0 --title "Задание №1"`

- [ ] **Step 3: Populate all 4 required deliverable rows**

Write structured 2-column table (`Поле` | `Значение`) to `'Задание №1'!A1:B6`:
1. Header: `Параметр` | `Результат (Задание №1 — NovaSkill)`
2. `1. Ссылка на опубликованную страницу (без регистрации)` | `https://eggarys.github.io/novaskill-sales-report/`
3. `2. Ссылка на исходный код` | `https://github.com/eggarys/novaskill-sales-report`
4. `3. Краткий управленческий вывод` | 3-sentence executive conclusion matching the landing page verbatim: *"Переходить на собственный отдел продаж стоит поэтапно (за 4–6 недель): за 3 месяца поток почти удвоился (92 → 176 тёплых и 9 → 18 горячих заявок/день, пики запусков до 690 контактов и 86 горячих), а текущий аутсорс проваливает вечернее окно 18:30–22:30 (64% потока) с медианой первого касания 8 ч 40 мин и лишь 6% ответов за 15 минут. Поскольку горячие заявки конвертируются в полную оплату в 6,1× лучше тёплых (43% против 7%), задержки напрямую сжигают выручку. Рекомендуемый штат для 48 полезных часов/день при графике 5/2 — 10 человек базово (минимум 7 в смене) и 12 человек с резервом на отпуска, болезни и 2-дневные пики запусков."*
5. `4. Фактическое время работы и использованные AI-инструменты` | Actual elapsed minutes + `Google Antigravity (Gemini + Superpowers workflow), HTML5/CSS3/ES Modules + custom SVG + node:test, GitHub Pages, Google Sheets CLI`.

- [ ] **Step 4: Format spreadsheet & verify contents**

- Format header row (bold, navy `#0F172A` background, white text), column A bold/slate tint, wrap text on column B, set widths (`A: 340px`, `B: 680px`), add clean borders, freeze row 1.
- Verify with `gsheets readonly read-all <SPREADSHEET_ID>` that all 4 points are present, intact, and accurately formatted.
