import {initializeTestEnvironment,assertFails,assertSucceeds} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,deleteDoc} from 'firebase/firestore';
import {ref,getBytes} from 'firebase/storage';
import {UID} from '../web/domain.js';
const env=await initializeTestEnvironment({projectId:'demo-coach'}),coach=env.authenticatedContext(UID),wrong=env.authenticatedContext('other'),anon=env.unauthenticatedContext();
const path=(ctx,k,id)=>doc(ctx.firestore(),'coaches',UID,k,id);
try{
 for(const ctx of [anon,wrong])await assertFails(getDoc(path(ctx,'clients','a')));
 for(const id of ['a','b'])await assertSucceeds(setDoc(path(coach,'clients',id),{id,name:id,rev:1}));
 const ap={id:'p',client:'a',rev:1};await assertSucceeds(setDoc(path(coach,'appointments','p'),ap));
 const w={id:'w',client:'b',appointment:'p',rev:1,entries:[],status:'draft'};
 await assertFails(setDoc(path(coach,'workouts','w'),w));await assertSucceeds(setDoc(path(coach,'workouts','w'),{...w,client:'a'}));
 await assertFails(deleteDoc(path(coach,'clients','a')));
 for(const ctx of [wrong,anon])await assertFails(getBytes(ref(ctx.storage(),'coaches/'+UID+'/clients/a/photos/test.jpg')));
 console.log('Coach access, wrong identities, cross-client links, photo access and destructive operations passed.');
}finally{await env.cleanup()}
