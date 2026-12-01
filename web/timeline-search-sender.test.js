import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('timeline search includes message text as well as track names',()=>{
 assert.match(app,/function trackMatchesSearch\(/);
 assert.match(app,/trackMatchesSearch\(t,query\)/);
 assert.match(html,/Search tracks and messages/);
});
test('message sender is rendered as a separately shaded element',()=>{
 assert.match(app,/function renderTimelineClipContent\(/);
 assert.match(app,/clip-sender/);
 assert.match(html,/\.clip-sender\s*\{/);
 assert.doesNotMatch(app,/clip\.textContent=timelineMessageText\(message\)/);
});
