const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/app.js','utf8');
function harness(){
 const code=source.slice(source.indexOf('function endDrag(e) {'),source.indexOf("for (const type of ['pointerup'"));
 let now=0, tasks=new Map(), next=0, opened=[], focused=[];
 const ctx={drag:null,reorderDrag:null,lastTrackTap:null,trackTapTimer:0,doubleClickEnabled:true,performance:{now:()=>now},Math,JSON,board:{classList:{remove(){}},querySelectorAll:()=>[]},selectTrack(){},toggleTrackFocus:k=>focused.push(k),openTimelineComposer:(...args)=>opened.push(args),setTimeout:(fn,ms)=>{tasks.set(++next,{fn,at:now+ms});return next},clearTimeout:id=>tasks.delete(id)};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 return {ctx,opened,focused,tap(){ctx.drag={id:1,channel:'7',trackKey:'channel:7',hasClip:false,moved:false};ctx.endDrag({type:'pointerup',pointerId:1,clientX:40,clientY:60});now+=100;},flush(){now+=1000; for(const [id,t] of [...tasks]) if(t.at<=now){tasks.delete(id);t.fn();}}};
}
test('two empty track taps open floating composer after triple-tap window',()=>{const h=harness();h.tap();h.tap();assert.equal(h.opened.length,0);h.flush();assert.equal(h.opened.length,1);assert.equal(h.opened[0][0],'7');assert.equal(h.opened[0][1].clientX,40);});
test('three track taps focus track without opening composer',()=>{const h=harness();h.tap();h.tap();h.tap();h.flush();assert.deepEqual(h.focused,['channel:7']);assert.equal(h.opened.length,0);});
