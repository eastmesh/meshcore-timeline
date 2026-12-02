import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normalizeIcon, ICONS, sanitizeValue, sanitizeSelector, normalizeOverrides, normalizeScheme, normalizeStyle, validateSchemes, validateStyles, schemeCss, styleCss, parseBuiltIns, LAYOUT_FIELDS } from './lib.mjs';

const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');

test('colour schemes get -dark/-light ids like the built-ins and fall back to defaults', () => {
  const s = normalizeScheme({ label: 'Sunset Glow', mode: 'light', colors: { ink: '#ffeedd', body: 'red;}' } });
  assert.equal(s.id, 'x-sunset-glow-light');
  assert.equal(s.colors.ink, '#ffeedd');
  assert.match(s.colors.body, /^#[0-9a-f]{6}$/);
  assert.equal(normalizeScheme({ id: 'x-sunset-glow-light', label: 'Sunset', mode: 'dark' }).id, 'x-sunset-glow-dark');
  assert.equal(normalizeScheme({ id: 'x-a-light' }).mode, 'light');
});

test('theme styles clamp layout values and never collide with built-in style ids', () => {
  const t = normalizeStyle({ label: 'Roomy', layout: { buttonRadius: 99, trackHeaderWidth: 1 } });
  assert.equal(t.id, 'x-roomy');
  assert.equal(t.layout.buttonRadius, LAYOUT_FIELDS.buttonRadius.max);
  assert.equal(t.layout.trackHeaderWidth, LAYOUT_FIELDS.trackHeaderWidth.min);
  assert.deepEqual(validateStyles([{ label: 'A' }, { label: 'A' }]).map(x => x.id), ['x-a', 'x-a-2']);
  assert.deepEqual(validateSchemes([{ label: 'A' }, { label: 'A' }]).map(x => x.id), ['x-a-dark', 'x-a-dark-2'.replace('-dark-2', '-2-dark')]);
});

test('a scheme sets only palette variables; a style sets no colours; each is scoped to its own attribute', () => {
  const scheme = schemeCss({ label: 'S', mode: 'dark' }), style = styleCss({ label: 'T' });
  for (const line of scheme.split('\n').filter(l => l && !l.startsWith('/*'))) assert.match(line, /^html\[data-color-scheme="x-s-dark"\]\{/);
  assert.match(scheme, /--scene-body:#/);
  assert.doesNotMatch(scheme, /border-radius|grid-template|font-size/);
  for (const line of style.replace(/@media\([^)]*\)\{/g, '').split(/\}(?=html|\n|$)/).filter(l => l.trim() && !l.trim().startsWith('/*'))) {
    assert.match(line.trim(), /^html\[data-theme="x-t"\]/, line);
  }
  assert.doesNotMatch(style, /--theme-|--scene-|data-color-scheme/);
});

test('hostile labels and colour values never reach the CSS', () => {
  const css = schemeCss({ label: '</style><script>', colors: { ink: 'red;}body{display:none' } }) + styleCss({ label: '*/ }body{x:y' });
  assert.doesNotMatch(css, /display:none|<script|<\/style>|\*\/ \}body/);
});

test('built-in styles and colour schemes parse with real palette values', () => {
  const { schemes, styles } = parseBuiltIns(html);
  assert.deepEqual(styles.map(s => s.id), ['modern', 'original', 'logic', 'logic-vivid', 'mixer', 'studio80', 'capsule', 'block', 'leaf', 'wire', 'ticket']);
  assert.ok(schemes.length >= 20);
  const ember = schemes.find(t => t.id === 'ember-dark');
  assert.equal(ember.colors.accent, '#ff8a3d');
  assert.equal(schemes.find(t => t.id === 'contrast-light').mode, 'light');
  assert.equal(schemes.find(t => t.id === 'contrast-dark').colors.border, '#ffffff');
  const aurora = schemes.find(t => t.id === 'aurora-dark');
  assert.equal(aurora.colors.body, '#0e1428');
  assert.equal(aurora.colors.accent, '#9de5ed');
  assert.equal(schemes.find(t => t.id === 'amber-light').mode, 'light');
  assert.equal(schemes.find(t => t.id === 'standard-dark').colors.ink, '#ebeff2');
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
  const css = styleCss({ label: 'T', overrides: [{ selector: '#board .clip', media: 'desktop', props: { 'border-radius': '2px' } }] });
  assert.match(css, /@media\(min-width:581px\)\{html\[data-theme="x-t"\] #board \.clip\{border-radius:2px!important\}\}/);
});

test('icon overrides come only from the whitelist or inert text', () => {
  assert.equal(normalizeIcon({ kind: 'lib', value: 'play\');}body{' }), null);
  assert.equal(normalizeIcon({ kind: 'text', value: 'a"}' }), null);
  assert.equal(normalizeIcon({ kind: 'text', value: 'x'.repeat(25) }), null);
  assert.deepEqual(normalizeIcon({ kind: 'text', value: '★', size: 999 }), { kind: 'text', value: '★', size: 48 });
  const css = styleCss({ label: 'I', overrides: [
    { selector: '#playToggle', media: 'desktop', icon: { kind: 'lib', value: 'star' } },
    { selector: '#showAll', icon: { kind: 'text', value: '👁' } }] });
  assert.match(css, /html\[data-theme="x-i"\] #playToggle::after\{content:""/);
  assert.match(css, /content:"👁"/);
  assert.match(css, /@media\(min-width:581px\)\{html\[data-theme="x-i"\] #playToggle>svg\{display:none!important\}\}/);
  for (const d of Object.values(ICONS)) assert.match(d, /^[MmLlHhVvZzAaCcQqSsTt0-9.,\- ]+$/);
  // every generated rule line is still theme-scoped (media wrappers aside)
  for (const line of css.split('\n').filter(l => !l.startsWith('/*') && (l.includes('x-i') || l.startsWith('@media')))) assert.match(line, /^(@media\([^)]*\)\{)?html\[data-theme="x-i"\]/);
});

test('Farscape keeps the hooks custom themes rely on', () => {
  const app = readFileSync(new URL('../../web/app.js', import.meta.url), 'utf8');
  // Shared palette rules must cover custom (x-) schemes exactly as they cover aurora/field/amber.
  const lists = html.match(/\[data-color-scheme\^="amber"\][,)][^ ]*/g) ?? [];
  assert.ok(lists.length >= 10);
  for (const l of html.matchAll(/\[data-color-scheme\^="aurora"\],\[data-color-scheme\^="field"\],\[data-color-scheme\^="amber"\]([^)]*)\)/g)) assert.match(l[1], /\[data-color-scheme\^="x-"\]/);
  assert.match(html, /<link rel="stylesheet" href="custom-themes\.css">/);
  assert.match(app, /customAppearance/);
  assert.match(app, /fetch\('custom-themes\.json'/);
});
