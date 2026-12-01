import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('track height buttons use accessible magnifying glasses with horizontal markers',()=>{
 for(const id of ['heightOut','heightReset','heightIn']){
  const button=html.match(new RegExp(`<button[^>]*id="${id}"[^>]*>[\\s\\S]*?</button>`))?.[0];
  assert.ok(button,id); assert.match(button,/<svg/); assert.match(button,/<circle/); assert.match(button,/M3 21h18/); assert.match(button,/aria-label=/);
 }
});
