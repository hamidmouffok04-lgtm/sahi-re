/* SAHI RE. Opt-in browser cache of the public app and the exact upstream dependencies.
   No camera frame, file, log, recording or arbitrary request enters this cache. */
const root=self.registration.scope;
const name='sahi-re-3.3-'+root;
const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
const deps=[base+'/vision_bundle.mjs',
 ...['vision_wasm_internal','vision_wasm_nosimd_internal'].flatMap(x=>['js','wasm'].map(ext=>base+'/wasm/'+x+'.'+ext)),
 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'];
const page=new URL('index.html',root).href;
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
async function prepare(){
 const cache=await caches.open(name);
 for(const url of [page,...deps]){
  const response=await fetch(url,{mode:'cors',credentials:'omit',cache:'reload'});
  if(!response.ok||response.type==='opaque')throw Error('No verified response');
  const type=response.headers.get('Content-Type')||'';
  if(url!==page&&type.includes('text/html'))throw Error('Invalid resource');
  if(url===page&&!(await response.clone().text()).includes('SAHI RE · 3.3'))throw Error('Wrong app version');
  await cache.put(url,response);
 }
 const checks=await Promise.all([page,...deps].map(url=>cache.match(url)));
 return checks.every(r=>r&&r.ok);
}
self.addEventListener('message',event=>{
 if(event.data!=='prepare-sahi-re'||!event.ports[0])return;
 event.waitUntil(prepare().then(ok=>event.ports[0].postMessage({ok})).catch(()=>event.ports[0].postMessage({ok:false})));
});
self.addEventListener('fetch',event=>{
 const r=event.request;
 if(r.method!=='GET')return;
 if(r.mode==='navigate'&&(r.url===root||r.url===page)){
   event.respondWith(fetch(r).catch(async()=>await (await caches.open(name)).match(page)||Response.error()));
 }else if(deps.includes(r.url)){
   event.respondWith(caches.open(name).then(async c=>(await c.match(r.url))||fetch(r)));
 }
});

