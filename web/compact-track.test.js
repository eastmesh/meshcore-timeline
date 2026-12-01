import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('minimum track height uses compact rows and hides track actions',()=>{
 assert.match(app,/classList\.toggle\('compact-tracks',\s*trackHeightScale\s*===\s*\.5\s*&&\s*!focusedTrackKey\)/);
 assert.match(app,/trackHeightScale\s*===\s*\.5\s*\?\s*compactTrackHeight/);
 assert.match(html,/#board\.compact-tracks\s+\.track-actions\s*\{\s*display:none/);
 assert.match(html,/#board\.compact-tracks\s+\.clip\s*\{/);
});
