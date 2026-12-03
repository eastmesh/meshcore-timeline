const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const html=fs.readFileSync(__dirname+'/index.html','utf8');
test('collapsing the toolbar also hides ruler zoom and inactive fullscreen controls',()=>{
 assert.match(html,/body\.toolbar-collapsed\s+#board\s+\.ruler-zoom\s*\{[^}]*visibility\s*:\s*hidden/);
 assert.match(html,/body\.toolbar-collapsed\s+#fullscreenToggle:not\(\[aria-pressed=["']?true["']?\]\)\s*\{[^}]*display\s*:\s*none/);
});
