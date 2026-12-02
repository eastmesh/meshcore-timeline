import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8');
function deniedStorage(ctx) { Object.defineProperty(ctx,'localStorage',{get(){throw new Error('Storage access denied');}}); return ctx; }
test('startup falls back safely when browser storage is blocked',()=>{
 const source=app.slice(app.indexOf('let themeChoice='),app.indexOf('let clockLayout='));
 const context=deniedStorage({document:{documentElement:{dataset:{}}}});
 const result=runInNewContext(source+'\n({themeChoice,timeFormat})',context);
 assert.equal(result.themeChoice,'modern');assert.equal(result.timeFormat,'24');assert.equal(context.document.documentElement.dataset.theme,'modern');
});
test('theme and time controls still apply when storage writes are blocked',()=>{
 const lines=app.split('\n').filter(line=>line.startsWith("$('themeChoice').onchange=") || line.startsWith("$('timeFormat').onchange="));
 assert.equal(lines.length,2);
 const theme={value:'field'},format={value:'12'},ctx=deniedStorage({themeChoice:'modern',timeFormat:'24',mode:'timeline',document:{documentElement:{dataset:{}}},$:id=>({themeChoice:theme,timeFormat:format})[id],updateSystemClock(){ctx.clockUpdated=true},timeline(){ctx.rerendered=true},chat(){}});
 runInNewContext(lines.join('\n'),ctx);theme.onchange();format.onchange();
 assert.equal(ctx.document.documentElement.dataset.theme,'field');assert.equal(ctx.timeFormat,'12');assert.equal(ctx.clockUpdated,true);assert.equal(ctx.rerendered,true);
});
