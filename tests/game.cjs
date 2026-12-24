// node --test tests/game.cjs
const test=require('node:test');
const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
require('../match.js');require('../network.js');
const M=global.DarkMatch;
const spots=Array.from({length:8},(_,i)=>[-16+i,-9,.5]);
const w={boxes:[],doors:[],hides:[],clutter:[],ground:()=>0,surface:()=>'tile',keys:spots,batteries:spots,supplies:spots};
function lobby(n=4){
  const s=M.lobby();
  for(let i=0;i<n;i++)assert(M.join(s,i,'Test '+i,i%6));
  return s
}
function match(n=4,world=w,map=0){
  const s=lobby(n);
  assert(M.start(s,world,1,300,map));
  s.hide=0; // la phase de cachette a son propre test ci-dessous
  s.players.forEach((p,i)=>Object.assign(p,{x:0,z:i*2,yaw:0}));
  return s
}
function step(s,t=.5,cmd=null,world=w){
  M.tick(s,world,cmd?new Map([[1,cmd]]):new Map(),t)
}
function act(s,id,type,data={},world=w){M.action(s,world,id,{type,...data})}
function shoot(s,n=1,world=w){for(let i=0;i<n;i++){act(s,0,'shot',{},world);step(s,.48,null,world)}}
function use(s,id,world=w){
  const it=M.interact(s,world,s.players[id]);assert(it);
  act(s,id,'use',{kind:it.type,id:it.id},world)
}
test('2–8 joueurs, 1–3 chasseurs, durées et rotation',()=>{
  assert.equal(M.start(lobby(1),w,1,300,0),false);
  assert.equal(M.start(lobby(2),w,2,300,0),false);
  const s=lobby(8);assert(!M.join(s,9,'extra',0));assert(!M.start(s,w,4,300,0));assert(!M.start(s,w,1,60,0));
  let i=0,key;
  for(const time of [300,480,600,900]){
    assert(M.start(s,w,3,time,1));assert(s.players[i].hunter);assert.equal(s.players.filter(q=>q.hunter).length,3);
    assert.notEqual(key,s.lastKey);key=s.lastKey;
    step(s,time+M.hideTime);assert.equal(s.winner,'survivors');s.phase='lobby';i=(i+3)%8
  }
});
test('phase de cachette : chasseur figé, survivants libres, chrono arrêté',()=>{
  const s=lobby(4);assert(M.start(s,w,1,300,0));
  assert.equal(s.hide,M.hideTime);assert.equal(s.time,0);
  const [h,t]=s.players;Object.assign(h,{x:0,z:0,yaw:0});Object.assign(t,{x:0,z:2,yaw:0});
  act(s,0,'shot');act(s,0,'phrase',{index:0});act(s,0,'lamp');
  assert.equal(h.shots,0);assert.equal(h.phrase,0);assert.equal(h.lamp,false);
  assert.equal(M.interact(s,w,h),null);
  for(let i=0;i<100;i++)M.tick(s,w,new Map([[0,{x:1,yaw:0,mode:'stand'}],[1,{x:1,yaw:0,mode:'stand'}]]),.1);
  assert.equal(h.x,0);assert(t.x!==0);assert.equal(s.time,0);assert(s.hide>0);
  step(s,M.hideTime);assert.equal(s.hide,0);assert(Math.abs(s.time-10)<1e-9);
  Object.assign(h,{x:0,z:0,yaw:0});Object.assign(t,{x:0,z:2});act(s,0,'shot');assert.equal(h.shots,1);assert(t.hits===1);
  step(s,290);assert.equal(s.winner,'survivors')
});
test('les parois, les meubles, les portes et les barreaux arrêtent les tirs',()=>{
  for(const kind of ['wall','furniture','door','bars']){
    const b={x1:-1,x2:1,z1:.9,z2:1.1,y1:0,y2:2,structure:kind!=='furniture',bars:kind==='bars'};
    if(kind==='door')b.doorIndex=0;
    const W={...w,boxes:[b],doors:kind==='door'?[{x:0,z:1,box:b}]:[]},s=match(3,W);
    const [a,t]=s.players;shoot(s,1,W);assert.equal(t.hits,0);
    if(kind==='door'){
      const closed=M.gain(s,W,a,t,12);use(s,0,W);assert(s.doors[0]);assert(M.gain(s,W,a,t,12)>closed);
      shoot(s,1,W);assert.equal(t.hits,1)
    }else if(kind==='wall')assert(M.gain(s,W,a,t,12)<.2)
  }
});
test('soin personnel annulable, trois impacts, clé unique, caméra et libération collective',()=>{
  const s=match(4,w,1),[a,t,u,v]=s.players;
  shoot(s);assert(t.slow>0);assert.equal(t.stamina,1);
  act(s,1,'heal');step(s,2);step(s,.03,{x:1,mode:'stand'});assert(!t.heal&&t.med&&t.hits===1);
  act(s,1,'heal');step(s,4.99);assert(t.med);step(s,.02);assert(!t.med&&!t.hits);
  const k=s.items.find(q=>q.type==='key');k.x=t.x;k.z=t.z+.3;use(s,1);assert(t.key);
  const last=s.lastKey;t.med=1;t.batteryStock=2;act(s,1,'lamp');shoot(s,3);
  assert(t.jailed&&!t.med&&!t.batteryStock&&!t.key&&t.lamp);assert.notEqual(s.lastKey,last);
  assert.equal(s.items.filter(q=>q.type==='key').length,1);
  act(s,1,'cam',{index:3});assert.equal(t.cam,3);act(s,2,'cam',{index:0});assert.equal(u.cam,-1);
  a.drum=1;act(s,0,'reload',{swap:true});step(s,1.1);assert.equal(a.rounds,6);
  shoot(s,3);assert(u.jailed);assert.equal(a.captures,2);
  Object.assign(v,{x:-12.4,z:-10.5,yaw:-Math.PI/2,key:true});s.items=s.items.filter(i=>i.type!=='key');
  use(s,3);assert.equal(v.rescues,2);assert(!t.jailed&&!u.jailed&&t.cam===-1&&!v.key);
  assert(M.floorBlocked(s,w,a,-14,-10.5));assert.equal(s.items.filter(q=>q.type==='key').length,1)
});
test('victoires immédiates et récompense commune, y compris en cellule',()=>{
  const s=match(3);shoot(s,3);step(s,300);assert.equal(s.winner,'survivors');
  assert.equal(s.players[1].reward.xp,s.players[2].reward.xp);
  const h=match(2);shoot(h,3);assert.equal(h.winner,'hunters');
  const end=h.time;step(h,60);act(h,0,'shot');assert.equal(h.time,end);assert.equal(h.players[0].shots,3)
});
test('fatigue pendant dix secondes, batterie, barillet, cartouche, micro',()=>{
  const s=match(),[a,t]=s.players;
  for(let i=0;i<66;i++)step(s,.1,{run:true,x:i%2?1:-1});
  assert(t.tired);step(s,9);assert(t.tired);step(s,1);assert(!t.tired);
  assert(s.players.every(p=>!p.lamp&&p.battery===100));
  act(s,0,'lamp');act(s,1,'lamp');step(s,2);
  const charge=t.battery;assert(charge<100);act(s,1,'lamp');step(s,20);assert.equal(charge,t.battery);
  t.batteryStock=1;act(s,1,'battery');assert(t.lamp&&t.battery===100);
  act(s,1,'mic',{level:.1});assert(!t.flash);act(s,1,'mic',{level:.51});assert.equal(t.flash,1);step(s,1);assert(!t.flash);
  shoot(s);a.ammo=1;act(s,0,'reload');assert.equal(a.rounds,5);step(s,.6);assert.equal(a.rounds,6);
  step(s,171);assert(!t.lamp&&!a.lamp)
});
test('départ, clé au sol, déconnexion vulnérable, malus et remplacement du chasseur',()=>{
  const s=match(),[a,t,u,v]=s.players;
  t.key=true;s.items=s.items.filter(o=>o.type!=='key');
  M.disconnect(s,w,t.id,true);assert(s.items.some(i=>i.type==='key'&&i.dropped));
  M.disconnect(s,w,u.id,false);step(s,59,{x:1});assert.equal(u.x,0);shoot(s);assert.equal(u.hits,1);
  step(s,.6);assert(!s.players.includes(u));M.disconnect(s,w,a.id,true);assert.equal(s.winner,'survivors');
  const m=match();shoot(m,3);const prisoner=m.players[1];
  M.disconnect(m,w,1,true);assert.deepEqual(prisoner.reward,{xp:30,coins:15});
  m.players[2].hits=2;m.time=99;M.disconnect(m,w,0,true);
  assert.equal(m.time,99);assert.equal(m.players.filter(p=>p.hunter&&p.rounds===6).length,1);
  assert.equal(m.phase,'play')
});
test('pas de ramassage automatique, objets abandonnés réservés aux survivants',()=>{
  const s=match();const t=s.players[1];t.batteryStock=1;act(s,1,'drop',{item:'battery'});
  step(s,.1);assert.equal(t.batteryStock,0);
  s.players[0].z=t.z;assert(!M.interact(s,w,s.players[0]));
  const n=s.seq;use(s,1);assert.equal(s.seq,n);assert.equal(t.batteryStock,1)
});

