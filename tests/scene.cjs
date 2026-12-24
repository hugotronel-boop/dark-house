require('../canvas.js');require('../ormes.js');require('../alcyon.js');
// Charge les modèles et les volumes réels sans carte graphique. Le DOM et
// le rendu GPU sont simulés. Aucune requête au serveur de signalisation.
const test=require('node:test');
const assert=require('node:assert/strict');
require('../match.js');require('../network.js')
const fs=require('fs');require('../assets/three.min.js');global.window=global;global.self=global;global.innerWidth=796;global.innerHeight=390;
const nothing=()=>{};global.addEventListener=nothing;global.matchMedia=()=>({matches:false});
global.requestAnimationFrame=f=>global.frame=f;
let stub=()=>new Proxy(function(){return stub()},{get(o,k){if(k===Symbol.toPrimitive)return ()=>0;if(k==='then')return;if(k==='length')return 0;if(k in o)return o[k];return stub()}});
let handlers={},saved={'dh.map':process.env.DH_MAP??'2'};
const MAPSEL=Number(saved['dh.map']),plan=MAPSEL===2?Alcyon:Ormes;
let el=k=>{let ref=stub();ref.addEventListener=(key,cb)=>{handlers[k+'-'+key]=cb};ref.getBoundingClientRect=()=>({left:0,top:60,width:390,height:490});return ref}
let els={};global.document={createElement:stub,createElementNS:stub,body:stub(),getElementById:k=>els[k]??=el(k),querySelectorAll:()=>[],addEventListener:nothing,documentElement:stub()};
global.localStorage={getItem:k=>saved[k],setItem:(k,v)=>saved[k]=v};global.ProgressEvent=class{};
THREE.WebGLRenderer=class{constructor(){return stub()}}
THREE.TextureLoader.prototype.load=function(url,success){let t=new THREE.Texture();if(success)queueMicrotask(()=>success(t));return t}
global.Request=class{constructor(url){this.url=url}}
global.fetch=async req=>new Response(fs.readFileSync(require('node:path').join(__dirname,'..',req.url)),{status:200})

