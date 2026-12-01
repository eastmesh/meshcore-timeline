import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
test('old-school mixer theme is selectable and persists like the other themes',()=>{
 assert.match(html, /<option value="mixer">/);
 assert.match(app, /'mixer'/);
 assert.match(html, /html\[data-theme="mixer"\]/);
});
test('phone layout constrains the timeline and provides scrollable toolbar',()=>{
 assert.match(html, /--mobile-header-height/);
 assert.match(html, /#controls\{[^}]*overflow-x:auto/);
 assert.match(html, /#timeline\{[^}]*height:calc\(100dvh/);
});
