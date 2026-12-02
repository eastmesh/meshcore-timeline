// Theme & layout model shared by the editor page (browser) and the CLI/server (Node).
// Zero dependencies. The companion never imports this file.

export const BEGIN = 'custom-themes:begin';
export const END = 'custom-themes:end';
export const ID_PREFIX = 'x-';

export const COLOR_FIELDS = [
  ['body', 'Page background', 'Behind everything'],
  ['headerFrom', 'Header gradient start', 'Top bar, left edge'],
  ['headerTo', 'Header gradient end', 'Top bar, right edge'],
  ['surface', 'Panels & toolbar', 'Toolbar, dialogs, reader'],
  ['button', 'Buttons', 'Idle button fill'],
  ['input', 'Inputs', 'Text boxes and selects'],
  ['border', 'Borders', 'Outlines and dividers'],
  ['ink', 'Text', 'Primary text'],
  ['muted', 'Muted text', 'Timestamps, hints'],
  ['accent', 'Accent', 'Focus ring, playhead readout'],
  ['active', 'Pressed button', 'Toggled-on buttons'],
  ['ruler', 'Time ruler', 'Top row of the timeline'],
  ['track', 'Track header', 'Left column tint base'],
  ['lane', 'Lane / board', 'Timeline background'],
  ['bubble', 'Message bubble', 'Timeline message base'],
  ['chat', 'Chat bubble', 'Chat view messages'],
  ['outgoing', 'Outgoing chat', 'Your own chat messages'],
];

export const LAYOUT_FIELDS = {
  buttonRadius: { label: 'Button corner radius', min: 0, max: 16, step: 1, unit: 'px' },
  bubbleRadius: { label: 'Message bubble radius', min: 0, max: 24, step: 1, unit: 'px' },
  trackHeaderWidth: { label: 'Track header width', min: 96, max: 288, step: 4, unit: 'px' },
  messageFontSize: { label: 'Timeline message font size', min: 11, max: 22, step: 1, unit: 'px' },
  controlSize: { label: 'Toolbar button size', min: 30, max: 52, step: 2, unit: 'px' },
  sidebarWidth: { label: 'Chat sidebar width', min: 180, max: 420, step: 10, unit: 'px' },
};
export const SHADOWS = {
  flat: { label: 'Flat', css: 'none' },
  soft: { label: 'Soft', css: '0 1px 2px #0003' },
  raised: { label: 'Raised', css: 'inset 0 1px 0 #ffffff33,inset 0 -2px 0 #0004,0 2px 3px #0003' },
  hard: { label: 'Hard edge', css: '0 2px 0 color-mix(in srgb,var(--theme-border) 70%,transparent)' },
};
export const FONTS = {
  ubuntu: { label: 'Ubuntu (bundled)', css: 'Ubuntu,"Segoe UI",sans-serif' },
  system: { label: 'System UI', css: 'system-ui,-apple-system,"Segoe UI",sans-serif' },
  lora: { label: 'Lora serif (bundled)', css: 'Lora,Georgia,serif' },
  mono: { label: 'Monospace', css: 'ui-monospace,Menlo,Consolas,monospace' },
};
export const LAYOUT_PRESETS = {
  compact: { buttonRadius: 4, bubbleRadius: 6, trackHeaderWidth: 128, messageFontSize: 13, controlSize: 34, sidebarWidth: 220 },
  comfortable: { buttonRadius: 7, bubbleRadius: 11, trackHeaderWidth: 160, messageFontSize: 14, controlSize: 38, sidebarWidth: 280 },
  spacious: { buttonRadius: 10, bubbleRadius: 16, trackHeaderWidth: 212, messageFontSize: 17, controlSize: 46, sidebarWidth: 340 },
};

export const DEFAULT_LAYOUT = { ...LAYOUT_PRESETS.comfortable, buttonShadow: 'soft', font: 'ubuntu', headingFont: 'lora' };
export const DEFAULT_DARK = {
  body: '#13181c', headerFrom: '#1d2a33', headerTo: '#243642', surface: '#202326', button: '#293238', input: '#262e33',
  border: '#52616b', ink: '#ebeff2', muted: '#b8c4cd', accent: '#78c8f4', active: '#2b6591', ruler: '#23282b',
  track: '#17191b', lane: '#14181a', bubble: '#171b1e', chat: '#292f34', outgoing: '#245071',
};
export const DEFAULT_LIGHT = {
  body: '#f1f4f6', headerFrom: '#ffffff', headerTo: '#e6eef2', surface: '#f8fafb', button: '#ffffff', input: '#ffffff',
  border: '#aabcc5', ink: '#202d35', muted: '#4f6069', accent: '#2f6f8f', active: '#d8edf7', ruler: '#e6edf0',
  track: '#edf2f4', lane: '#f3f6f7', bubble: '#f8fafb', chat: '#eef3f5', outgoing: '#d8e9f2',
};

