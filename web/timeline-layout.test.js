import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const source = readFileSync(new URL('./app.js', import.meta.url), 'utf8');

test('moves the playhead time box into the existing cue toolbar slot', () => {
  const controls = html.match(/<div class="tools" id="controls">([\s\S]*?)<\/div><\/div><p id="timelineNotice"/)?.[1] ?? '';
  assert.ok(!controls.includes('id="setCue"'));
  assert.equal((controls.match(/playheadTimeDisplay/g)||[]).length, 1);
  assert.match(controls, /id="playheadTimeDisplay"[\s\S]*?id="playToggle"/, 'time box is immediately before the play button');
  assert.ok(!controls.includes('id="cueLabel"'));
  assert.doesNotMatch(controls, /LOCAL TIME/i);
  assert.match(source, /const ruler = row\(''\)/);
  assert.doesNotMatch(source, /row\('Local time'\)/);
});

test('keeps the live edge one time-box width from the right edge', () => {
  assert.match(html, /--live-edge-gap:min\(340px,calc\(100vw - 170px\)\)/);
  assert.match(html, /right:var\(--live-marker-right,var\(--live-edge-gap\)\)/);
});

test('preserves the existing timeline controls and track header layout', () => {
  for (const id of ['previousMessage','nextMessage','showAll','playToggle','playbackSpeed','stopPlayback','followToggle','liveToggle','timelineNewChat']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.equal((html.match(/id="trackSearch"/g)||[]).length,1);
  assert.match(html, /<header><strong>Farscape<\/strong><input id="trackSearch"/);
  assert.match(html, /id="nextMessage"[\s\S]*?data-op="reset"/);
  assert.ok(html.includes('id="timelineChatDialog"'));
  assert.ok(html.includes('id="timelineChatTarget"'));
  assert.match(source, /\$\('timelineChatDialog'\)\.showModal\(\)/);
  assert.match(source, /activeChannel=Number\(value\);[\s\S]*?\$\('timelineChatDialog'\)\.close\(\)/);
  assert.match(source, /header\.append\(title,picker,actions\)/);
  assert.match(source, /actions\.append\(reorder,hide,colorButton\)/);
  assert.match(html, /\.track-header\{position:sticky;left:0;z-index:2;display:flex;flex-direction:column/);
  assert.match(source, /liveMarkerFraction/);
  assert.match(source, /liveMarkerFraction = \.5/);
  assert.match(source, /start=now-span\*liveMarkerFraction/);
  assert.match(source, /liveMarkerFraction=Math\.max/);
  assert.match(source, /tick\.classList\.toggle\('now-marker',i===Math\.round\(liveMarkerFraction\*5\)\)/);
  assert.match(html, /\.timeline-toolbar\{position:sticky;top:0;z-index:30/);
  assert.match(source, /function keyboardTargetIsTextEntry/);
  assert.match(source, /keyboardTargetIsTextEntry\(e\.target\)/);
  for (const key of ['j','k','l','t','arrowleft','arrowright','home','end','f']) assert.match(source, new RegExp(`key==='${key}'`));
  assert.match(source, /key==='\+' \|\| key==='='/);
  assert.match(source, /key==='-' \|\| key==='_'/);
  assert.match(source, /playbackRunning \? adjustPlaybackSpeed\(-1\) : seekPlayback\(-1\)/);
  assert.match(source, /playbackRunning \? adjustPlaybackSpeed\(1\) : seekPlayback\(1\)/);
  assert.match(source, /if\(!Number\.isFinite\(cueTime\)\) setCuePoint\(\)/);
  assert.match(html, /data-settings-tab="display"/);
  assert.match(html, /data-settings-tab="shortcuts"/);
  assert.match(html, /id="timeFormat"/);
  assert.match(html, /value="modern-light"/);
  assert.match(html, /value="original-light"/);
  assert.match(html, /value="logic-light"/);
  assert.match(source, /localStorage\.getItem\('themeChoice'\)/);
  assert.match(source, /modern-light.*original-light.*logic-light/);
  assert.match(html, /id="shortcutReference"/);
  assert.match(source, /localStorage\.getItem\('timeFormat'\)/);
  assert.match(source, /hour12:timeFormat==='12'/);
  assert.match(source, /const tickLabel = .*now \? 'NOW'/);
  assert.match(source, /if\(liveTrack && hadTimeline && previous===undefined\) b\.classList\.add\('live-enter'\)/);
  assert.match(html, /\.live-enter\{animation:timeline-message-fade-in \.5s/);
  assert.match(html, /\.tick:last-child\{transform:translateX\(-100%\)\}/);
  for(const op of ['in','out']) {
    const button=html.match(new RegExp(`<button[^>]*data-op="${op}"[\\s\\S]*?</button>`))?.[0];
    assert.ok(button,`zoom ${op} button exists`);
    assert.match(button, /<circle cx="8" cy="9" r="5"\/>/);
    assert.match(button, /M21 4v16/);
  }
  assert.match(html, /backdrop-filter:blur\(14px\)/);
});
