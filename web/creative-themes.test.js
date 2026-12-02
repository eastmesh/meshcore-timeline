import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
test('new theme surfaces preserve special playback state colors and light-theme focus',()=>{
 assert.match(html,/button\[aria-pressed="true"\]:not\(#liveToggle\):not\(#playToggle\):not\(#showAll\)/);
 assert.match(html,/data-theme="aurora-light"[^\n]*data-theme="field-light"[^\n]*data-theme="amber-light"[^\n]*:focus-visible\s*\{[^}]*outline[^:]*:\s*2px solid var\(--scene-accent\)/);
});
for(const theme of ['aurora','aurora-light','field','field-light','amber','amber-light']) {
 test(`${theme} theme is selectable and restorable`,()=>{
  assert.match(html,new RegExp(`<option value="${theme}">`));
  assert.ok(app.includes(`'${theme}'`));
  assert.ok(html.includes(`html[data-theme="${theme}"]`));
 });
}
