export const PERIODS = Object.freeze([
  Object.freeze({
    id: 'june',
    label: 'Июнь',
    dativeLabel: 'июню',
    shortLabel: 'Июн',
    warmPerDay: 92,
    hotPerDay: 9,
  }),
  Object.freeze({
    id: 'july',
    label: 'Июль',
    dativeLabel: 'июлю',
    shortLabel: 'Июл',
    warmPerDay: 127,
    hotPerDay: 14,
  }),
  Object.freeze({
    id: 'august',
    label: 'Август',
    dativeLabel: 'августу',
    shortLabel: 'Авг',
    warmPerDay: 176,
    hotPerDay: 18,
  }),
]);

export const LAUNCH_PEAKS = Object.freeze({
  avgWarm: 420,
  maxWarm: 690,
  maxHot: 86,
  durationDays: 2,
});

export const TIMING = Object.freeze({
  eveningSharePct: 64,
  eveningWindow: '18:30–22:30',
  eveningHours: 4,
  restHours: 20,
  workDaysPerWeek: 7,
});

export const OUTSOURCE = Object.freeze({
  roster: 12,
  avgOnShift: 9.2,
  callsPerManager: 96,
  messagesPerManager: 118,
  phoneMinutesPerDay: 128,
  loggedHoursPerManager: 6.2,
  medianFirstTouch: '8 ч 40 мин',
  medianFirstTouchMinutes: 520,
  reply15MinPct: 6,
  reply3HoursPct: 34,
  autoFirstReplyPct: 65,
});

export const FUNNELS = Object.freeze({
  warm: Object.freeze({
    id: 'warm',
    label: 'Тёплые контакты',
    stages: Object.freeze([
      Object.freeze({ id: 'entry', label: 'Входящие обращения (база)', per100: 100 }),
      Object.freeze({ id: 'dialog', label: 'Начали диалог', per100: 64 }),
      Object.freeze({ id: 'order', label: 'Оформили заказ или внесли деньги', per100: 18 }),
      Object.freeze({ id: 'paid', label: 'Полностью оплатили за 14 дней', per100: 7 }),
    ]),
  }),
  hot: Object.freeze({
    id: 'hot',
    label: 'Горячие заявки',
    stages: Object.freeze([
      Object.freeze({ id: 'entry', label: 'Входящие горячие заявки (база)', per100: 100 }),
      Object.freeze({ id: 'dialog', label: 'Начали диалог', per100: 82 }),
      Object.freeze({ id: 'order', label: 'Оформили заказ или внесли деньги', per100: 61 }),
      Object.freeze({ id: 'paid', label: 'Полностью оплатили за 14 дней', per100: 43 }),
    ]),
  }),
});

export const STAFFING_ASSUMPTIONS = Object.freeze({
  dailyUsefulHours: 48,
  usefulHoursPerShift: 7,
  workDaysPerWeek: 7,
  reserveMultiplier: 1.2,
  minManagersOnShift: 4,
  maxManagersOnShift: 12,
  defaultManagersOnShift: 7,
  schedules: Object.freeze({
    '5/2': Object.freeze({
      id: '5/2',
      label: '5/2 (5 смен/нед)',
      shiftsPerWeek: 5,
    }),
    '6/1': Object.freeze({
      id: '6/1',
      label: '6/1 (6 смен/нед)',
      shiftsPerWeek: 6,
    }),
  }),
});
