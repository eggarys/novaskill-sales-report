import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const appJs = fs.readFileSync(path.join(root, 'src', 'app.js'), 'utf8');

test('index.html uses only relative asset paths (safe for GitHub Pages subpath)', () => {
  const rootRelativeMatches = [...html.matchAll(/(?:href|src)="\/[^"]+"/g)];
  assert.deepEqual(rootRelativeMatches, []);
  assert.ok(html.includes('href="./styles.css"'));
  assert.ok(html.includes('src="./src/app.js"'));
});

test('every DOM id queried in src/app.js exists in index.html', () => {
  const ids = [...appJs.matchAll(/getElementById\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(ids.length > 10, 'expected DOM ids in app.js');
  const uniqueIds = [...new Set(ids)];
  for (const id of uniqueIds) {
    assert.ok(
      html.includes(`id="${id}"`),
      `DOM element id="${id}" referenced in src/app.js is missing from index.html`,
    );
  }
});

test('index.html includes all 4 required interactive controls', () => {
  for (const period of ['june', 'july', 'august']) {
    assert.ok(html.includes(`data-period-btn="${period}"`));
  }
  for (const funnel of ['warm', 'hot']) {
    assert.ok(html.includes(`data-funnel-btn="${funnel}"`));
  }
  assert.ok(html.includes('id="shift-slider"'));
  assert.ok(html.includes('data-open-recommendation'));
  assert.ok(html.includes('Показать рекомендацию'));
});

test('final review fix: app.js uses dativeLabel, preserves SVG keyboard focus, and traps modal focus with inert', () => {
  assert.ok(appJs.includes('snap.dativeLabel'), 'peak multiples must use Russian dativeLabel');
  assert.ok(appJs.includes('restoreFocus'), 'keyboard period selection must preserve focus on trend group');
  assert.ok(appJs.includes('.inert = true') && appJs.includes('.inert = false'), 'modal must toggle inert on background page shell');
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.ok(!css.includes('.trend-group:focus-visible {\n  outline: none;'), 'trend-group must keep a visible focus ring');
});