// Transport mémoire asynchrone. Les messages, y compris les trames de
// migration, passent par une vraie sérialisation JSON.
const peers=new Map(),flush=()=>new Promise(r=>setImmediate(r));
class Wire extends EventEmitter{
  constructor(peer){super();this.peer=peer}
  send(data){const raw=JSON.stringify(data);queueMicrotask(()=>this.other.emit('data',JSON.parse(raw)))}
  close(){if(!this.open)return;this.open=this.other.open=false;this.emit('close');this.other.emit('close')}
}
class FakePeer extends EventEmitter{
  constructor(id){super();this.id=id;peers.set(id,this);queueMicrotask(()=>{this.open=true;this.emit('open')})}
  connect(id){
    const c=new Wire(id),d=new Wire(this.id);c.other=d;d.other=c;
    queueMicrotask(()=>{const target=peers.get(id);if(!target)return;
      target.emit('connection',d);c.open=d.open=true;d.emit('open');c.emit('open')});
    return c
  }
  destroy(){peers.delete(this.id)}
}
test('salon simulé, chat privé, migration, relance et rotation',async t=>{
  const clients=[],chats=[],errors=[];
  t.after(()=>clients.forEach(c=>c.stop(false)));
  for(let i=0;i<4;i++){
    chats.push([]);
    const c=new DarkRoom(FakePeer,{name:'J'+i,dye:i},clients[0]?.code||'',{
      state(){},info(){},world:()=>w,input:()=>({x:0,z:0}),prepare(){},message:(p,line)=>chats[i].push(line),
      link(){},unlink(){},error:e=>errors.push(e)
    });
    clients.push(c);clearInterval(c.timer);await flush()
  }
  const [a,b,c,d]=clients;
  for(const r of clients){r.lastPing=-1000;r.loop()}await flush();
  assert(clients.every(r=>r.peers.size===3));a.setMap(2);await flush();
  assert(clients.every(r=>r.s.map===2));
  assert(a.start(1,300));await flush();
  assert.equal(a.s.map,2);
  assert(clients.every(r=>r.s.phase==='play'&&r.s.map===a.s.map));
  b.chat('cellule');a.chat('interdit');await flush();assert.deepEqual(chats,[[],['cellule'],['cellule'],['cellule']]);
  a.s.time=42;a.publish();await flush();a.stop(true);await flush();
  assert(b.lead&&b.me.hunter&&b.me.rounds===6);
  assert.equal(c.leader,b.id);assert.equal(d.s.players.length,3);assert.equal(b.s.time,42);
  step(b.s,300);b.publish();await flush();assert.equal(c.s.phase,'results');
  b.again();await flush();assert(b.start(1,480));await flush();assert(c.me.hunter);assert.deepEqual(errors,[])
});

