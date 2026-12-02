#!/usr/bin/env node
// Standalone theme & layout editor for the Farscape web UI.
//
//   node tools/theme-editor/server.mjs            start the editor on http://127.0.0.1:8899/
//   node tools/theme-editor/server.mjs apply      write custom-themes.json into web/ without starting the editor
//
// The editor serves the real web/index.html + web/app.js against a mock backend, so the preview is the
// actual companion UI. Themes live in custom-themes.json; "Apply" copies them into the companion between
// marked blocks. The companion itself contains no editor code.
import http from 'node:http';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { applyToSources, parseBuiltIns, validateThemes } from './lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const files = {
  themes: join(here, 'custom-themes.json'),
  html: join(root, 'web', 'index.html'),
  app: join(root, 'web', 'app.js'),
};
const read = (p) => readFileSync(p, 'utf8');

function loadThemes() {
  if (!existsSync(files.themes)) return [];
  try { return validateThemes(JSON.parse(read(files.themes)).themes ?? []); } catch { return []; }
}
function saveThemes(list) {
  const themes = validateThemes(list);
  writeFileSync(files.themes, JSON.stringify({ themes }, null, 2) + '\n');
  return themes;
}
export function apply() {
  const themes = loadThemes();
  const out = applyToSources({ html: read(files.html), app: read(files.app) }, themes);
  writeFileSync(files.html, out.html);
  writeFileSync(files.app, out.app);
  return themes;
}

function mockState() {
  const now = Math.floor(Date.now() / 1000), m = (id, ago, author, text, status = 'Received', out = false) =>
    [id, now - ago, author, text, ago, status, out ? null : -4.5, out];
  const ch = (id, name, messages) => ({ id, name, unread: 0, messages: messages.map(x => [id, ...x.slice(1)]) });
  return {
    connection: 'Connected', remembered: false, limit: 140,
    radio: { name: 'Farscape Demo', frequency: 869525, bandwidth: 250000, sf: 11, cr: 5, power: 14, maxPower: 22, lat: 0, lon: 0, repeat: null, clock: now },
    channels: [
      ch(0, 'Public', [
        m(1, 5400, 'Gary', 'Good morning mesh!'), m(2, 4300, 'Dave', 'Anyone on the hill today?'),
        m(3, 3300, 'Priya', 'Heading up now, will relay from the summit.'), m(4, 2100, 'You', 'Copy that, I can hear you at SNR −4.', 'Sent', true),
        m(5, 900, 'Gary', 'Weather is turning — packing up in 20.'), m(6, 240, 'Dave', 'Safe trip down everyone'),
      ]),
      ch(1, '#test', [m(7, 3900, 'Tester', 'ping 1'), m(8, 3880, 'Tester', 'ping 2'), m(9, 600, 'Tester', 'long message to check bubble wrapping across several lines of the timeline lane and the reader')]),
      ch(2, 'EastMesh Chat', [m(10, 7000, 'Mel', 'Repeater on the water tower is back online.'), m(11, 1500, 'Sam', 'Confirmed, seeing it at 3 hops.')]),
    ],
    contacts: [
      { id: 3, kind: 'dm', name: 'Alice', unread: 0, joined: false, busy: null, login_error: null, messages: [
        [3, now - 2600, 'Alice', 'Hi there, are you receiving me?', 20, 'Received', -6, false],
        [3, now - 2500, 'You', 'Loud and clear!', 21, 'Delivered', null, true],
        [3, now - 300, 'You', 'Are you still around?', 22, 'Failed', null, true]] },
      { id: 4, kind: 'room', name: 'Village Room', unread: 0, joined: true, busy: null, login_error: null, messages: [
        [4, now - 1800, 'Bob', 'Meeting notes are pinned.', 30, 'Received', -8, false],
        [4, now - 700, 'You', 'Thanks, reading now.', 31, 'Sent', null, true]] },
      { id: 5, kind: 'dm', name: 'Bob 🚲', unread: 0, joined: false, busy: null, login_error: null, messages: [
        [5, now - 1200, 'Bob 🚲', 'Out riding, back at six.', 40, 'Received', -3, false]] },
    ],
  };
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.ttf': 'font/ttf', '.json': 'application/json' };
const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};

export function createServer(port) {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const host = req.headers.host ?? '';
    if (!(host === `127.0.0.1:${port}` || host === `localhost:${port}`)) return send(res, 403, { error: 'Use the configured server address' });
    const path = url.pathname;
    try {
      if (req.method === 'GET') {
        if (path === '/') return send(res, 200, readFileSync(join(here, 'editor.html')), MIME['.html']);
        if (path === '/lib.mjs') return send(res, 200, readFileSync(join(here, 'lib.mjs')), MIME['.mjs']);
        if (path === '/preview/' || path === '/preview') {
          // The real companion page; the editor's live <style> goes last so it wins the cascade.
          const html = read(files.html).replace('<script src="app.js', '<style id="theme-editor-live"></style><script src="app.js');
          return send(res, 200, html, MIME['.html']);
        }
        if (path === '/preview/app.js') return send(res, 200, read(files.app), MIME['.js']);
        const font = /^\/preview\/fonts\/([A-Za-z0-9-]+\.ttf)$/.exec(path);
        if (font) { const p = join(root, 'assets', 'fonts', font[1]); return existsSync(p) ? send(res, 200, readFileSync(p), MIME['.ttf']) : send(res, 404, { error: 'Not found' }); }
        if (path === '/api/state') return send(res, 200, mockState());
        if (path === '/api/devices') return send(res, 200, { serial: [], ble: null, scanError: null });
        if (path === '/api/settings') return send(res, 404, { error: 'Not available in the editor preview' });
        if (path === '/_/themes') return send(res, 200, { builtIns: parseBuiltIns(read(files.html)), themes: loadThemes() });
        return send(res, 404, { error: 'Not found' });
      }
      if (req.method === 'PUT' || req.method === 'POST') {
        if (req.headers.origin !== `http://${host}` || req.headers['content-type'] !== 'application/json') return send(res, 403, { error: 'Same-origin JSON required' });
        let size = 0; const chunks = [];
        req.on('data', (c) => { size += c.length; if (size > 1_000_000) req.destroy(); else chunks.push(c); });
        req.on('end', () => {
          try {
            const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {};
            if (path === '/api/action') return send(res, 200, {}); // preview only: nothing is ever sent
            if (path === '/_/themes' && req.method === 'PUT') return send(res, 200, { themes: saveThemes(body.themes ?? []) });
            if (path === '/_/apply' && req.method === 'POST') { saveThemes(body.themes ?? loadThemes()); return send(res, 200, { themes: apply() }); }
            return send(res, 404, { error: 'Not found' });
          } catch (e) { return send(res, 400, { error: e.message }); }
        });
        return;
      }
      return send(res, 405, { error: 'Method not allowed' });
    } catch (e) { return send(res, 500, { error: e.message }); }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv[2] === 'apply') {
    const themes = apply();
    console.log(`Applied ${themes.length} custom theme(s) to web/index.html and web/app.js`);
  } else {
    const i = process.argv.indexOf('--port');
    const port = i > 0 ? Number(process.argv[i + 1]) : 8899;
    createServer(port).listen(port, '127.0.0.1', () => console.log(`Theme editor: http://127.0.0.1:${port}/  (preview uses a mock backend; no radio is contacted)`));
  }
}
