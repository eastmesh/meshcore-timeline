import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');

test('time readout occupies the cue-point slot without local-time labels', () => {
  const controls = html.match(/<div class="tools" id="controls">([\s\S]*?)<\/div>/)?.[1] ?? '';
  assert.ok(controls.includes('id="setCue"'), 'cue control exists');
  assert.ok(controls.includes('id="previousMessage"') && controls.includes('id="nextMessage"'), 'message navigation controls exist');
  assert.ok(controls.includes('id="showAll"'), 'track visibility control exists');
  for (const id of ['playToggle','playbackSpeed','stopPlayback','followToggle','liveToggle','timelineNewChat']) {
    assert.ok(controls.includes(`id="${id}"`), `timeline startup control ${id} exists`);
  }
  assert.ok(controls.includes('id="playheadTimeDisplay"'), 'time readout is inside timeline controls');
  assert.ok(!controls.includes('id="cueLabel"'), 'cue text no longer occupies the toolbar slot');
  assert.doesNotMatch(controls, /LOCAL TIME/i);
  assert.doesNotMatch(html, /row\('Local time'\)/i);
});

test('track actions are placed below the track name', () => {
  const source = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
  assert.match(source, /const actions=element\('div','','track-actions'\)/);
  assert.match(source, /header\.append\(title,actions\);actions\.append\(reorder,picker,hide\);r\.append\(header,lane\)/);
  assert.match(html, /\.track-header\{position:sticky;left:0;z-index:2;display:flex;flex-direction:column/);
  assert.doesNotMatch(source, /\$\('cueLabel'\)/, 'removed cue label is not accessed during startup');
});

test('timeline reserves one time-box width beyond the live-edge marker', () => {
  assert.match(html, /\.track-actions\{display:flex;align-items:center;gap:4px/);
});
