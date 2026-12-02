import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('each theme style has its own icon and control signature independent of palette',()=>{
 for(const theme of ['modern','original','logic','mixer','studio80']) {
  assert.match(html,new RegExp(`html\\[data-theme="${theme}"\\]\\{[^}]*--style-icon-weight:`));
  assert.match(html,new RegExp(`html\\[data-theme="${theme}"\\]\\{[^}]*--style-icon-cap:`));
  assert.match(html,new RegExp(`html\\[data-theme="${theme}"\\]\\{[^}]*--style-icon-size:`));
 }
 assert.match(html,/html:root\[data-theme="modern"\] #controls \.icon-button svg\{[^}]*stroke-width:var\(--style-icon-weight/);
 assert.match(html,/html:root\[data-theme="modern"\] #controls \.icon-button\{border-radius:var\(--style-control-radius/);
 assert.match(html,/data-color-scheme\^="aurora"/);
 assert.match(html,/html\[data-color-scheme="aurora-dark"\]\{/);
});
test('theme style cues decorate the toolbar without replacing accessible labels',()=>{
 assert.match(html,/html\[data-theme="original"\] \.timeline-toolbar::before/);
 assert.match(html,/html\[data-theme="logic"\] \.timeline-toolbar::before/);
 assert.match(html,/html\[data-theme="mixer"\] #controls \.icon-button::after/);
 assert.match(html,/html\[data-theme="studio80"\] \.timeline-toolbar::before/);
 for(const id of ['showAll','playToggle','liveToggle','heightOut']) assert.match(html,new RegExp(`id="${id}"[^>]*aria-label=`));
});
