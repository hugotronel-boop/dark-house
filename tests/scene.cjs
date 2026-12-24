require('../canvas.js');
// Charge les modèles et les volumes réels sans carte graphique. Le DOM et
// le rendu GPU sont simulés. Aucune requête au serveur de signalisation.
const test=require('node:test');
const assert=require('node:assert/strict');
require('../match.js');require('../network.js')
const fs=require('fs');require('../assets/three.min.js');global.window=global;global.self=global;global.innerWidth=796;global.innerHeight=390;
const nothing=()=>{};global.addEventListener=nothing;global.matchMedia=()=>({matches:false});
global.requestAnimationFrame=f=>global.frame=f;
let stub=()=>new Proxy(function(){return stub()},{get(o,k){if(k===Symbol.toPrimitive)return ()=>0;if(k==='then')return;if(k==='length')return 0;if(k in o)return o[k];return stub()}});
let handlers={},saved={'dh.map':process.env.DH_MAP==='0'?'0':'1'};
const MAPSEL=saved['dh.map']==='0'?0:1;
let el=k=>{let ref=stub();ref.addEventListener=(key,cb)=>{handlers[k+'-'+key]=cb};ref.getBoundingClientRect=()=>({left:0,top:60,width:390,height:490});return ref}
let els={};global.document={createElement:stub,createElementNS:stub,body:stub(),getElementById:k=>els[k]??=el(k),querySelectorAll:()=>[],addEventListener:nothing,documentElement:stub()};
global.localStorage={getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v};global.ProgressEvent=class{};
THREE.WebGLRenderer=class{constructor(){return stub()}}
THREE.TextureLoader.prototype.load=function(url,success){let t=new THREE.Texture();if(success)queueMicrotask(()=>success(t));return t}
global.Request=class{constructor(url){this.url=url}}
global.fetch=async req=>new Response(fs.readFileSync(require('node:path').join(__dirname,'..',req.url)),{status:200})

const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const src=html.split('<script>')[1].split('</script>')[0]
  .replace('resetGame();\nif(MAP){H.x=', 'window.db={prepareHouse,state,actors,setRoom:r=>room=r,drawOnline,camDots,scene,roomAt,models:()=>modelsReady,P,G,doors,playerSpot,playerCone,camera,startVisitNow,startGameNow,toggleLamp,rebuildLayoutMeshes,MAP};resetGame();\nif(MAP){H.x=')
  .replace('setTimeout(__dhInit,30);','__dhInit();');
