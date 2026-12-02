import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('short landscape bounds the scrollable reader so the composer fits',()=>{
 const landscape=html.slice(html.indexOf('@media(max-height:500px) and (orientation:landscape)'));
 assert.match(landscape,/#reader\{[^}]*max-height:18vh;max-height:18dvh;[^}]*margin-top:4px/);
});
