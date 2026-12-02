import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('track height slider uses a vertical double arrow icon and accessible label',()=>{
 assert.match(html, /class="track-height-icon"[\s\S]*?<svg/);
 assert.match(html, /M12 3v18 M8 7l4-4 4 4 M8 17l4 4 4-4/);
 assert.match(html, /id="trackHeightSlider"[^>]*aria-label="Track height in lines"/);
});
