import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('minimum track height uses compact rows in grouped mode',()=>{
 assert.match(app,/classList\.toggle\('compact-tracks',\s*trackHeightLines\s*===\s*1\s*&&\s*!focusedTrackKey\s*&&\s*messageStacking==='grouped'\)/);
 assert.match(app,/trackHeightForLines\(trackHeightLines,mobileTracks\)/);
 assert.match(html,/#board\.compact-tracks\s+\.track-actions\s*\{\s*display:none/);
 assert.match(html,/#board\.compact-tracks\s+\.clip\s*\{/);
});
