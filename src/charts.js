import { PERIODS } from './data.js';
import { getTimingConcentration } from './calculations.js';

export function formatRuNumber(value, decimals = 1) {
  if (Number.isInteger(value) && decimals === 0) {
    return String(value);
  }
  const fixed = Number(value).toFixed(decimals);
  return fixed.replace('.', ',');
}

export function renderTrendChartSvg(activePeriodId) {
  const width = 640;
  const height = 264;
  const padLeft = 46;
  const padRight = 46;
  const padTop = 36;
  const padBottom = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const warmMax = 200;
  const hotMax = 28;
  const colWidth = plotW / PERIODS.length;
  const barW = 72;

  const gridLevels = [0, 50, 100, 150, 200];
  const gridLines = gridLevels
    .map((val) => {
      const y = padTop + plotH - (val / warmMax) * plotH;
      return `
        <line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="${val === 0 ? '0' : '4 4'}" />
        <text x="${padLeft - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#64748B" font-size="11" font-weight="500">${val}</text>
      `;
    })
    .join('');

  const hotPoints = PERIODS.map((p, idx) => {
    const cx = padLeft + colWidth * idx + colWidth / 2;
    const cy = padTop + plotH - (p.hotPerDay / hotMax) * plotH;
    return { cx, cy, period: p };
  });

  const polylinePoints = hotPoints.map((pt) => `${pt.cx.toFixed(1)},${pt.cy.toFixed(1)}`).join(' ');

  const groups = PERIODS.map((p, idx) => {
    const isActive = p.id === activePeriodId;
    const cx = padLeft + colWidth * idx + colWidth / 2;
    const barH = (p.warmPerDay / warmMax) * plotH;
    const barX = cx - barW / 2;
    const barY = padTop + plotH - barH;
    const hotY = hotPoints[idx].cy;

    const barFill = isActive ? '#1C1E21' : '#D5DCE6';
    const warmTextFill = isActive ? '#1C1E21' : '#5A6373';
    const hotDotFill = isActive ? '#F2684B' : '#FA846B';
    const hotBadgeFill = isActive ? '#FFF1ED' : '#FFF8F6';
    const hotBadgeStroke = isActive ? '#F2684B' : '#FBC4B7';

    return `
      <g class="trend-group" data-period="${p.id}" data-active="${isActive ? 'true' : 'false'}" role="button" tabindex="0" aria-label="${p.label}: ${p.warmPerDay} тёплых контактов, ${p.hotPerDay} горячих заявок в день">
        <rect x="${(cx - colWidth / 2 + 8).toFixed(1)}" y="${padTop - 16}" width="${(colWidth - 16).toFixed(1)}" height="${plotH + 54}" rx="14" fill="${isActive ? 'rgba(250, 132, 107, 0.08)' : 'transparent'}" stroke="${isActive ? 'rgba(250, 132, 107, 0.42)' : 'transparent'}" stroke-width="1" />
        <rect x="${barX.toFixed(1)}" y="${barY.toFixed(1)}" width="${barW}" height="${barH.toFixed(1)}" rx="10" fill="${barFill}" />
        <text x="${cx.toFixed(1)}" y="${(barY - 10).toFixed(1)}" text-anchor="middle" fill="${warmTextFill}" font-size="14" font-weight="700">${p.warmPerDay}</text>
        <text x="${cx.toFixed(1)}" y="${(padTop + plotH + 22).toFixed(1)}" text-anchor="middle" fill="${isActive ? '#1C1E21' : '#5A6373'}" font-size="13" font-weight="${isActive ? '700' : '500'}">${p.label}</text>
        <circle cx="${cx.toFixed(1)}" cy="${hotY.toFixed(1)}" r="${isActive ? '6.5' : '5'}" fill="#FFFFFF" stroke="${hotDotFill}" stroke-width="${isActive ? '3.5' : '2.5'}" />
        <g transform="translate(${(cx + 12).toFixed(1)}, ${(hotY - 11).toFixed(1)})">
          <rect x="0" y="0" width="44" height="22" rx="11" fill="${hotBadgeFill}" stroke="${hotBadgeStroke}" stroke-width="1" />
          <text x="22" y="15" text-anchor="middle" fill="#B83E26" font-size="11.5" font-weight="700">${p.hotPerDay}</text>
        </g>
      </g>
    `;
  }).join('');

  return `<svg class="chart-svg" role="group" aria-label="Динамика тёплых контактов и горячих заявок за июнь–август 2026" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <title>Динамика обращений: июнь–август 2026</title>
    <desc>Тёплые контакты выросли с 92 до 176 в день (+91%), горячие заявки — с 9 до 18 в день (+100%).</desc>
    ${gridLines}
    <polyline points="${polylinePoints}" fill="none" stroke="#F2684B" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
    ${groups}
    <text x="${width - padRight}" y="16" text-anchor="end" fill="#D94E34" font-size="11" font-weight="600">Горячие заявки / день</text>
    <text x="${padLeft}" y="16" text-anchor="start" fill="#1C1E21" font-size="11" font-weight="600">Тёплые контакты / день</text>
  </svg>`;
}