const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
const src=html.split('<script>')[1].split('</script>')[0]
  .replace('resetGame();\nif(MAP){H.x=', 'window.db={enterHide,exitHide,peek,peekView,orbitDrag,beginPeek,endPeek,prepareHouse,state,actors,setRoom:r=>room=r,drawOnline,camDots,scene,roomAt,models:()=>modelsReady,P,G,doors,playerSpot,playerCone,camera,cartons:()=>cartonWorld,poses:()=>cartonState.cartons,visuals:()=>layoutInstanceMap,circleHit,moveEntity,setMode,eyeHeight,startVisitNow,startGameNow,toggleLamp,rebuildLayoutMeshes,doInteract,findPath,patrolPoints,layout:()=>layoutItems,modelsLoaded:()=>modelGeos,CATALOG,hide:()=>hideSpots};resetGame();\nif(MAP){H.x=')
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
  assert.equal(windows.length,MAPSEL?plan.windows.length:6);assert.deepEqual(lit,[]);
  assert(!db.playerCone.visible&&!db.P.lamp);
  assert(db.doors.every(d=>!d.glowMat.opacity))
}
for(const map of [MAPSEL])test(M.maps[map]+' · huit joueurs, collisions, objets, vues et résultats',async()=>{
 {for(let i=0;i<100&&!db.models();i++)await new Promise(r=>setTimeout(r,25));assert(db.models())}
 const w=db.prepareHouse(map),s=M.lobby();
 for(let n=0;n<8;n++)M.join(s,n,'Joueur '+n,n%6);
 const host={id:0,s,lead:true,me:s.players[0],member:id=>s.players.find(p=>p.id===id),
   act:a=>M.action(s,w,host.id,a),peers:new Map()};
 db.setRoom(host);M.start(s,w,1,300,map);db.state(s);frame();
 night();
 if(typeof els.err.textContent==='string')throw Error(els.err.textContent);
 assert.equal(db.actors.size,7);assert(w.hides.length>=14);assert(w.clutter.length>0);
 const blocked=(x,z,jailed=false)=>M.floorBlocked(s,w,{jailed},x,z,'stand');
 for(const [x,z] of [...M.MAPDATA[map].guards,...s.players.map(p=>[p.x,p.z]),...w.supplies])
   assert(!blocked(x,z),'apparition bloquée '+[x,z]);
 for(const [x,z] of M.MAPDATA[map].cells)assert(!blocked(x,z,true),'cellule '+[x,z]);
 const paths=new Map(),queue=[map===2?[6.5,-4.75]:map?[6.25,-1.5]:[12,7]];s.doors.fill(true);
 for(let i=0;i<queue.length;i++){
   const [x,z]=queue[i];if(paths.has(x+'#'+z)||blocked(x,z))continue;
   paths.set(x+'#'+z,{x,z});
   for(const [a,b] of [[.25,0],[-.25,0],[0,.25],[0,-.25]])queue.push([x+a,z+b])
 }
 const points=[...paths.values()];
 for(const table of db.layout().filter(it=>['table_low','table_medium','table_medium_long','table_small','desk','sideTable'].includes(it.type))){
   const label=table.type+' at '+[table.x,table.z],h=w.hides.find(h=>h.itemId===table.id);
   assert(h,'missing hiding spot '+label);
   assert(db.hide().some(h=>h.itemId===table.id),'missing solo interaction '+label);
   for(const mode of ['stand','crouch','crawl']){
     const blocked=mode!=='crawl';
     assert.equal(!!db.circleHit(table.x,table.z,.36,false,false,mode),blocked,label+' '+mode);
     assert.equal(M.floorBlocked(s,w,{},table.x,table.z,mode),blocked,label+' '+mode)
   }
   const crawler={x:h.ix,z:h.iz,mode:'crawl'};
   const steps=40,dx=(table.x-h.ix)/steps,dz=(table.z-h.iz)/steps;
   for(const direction of [1,-1]){
     for(let step=0;step<steps;step++){
       db.moveEntity(crawler,dx*direction,dz*direction,.36,false);
       assert(!M.floorBlocked(s,w,{},crawler.x,crawler.z,'crawl'),'blocked while crawling '+label)
     }
     const goal=direction===1?table:{x:h.ix,z:h.iz};
     assert(M.dist(goal,crawler)<.025,'crawl path '+label)
   }
   assert(points.some(q=>M.dist(q,{x:h.ix,z:h.iz})<.45),'blocked exit '+label)
 }
 const visited=new Set(points.map(q=>db.roomAt(q.x,q.z)));
 if(map){
   const data=M.MAPDATA[map];
   for(const r of plan.rooms)if(r[5]!=='Cellule')assert(visited.has(r[5]),'pièce inaccessible '+r[5]);
   assert(!visited.has('Cellule'));
   for(const stair of plan.stairs){
     const {x,z,dx,dz,name}=stair;
     assert(visited.has(name));
     let y=w.ground(x-dx*4,z-dz*4);
     for(let t=-4;t<=4;t+=.25){
       const a=x+t*dx,b=z+t*dz,h=w.ground(a,b);
       assert(!blocked(a,b)&&h>=y-.001&&h-y<=.126,name+' à '+t);
       y=h
     }
   }
   for(const pos of db.patrolPoints)
     assert(db.findPath(...data.guards[0],...pos,true).length,'patrouille bloquée '+pos);
   for(const [x,z] of data.release)assert(!blocked(x,z),'libération bloquée '+[x,z]);
   for(const it of db.layout()){
     const d=db.CATALOG[it.type];
     if(!d.proc)for(const part of d.parts||[it])assert(db.modelsLoaded()[part.type],part.type)
   }
   if(map===1)assert.equal(w.hides.length,27);
   if(map===2){
     const cabins=plan.rooms.filter(r=>r[5].startsWith('Cabine'));
     assert.equal(cabins.length,6);
     assert.equal(w.hides.length,32);
     assert.equal(plan.stairs.length,6);
     for(const stair of plan.stairs)for(const end of [-4,4]){
       const x=stair.x+end*stair.dx,z=stair.z+end*stair.dz;
       assert(points.some(a=>M.dist(a,{x,z})<.26),'palier inaccessible '+stair.name)
     }
     for(const r of cabins)for(const kind of ['sous le lit','l’armoire'])
       assert(w.hides.some(h=>db.roomAt(h.x,h.z)===r[5]&&h.name===kind),r[5]+' · '+kind)
   }
   assert.deepEqual(db.hide().map(h=>h.itemId),w.hides.map(h=>h.itemId));
   assert.equal(new Set(w.hides.map(h=>w.ground(h.x,h.z))).size,4);
   const copy=structuredClone(s),survivor=copy.players[1],hunter=copy.players[0];
   copy.hide=0;
   for(const [id,h] of w.hides.entries()){
     const spot=points.find(q=>{
       if(Math.hypot(q.x-h.ix,q.z-h.iz)>1.42)return false;
       const interaction=M.interact(copy,w,{...survivor,...q,yaw:Math.atan2(h.ix-q.x,h.iz-q.z)});
       return interaction?.type==='hide'&&interaction.id===id
     });
     assert(spot,'cachette inaccessible '+[h.name,h.ix,h.iz]);
     if(map!==2)continue;
     // Utiliser les commandes de manche, y compris la fouille par le chasseur.
     Object.assign(survivor,spot,{yaw:Math.atan2(h.ix-spot.x,h.iz-spot.z)});
     M.action(copy,w,survivor.id,{type:'use',kind:'hide',id});
     assert.equal(survivor.hiding,id);
     if(h.veil==='wardrobe'){
       Object.assign(hunter,{x:h.ix,z:h.iz,yaw:h.yaw+Math.PI});
       M.action(copy,w,hunter.id,{type:'use',kind:'open',id})
     }else M.action(copy,w,survivor.id,{type:'use',kind:'out'});
     assert.equal(survivor.hiding,-1);
     assert.equal(survivor.x,h.ix);assert.equal(survivor.z,h.iz)
   }
 }else assert.equal(visited.size,14);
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
 assert(!db.beginPeek(5,0,0),'introduction du chasseur');
 const hideLeft=s.hide;s.hide=0;
 assert(db.beginPeek(5,0,0));db.peekView(.016,1);
 assert.equal(db.peek.rig.slot,3);db.endPeek();s.hide=hideLeft;
 host.me=s.players[2];host.id=2;
 for(let i=0;i<4;i++){
   host.me.cam=i;db.state(s);db.drawOnline(.05,2);
   assert(!db.beginPeek(5,0,0));
   assert(db.camDots[i].visible);assert.equal(db.camDots.filter(o=>o.visible).length,1)
 }
 db.scene.updateMatrixWorld(true);db.scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
 host.me=free;host.id=1;free.hiding=0;db.state(s);db.drawOnline(.05,3);
 assert(db.beginPeek(5,0,0));db.peekView(.016,1);
 assert.equal(db.peek.rig.slot,1);assert.equal(db.peek.rig.peekDye,free.dye);
 assert.equal(free.hiding,0);db.endPeek();
 M.tick(s,w,new Map(),340);db.state(s);frame();db.setRoom(null);
 night();
 assert.equal(db.actors.size,0);
 if(typeof els.err.textContent==='string')throw Error(els.err.textContent)
});

