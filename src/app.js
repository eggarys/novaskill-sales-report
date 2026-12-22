import {
  getPeriodSnapshot,
  getFunnelMetrics,
  getShiftScenario,
} from './calculations.js';
import {
  formatRuNumber,
  renderTrendChartSvg,
  renderEveningPeakSvg,
  renderFunnelBarsHtml,
} from './charts.js';

const state = {
  periodId: 'august',
  funnelType: 'hot',
  managersOnShift: 7,
  scheduleId: '5/2',
  modalOpen: false,
  lastModalTrigger: null,
  hasInitialized: false,
};

const prefersReducedMotion =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function pulseElement(el) {
  if (!el || !state.hasInitialized || prefersReducedMotion) return;
  el.classList.remove('value-pop');
  void el.offsetWidth;
  el.classList.add('value-pop');
}

function setActiveButtons(selector, attrName, activeValue) {
  document.querySelectorAll(selector).forEach((btn) => {
    const isActive = btn.getAttribute(attrName) === String(activeValue);
    btn.classList.toggle('is-active', isActive);
    if (btn.hasAttribute('aria-pressed')) {
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    }
  });
}

function renderPeriodSection() {
  const snap = getPeriodSnapshot(state.periodId);

  document.getElementById('hero-active-period-pill').textContent = `Период: ${snap.label}`;

  const warmEl = document.getElementById('kpi-warm-value');
  warmEl.textContent = String(snap.warmPerDay);
  pulseElement(warmEl);

  document.getElementById('kpi-warm-delta').textContent =
    snap.warmGrowthPct === 0 ? 'Базовый месяц' : `+${snap.warmGrowthPct}% к июню`;

  const hotEl = document.getElementById('kpi-hot-value');
  hotEl.textContent = String(snap.hotPerDay);
  pulseElement(hotEl);

  document.getElementById('kpi-hot-delta').textContent =
    snap.hotGrowthPct === 0 ? 'Базовый месяц' : `+${snap.hotGrowthPct}% к июню`;
  document.getElementById('kpi-hot-sub').textContent = `1 горячая на ${formatRuNumber(snap.warmPerHot, 1)} тёплых`;

  const growthCopy =
    snap.id === 'june'
      ? 'Отправная точка наблюдения (июнь 2026).'
      : `Рост к июню: +${snap.warmGrowthPct}% по тёплым и +${snap.hotGrowthPct}% по горячим заявкам.`;

  document.getElementById('period-insight-title').textContent =
    snap.id === 'august'
      ? 'Август 2026: базовый ориентир для расчёта штата'
      : `${snap.label} 2026: срез входящего потока`;
  document.getElementById('period-insight-body').textContent =
    `${snap.warmPerDay} тёплых контактов и ${snap.hotPerDay} горячих заявок в день. ${growthCopy} На 1 горячую заявку приходится ${formatRuNumber(snap.warmPerHot, 1)} тёплого контакта.`;

  document.getElementById('peak-avg-mult').textContent = `×${formatRuNumber(snap.launchAvgWarmMultiple, 1)} к ${snap.dativeLabel}`;
  document.getElementById('peak-max-mult').textContent = `×${formatRuNumber(snap.launchPeakWarmMultiple, 1)} к ${snap.dativeLabel}`;
  document.getElementById('peak-hot-mult').textContent = `×${formatRuNumber(snap.launchPeakHotMultiple, 1)} к ${snap.dativeLabel}`;

  const trendContainer = document.getElementById('trend-chart');
  trendContainer.innerHTML = renderTrendChartSvg(state.periodId);

  trendContainer.querySelectorAll('.trend-group').forEach((group) => {
    const period = group.getAttribute('data-period');
    group.addEventListener('click', () => selectPeriod(period));
    group.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectPeriod(period, { restoreFocus: true });
      }
    });
  });

  setActiveButtons('[data-period-btn]', 'data-period-btn', state.periodId);
}