const HEX = /^#[0-9a-f]{6}$/i;

export function slugify(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28);
}

/** Fill in missing fields and clamp numbers so a hand-edited JSON file can't produce broken CSS. */
// ---- Icon library: fixed whitelist of 24x24 stroke paths. User input only ever selects an id from here. ----
export const ICONS = {
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'M6 6l12 12M18 6L6 18', check: 'M5 13l4 4L19 7',
  play: 'M8 5l12 7-12 7z', pause: 'M8 5v14M16 5v14', stop: 'M6 6h12v12H6z',
  forward: 'M5 5l8 7-8 7zM13 5l8 7-8 7z', rewind: 'M11 5l-8 7 8 7zM21 5l-8 7 8 7z',
  'arrow-up': 'M12 19V5M5 12l7-7 7 7', 'arrow-down': 'M12 5v14M5 12l7 7 7-7', 'arrow-left': 'M19 12H5M12 5l-7 7 7 7', 'arrow-right': 'M5 12h14M12 5l7 7-7 7',
  eye: 'M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  'eye-off': 'M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM4 4l16 16',
  refresh: 'M20 11a8 8 0 1 0 2 5M20 4v7h-7', search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  'zoom-in': 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6M11 8v6', 'zoom-out': 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6',
  menu: 'M4 6h16M4 12h16M4 18h16', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  grip: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
  cog: 'M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4',
  moon: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z', chat: 'M4 5h16v11H9l-5 4z', send: 'M3 11l18-8-8 18-2-8z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z', bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', home: 'M3 11l9-8 9 8M5 10v10h14V10',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2', radio: 'M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M8 8a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', edit: 'M4 20l1-5L16 4l4 4L9 19z', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  user: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0', pin: 'M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11zM14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 11v6M12 7.5v.01', warning: 'M12 3l10 18H2zM12 10v5M12 18v.01', flag: 'M5 21V4M5 4h13l-2 4 2 4H5',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4', speaker: 'M4 9h4l5-4v14l-5-4H4zM17 8a5 5 0 0 1 0 8',
};
const svgUrl = (d) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='#000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'><path d='${d}'/></svg>`)}")`;

