import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('all four runtime avatar files exist and have WebP headers',()=>{
 for(const name of ['main','fitness','achievement','welcome']){
  const b=readFileSync(new URL('../web/assets/'+name+'.webp',import.meta.url));
  assert.ok(b.length>1000,name+' empty');
  assert.equal(b.subarray(0,4).toString(),'RIFF');
  assert.equal(b.subarray(8,12).toString(),'WEBP');
 }
});