test('un survivant revient avant la fin du délai et reprend ses commandes',async t=>{
  const ui={state(){},info(){},world:()=>w,input:()=>({x:1,yaw:0,mode:'stand'}),prepare(){},
    link(){},unlink(){},error:e=>assert.fail(e)};
  const a=new DarkRoom(FakePeer,{name:'Hôte',dye:0},'',ui);await flush();
  const b=new DarkRoom(FakePeer,{name:'Invité',dye:1},a.code,ui);
  t.after(()=>{a.stop(false);b.stop(false)});
  clearInterval(a.timer);clearInterval(b.timer);await flush();
  a.start(1,300);await flush();const p=a.member(b.id);p.hits=2;p.batteryStock=1;
  b.peers.get(a.id).close();a.seen.set(b.id,performance.now()-4100);
  a.lastPing=-1000;a.loop();assert(p.offline>=4);const x=p.x;
  step(a.s,47);assert.equal(x,p.x);
  b.lastPing=-1000;b.loop();await flush();
  assert.equal(p.offline,0);assert.equal(b.me.hits,2);assert.equal(b.me.batteryStock,1);
  b.loop();await flush();assert(a.commands.has(b.id))
});
test('ramper sous un obstacle, entrer et sortir, objet brisé et bruit, verrouillage des caméras',()=>{
  const W={...w,boxes:[{x1:1,x2:2,z1:1,z2:3,y1:.65,y2:.8,low:true}],
    hides:[{x:1.5,z:2,ix:.44,iz:2,yaw:-Math.PI/2,veil:'underbed',eye:.29,name:'bureau'}],clutter:[{x:.09,z:2}]};
  const s=match(3,W,1),p=s.players[1];
  assert(M.floorBlocked(s,W,p,1.5,2));assert(!M.floorBlocked(s,W,p,1.5,2,'crawl'));
  step(s,.04,{x:-1,run:true,mode:'stand'},W);assert.equal(s.broken[0],2);assert(s.events.some(e=>e.type==='clatter'));
  use(s,1,W);assert.equal(p.hiding,0);
  step(s,.1,{z:-1,pitch:1,yaw:2},W);assert.equal(p.x,1.5);assert(p.pitch<=.35);
  use(s,1,W);assert.equal(p.hiding,-1);assert.equal(p.x,.44);
  p.jailed=true;p.x=-15;p.z=-10;act(s,1,'cam',{index:2},W);
  step(s,.2,{z:-1,pitch:1,yaw:2},W);assert.equal(p.z,-10);assert.equal(p.pitch,0)
});