test('rendu de secours · tampons de couleur et de profondeur',()=>{
  const canvas=new HouseCanvas();
  canvas.ctx.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
  canvas.texture=()=>null;canvas.setSize(400,220);
  if(MAPSEL===2){db.camera.position.set(6.5,1.62,-4.75);db.camera.lookAt(6.5,1.65,-7)}else if(MAPSEL){db.camera.position.set(1,1.7,-3.6);db.camera.lookAt(6,1,-6.5)}else{db.camera.position.set(-7,1.7,10);db.camera.lookAt(-2,1,5)}canvas.render(db.scene,db.camera);
  assert(new Set(canvas.pixels).size>50);assert(canvas.depth.some(x=>x>0))
});

test('nuit · visite, lampe manuelle et nouvelle partie solo',()=>{
  db.startVisitNow();frame();night();
  db.rebuildLayoutMeshes();frame();night();
  {
    for(const h of db.hide()){
      if(h.name==='sous la table'||h.name==='sous le bureau'){
        Object.assign(db.P,{x:h.x,z:h.z,mode:'crawl'});
        assert(db.eyeHeight()<.42);
        for(const mode of ['stand','crouch']){
          db.setMode(mode);
          assert.equal(db.P.mode,'crawl')
        }
        Object.assign(db.P,{x:h.ix,z:h.iz});
        db.setMode('stand');
        assert.equal(db.P.mode,'stand')
      }else if(!MAPSEL)continue;
      Object.assign(db.P,{x:h.ix,z:h.iz});
      db.doInteract();
      assert.equal(db.P.hidden?.itemId,h.itemId,h.name+' en visite');
      db.doInteract();
      assert(!db.P.hidden&&db.P.x===h.ix&&db.P.z===h.iz)
    }
    db.startVisitNow();frame()
  }
  const canvas=new HouseCanvas(),camera=db.camera;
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

test('mode léger · détails du décor et découpe au bord de la caméra',()=>{
  const canvas=new HouseCanvas(),scene=new THREE.Scene();
  canvas.ctx.createImageData=(w,h)=>({data:new Uint8ClampedArray(w*h*4)});
  const sample=new Uint8ClampedArray(128*128*4);
  for(let i=0;i<128*128;i++){
    sample[4*i]=(i%128)*2;sample[4*i+1]=(i>>7)*2;sample[4*i+3]=255
  }
  canvas.texture=map=>map?sample:null;
  canvas.setSize(240,160);
  const texture=new THREE.CanvasTexture(document.createElement('canvas'));
  texture.userData.houseDetail=true;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:texture}));
  scene.add(panel);
  const camera=new THREE.PerspectiveCamera(60,1.5,.05,30);
  panel.position.z=-2;
  canvas.render(scene,camera);
  const pixel=(x,y)=>canvas.pixels[y*240+x];
  assert((pixel(78,55)&255)<(pixel(162,55)&255));
  assert((pixel(78,55)>>8&255)<(pixel(78,105)>>8&255));
  panel.rotation.y=.75;panel.position.z=-.42;
  canvas.prev=0;canvas.render(scene,camera);
  assert(new Set(canvas.pixels).size>500);
  assert(canvas.depth.every(d=>Number.isFinite(d)&&d>=0&&d<=20.01))
});

