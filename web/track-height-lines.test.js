import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
function load(name) {
 const match=app.match(new RegExp(`function ${name}\\([^]*?\\n\\}`));
 assert.ok(match,`${name} must exist`);
 const ctx={};runInNewContext(match[0],ctx);return ctx[name];
}
test('track height grows by one compact-height unit per line',()=>{
 const height=load('trackHeightForLines');
 for(const n of [1,2,3,5,15]) {assert.equal(height(n,false),32*n);assert.equal(height(n,true),44*n)}
});
test('old vertical zoom preferences migrate to comparable line counts',()=>{
 const migrate=load('legacyTrackHeightLines');
 assert.equal(migrate(.5),1);assert.equal(migrate(.75),4);assert.equal(migrate(1),5);assert.equal(migrate(3),15);
});
test('vertical zoom controls change line count, not the horizontal time scale',()=>{
 assert.match(app,/trackHeightLines\s*\+\s*1/);
 assert.match(app,/trackHeightLines\s*-\s*1/);
 assert.match(app,/trackHeightLines\s*=\s*5/);
 assert.match(app,/track-height-lines\.v2/);
 assert.match(app,/trackHeightLines\s*===\s*1/);
 assert.match(app,/Track height \$\{label\}; time scale unchanged/);
});
test('major timestamp text begins at its aligned vertical grid line',()=>{
 assert.match(html,/#board\s+\.row:first-child\s+\.ruler-major\s*\{[^}]*padding-left:\s*0/);
});
