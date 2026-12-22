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

test('final review fix: trend SVG uses role="group", keeps right legend inside bounds, and clears July 127/14 labels', () => {
  const svg = renderTrendChartSvg('july');
  assert.ok(svg.includes('role="group"'), 'interactive SVG must use role="group", not role="img"');
  assert.ok(
    svg.includes('x="594" y="16" text-anchor="end"'),
    'right legend label must be right-aligned inside viewBox at x=594',
  );
  // Extract July warm text y and hot pill translate y to ensure >= 16px separation
  const warmMatch = svg.match(/<text x="320\.0" y="([0-9.]+)"[^>]*>127<\/text>/);
  const pillMatch = svg.match(/translate\(332\.0, ([0-9.]+)\)[\s\S]*?>14<\/text>/);
  assert.ok(warmMatch && pillMatch, 'expected July 127 label and 14 pill');
  const warmY = Number(warmMatch[1]);
  const pillTopY = Number(pillMatch[1]);
  assert.ok(pillTopY - warmY >= 16, `expected >=16px gap between July 127 (y=${warmY}) and 14 pill (y=${pillTopY})`);
});

test('final review fix: evening peak SVG separates 22:30 and 24:00 tick labels cleanly', () => {
  const svg = renderEveningPeakSvg();
  const t2230 = svg.match(/<text x="([0-9.]+)"[^>]*text-anchor="end"[^>]*>22:30<\/text>/);
  const t2400 = svg.match(/<text x="([0-9.]+)"[^>]*text-anchor="end"[^>]*>24:00<\/text>/);
  assert.ok(t2230 && t2400, 'expected right-aligned 22:30 and 24:00 tick labels');
  assert.ok(Number(t2400[1]) - Number(t2230[1]) >= 40, '22:30 and 24:00 anchors must be >=40px apart');
});

test('renderEveningPeakSvg renders data-faithful 64% evening block and 8.9x density', () => {
  const svg = renderEveningPeakSvg();
  assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
  assert.ok(!svg.includes('NaN') && !svg.includes('undefined'));
  assert.ok(svg.includes('18:30–22:30'));
  assert.ok(svg.includes('64%'));
  assert.ok(svg.includes('8,9×'));
  assert.ok(svg.includes('16,0%/ч'));
  assert.ok(svg.includes('1,8%/ч'));
});

test('renderFunnelBarsHtml renders all 4 stages with exact counts and no NaN', () => {
  const html = renderFunnelBarsHtml(getFunnelMetrics('hot', 'august'));
  assert.ok(!html.includes('NaN') && !html.includes('undefined'));
  for (const val of ['100', '82', '61', '43']) {
    assert.ok(html.includes(val));
  }
  assert.ok(html.includes('7,7'));
});