test('deux onglets sans liaison ICE échangent une vraie trame locale, puis se séparent',async t=>{
  class NoICE extends FakePeer{connect(){return null}}
  const ui={state(){},info(){},world:()=>w,input:()=>({x:0,z:0}),prepare(){},
    link(){},unlink(){},error:e=>assert.fail(e)};
  const original=global.window;
  global.window=global;
  const a=new DarkRoom(NoICE,{name:'Hôte',dye:0},'',ui);await flush();
  const b=new DarkRoom(NoICE,{name:'Invité',dye:1},a.code,ui);
  t.after(()=>{a.stop(false);b.stop(false);if(original===undefined)delete global.window;else global.window=original});
  clearInterval(a.timer);clearInterval(b.timer);await flush();
  const until=async fn=>{
    for(let i=0;i<100&&!fn();i++)await new Promise(r=>setTimeout(r,5));
    assert(fn())
  };
  b.localFallback(a.id);
  await until(()=>b.connected);
  assert.equal(a.s.players.length,2);assert.equal(a.tabs.size,1);
  assert(a.start(1,300));await until(()=>b.s.phase==='play');
  assert(!b.me.lamp);b.act({type:'lamp'});await until(()=>a.member(b.id).lamp);
  b.act({type:'lamp'});await until(()=>!a.member(b.id).lamp);
  b.stop(true);await until(()=>a.s.phase==='results');
  assert.equal(a.s.winner,'hunters');assert.equal(a.tabs.size,0)
});

test('trois cartes · spawns, cellule et noms par carte',()=>{
  assert.deepEqual(M.maps,['Maison meublée','Les Ormes · 4 niveaux','Paquebot · L’Alcyon']);
  for(const map of [0,1,2]){
    const s=lobby(8);assert(M.start(s,w,1,300,map));assert.equal(s.map,map);
    const h=s.players.find(p=>p.hunter);
    assert(M.MAPDATA[map].guards.some(([x,z])=>x===h.x&&z===h.z),'spawn chasseur carte '+map);
    const t=s.players.find(p=>!p.hunter);
    assert(M.MAPDATA[map].starts.some(([x,z])=>x===t.x&&z===t.z),'spawn survivant carte '+map);
    assert(s.items.some(i=>i.type==='med'&&i.x===M.MAPDATA[map].med[0]));
    assert(M.floorBlocked(s,w,{jailed:true},0,0,'stand')===true);
    for(const [x,z] of M.MAPDATA[map].cells)
      assert(!M.floorBlocked(s,w,{jailed:true},x,z,'stand'),'cellule carte '+map);
  }
});

test('cartons · poussée, inertie, file, porte, réplication et remise en place',()=>{
  function scene(){
    const cartons=[0,.91].map((x,i)=>({carton:i,homeX:x,homeZ:0,hx:.4,hz:.4,h:.8}));
    const door={doorIndex:0,x1:2.2,x2:2.3,z1:-1,z2:1};
    return {...w,cartons,boxes:[...cartons,door],doors:[{box:door,x:2.25,z:0}]}
  }
  const world=scene(),s=match(2,world),p=s.players[1],cmd={x:-1,z:0,yaw:0,mode:'stand'};
  Object.assign(p,{x:-.75,z:0});s.players[0].z=-6;
  step(s,.09,cmd,world);
  assert(s.cartons[0].x>0&&p.x>-.75);
  const pushed=s.cartons[0].x;
  step(s,.04,null,world);assert(s.cartons[0].x>pushed);
  for(let i=0;i<60;i++)step(s,.04,null,world);
  assert.equal(s.cartons[0].vx,0);
  for(let i=0;i<100;i++)step(s,.04,cmd,world);
  assert(s.cartons[1].x>1.6&&world.cartons[1].x2<=2.2);
  assert(world.cartons[0].x2<=world.cartons[1].x1);
  assert(p.x+.33<=world.cartons[0].x1+.005);
  s.doors[0]=true;
  for(let i=0;i<20;i++)step(s,.04,cmd,world);
  assert(s.cartons[1].x>2.3);
  const peer=scene();
  M.syncCartons(peer,JSON.parse(JSON.stringify(s)).cartons);
  assert.deepEqual(peer.cartons,world.cartons);
  s.phase='lobby';assert(M.start(s,world,1,300,0));
  assert.deepEqual(s.cartons.map(p=>p.x),[0,.91]);
  assert.equal(world.cartons[0].x1,-.4)
});