export function renderEveningPeakSvg() {
  const timing = getTimingConcentration();
  const width = 600;
  const height = 185;
  const padLeft = 24;
  const padRight = 18;
  const baselineY = 142;
  const maxBarH = 92;
  const trackW = width - padLeft - padRight;

  const toX = (hour) => padLeft + (hour / 24) * trackW;
  const maxRate = 18;
  const restH = (timing.restRatePerHour / maxRate) * maxBarH;
  const peakH = (timing.eveningRatePerHour / maxRate) * maxBarH;

  const x0 = toX(0);
  const xStart = toX(18.5);
  const xEnd = toX(22.5);
  const x24 = toX(24);
  const peakCenter = (xStart + xEnd) / 2;

  const ticks = [
    { hour: 0, label: '00:00' },
    { hour: 6, label: '06:00' },
    { hour: 12, label: '12:00' },
    { hour: 18.5, label: '18:30', accent: true },
    { hour: 22.5, label: '22:30', accent: true },
    { hour: 24, label: '24:00' },
  ];

  const tickMarkup = ticks
    .map((tick) => {
      const tx = toX(tick.hour);
      const is2230 = tick.hour === 22.5;
      const textX = is2230 ? tx - 6 : tx;
      const anchor =
        tick.hour === 0 ? 'start' : tick.hour === 24 || is2230 ? 'end' : 'middle';
      return `
        <line x1="${tx.toFixed(1)}" y1="${baselineY}" x2="${tx.toFixed(1)}" y2="${baselineY + 6}" stroke="${tick.accent ? '#F2684B' : '#94A3B8'}" stroke-width="${tick.accent ? '2' : '1'}" />
        <text x="${textX.toFixed(1)}" y="${baselineY + 22}" text-anchor="${anchor}" fill="${tick.accent ? '#D94E34' : '#64748B'}" font-size="11" font-weight="${tick.accent ? '700' : '500'}">${tick.label}</text>
      `;
    })
    .join('');

  const restRateText = `${formatRuNumber(timing.restRatePerHour, 1)}%/ч`;
  const peakRateText = `${formatRuNumber(timing.eveningRatePerHour, 1)}%/ч`;
  const multText = `${formatRuNumber(timing.concentrationMultiple, 1)}×`;

  const badgeW = 248;
  const badgeX = Math.min(width - padRight - badgeW, Math.max(padLeft, peakCenter - badgeW / 2));

  return `<svg class="chart-svg" role="img" aria-label="Суточный профиль обращений: 64% контактов приходят с 18:30 до 22:30" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <title>Распределение входящего потока в течение суток</title>
    <desc>С 18:30 до 22:30 приходит 64% обращений (16,0% в час), в остальные 20 часов — 36% (1,8% в час), плотность выше в 8,9 раза.</desc>
    <rect x="${x0.toFixed(1)}" y="${(baselineY - restH).toFixed(1)}" width="${(xStart - x0).toFixed(1)}" height="${restH.toFixed(1)}" rx="5" fill="#D5DCE6" />
    <rect x="${xStart.toFixed(1)}" y="${(baselineY - peakH).toFixed(1)}" width="${(xEnd - xStart).toFixed(1)}" height="${peakH.toFixed(1)}" rx="8" fill="#FA846B" />
    <rect x="${xEnd.toFixed(1)}" y="${(baselineY - restH).toFixed(1)}" width="${(x24 - xEnd).toFixed(1)}" height="${restH.toFixed(1)}" rx="5" fill="#D5DCE6" />
    <line x1="${x0}" y1="${baselineY}" x2="${x24}" y2="${baselineY}" stroke="#94A3B8" stroke-width="1.5" />
    <text x="${((x0 + xStart) / 2).toFixed(1)}" y="${(baselineY - restH - 12).toFixed(1)}" text-anchor="middle" fill="#4E5562" font-size="12" font-weight="600">Остальные 20 часов: 36% потока (${restRateText})</text>
    <g transform="translate(${badgeX.toFixed(1)}, 8)">
      <rect x="0" y="0" width="${badgeW}" height="32" rx="16" fill="#FFF1ED" stroke="#FA846B" stroke-width="1.2" />
      <text x="${(badgeW / 2).toFixed(1)}" y="20" text-anchor="middle" fill="#B83E26" font-size="12" font-weight="700">64% · 18:30–22:30 (${peakRateText}, ${multText})</text>
    </g>
    <line x1="${peakCenter.toFixed(1)}" y1="40" x2="${peakCenter.toFixed(1)}" y2="${(baselineY - peakH - 2).toFixed(1)}" stroke="#FA846B" stroke-width="1.5" stroke-dasharray="3 3" />
    ${tickMarkup}
  </svg>`;
}

export function renderFunnelBarsHtml(funnelMetrics) {
  const accentClass = funnelMetrics.type === 'hot' ? 'funnel-bar--hot' : 'funnel-bar--warm';

  return funnelMetrics.stages
    .map((stage, idx) => {
      const prevBadge =
        idx === 0
          ? '<span class="funnel-step-tag">База 100%</span>'
          : `<span class="funnel-step-tag">→ ${formatRuNumber(stage.pctOfPrev, 1)}% от пред. этапа</span>`;
      const dailyFormatted =
        idx === 0 ? String(stage.dailyCount) : `~${formatRuNumber(stage.dailyCount, 1)}`;

      return `
        <div class="funnel-row" data-stage="${stage.id}">
          <div class="funnel-row-head">
            <span class="funnel-stage-label">${stage.label}</span>
            <div class="funnel-row-metrics">
              ${prevBadge}
              <strong class="funnel-per100">${stage.per100} <span class="muted">из 100</span></strong>
            </div>
          </div>
          <div class="funnel-track" aria-hidden="true">
            <div class="funnel-bar ${accentClass}" style="width: ${stage.per100}%"></div>
          </div>
          <div class="funnel-row-foot">
            <span>Конверсия от входа: <strong>${stage.pctOfEntry}%</strong></span>
            <span>По потоку (${funnelMetrics.periodLabel}): <strong>${dailyFormatted} / день</strong></span>
          </div>
        </div>
      `;
    })
    .join('');
}
