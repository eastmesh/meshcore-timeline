import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeIcon, ICONS, sanitizeValue, sanitizeSelector, normalizeOverrides, applyToSources, parseBuiltIns, normalizeTheme, themeCss, validateThemes, LAYOUT_FIELDS } from './lib.mjs';

const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../../web/app.js', import.meta.url), 'utf8');
const sample = { label: 'Sunset Glow', scheme: 'dark', colors: { ink: '#ffeedd' }, layout: { buttonRadius: 99, trackHeaderWidth: 1 } };

test('normalizeTheme prefixes ids, fills defaults and clamps layout values', () => {
  const t = normalizeTheme(sample);
  assert.equal(t.id, 'x-sunset-glow');
  assert.equal(t.colors.ink, '#ffeedd');
  assert.match(t.colors.body, /^#[0-9a-f]{6}$/);
  assert.equal(t.layout.buttonRadius, LAYOUT_FIELDS.buttonRadius.max);
  assert.equal(t.layout.trackHeaderWidth, LAYOUT_FIELDS.trackHeaderWidth.min);
});

test('ids cannot collide with built-in selectors and are de-duplicated', () => {
  assert.equal(normalizeTheme({ label: 'Aurora-light' }).id.endsWith('-light'), false);
  const ids = validateThemes([{ label: 'A' }, { label: 'A' }]).map(t => t.id);
  assert.deepEqual(ids, ['x-a', 'x-a-2']);
});

test('invalid colours and hostile labels never reach the CSS', () => {
  const css = themeCss({ label: '</style><script>', colors: { ink: 'red;}body{display:none' } });
  assert.doesNotMatch(css, /display:none|<script|<\/style>/);
});

test('every generated selector is scoped to the theme', () => {
  const css = themeCss(sample).split('\n').filter(l => l && !l.startsWith('/*')).join('\n');
  for (const line of css.replace(/@media\([^)]*\)\{/g, '').split(/\}(?=html|\n|$)/).filter(Boolean)) {
    assert.match(line.trim(), /^html\[data-theme="x-sunset-glow"\]/, line);
  }
});

test('apply is idempotent, reversible, and keeps the companion contract intact', () => {
  const once = applyToSources({ html, app }, [sample]);
  const twice = applyToSources(once, [sample]);
  assert.deepEqual(twice, once);
  assert.match(once.html, /<option value="x-sunset-glow">Sunset Glow<\/option>/);
  assert.match(once.html, /html\[data-theme="x-sunset-glow"\]\{/);
  assert.match(once.app, /'studio80-light'\/\*custom-themes:begin\*\/,'x-sunset-glow'\/\*custom-themes:end\*\/\]\.includes\(themeChoice\)/);
  new Function(once.app.slice(once.app.indexOf('let themeChoice='), once.app.indexOf('let clockLayout=')).replace(/^.*localStorage.*$/m, '').replace(/document\.documentElement\.dataset\.theme=themeChoice;/, ''));
  const removed = applyToSources(once, []);
  assert.equal(removed.html.includes('x-sunset-glow'), false);
  assert.equal(removed.app.includes('x-sunset-glow'), false);
  const strip = (h) => h.replace(/\s*\/\* custom-themes:begin \*\/\s*\/\* custom-themes:end \*\/\s*/, '\n').replace('<!--custom-themes:begin--><!--custom-themes:end-->', '');
  assert.equal(strip(removed.html), strip(html));
  assert.equal(removed.app.replace('/*custom-themes:begin*//*custom-themes:end*/', ''), app);
});

test('built-in themes parse with real palette values', () => {
  const themes = parseBuiltIns(html);
  const aurora = themes.find(t => t.id === 'aurora');
  assert.equal(aurora.colors.body, '#0e1428');
  assert.equal(aurora.colors.accent, '#9de5ed');
  assert.equal(themes.find(t => t.id === 'amber-light').scheme, 'light');
  assert.ok(themes.length >= 15);
  // Applying custom themes must not change what is parsed as built-in.
  assert.deepEqual(parseBuiltIns(applyToSources({ html, app }, [sample]).html), themes);
});

test('element overrides are sanitised and scoped', () => {
  assert.equal(sanitizeValue('background-color', 'red;}body{display:none'), null);
  assert.equal(sanitizeValue('background-image', 'url(http://evil/x.png)'), null);
  assert.equal(sanitizeValue('color', 'color-mix(in srgb,var(--theme-ink) 50%,red)'), 'color-mix(in srgb,var(--theme-ink) 50%,red)');
  assert.equal(sanitizeValue('behavior', 'x'), null);
  assert.equal(sanitizeValue('display', 'banana'), null);
  assert.equal(sanitizeSelector('#board > .row:nth-child(2) .name'), '#board > .row:nth-child(2) .name');
  assert.equal(sanitizeSelector('.a, body'), null);
  assert.equal(sanitizeSelector('.a{color:red}'), null);
  assert.equal(sanitizeSelector('> .a'), null);
  const o = normalizeOverrides([
    { selector: '.clip', props: { 'border-left-color': '#ff0000', bogus: '1' } },
    { selector: '.clip', props: { 'border-left-color': '#00ff00' } },
    { selector: '.x, body', props: { color: 'red' } },
    { selector: '.empty', props: {} },
  ]);
  assert.deepEqual(o, [{ selector: '.clip', media: 'all', props: { 'border-left-color': '#00ff00' } }]);
  const css = themeCss({ label: 'T', overrides: [{ selector: '#board .clip', media: 'desktop', props: { 'border-radius': '2px' } }] });
  assert.match(css, /@media\(min-width:581px\)\{html\[data-theme="x-t"\] #board \.clip\{border-radius:2px!important\}\}/);
});

test('icon overrides come only from the whitelist or inert text', () => {
  assert.equal(normalizeIcon({ kind: 'lib', value: 'play\');}body{' }), null);
  assert.equal(normalizeIcon({ kind: 'text', value: 'a"}' }), null);
  assert.equal(normalizeIcon({ kind: 'text', value: 'x'.repeat(25) }), null);
  assert.deepEqual(normalizeIcon({ kind: 'text', value: '★', size: 999 }), { kind: 'text', value: '★', size: 48 });
  const css = themeCss({ label: 'I', overrides: [
    { selector: '#playToggle', media: 'desktop', icon: { kind: 'lib', value: 'star' } },
    { selector: '#showAll', icon: { kind: 'text', value: '👁' } }] });
  assert.match(css, /html\[data-theme="x-i"\] #playToggle::after\{content:""/);
  assert.match(css, /content:"👁"/);
  assert.match(css, /@media\(min-width:581px\)\{html\[data-theme="x-i"\] #playToggle>svg\{display:none!important\}\}/);
  for (const d of Object.values(ICONS)) assert.match(d, /^[MmLlHhVvZzAaCcQqSsTt0-9.,\- ]+$/);
  // every generated rule line is still theme-scoped (media wrappers aside)
  for (const line of css.split('\n').filter(l => !l.startsWith('/*') && (l.includes('x-i') || l.startsWith('@media')))) assert.match(line, /^(@media\([^)]*\)\{)?html\[data-theme="x-i"\]/);
});