require('node:vm').runInThisContext(src);
const M=DarkMatch;
function night(){
  const lit=[],windows=[];
  db.scene.traverseVisible(o=>{
    if(o.userData.nightSky){windows.push(o);return}
    if((o.isSpotLight||o.isPointLight)&&o.intensity>0)lit.push(o.type);
    if(o.material?.emissive?.getHex()&&o.material.emissiveIntensity>0)lit.push(o.type+'@'+o.getWorldPosition(new THREE.Vector3()).toArray().map(v=>v.toFixed(1)).join(',')+'#'+o.material.emissive.getHex().toString(16));
    if(o.isSprite&&o.material.opacity>0&&o.material.color.getHex()!==0x6f9be0)lit.push('halo')
  });
  assert.equal(windows.length,MAPSEL?8:6);assert.deepEqual(lit,[]);
  assert(!db.playerCone.visible&&!db.P.lamp);
  assert(db.doors.every(d=>!d.glowMat.opacity))
}
for(const map of [MAPSEL])test(M.maps[map]+' · huit joueurs, collisions, objets, vues et résultats',async()=>{
 if(!map){for(let i=0;i<100&&!db.models();i++)await new Promise(r=>setTimeout(r,25));assert(db.models())}
 const w=db.prepareHouse(map),s=M.lobby();
 for(let n=0;n<8;n++)M.join(s,n,'Joueur '+n,n%6);
 const host={id:0,s,lead:true,me:s.players[0],member:id=>s.players.find(p=>p.id===id),
   act:a=>M.action(s,w,host.id,a),peers:new Map()};
 db.setRoom(host);M.start(s,w,1,300,map);db.state(s);frame();
 night();
 if(typeof els.err.textContent==='string')throw Error(els.err.textContent);
 assert.equal(db.actors.size,7);assert(w.hides.length>=(map?6:14));assert(map?w.clutter.length===0:w.clutter.length>0);
 const blocked=(x,z,jailed=false)=>M.floorBlocked(s,w,{jailed},x,z,'stand');
 for(const [x,z] of [...M.MAPDATA[map].guards,...s.players.map(p=>[p.x,p.z]),...w.supplies])
   assert(!blocked(x,z),'apparition bloquée '+[x,z]);
 for(const [x,z] of M.MAPDATA[map].cells)assert(!blocked(x,z,true),'cellule '+[x,z]);
 const paths=new Map(),queue=[map?[5.5,-1.5]:[12,7]];s.doors.fill(true);
 for(let i=0;i<queue.length;i++){
   const [x,z]=queue[i];if(paths.has(x+'#'+z)||blocked(x,z))continue;
   paths.set(x+'#'+z,{x,z});
   for(const [a,b] of [[.25,0],[-.25,0],[0,.25],[0,-.25]])queue.push([x+a,z+b])
 }
 const points=[...paths.values()];
 assert.equal(new Set(points.map(q=>db.roomAt(q.x,q.z))).size,map?21:14);
 for(const q of [...w.hides.map(h=>[h.ix,h.iz]),...s.players.map(p=>[p.x,p.z])])
   assert(points.some(a=>M.dist(a,{x:q[0],z:q[1]})<.45),'inaccessible '+q);
 for(const [x,z,y] of [...w.keys,...w.batteries,...w.supplies,M.MAPDATA[map].med]){
   const item={id:500,x,z,y,type:'key'};s.items.unshift(item);
   assert(points.some(q=>Math.hypot(q.x-x,q.z-z)<1.75&&
     M.interact(s,w,{...s.players[1],...q,yaw:Math.atan2(x-q.x,z-q.z)})?.id===500),'ramassage '+[x,z]);
   s.items.shift()
 }
 const free=s.players[1];
 if(map){Object.assign(free,{x:-12.4,z:-10.5,yaw:-Math.PI/2,key:true});
  Object.assign(s.players[2],{jailed:true,x:-15.5,z:-10.8})}
 else{Object.assign(free,{x:12.48,z:9.6,yaw:Math.PI/2,key:true});
  Object.assign(s.players[2],{jailed:true,x:14.42,z:9.18})}
 assert.equal(M.interact(s,w,free)?.type,'gate');
 for(const p of s.players){p.flash=.7;p.power=.4;p.mode='crawl'}
 M.tick(s,w,new Map(),.1);db.state(s);db.drawOnline(.05,1);
 host.me=s.players[2];host.id=2;
 for(let i=0;i<4;i++){
   host.me.cam=i;db.state(s);db.drawOnline(.05,2);
   assert(db.camDots[i].visible);assert.equal(db.camDots.filter(o=>o.visible).length,1)
 }
 db.scene.updateMatrixWorld(true);db.scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
 host.me=free;host.id=1;free.hiding=0;db.state(s);db.drawOnline(.05,3);
 M.tick(s,w,new Map(),340);db.state(s);frame();db.setRoom(null);
 night();
 assert.equal(db.actors.size,0);
 if(typeof els.err.textContent==='string')throw Error(els.err.textContent)
});

test('rendu de secours · tampons de couleur et de profondeur',()=>{
  const canvas=new HouseCanvas();
  canvas.ctx.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
  canvas.texture=()=>null;canvas.setSize(400,220);
  if(MAPSEL){db.camera.position.set(1,1.7,-3.6);db.camera.lookAt(6,1,-6.5)}else{db.camera.position.set(-7,1.7,10);db.camera.lookAt(-2,1,5)}canvas.render(db.scene,db.camera);
  assert(new Set(canvas.pixels).size>50);assert(canvas.depth.some(x=>x>0))
});

test('nuit · visite, lampe manuelle et nouvelle partie solo',()=>{
  db.startVisitNow();frame();night();
  db.rebuildLayoutMeshes();frame();night();
  const canvas=new HouseCanvas(),camera=db.camera;if(MAPSEL){camera.position.set(5.5,1.62,-1.6);camera.lookAt(5.5,1.2,-7)}
  canvas.ctx.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
  canvas.texture=()=>null;canvas.setSize(400,220);
  const brightness=()=>{
    canvas.prev=0;canvas.render(db.scene,camera);
    // Mesurer le faisceau au centre de l’image, sans les bords hors du cône.
    let sum=0;
    for(let y=60;y<160;y++)for(let x=150;x<250;x++){
      const c=canvas.pixels[y*400+x];
      sum+=(c&255)+(c>>8&255)+(c>>16&255)
    }
    return sum/30000
  };
  const dark=brightness();assert(dark<26);
  db.toggleLamp();frame();assert(db.playerSpot.intensity>0&&db.playerCone.visible);
  assert(brightness()>dark*1.5);
  db.toggleLamp();frame();night();assert(Math.abs(brightness()-dark)<1);
  db.toggleLamp();frame();db.startGameNow();frame();night();
  const pool=db.scene.userData.moonPool;
  assert(pool.data.some((v,i)=>i%4===2&&v>50))
});