function renderFunnelSection() {
  const funnel = getFunnelMetrics(state.funnelType, state.periodId);
  document.getElementById('funnel-ratio-pill').textContent =
    `43% против 7% в полную оплату за 14 дней (×${formatRuNumber(funnel.hotVsWarmMultiple, 1)})`;
  document.getElementById('funnel-sync-note').innerHTML =
    `Расчёт дневного объёма синхронизирован с выбранным периодом: <strong>${funnel.periodLabel}</strong>`;
  document.getElementById('funnel-bars').innerHTML = renderFunnelBarsHtml(funnel);

  const summary = document.getElementById('funnel-summary');
  if (funnel.type === 'hot') {
    summary.innerHTML =
      `<strong>Вывод по горячим заявкам (${funnel.periodLabel}):</strong> из <strong>${funnel.dailyEntry}</strong> горячих заявок в день до диалога доходят <strong>~${formatRuNumber(funnel.dailyDialogs, 1)}</strong>, до заказа <strong>~${formatRuNumber(funnel.dailyOrders, 1)}</strong> и до полной оплаты <strong>~${formatRuNumber(funnel.dailyPaid, 1)}</strong>. В 2-дневный пик (86 горячих/день) потеря скорости ответа стоит до <strong>~37 оплат в день</strong>.`;
  } else {
    summary.innerHTML =
      `<strong>Вывод по тёплым контактам (${funnel.periodLabel}):</strong> из <strong>${funnel.dailyEntry}</strong> новых контактов в день диалог начинают <strong>~${formatRuNumber(funnel.dailyDialogs, 1)}</strong>, заказ оформляют <strong>~${formatRuNumber(funnel.dailyOrders, 1)}</strong>, полностью оплачивают <strong>~${formatRuNumber(funnel.dailyPaid, 1)}</strong>. Тёплая база требует системного дожима, но приоритет №1 по SLA — горячие заявки.`;
  }

  setActiveButtons('[data-funnel-btn]', 'data-funnel-btn', state.funnelType);
}

function renderStaffingSection() {
  const sc = getShiftScenario(state.managersOnShift, state.scheduleId);

  const managersEl = document.getElementById('scenario-managers');
  managersEl.textContent = String(sc.managersOnShift);
  pulseElement(managersEl);

  document.getElementById('shift-slider').value = String(sc.managersOnShift);

  const badge = document.getElementById('scenario-status-badge');
  badge.textContent = sc.statusLabel;
  badge.className = `status-badge status-badge--${sc.status}`;

  document.getElementById('scenario-load-text').textContent =
    `${formatRuNumber(sc.hoursPerManager, 1)} ч / смену (${sc.utilizationPct}%)`;

  const visualPct = Math.min(100, Math.round((sc.utilizationPct / 125) * 100));
  const bar = document.getElementById('scenario-load-bar');
  bar.style.width = `${visualPct}%`;
  bar.className = `load-gauge-fill load-gauge-fill--${sc.status}`;

  document.getElementById('scenario-hint').textContent = sc.statusHint;

  const deltaSign = sc.capacityDeltaHours > 0 ? '+' : '';
  document.getElementById('scenario-delta').textContent = `${deltaSign}${sc.capacityDeltaHours} ч`;
  document.getElementById('scenario-capacity').textContent =
    `Ёмкость: ${sc.dailyCapacityHours} ч при потребности 48 ч`;

  document.getElementById('scenario-n-inline').textContent = String(sc.managersOnShift);
  document.getElementById('scenario-schedule-inline').textContent = sc.scheduleId;

  const rosterEl = document.getElementById('scenario-roster');
  rosterEl.textContent = `${sc.scenarioBaseRoster} чел.`;
  pulseElement(rosterEl);

  document.getElementById('scenario-roster-reserve').textContent =
    `С резервом +20%: ${sc.scenarioReserveRoster} чел.`;

  setActiveButtons('[data-schedule-btn]', 'data-schedule-btn', sc.scheduleId);
  setActiveButtons('[data-preset-managers]', 'data-preset-managers', sc.managersOnShift);
}

function selectPeriod(periodId, { restoreFocus = false } = {}) {
  state.periodId = periodId;
  renderPeriodSection();
  renderFunnelSection();
  if (restoreFocus) {
    const activeGroup = document.querySelector(`.trend-group[data-period="${periodId}"]`);
    if (activeGroup && typeof activeGroup.focus === 'function') {
      activeGroup.focus();
    }
  }
}

function selectFunnel(funnelType) {
  state.funnelType = funnelType;
  renderFunnelSection();
}

function setManagersOnShift(count) {
  state.managersOnShift = Number(count);
  renderStaffingSection();
}

function setSchedule(scheduleId) {
  state.scheduleId = scheduleId;
  renderStaffingSection();
}

function openModal(triggerEl) {
  const modal = document.getElementById('recommendation-modal');
  const shell = document.querySelector('.page-shell');
  state.modalOpen = true;
  state.lastModalTrigger = triggerEl || document.activeElement;
  modal.hidden = false;
  if (shell) {
    shell.inert = true;
  }
  document.body.classList.add('modal-open');
  document.getElementById('modal-close-btn').focus();
}

