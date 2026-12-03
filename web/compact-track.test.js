import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('toolbar replaces global height slider with single-line reset and per-track controls',()=>{
 assert.doesNotMatch(html,/id="trackHeightSlider"/);assert.match(html,/id="singleLineTracks"/);assert.match(app,/track-height-controls/);assert.match(app,/setTrackHeight\(kind,i/);
});
