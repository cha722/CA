import {getStorage,ref,uploadBytes,getBlob,listAll,deleteObject} from 'firebase/storage';
import {UID} from './domain.js';
const prefix=c=>'coaches/'+UID+'/clients/'+c+'/photos';
export async function photos(c){
 const folder=ref(getStorage(),prefix(c)),files=await listAll(folder);
 return Promise.all(files.items.map(async item=>({key:item.name,url:URL.createObjectURL(await getBlob(item,8*1024*1024))})));
}
export async function uploadPhoto(client,file,date,view){
 if(!['image/jpeg','image/png','image/webp'].includes(file?.type)||file.size>=8*1024*1024)throw Error('Choose a JPEG, PNG or WebP smaller than 8 MB.');
 await uploadBytes(ref(getStorage(),prefix(client)+'/'+date+'_'+view+'_'+crypto.randomUUID()),file,{contentType:file.type});
}
export const removePhoto=(client,file)=>deleteObject(ref(getStorage(),prefix(client)+'/'+file));
