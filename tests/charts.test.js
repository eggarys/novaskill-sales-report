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
