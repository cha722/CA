import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultTracking,loginMessage} from '../web/coach-ui.js';
test('exercise defaults select meaningful measurement modes',()=>{
 assert.equal(defaultTracking({name:'Plank',category:'strength',equipment:'body only'}),'time');
 assert.equal(defaultTracking({name:'Assisted Pull-up',equipment:'machine'}),'assisted');
 assert.equal(defaultTracking({name:'Push-up',equipment:'body only'}),'bodyweight');
 assert.equal(defaultTracking({name:'Bench Press',equipment:'barbell'}),'weighted');
});
test('connection errors distinguish Firebase restrictions, network and login errors',()=>{
 assert.match(loginMessage({code:'auth/unauthorized-domain'}),/API key restrictions/);
 assert.match(loginMessage({message:'API_KEY_HTTP_REFERRER_BLOCKED'}),/Firebase configuration/);
 assert.match(loginMessage({code:'auth/network-request-failed'}),/Network unavailable/);
 assert.match(loginMessage({code:'auth/invalid-credential'}),/password/);
});
