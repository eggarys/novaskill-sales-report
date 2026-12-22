import {
  PERIODS,
  LAUNCH_PEAKS,
  TIMING,
  FUNNELS,
  STAFFING_ASSUMPTIONS,
} from './data.js';

function round1(value) {
  return Math.round(value * 10) / 10;
}

export function getPeriodSnapshot(periodId) {
  const period = PERIODS.find((item) => item.id === periodId);
  if (!period) {
    throw new RangeError(`Unknown periodId: ${periodId}`);
  }
  const base = PERIODS[0];
  return {
    id: period.id,
    label: period.label,
    dativeLabel: period.dativeLabel,
    shortLabel: period.shortLabel,
    warmPerDay: period.warmPerDay,
    hotPerDay: period.hotPerDay,
    warmPerHot: round1(period.warmPerDay / period.hotPerDay),
    warmGrowthPct: Math.round(((period.warmPerDay - base.warmPerDay) / base.warmPerDay) * 100),
    hotGrowthPct: Math.round(((period.hotPerDay - base.hotPerDay) / base.hotPerDay) * 100),
    launchAvgWarmMultiple: round1(LAUNCH_PEAKS.avgWarm / period.warmPerDay),
    launchPeakWarmMultiple: round1(LAUNCH_PEAKS.maxWarm / period.warmPerDay),
    launchPeakHotMultiple: round1(LAUNCH_PEAKS.maxHot / period.hotPerDay),
  };
}

export function getTimingConcentration() {
  const restSharePct = 100 - TIMING.eveningSharePct;
  const eveningRatePerHour = round1(TIMING.eveningSharePct / TIMING.eveningHours);
  const restRatePerHour = round1(restSharePct / TIMING.restHours);
  return {
    eveningSharePct: TIMING.eveningSharePct,
    restSharePct,
    eveningWindow: TIMING.eveningWindow,
    eveningHours: TIMING.eveningHours,
    restHours: TIMING.restHours,
    eveningRatePerHour,
    restRatePerHour,
    concentrationMultiple: round1(eveningRatePerHour / restRatePerHour),
  };
}

export function getFunnelMetrics(funnelType, periodId) {
  if (!Object.hasOwn(FUNNELS, funnelType)) {
    throw new RangeError(`Unknown funnelType: ${funnelType}`);
  }
  const funnel = FUNNELS[funnelType];
  const period = getPeriodSnapshot(periodId);
  const dailyEntry = funnelType === 'hot' ? period.hotPerDay : period.warmPerDay;

  const warmPaid = FUNNELS.warm.stages[FUNNELS.warm.stages.length - 1].per100;
  const hotPaid = FUNNELS.hot.stages[FUNNELS.hot.stages.length - 1].per100;

  const stages = funnel.stages.map((stage, index) => {
    const prev = index === 0 ? stage.per100 : funnel.stages[index - 1].per100;
    return {
      id: stage.id,
      label: stage.label,
      per100: stage.per100,
      pctOfEntry: stage.per100,
      pctOfPrev: index === 0 ? 100 : round1((stage.per100 / prev) * 100),
      dailyCount: round1((dailyEntry * stage.per100) / 100),
    };
  });

  return {
    type: funnel.id,
    label: funnel.label,
    periodId: period.id,
    periodLabel: period.label,
    dailyEntry,
    dailyDialogs: stages[1].dailyCount,
    dailyOrders: stages[2].dailyCount,
    dailyPaid: stages[3].dailyCount,
    hotVsWarmMultiple: round1(hotPaid / warmPaid),
    stages,
  };
}

export function getBaselineStaffing() {
  const {
    dailyUsefulHours,
    usefulHoursPerShift,
    workDaysPerWeek,
    reserveMultiplier,
    schedules,
  } = STAFFING_ASSUMPTIONS;

  const weeklyHours = dailyUsefulHours * workDaysPerWeek;
  const exactShiftNeed = round1(dailyUsefulHours / usefulHoursPerShift);
  const minShiftsPerDay = Math.ceil(dailyUsefulHours / usefulHoursPerShift);

  const scheduleResults = {};
  for (const [id, cfg] of Object.entries(schedules)) {
    const hoursPerWeek = cfg.shiftsPerWeek * usefulHoursPerShift;
    const exactRoster = round1(weeklyHours / hoursPerWeek);
    const baseRoster = Math.ceil(weeklyHours / hoursPerWeek);
    const reserveRoster = Math.ceil(baseRoster * reserveMultiplier);
    scheduleResults[id] = {
      id,
      label: cfg.label,
      shiftsPerWeek: cfg.shiftsPerWeek,
      hoursPerWeek,
      exactRoster,
      baseRoster,
      reserveRoster,
    };
  }

  return {
    dailyHours: dailyUsefulHours,
    hoursPerShift: usefulHoursPerShift,
    daysPerWeek: workDaysPerWeek,
    weeklyHours,
    exactShiftNeed,
    minShiftsPerDay,
    schedules: scheduleResults,
  };
}

export function getShiftScenario(managersOnShift, scheduleId = '5/2') {
  const {
    dailyUsefulHours,
    usefulHoursPerShift,
    workDaysPerWeek,
    reserveMultiplier,
    minManagersOnShift,
    maxManagersOnShift,
    defaultManagersOnShift,
    schedules,
  } = STAFFING_ASSUMPTIONS;

  const numeric = Number(managersOnShift);
  const normalizedManagers = Number.isFinite(numeric)
    ? Math.min(maxManagersOnShift, Math.max(minManagersOnShift, Math.round(numeric)))
    : defaultManagersOnShift;

  const schedule = Object.hasOwn(schedules, scheduleId)
    ? schedules[scheduleId]
    : schedules['5/2'];
  const hoursPerManager = round1(dailyUsefulHours / normalizedManagers);
  const utilizationPct = Math.round((dailyUsefulHours / (normalizedManagers * usefulHoursPerShift)) * 100);
  const dailyCapacityHours = normalizedManagers * usefulHoursPerShift;
  const capacityDeltaHours = dailyCapacityHours - dailyUsefulHours;

  let status;
  let statusLabel;
  let statusHint;

  if (normalizedManagers <= 6) {
    status = 'deficit';
    statusLabel = 'Дефицит';
    statusHint = `Не хватает ${Math.abs(capacityDeltaHours)} ч/день: очередь растёт, вечернее окно 18:30–22:30 проваливается.`;
  } else if (normalizedManagers <= 8) {
    status = 'balance';
    statusLabel = 'Баланс';
    statusHint =
      normalizedManagers === 7
        ? 'Минимум под обычный день августа (98% нормы), но без запаса на болезни и запуски.'
        : 'Комфортная рабочая загрузка (86% нормы) с запасом +8 ч/день на вечерние всплески.';
  } else {
    status = 'reserve';
    statusLabel = 'Резерв';
    statusHint = `Запас мощности +${capacityDeltaHours} ч/день: команда спокойно держит 2-дневные запуски и рост потока.`;
  }

  const scenarioBaseRoster = Math.ceil((normalizedManagers * workDaysPerWeek) / schedule.shiftsPerWeek);
  const scenarioReserveRoster = Math.ceil(scenarioBaseRoster * reserveMultiplier);

  return {
    managersOnShift: normalizedManagers,
    scheduleId: schedule.id,
    scheduleLabel: schedule.label,
    hoursPerManager,
    utilizationPct,
    dailyCapacityHours,
    capacityDeltaHours,
    status,
    statusLabel,
    statusHint,
    scenarioBaseRoster,
    scenarioReserveRoster,
  };
}
