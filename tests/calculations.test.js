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
  assert.equal(jun.warmPerHot, 10.2);
  assert.equal(jun.warmGrowthPct, 0);
  assert.equal(jun.hotGrowthPct, 0);

  const jul = getPeriodSnapshot('july');
  assert.equal(jul.warmPerDay, 127);
  assert.equal(jul.hotPerDay, 14);
  assert.equal(jul.warmPerHot, 9.1);
  assert.equal(jul.warmGrowthPct, 38);
  assert.equal(jul.hotGrowthPct, 56);

  const aug = getPeriodSnapshot('august');
  assert.equal(aug.warmPerDay, 176);
  assert.equal(aug.hotPerDay, 18);
  assert.equal(aug.warmPerHot, 9.8);
  assert.equal(aug.warmGrowthPct, 91);
  assert.equal(aug.hotGrowthPct, 100);
  assert.equal(aug.launchAvgWarmMultiple, 2.4);
  assert.equal(aug.launchPeakWarmMultiple, 3.9);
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

test('final review fix: exposes Russian dativeLabel on period snapshots', () => {
  assert.equal(getPeriodSnapshot('june').dativeLabel, 'июню');
  assert.equal(getPeriodSnapshot('july').dativeLabel, 'июлю');
  assert.equal(getPeriodSnapshot('august').dativeLabel, 'августу');
});

test('final review fix: prototype keys cannot bypass schedule fallback or funnel RangeError', () => {
  const protoScenario = getShiftScenario(7, 'toString');
  assert.equal(protoScenario.scheduleId, '5/2');
  assert.equal(protoScenario.scenarioBaseRoster, 10);
  assert.equal(protoScenario.scenarioReserveRoster, 12);

  assert.throws(() => getFunnelMetrics('toString', 'august'), RangeError);
  assert.throws(() => getFunnelMetrics('constructor', 'august'), RangeError);
});
