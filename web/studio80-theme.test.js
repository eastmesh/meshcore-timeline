import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
for(const theme of ['studio80','studio80-light']) {
 test(`${theme} console theme can be selected and restored`,()=>{
  assert.match(html,new RegExp(`<option value="${theme}">`));
  assert.ok(app.includes(`'${theme}'`));
  assert.ok(html.includes(`html[data-theme="${theme}"]`));
 });
}
test('mixer fader remains visible in forced colors',()=>{
 assert.match(html,/@media\s*\(forced-colors:active\)\s*\{[^}]*studio80[^}]*::-webkit-slider-runnable-track\s*\{[^}]*background:\s*CanvasText/);
});
test('80s console has tactile controls without replacing the real slider',()=>{
 assert.match(html,/data-theme\^="studio80"[^\n]*#zoomSlider::-webkit-slider-thumb/);
 assert.match(html,/data-theme\^="studio80"[^\n]*button\[aria-pressed="true"\]:not\(#liveToggle\):not\(#playToggle\):not\(#showAll\)/);
});