/** icon: { kind: 'lib', value: <ICONS id>, size } | { kind: 'text', value: '★', size }  -> clean icon or null */
export function normalizeIcon(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const size = Math.min(48, Math.max(8, Math.round(Number(raw.size)) || 18));
  if (raw.kind === 'lib' && Object.hasOwn(ICONS, raw.value)) return { kind: 'lib', value: raw.value, size };
  if (raw.kind === 'text') {
    const v = String(raw.value ?? '').trim();
    if (v && [...v].length <= 24 && !/["'\\<>{};@\u0000-\u001f\u2028\u2029]/.test(v)) return { kind: 'text', value: v, size };
  }
  return null;
}

export function iconCss(S, selector, icon) {
  const base = `${S} ${selector}`;
  const out = [`${base}>svg{display:none!important}`, `${base}{font-size:0!important}`];
  out.push(icon.kind === 'lib'
    ? `${base}::after{content:""!important;display:inline-block!important;width:${icon.size}px!important;height:${icon.size}px!important;background:currentColor!important;-webkit-mask:${svgUrl(ICONS[icon.value])} center/contain no-repeat!important;mask:${svgUrl(ICONS[icon.value])} center/contain no-repeat!important}`
    : `${base}::after{content:"${icon.value}"!important;font-size:${icon.size}px!important;line-height:1.2!important;letter-spacing:normal!important}`);
  return out.join('\n');
}

// ---- Per-element overrides (the WYSIWYG editor's output) -------------------------------------------
// Each override is { selector, media: 'all'|'desktop'|'mobile', props: { cssProperty: value } }.
const px = (label, p) => ({ p, label, kind: 'text', hint: 'e.g. 8px' });
export const OVERRIDE_GROUPS = [
  { group: 'Background', props: [
    { p: 'background-color', label: 'Colour', kind: 'color' },
    { p: 'background-image', label: 'Gradient', kind: 'text', hint: 'linear-gradient(90deg,#222,#444)' },
    { p: 'opacity', label: 'Opacity', kind: 'text', hint: '0 – 1' },
    { p: 'backdrop-filter', label: 'Backdrop blur', kind: 'text', hint: 'blur(8px)' },
  ] },
  { group: 'Text', props: [
    { p: 'color', label: 'Colour', kind: 'color' },
    px('Size', 'font-size'),
    { p: 'font-weight', label: 'Weight', kind: 'select', options: ['', '300', '400', '500', '600', '700', '800'] },
    { p: 'font-style', label: 'Style', kind: 'select', options: ['', 'normal', 'italic'] },
    { p: 'font-family', label: 'Family', kind: 'text', hint: 'Lora,Georgia,serif' },
    px('Line height', 'line-height'), px('Letter spacing', 'letter-spacing'),
    { p: 'text-transform', label: 'Case', kind: 'select', options: ['', 'none', 'uppercase', 'lowercase', 'capitalize'] },
    { p: 'text-align', label: 'Align', kind: 'select', options: ['', 'left', 'center', 'right'] },
    { p: 'text-shadow', label: 'Shadow', kind: 'text', hint: '0 1px 2px #000' },
  ] },
  { group: 'Border (all sides)', props: [
    px('Width', 'border-width'),
    { p: 'border-style', label: 'Style', kind: 'select', options: ['', 'none', 'solid', 'dashed', 'dotted', 'double'] },
    { p: 'border-color', label: 'Colour', kind: 'color' },
    px('Corner radius', 'border-radius'),
  ] },
  ...['top', 'right', 'bottom', 'left'].map(side => ({ group: `Border ${side} edge`, props: [
    px('Width', `border-${side}-width`),
    { p: `border-${side}-style`, label: 'Style', kind: 'select', options: ['', 'none', 'solid', 'dashed', 'dotted', 'double'] },
    { p: `border-${side}-color`, label: 'Colour', kind: 'color' },
  ] })),
  { group: 'Shadow & outline', props: [
    { p: 'box-shadow', label: 'Box shadow', kind: 'text', hint: '0 2px 6px #0006' },
    { p: 'outline', label: 'Outline', kind: 'text', hint: '2px solid #78c8f4' },
    px('Outline offset', 'outline-offset'),
  ] },
  { group: 'Spacing & size', props: [
    px('Padding', 'padding'), px('Margin', 'margin'), px('Gap', 'gap'),
    px('Width', 'width'), px('Height', 'height'), px('Min width', 'min-width'), px('Min height', 'min-height'),
    px('Max width', 'max-width'), px('Max height', 'max-height'),
  ] },
  { group: 'Layout & position', props: [
    { p: 'display', label: 'Display', kind: 'select', options: ['', 'none', 'block', 'flex', 'inline-flex', 'grid', 'inline-block', 'inline'] },
    { p: 'flex-direction', label: 'Flex direction', kind: 'select', options: ['', 'row', 'row-reverse', 'column', 'column-reverse'] },
    { p: 'flex-wrap', label: 'Flex wrap', kind: 'select', options: ['', 'nowrap', 'wrap'] },
    { p: 'align-items', label: 'Align items', kind: 'select', options: ['', 'stretch', 'flex-start', 'center', 'flex-end', 'baseline'] },
    { p: 'justify-content', label: 'Justify', kind: 'select', options: ['', 'flex-start', 'center', 'flex-end', 'space-between', 'space-around'] },
    { p: 'order', label: 'Order', kind: 'text', hint: 'integer' },
    { p: 'translate', label: 'Offset (drag)', kind: 'text', hint: '12px -4px' },
  ] },
];
export const OVERRIDE_PROPS = new Set(OVERRIDE_GROUPS.flatMap(g => g.props.map(x => x.p)));
export const MEDIA = { all: '', desktop: '@media(min-width:581px)', mobile: '@media(max-width:580px)' };
const SELECT_OPTIONS = Object.fromEntries(OVERRIDE_GROUPS.flatMap(g => g.props).filter(x => x.kind === 'select').map(x => [x.p, x.options]));

function balanced(v) { let d = 0; for (const ch of v) { if (ch === '(') d++; else if (ch === ')' && --d < 0) return false; } return d === 0; }

/** Returns a safe CSS value or null. Rejects anything that could end the declaration/rule or fetch a resource. */
export function sanitizeValue(prop, value) {
  const v = String(value ?? '').trim();
  if (!v || v.length > 200 || !OVERRIDE_PROPS.has(prop)) return null;
  if (SELECT_OPTIONS[prop]) return SELECT_OPTIONS[prop].includes(v) ? v : null;
  if (/[;{}<>\\@"'`]|\/\*|\*\/|!important|url\(|image-set\(|expression\(|javascript:|[\u0000-\u001f]/i.test(v)) return null;
  return balanced(v) ? v : null;
}

/** Selectors are appended after html[data-theme="…"], so they must not contain commas, braces, @ or comments. */
export function sanitizeSelector(sel) {
  const s = String(sel ?? '').trim().replace(/\s+/g, ' ');
  if (!s || s.length > 300) return null;
  if (!/^[A-Za-z0-9_\-#.:>()+~* ]+$/.test(s)) return null;
  if (/[,{};@\\]|\/\*/.test(s) || !balanced(s) || s.startsWith('>') || s.startsWith('+') || s.startsWith('~')) return null;
  return s;
}

export function normalizeOverrides(list) {
  const byKey = new Map();
  for (const raw of Array.isArray(list) ? list : []) {
    const selector = sanitizeSelector(raw?.selector);
    if (!selector) continue;
    const media = MEDIA[raw?.media] !== undefined ? raw.media : 'all';
    const props = {};
    for (const [p, v] of Object.entries(raw?.props ?? {})) { const ok = sanitizeValue(p, v); if (ok !== null) props[p] = ok; }
    const icon = normalizeIcon(raw?.icon);
    if (!Object.keys(props).length && !icon) continue;
    byKey.set(`${media}|${selector}`, icon ? { selector, media, props, icon } : { selector, media, props });
    if (byKey.size >= 300) break;
  }
  return [...byKey.values()];
}

export function overridesCss(S, overrides) {
  return overrides.map(({ selector, media, props, icon }) => {
    const decl = Object.entries(props).map(([p, v]) => `${p}:${v}!important`).join(';');
    const rules = [decl && `${S} ${selector}{${decl}}`, icon && iconCss(S, selector, icon)].filter(Boolean).join('\n');
    return MEDIA[media] ? `${MEDIA[media]}{${rules.split('\n').join('}\n' + MEDIA[media] + '{')}}` : rules;
  }).join('\n');
}

export function normalizeTheme(raw) {
  const scheme = raw?.scheme === 'light' ? 'light' : 'dark';
  const base = scheme === 'light' ? DEFAULT_LIGHT : DEFAULT_DARK;
  const colors = {};
  for (const [key] of COLOR_FIELDS) colors[key] = HEX.test(raw?.colors?.[key] ?? '') ? raw.colors[key].toLowerCase() : base[key];
  const layout = { ...DEFAULT_LAYOUT };
  for (const [key, spec] of Object.entries(LAYOUT_FIELDS)) {
    const n = Number(raw?.layout?.[key]);
    if (Number.isFinite(n)) layout[key] = Math.min(spec.max, Math.max(spec.min, Math.round(n)));
  }
  if (SHADOWS[raw?.layout?.buttonShadow]) layout.buttonShadow = raw.layout.buttonShadow;
  if (FONTS[raw?.layout?.font]) layout.font = raw.layout.font;
  if (FONTS[raw?.layout?.headingFont]) layout.headingFont = raw.layout.headingFont;
  const label = String(raw?.label ?? '').replace(/[<>&"\n\r]/g, '').trim().slice(0, 40) || 'Untitled theme';
  let slug = slugify(raw?.id ? String(raw.id).replace(/^x-/, '') : label) || 'theme';
  slug = slug.replace(/-light$/, '') || 'theme';
  return { id: ID_PREFIX + slug, label, scheme, colors, layout, overrides: normalizeOverrides(raw?.overrides) };
}

export function validateThemes(list) {
  const seen = new Set();
  return list.map(normalizeTheme).map(t => {
    let id = t.id, n = 2;
    while (seen.has(id)) id = `${t.id}-${n++}`;
    seen.add(id);
    return { ...t, id };
  });
}

/** CSS for one theme. Every selector is scoped to html[data-theme="<id>"]; nothing leaks into built-in themes. */
export function themeCss(input) {
  const t = normalizeTheme(input), c = t.colors, l = t.layout, S = `html[data-theme="${t.id}"]`;
  const BTN = `:is(#controls,body>header,#radio,#timelineChatDialog,#composer) button:not(.name)`;
  const desktop = (css) => `@media(min-width:581px){${css}}`;
  const rules = [
    `/* ${t.label} (${t.id}) */`,
    `${S}{color-scheme:${t.scheme};--theme-ink:${c.ink};--theme-muted:${c.muted};--theme-surface:${c.surface};--theme-input:${c.input};--theme-button:${c.button};--theme-border:${c.border};--theme-ruler:${c.ruler};--theme-track:${c.track};--theme-lane:${c.lane};--theme-bubble:${c.bubble};--theme-chat:${c.chat};--scene-body:${c.body};--scene-header:linear-gradient(115deg,${c.headerFrom},${c.headerTo});--scene-accent:${c.accent};--scene-active:${c.active};--scene-outgoing:${c.outgoing}}`,
    `${S} body{background:var(--scene-body);color:var(--theme-ink);font-family:${FONTS[l.font].css}}`,
    `${S} body>header{background:var(--scene-header);color:var(--theme-ink);border-color:var(--theme-border);backdrop-filter:none;box-shadow:none}`,
    `${S} body>header strong{color:var(--theme-ink);text-shadow:none;font-family:${FONTS[l.headingFont].css}}`,
    `${S} :is(.timeline-toolbar,dialog,#radioTabs,.settings-header,#reader,#roomControls){background:var(--theme-surface);color:var(--theme-ink);border-color:var(--theme-border)}`,
    `${S} :is(button,input,select){background:var(--theme-button);color:var(--theme-ink);border-color:var(--theme-border)}`,
    `${S} input::placeholder{color:var(--theme-muted);opacity:1}`,
    `${S} :is(#controls,body>header,#radio,#timelineChatDialog,#composer) button[aria-pressed="true"]:not(#liveToggle):not(#playToggle):not(#showAll){background:var(--scene-active);color:var(--theme-ink);border-color:var(--scene-accent)}`,
    `${S} :is(#controls,body>header,#radio,#timelineChatDialog,#composer,#board) :is(button,input,select):focus-visible{outline:2px solid var(--scene-accent);outline-offset:2px}`,
    `${S} :is(small,.muted,time,.settings-page legend,#conversations h2){color:var(--theme-muted)}`,
    `${S} .chatlog article{background:var(--theme-chat);color:var(--theme-ink);border-radius:${l.bubbleRadius}px}`,
    `${S} .chatlog article.outgoing{background:var(--scene-outgoing);color:var(--theme-ink)}`,
    `${S} .board{background:var(--theme-lane);border-color:var(--theme-border)}`,
    `${S} .playhead-readout:not(.live){background:var(--theme-surface);color:var(--scene-accent);border-color:var(--scene-accent)}`,
    `${S} #zoomSlider{accent-color:var(--scene-accent)}`,
    `${S} ${BTN}{border-radius:${l.buttonRadius}px;box-shadow:${SHADOWS[l.buttonShadow].css}}`,
    `${S} #board .clip{border-radius:${l.bubbleRadius}px}`,
    `${S} #board .row[data-track-key] .clip{font-size:${l.messageFontSize}px}`,
    desktop(`${S} #board .row{grid-template-columns:${l.trackHeaderWidth}px minmax(550px,1fr)}${S} .chat-layout{grid-template-columns:minmax(175px,${l.sidebarWidth}px) minmax(0,1fr)}${S} #controls .icon-button{min-width:${l.controlSize}px;min-height:${l.controlSize}px}`),
  ];
  if (t.scheme === 'light') {
    rules.push(
      `${S} dialog,${S} #radioTabs{background:var(--theme-surface);color:var(--theme-ink);border-color:var(--theme-border)}`,
      `${S} #board .clip-sender{background:rgba(0,0,0,.12)}`,
      `${S} #board .tick.now-marker{color:#a92e25}`,
    );
  }
  if (t.overrides.length) rules.push('/* element edits */', overridesCss(S, t.overrides));
  return rules.join('\n');
}

export function allCss(themes) {
  return validateThemes(themes).map(themeCss).join('\n');
}

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function replaceBlock(text, open, close, body, anchor) {
  const re = new RegExp(`${escRe(open)}[\\s\\S]*?${escRe(close)}`);
  const block = `${open}${body}${close}`;
  if (re.test(text)) return text.replace(re, () => block);
  return anchor(text, block);
}

/** Write the themes into the companion sources between markers (idempotent). Returns the new {html, app}. */
export function applyToSources({ html, app }, themes) {
  const list = validateThemes(themes);
  const css = list.length ? `\n${allCss(list)}\n` : '\n';
  const options = list.map(t => `<option value="${t.id}">${t.label}</option>`).join('');
  let outHtml = replaceBlock(html, `/* ${BEGIN} */`, `/* ${END} */`, css, (src, block) => {
    const i = src.lastIndexOf('</style>');
    if (i < 0) throw new Error('index.html has no </style>');
    return `${src.slice(0, i)}\n${block}\n${src.slice(i)}`;
  });
  outHtml = replaceBlock(outHtml, `<!--${BEGIN}-->`, `<!--${END}-->`, options, (src, block) => {
    const m = /(<select id="themeChoice">[\s\S]*?)(<\/select>)/.exec(src);
    if (!m) throw new Error('index.html has no #themeChoice select');
    return src.slice(0, m.index + m[1].length) + block + src.slice(m.index + m[1].length);
  });
  const ids = list.map(t => `,'${t.id}'`).join('');
  const listRe = /(\[(?:'[a-z0-9-]+',?)+?)(?:\/\*custom-themes:begin\*\/[^\]]*?\/\*custom-themes:end\*\/)?(\]\.includes\(themeChoice\))/;
  if (!listRe.test(app)) throw new Error('app.js theme allow-list not found');
  const outApp = app.replace(listRe, (_, head, tail) => `${head}/*${BEGIN}*/${ids}/*${END}*/${tail}`);
  return { html: outHtml, app: outApp };
}

/** Read the built-in themes (id, label, colours where the stylesheet defines them) from index.html. */
export function parseBuiltIns(html) {
  const select = /<select id="themeChoice">([\s\S]*?)<\/select>/.exec(html)?.[1] ?? '';
  const withoutCustom = select.replace(/<!--custom-themes:begin-->[\s\S]*?<!--custom-themes:end-->/, '');
  const options = [...withoutCustom.matchAll(/<option value="([^"]+)">([^<]*)<\/option>/g)].map(m => ({ id: m[1], label: m[2] }));
  const style = html.slice(html.indexOf('<style>'), html.lastIndexOf('</style>'));
  const vars = (body) => Object.fromEntries([...body.matchAll(/--([a-z-]+):((?:[^;{}()]|\([^)]*\))+)/g)].map(m => [m[1], m[2].trim()]));
  const ruleVars = (selector) => {
    const out = {};
    const re = new RegExp(`${escRe(selector)}\\{([^}]*)\\}`, 'g');
    for (const m of style.matchAll(re)) Object.assign(out, vars(m[1]));
    return out;
  };
  return options.map(({ id, label }) => {
    const light = id.endsWith('-light');
    const v = { ...ruleVars(':root'), ...(light ? ruleVars('html[data-theme$="-light"]') : {}), ...ruleVars(`html[data-theme="${id}"]`) };
    const base = light ? DEFAULT_LIGHT : DEFAULT_DARK;
    const hex = (x, fallback) => (HEX.test(x ?? '') ? x : fallback);
    const header = /linear-gradient\([^,]+,(#[0-9a-f]{6}),(#[0-9a-f]{6})/i.exec(v['scene-header'] ?? '');
    const lane = hex(v['theme-lane'], base.lane), surface = hex(v['theme-surface'], base.surface);
    const colors = {
      body: hex(v['scene-body'], lane), headerFrom: header?.[1] ?? surface, headerTo: header?.[2] ?? surface,
      surface, button: hex(v['theme-button'], base.button), input: hex(v['theme-input'], base.input),
      border: hex(v['theme-border'], base.border), ink: hex(v['theme-ink'], base.ink), muted: hex(v['theme-muted'], base.muted),
      accent: hex(v['scene-accent'], base.accent), active: hex(v['scene-active'], hex(v['theme-button'], base.active)),
      ruler: hex(v['theme-ruler'], base.ruler), track: hex(v['theme-track'], base.track), lane,
      bubble: hex(v['theme-bubble'], base.bubble), chat: hex(v['theme-chat'], base.chat),
      outgoing: hex(v['scene-outgoing'], hex(v['theme-chat'], base.outgoing)),
    };
    return { id, label, scheme: light ? 'light' : 'dark', colors };
  });
}
