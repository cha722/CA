import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../web/',import.meta.url);
test('coach illustrations have valid image headers',()=>{
 for(const name of ['main','fitness','achievement','welcome']){
  const ext=name==='welcome'?'webp':'png';
  const bytes=readFileSync(new URL('assets/'+name+'.'+ext,root));
  assert.ok(bytes.length>1000,name+' is missing or empty');
  if(ext==='png')assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  else {assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');}
 }
});