function closeModal() {
  if (!state.modalOpen) return;
  const modal = document.getElementById('recommendation-modal');
  const shell = document.querySelector('.page-shell');
  state.modalOpen = false;
  modal.hidden = true;
  if (shell) {
    shell.inert = false;
  }
  document.body.classList.remove('modal-open');
  if (state.lastModalTrigger && typeof state.lastModalTrigger.focus === 'function') {
    state.lastModalTrigger.focus();
  }
}

/* Scroll-triggered lazy image loading with shimmer-to-crisp reveal */
function loadLazyFrame(frame) {
  const img = frame.querySelector('img.lazy-art[data-src]');
  if (!img) return;
  const src = img.getAttribute('data-src');
  if (!src) return;

  const markLoaded = () => {
    frame.classList.add('is-loaded');
  };

  img.addEventListener('load', markLoaded, { once: true });
  img.addEventListener('error', markLoaded, { once: true });
  img.src = src;
  img.removeAttribute('data-src');

  if (img.complete && img.naturalWidth > 0) {
    markLoaded();
  }
}

function initLazyImages() {
  const frames = [...document.querySelectorAll('[data-lazy-frame]')];
  if (!frames.length) return;

  if (!('IntersectionObserver' in window)) {
    frames.forEach(loadLazyFrame);
    return;
  }

  const imageObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          loadLazyFrame(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '160px 0px', threshold: 0.01 },
  );

  frames.forEach((frame) => imageObserver.observe(frame));
}

/* Scroll-triggered section reveal choreography */
function initScrollReveal() {
  const targets = [...document.querySelectorAll('.reveal')];
  if (!targets.length) return;

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: '0px 0px -32px 0px' },
  );

  targets.forEach((el) => revealObserver.observe(el));
}

/* Subtle hero scroll parallax & sticky nav elevation */
function initScrollEffects() {
  const nav = document.getElementById('studio-nav');
  const heroWrap = document.getElementById('hero-parallax-wrap');
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      const y = window.scrollY || 0;
      if (nav) {
        nav.classList.toggle('is-scrolled', y > 18);
      }
      if (heroWrap && !prefersReducedMotion && y < 700) {
        const shift = Math.min(26, y * 0.06);
        heroWrap.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      }
      ticking = false;
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function init() {
  document.getElementById('evening-chart').innerHTML = renderEveningPeakSvg();

  // Interactive #1: Period switcher
  document.querySelectorAll('[data-period-btn]').forEach((btn) => {
    btn.addEventListener('click', () => selectPeriod(btn.getAttribute('data-period-btn')));
  });

  // Interactive #2: Funnel switcher
  document.querySelectorAll('[data-funnel-btn]').forEach((btn) => {
    btn.addEventListener('click', () => selectFunnel(btn.getAttribute('data-funnel-btn')));
  });

  // Interactive #3: Managers-on-shift slider, presets & schedule toggle
  document.getElementById('shift-slider').addEventListener('input', (event) => {
    setManagersOnShift(event.target.value);
  });

  document.querySelectorAll('[data-preset-managers]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setManagersOnShift(btn.getAttribute('data-preset-managers'));
    });
  });

  document.querySelectorAll('[data-schedule-btn]').forEach((btn) => {
    btn.addEventListener('click', () => setSchedule(btn.getAttribute('data-schedule-btn')));
  });

  // Interactive #4: Show Recommendation modal
  document.querySelectorAll('[data-open-recommendation]').forEach((btn) => {
    btn.addEventListener('click', () => openModal(btn));
  });

  document.getElementById('modal-close-btn').addEventListener('click', closeModal);
  document.getElementById('modal-confirm-btn').addEventListener('click', closeModal);
  document.getElementById('recommendation-modal').addEventListener('click', (event) => {
    if (event.target.id === 'recommendation-modal') {
      closeModal();
    }
  });
  document.addEventListener('keydown', (event) => {
    if (!state.modalOpen) return;
    if (event.key === 'Escape') {
      closeModal();
      return;
    }
    if (event.key === 'Tab') {
      const first = document.getElementById('modal-close-btn');
      const last = document.getElementById('modal-confirm-btn');
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  renderPeriodSection();
  renderFunnelSection();
  renderStaffingSection();
  state.hasInitialized = true;

  initLazyImages();
  initScrollReveal();
  initScrollEffects();
}

init();