test('cartons · collisions, déplacement visible et réinitialisation en visite',()=>{
  db.startVisitNow();
  const world=db.cartons(),poses=db.poses(),p=db.P;
  assert(world.cartons.length>0);
  for(const [i,c] of world.cartons.entries()){
    const origin={x:c.homeX,z:c.homeZ};
    let pushed=false;
    for(const [axis,sign] of [['x',1],['x',-1],['z',1],['z',-1]]){
      const offset=(axis==='x'?c.hx:c.hz)+.365;
      Object.assign(p,origin);p[axis]-=sign*offset;
      if(db.circleHit(p.x,p.z,.36,false,false))continue;
      for(let j=0;j<4;j++)db.moveEntity(p,axis==='x'?sign*.035:0,axis==='z'?sign*.035:0,.36,false,.025);
      if(Math.abs(poses[i][axis]-origin[axis])>.045){pushed=true;break}
    }
    assert(pushed,'carton inaccessible ou coincé '+[origin.x,origin.z]);
    frame();
    const entry=db.visuals()[c.layoutId][0],matrix=new THREE.Matrix4();
    entry.mesh.getMatrixAt(entry.index,matrix);
    assert(Math.abs(matrix.elements[12]-poses[i].x)<.001);
    assert(Math.abs(matrix.elements[14]-poses[i].z)<.001)
  }
  db.startVisitNow();
  for(const [i,c] of db.cartons().cartons.entries())assert.equal(db.poses()[i].x,c.homeX)
});

test('vue extérieure · maintien, rotation et retour dans chaque cachette',()=>{
  db.startVisitNow();
  const down=handlers['btnPeek-pointerdown'],up=handlers['btnPeek-pointerup'];
  const touch={pointerId:8,button:0,clientX:42,clientY:100,preventDefault(){}};
  for(const h of db.hide()){
    db.enterHide(h);
    const original=[db.P.x,db.P.z,db.P.yaw,db.P.pitch];
    down(touch);
    assert.equal(db.peek.pointer,8);
    const view=db.peekView(.016,1);
    assert.notEqual(view,db.camera,h.name+' '+h.x+','+h.z);
    const rig=db.peek.rig;
    assert.equal(rig.g.visible,h.veil!=='wardrobe');
    for(let i=0;i<8;i++){
      db.orbitDrag(85,8);
      assert.notEqual(db.peekView(.016,1),db.camera,h.name);
      assert.deepEqual([db.P.x,db.P.z,db.P.yaw,db.P.pitch],original)
    }
    up(touch);
    assert.equal(db.peek.pointer,null);assert(!rig.g.visible);
    assert.equal(db.P.hidden,h);
    db.exitHide()
  }
  down(touch);handlers['btnPeek-pointercancel'](touch);
  assert.equal(db.peek.pointer,null)
});
