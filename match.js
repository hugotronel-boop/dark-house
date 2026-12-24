/* DARK HOUSE · Les règles tournent sur l'appareil qui héberge la manche.
   Pas de DOM ni de réseau ici. Tous les temps sont exprimés en secondes. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const number=x=>Number.isFinite(x)?x:0;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const free=p=>!p.hunter&&!p.jailed;
const labels={battery:'une batterie',key:'la clé',med:'une trousse',ammo:'des cartouches',drum:'un barillet'};
const maps=['Maison meublée','Les Ormes · 4 niveaux','Paquebot · L’Alcyon'];
const mapId=v=>Number.isInteger(v)&&v>=0&&v<maps.length?v:0;
// Phase de cachette au lancement : les survivants se cachent pendant que
// les chasseurs regardent la vidéo d'intro (28 s). Le chrono de la manche
// ne démarre qu'à leur libération. s.hide = secondes restantes, partagé
// dans l'état synchronisé pour que tous les clients soient d'accord.
const hideTime=28;
/* Apparaître, libérer et rejoindre la cellule sur chaque carte. */
const MAPDATA=[
 {guards:[[12.2,7.15],[9,9.15],[11.68,10.67]],
  starts:[[3.4,11],[-12.75,-7.25],[2.25,-6.25],[-15.45,1.2],[-2.25,2.75],[-11.25,8.35],[2.25,1.25]],
  cells:[[14.42,9.18],[15.48,10.28],[16.65,10.25],[14.38,11.72],[14.34,10.41],[17.31,9.97],[14.34,9.8]],
  gate:{x:13.5,z:9.7},med:[-3.7,-5.47,1.55],
  release:[[12.6,9.7],[12.5,8.8],[12.55,10.55],[11.65,9.67],[11.68,8.55],[11.68,10.65],[12.35,7.49]],
  cellYaw:-Math.PI/2,
  jailedOut:(x,z)=>x<13.9||z<8.42, freeIn:(x,z)=>x>13.19&&z>7.69},
 {guards:[[-9.75,-10.25],[-8.75,-9],[-10.25,-11.75]],
  starts:[[6.25,-1.6],[4.75,-10.25],[9,-8.25],[6.25,-5.25],[14.25,-4.75],[4.25,5.5],[11.75,7.75]],
  cells:[[-15.5,-10.8],[-16.4,-9.6],[-14.6,-9.4],[-16.8,-11.8],[-14.8,-12],[-16.35,-10.57],[-15,-9]],
  gate:{x:-13,z:-10.5},med:[14.7,3.92,4.7],
  release:[[-12.3,-10.5],[-12.3,-9.4],[-12.3,-11.6],[-11.4,-10.5],[-11.4,-9.2],[-11.4,-11.8],[-10.6,-10.5]],
  cellYaw:Math.PI/2,
  jailedOut:(x,z)=>x>-13.4||z>-8.4, freeIn:(x,z)=>x<-13.19&&z<-7.69}
];
// Même implantation de la grille sur le pont des machines et au sous-sol des Ormes.
MAPDATA.push({...MAPDATA[1],
  starts:[[6.5,-4.75],[4.5,-9.25],[12,-6.25],[14.5,-2.25],[8.75,6.5],[3.74,9.25],[-9.5,5.75]],
  guards:[[-9.75,-10.25],[-8.75,-9],[-10.5,-11.75]],med:[2.45,3.2,4.49]
});
const md=s=>MAPDATA[mapId(s?.map)];
const cells=MAPDATA[1].cells,guards=MAPDATA[1].guards; /* compat tests */
const height=p=>p.mode==='crawl'?.38:p.mode==='crouch'?1.04:1.62;
const pick=a=>a[Math.floor(Math.random()*a.length)];
function sample(a,n){
  const pool=a.slice(),out=[];
  while(n--&&pool.length)out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  return out
}
function lobby(){
  return {phase:'lobby',round:0,seq:0,time:0,hide:0,duration:300,count:1,rotation:0,players:[],history:[],events:[],map:0}
}
function join(s,id,name,dye){
  if(s.players.some(p=>p.id===id)||s.phase!=='lobby'||s.players.length>=8)return false;
  s.players.push({id,name:String(name||'Joueur').replace(/[\x00-\x1f]/g,'').trim().slice(0,16)||'Joueur',
    dye:Number.isInteger(dye)&&dye>=0&&dye<6?dye:0,offline:0});
  return true
}
function init(p){
  Object.assign(p,{hunter:false,jailed:false,hits:0,mode:'stand',hiding:-1,cam:-1,pitch:0,yaw:Math.PI,
    speed:0,stamina:1,tired:false,step:0,battery:100,lamp:false,med:1,batteryStock:0,key:false,
    ammo:0,drum:0,rounds:0,heal:0,reload:0,swap:false,cool:0,slow:0,phrase:0,noise:0,
    flash:0,power:0,shots:0,tags:0,captures:0,rescues:0,loot:0,ack:0})
}
function spawn(p,xy){[p.x,p.z]=xy;p.pitch=0;p.yaw=Math.PI;p.speed=0;p.hiding=-1;p.cam=-1;p.mode='stand'}
function arm(p,i,s){
  spawn(p,md(s).guards[i%3]);p.hunter=true;p.jailed=false;p.hits=0;p.lamp=false;p.battery=100;
  p.tired=false;p.stamina=1;p.rounds=6;p.key=false;p.batteryStock=0;p.med=0;p.slow=p.heal=0;
  p.yaw=i===0?0:Math.PI
}
function event(s,p,type,data={}){
  s.events.push({n:++s.seq,id:p.id,x:p.x,z:p.z,type,...data});
  if(s.events.length>36)s.events.shift()
}
function place(s,type,at,dropped=false){
  const [x,z,y]=at;
  s.items.push({id:++s.next,type,x,z,y,dropped})
}
function newKey(s,w){
  const choices=w.keys.map((_,i)=>i).filter(i=>i!==s.lastKey);
  s.lastKey=pick(choices);place(s,'key',w.keys[s.lastKey])
}
function start(s,w,count,duration,map){
  if(s.phase!=='lobby'||s.players.length<2||s.players.length>8||s.players.some(p=>p.offline)||
    ![1,2,3].includes(count)||count>=s.players.length||![300,480,600,900].includes(duration))return false;
  Object.assign(s,{phase:'play',count,duration,map:mapId(map),round:s.round+1,time:0,hide:hideTime,doors:w.doors.map(()=>false),
    items:[],next:0,events:[],history:[],winner:'',broken:{},gate:0});
  s.cartons=resetCartons(w);syncCartons(w,s.cartons);
  const n=s.players.length,order=sample(md(s).starts,n-count);
  s.players.forEach(init);
  for(let i=0;i<n;i++){
    const p=s.players[(s.rotation+i)%n];
    if(i<count)arm(p,i,s);else spawn(p,order.pop())
  }
  s.rotation=(s.rotation+count)%n;
  newKey(s,w);
  const batteries=sample(w.batteries,4);
  if(w.batteries.length>4&&s.lastBatteries===batteries.map(a=>a[0]).sort().join(','))batteries[0]=w.batteries.find(a=>!batteries.includes(a));
  s.lastBatteries=batteries.map(a=>a[0]).sort().join(',');
  batteries.forEach(a=>place(s,'battery',a));
  place(s,'med',md(s).med);
  const supply=sample(w.supplies,w.supplies.length);
  supply.forEach((v,i)=>place(s,i<Math.min(3,count+1)?'drum':'ammo',v));
  return true
}
function overlaps(c,x,z,r){
  return (x-clamp(x,c.x1,c.x2))**2+(z-clamp(z,c.z1,c.z2))**2<r*r
}
function solid(s,c){return c.doorIndex!==undefined?!s.doors[c.doorIndex]:!c.gate||s.gate<=0}
function floorBlocked(s,w,p,x,z,mode=p.mode){
  if(Math.abs(x)>17.54||Math.abs(z)>12.54)return true;
  if(p.jailed&&md(s).jailedOut(x,z))return true;
  if(!p.jailed&&md(s).freeIn(x,z))return true;
  return w.boxes.some(c=>!c.leg&&solid(s,c)&&!(mode==='crawl'&&c.low)&&overlaps(c,x,z,.33))
}
// Les positions sont envoyées par l’hôte dans l’ordre des cartons du plan.
function resetCartons(w){
  return (w.cartons||[]).map(c=>({x:c.homeX,z:c.homeZ,vx:0,vz:0}))
}
function positionCarton(c,x,z,ground){
  c.x1=x-c.hx;c.x2=x+c.hx;c.z1=z-c.hz;c.z2=z+c.hz;
  c.baseY=c.y1=ground(x,z);c.y2=c.y1+c.h
}
function syncCartons(w,poses){
  (poses||[]).forEach((p,i)=>{if(w.cartons[i])positionCarton(w.cartons[i],p.x,p.z,w.ground)})
}
function intersects(a,b){
  return a.x1<b.x2&&a.x2>b.x1&&a.z1<b.z2&&a.z2>b.z1
}
function slideCarton(s,w,index,axis,delta,pusher){
  const chain=new Set(),poses=s.cartons;
  function canSlide(i){
    if(chain.has(i))return true;
    chain.add(i);
    const c=w.cartons[i],p=poses[i];
    const x=p.x+(axis==='x'?delta:0),z=p.z+(axis==='z'?delta:0);
    const next={x1:x-c.hx,x2:x+c.hx,z1:z-c.hz,z2:z+c.hz};
    if(next.x1< -18||next.x2>18||next.z1< -13||next.z2>13||
       Math.abs(w.ground(x,z)-w.ground(p.x,p.z))>.23)return false;
    for(const obstacle of w.boxes){
      if(obstacle===c||obstacle.leg||!solid(s,obstacle)||!intersects(next,obstacle))continue;
      // Certains meubles se touchent dès le départ. On peut les écarter.
      const center=(obstacle[axis+'1']+obstacle[axis+'2'])/2;
      if(intersects(c,obstacle)&&(p[axis]-center)*delta>0)continue;
      if(obstacle.carton===undefined||!canSlide(obstacle.carton))return false
    }
    return !(s.players||[]).some(q=>q!==pusher&&overlaps(next,q.x,q.z,.33)&&
      (!overlaps(c,q.x,q.z,.33)||(q[axis]-p[axis])*delta>0))
  }
  if(!canSlide(index))return false;
  for(const i of chain){
    const p=poses[i];p[axis]+=delta;positionCarton(w.cartons[i],p.x,p.z,w.ground)
  }
  return true
}
function coastCartons(s,w,dt){
  if(!s.cartons)return;
  for(let i=0;i<s.cartons.length;i++)for(const axis of ['x','z']){
    const p=s.cartons[i],v='v'+axis;
    if(!p[v])continue;
    const decay=Math.exp(-10*dt);
    if(slideCarton(s,w,i,axis,p[v]*(1-decay)/10,null))p[v]*=decay;
    else p[v]=0;
    if(Math.abs(p[v])<.025)p[v]=0
  }
}
function pushAxis(s,w,p,axis,delta,r,dt){
  if(!delta)return delta;
  const x=p.x+(axis==='x'?delta:0),z=p.z+(axis==='z'?delta:0);
  const c=w.cartons?.find(c=>overlaps(c,x,z,r));
  if(!c||!s.cartons||(p[axis]-s.cartons[c.carton][axis])*delta>0)return delta;
  if(w.boxes.some(b=>b.carton===undefined&&!b.leg&&solid(s,b)&&
    !(p.mode==='crawl'&&b.low)&&overlaps(b,x,z,r)))return 0;
  const amount=delta*.79;
  if(!slideCarton(s,w,c.carton,axis,amount,p))return 0;
  s.cartons[c.carton]['v'+axis]=clamp(amount/Math.max(.001,dt)*.24,-1.2,1.2);
  return amount
}
function move(s,w,p,x,z,dt){
  for(const [axis,delta] of [['x',x],['z',z]]){
    const next=pushAxis(s,w,p,axis,delta,.33,dt);
    if(!floorBlocked(s,w,p,p.x+(axis==='x'?next:0),p.z+(axis==='z'?next:0)))p[axis]+=next
  }
}
// Intersection rayon / boîte. Les meubles bas laissent passer les tirs au-dessus.
function ray(o,v,b,max){
  let near=0,far=max;
  for(const k of ['x','z','y']){
    const lo=b[k+'1'],hi=b[k+'2'];
    if(Math.abs(v[k])<1e-8){if(o[k]<lo||o[k]>hi)return Infinity;continue}
    const a=(lo-o[k])/v[k],d=(hi-o[k])/v[k];
    near=Math.max(near,Math.min(a,d));far=Math.min(far,Math.max(a,d));
    if(near>far)return Infinity
  }
  return near
}
function trace(s,w,o,v,max){
  let stop=max;
  for(const c of w.boxes)if(solid(s,c))stop=Math.min(stop,ray(o,v,c,stop));
  return stop
}
function aim(p){const a=Math.cos(p.pitch);return {x:Math.sin(p.yaw)*a,z:Math.cos(p.yaw)*a,y:Math.sin(p.pitch)}}
function sight(s,w,a,b,skip){
  const d={x:b.x-a.x,z:b.z-a.z,y:0};
  return !w.boxes.some(c=>c!==skip&&c.structure&&solid(s,c)&&ray({x:a.x,z:a.z,y:0},d,{...c,y1:-10,y2:10},1)<1)
}
function gain(s,w,a,b,range){
  const dy=w.ground(a.x,a.z)-w.ground(b.x,b.z);
  let vol=clamp(1-Math.hypot(a.x-b.x,a.z-b.z,dy)/range,0,1);
  if(!vol)return 0;
  const line={x:b.x-a.x,z:b.z-a.z,y:0};
  for(const c of w.boxes){
    if(!c.structure||c.bars||c.gate||!solid(s,c))continue;
    if(ray({x:a.x,z:a.z,y:0},line,{...c,y1:-10,y2:10},1)<1)vol*=c.doorIndex!==undefined?.47:.19
  }
  return vol
}
function interact(s,w,p){
  if(p.hunter&&s.hide>0)return null;
  if(p.hiding>=0)return {type:'out',label:'Sortir de la cachette'};
  if(p.cam>=0||p.jailed||p.offline||s.phase!=='play')return null;
  let best=null,score=Infinity;
  function offer(a,type,id,label,max,skip){
    const d=dist(a,p);
    if(d>max)return;
    const facing=((a.x-p.x)*Math.sin(p.yaw)+(a.z-p.z)*Math.cos(p.yaw))/(d||1);
    if(d>.64&&facing<.22)return;
    const k=d-.92*facing;
    if(k>=score||!sight(s,w,p,a,skip))return;
    best={type,id,label};score=k
  }
  w.doors.forEach((a,i)=>offer(a,'door',i,(s.doors[i]?'Fermer ':'Ouvrir ')+a.name,1.95,a.box));
  if(p.hunter){
    // Même invite sur toutes les armoires, occupées ou vides.
    w.hides.forEach((h,i)=>{
      if(h.veil==='wardrobe')offer({x:h.ix,z:h.iz},'open',i,'Ouvrir l’armoire',1.45)
    })
  }else{
    w.hides.forEach((h,i)=>{
      if(s.players.some(q=>q.hiding===i))return;
      offer({x:h.ix,z:h.iz},'hide',i,'Se cacher · '+h.name,1.52)
    });
    if(!s.gate&&Math.hypot(p.x-md(s).gate.x,p.z-md(s).gate.z)<2.2&&s.players.some(q=>q.jailed))offer(md(s).gate,'gate',0,p.key?'Libérer les prisonniers':'Grille · clé requise',2,w.gate)
  }
  for(const it of s.items){
    if(p.hunter?(it.dropped||!['battery','drum','ammo'].includes(it.type)):['drum','ammo'].includes(it.type))continue;
    if(it.type==='med'&&p.med)continue;
    offer(it,'pickup',it.id,'Ramasser '+labels[it.type],1.75)
  }
  return best
}
function putDown(s,w,p,type){
  if(type==='key'&&!p.key||type==='battery'&&!p.batteryStock||type==='med'&&!p.med)return false;
  if(!['battery','med','key'].includes(type))return false;
  let x=p.x,z=p.z;
  for(let i=0;i<12;i++){
    const t=p.yaw+i*Math.PI/6,at={x:p.x+.58*Math.sin(t),z:p.z+.58*Math.cos(t)};
    if(!floorBlocked(s,w,p,at.x,at.z,'stand')&&sight(s,w,p,at)){x=at.x;z=at.z;break}
  }
  if(floorBlocked(s,w,p,x,z,'stand')){
    const space=w.hides.find(h=>Math.hypot(p.x-h.x,p.z-h.z)<1.9);
    if(!space)return false;
    x=space.ix;z=space.iz
  }
  if(type==='key')p.key=false;else if(type==='battery')p.batteryStock--;else{p.med=0;p.heal=0}
  place(s,type,[x,z,w.ground(x,z)+.23],true);
  event(s,p,'drop',{x,z});return true
}
function dropAll(s,w,p){
  if(p.hiding>=0)exit(s,w,p);
  if(p.key&&!putDown(s,w,p,'key')){p.key=false;newKey(s,w)}
  while(p.batteryStock&&putDown(s,w,p,'battery')){}
  if(p.med)putDown(s,w,p,'med')
}
function exit(s,w,p){
  const h=w.hides[p.hiding];p.hiding=-1;p.x=h.ix;p.z=h.iz;p.mode='stand';p.pitch=0
}
function use(s,w,p,a){
  const it=interact(s,w,p);
  if(!it||it.type!==a.kind||it.id!==a.id)return;
  const i=it.id;
  if(it.type==='out'){exit(s,w,p);event(s,p,'rustle')}
  if(it.type==='door'){
    const d=w.doors[i];
    if(s.doors[i]&&(s.players.some(q=>overlaps(d.box,q.x,q.z,.34))||w.cartons?.some(c=>intersects(c,d.box))))return;
    s.doors[i]=!s.doors[i];event(s,p,'door',{x:d.x,z:d.z,loud:Math.random()<.25,closed:!s.doors[i]})
  }
  if(it.type==='open'){
    const q=s.players.find(v=>v.hiding===i);
    if(q)exit(s,w,q);
    event(s,p,'door',{closed:false,loud:Math.random()<.25})
  }
  if(it.type==='hide'){
    const h=w.hides[i];
    Object.assign(p,{x:h.x,z:h.z,yaw:h.yaw,pitch:0,hiding:i,speed:0,heal:0});
    event(s,p,'rustle')
  }
  if(it.type==='pickup'){
    const j=s.items.findIndex(obj=>obj.id===i);if(j<0)return;
    const obj=s.items.splice(j,1)[0];p.loot++;
    switch(obj.type){
      case 'med':p.med=1;break;
      case 'key':p.key=true;break;
      case 'battery':p.batteryStock++;break;
      case 'ammo':p.ammo+=6;break;
      case 'drum':p.drum++;break
    }
  }
  if(it.type==='gate'&&p.key){
    p.key=false;s.gate=2.1;let i=0;
    for(const q of s.players)if(q.jailed){
      q.jailed=false;q.hits=0;q.slow=0;spawn(q,md(s).release[i++]);
      q.yaw=md(s).cellYaw;p.rescues++
    }
    newKey(s,w);event(s,p,'rescue')
  }
}
function reward(p,winner,abandon=false){
  const win=!abandon&&winner===(p.hunter?'hunters':'survivors');
  const factor=abandon&&p.jailed?.75:1;
  const merit=p.rescues*15+p.captures*15+p.loot*2;
  return {xp:Math.floor((40+merit+(win?60:0))*factor),coins:Math.floor((20+Math.floor(merit/2)+(win?30:0))*factor)}
}
function finish(s,winner){
  if(s.phase!=='play')return;
  s.phase='results';s.winner=winner;
  for(const p of s.players)p.reward=reward(p,winner)
}
function victory(s){
  if(s.time>=s.duration)finish(s,'survivors');
  else if(!s.players.some(free))finish(s,'hunters')
}
function impact(s,w,p,target){
  target.hits++;target.slow=2.2;target.heal=0;p.tags++;
  event(s,target,'hit');
  if(target.hits<3)return;
  if(target.key){target.key=false;newKey(s,w)}
  const spots=md(s).cells.filter(([x,z])=>!s.players.some(q=>q.jailed&&Math.hypot(q.x-x,q.z-z)<.55));
  spawn(target,spots[0]||md(s).cells[0]);
  Object.assign(target,{jailed:true,yaw:md(s).cellYaw,med:0,batteryStock:0,slow:0,flash:0});
  p.captures++;event(s,target,'capture');victory(s)
}
function fire(s,w,p){
  if(!p.hunter||p.cool>0||p.reload>0||!p.rounds)return;
  p.rounds--;p.cool=.42;p.shots++;
  const o={x:p.x,z:p.z,y:w.ground(p.x,p.z)+height(p)},v=aim(p);
  let limit=trace(s,w,o,v,50),target=null;
  for(const q of s.players){
    if(!free(q))continue;
    const y=w.ground(q.x,q.z),h=q.hiding>=0?w.hides[q.hiding].eye+.09:height(q)+.29;
    const t=ray(o,v,{x1:q.x-.31,x2:q.x+.31,z1:q.z-.31,z2:q.z+.31,y1:y,y2:y+h},limit);
    if(t<limit){target=q;limit=t}
  }
  event(s,p,'shot',{from:o,to:{x:o.x+v.x*limit,y:o.y+v.y*limit,z:o.z+v.z*limit}});
  if(target)impact(s,w,p,target)
}
function action(s,w,id,a){
  const p=s.players.find(q=>q.id===id);
  if(!p||p.offline||s.phase!=='play'||!a||typeof a!=='object')return;
  // Pendant la phase de cachette, le chasseur regarde la vidéo : aucune
  // action acceptée (tir, interaction, phrase, lampe, micro).
  if(p.hunter&&s.hide>0)return;
  if(p.cam<0&&p.hiding<0&&['shot','use'].includes(a.type)&&Number.isFinite(a.yaw)&&Number.isFinite(a.pitch)){
    p.yaw=a.yaw;p.pitch=clamp(a.pitch,-1.37,1.35)
  }
  if(a.type==='mic'&&p.flash<.66&&number(a.level)>.12){
    p.flash=1;p.power=clamp(a.level,.15,1);return
  }
  if(a.type==='cam'&&p.jailed&&Number.isInteger(a.index)&&a.index>=-1&&a.index<=3){p.cam=a.index;return}
  if(p.cam>=0)return;
  if(a.type==='lamp'&&p.battery>0){p.lamp=!p.lamp;return}
  if(p.jailed)return;
  if(a.type==='use'){use(s,w,p,a);return}
  if(a.type==='heal'&&!p.hunter&&p.med&&p.hits){p.heal=p.heal?0:5;return}
  if(p.hiding>=0)return;
  if(a.type==='battery'&&p.batteryStock&&p.battery<100){
    p.batteryStock--;p.battery=100;p.lamp=true;event(s,p,'battery')
  }
  if(a.type==='drop'&&!p.hunter)putDown(s,w,p,a.item);
  if(a.type==='shot')fire(s,w,p);
  if(a.type==='reload'&&p.hunter&&!p.reload&&p.rounds<6&&(a.swap?p.drum:p.ammo)){
    p.reload=a.swap?1.05:.56;p.swap=!!a.swap;event(s,p,'reload')
  }
  if(a.type==='phrase'&&p.hunter&&!p.phrase&&Number.isInteger(a.index)&&a.index>=0&&a.index<5){
    p.phrase=2.8;event(s,p,'phrase',{index:a.index})
  }
}
function update(s,w,p,i,dt){
  p.power=p.flash?p.power:0;
  for(const field of ['cool','slow','phrase','flash'])p[field]=Math.max(0,p[field]-dt);
  p.speed=p.noise=0;
  if(p.offline)return;
  if(p.lamp){
    p.battery=Math.max(0,p.battery-dt*100/170);
    if(!p.battery){p.lamp=false;event(s,p,'empty')}
  }
  if(p.reload){
    p.reload=Math.max(0,p.reload-dt);
    if(!p.reload){
      if(p.swap){p.drum--;p.rounds=6}else{p.ammo--;p.rounds++}
    }
  }
  const lock=p.hiding>=0||p.cam>=0;
  if(i&&p.cam<0){
    p.ack=number(i.seq);
    const yaw=number(i.yaw),pitch=number(i.pitch);
    if(p.hiding>=0){
      const base=w.hides[p.hiding].yaw;
      p.yaw=base+clamp(Math.atan2(Math.sin(yaw-base),Math.cos(yaw-base)),-.8,.8);
      p.pitch=clamp(pitch,-.35,.35)
    }else{
      p.yaw=yaw;p.pitch=clamp(pitch,-1.37,1.35);
      if(['stand','crouch','crawl'].includes(i.mode)&&!floorBlocked(s,w,p,p.x,p.z,i.mode))p.mode=i.mode
    }
  }
  const x=lock||!i?0:clamp(number(i.x),-1,1),z=lock||!i?0:clamp(number(i.z),-1,1);
  const mag=Math.hypot(x,z),run=mag>.25&&i.run&&!p.tired&&p.mode==='stand';
  if(mag>.08){
    p.heal=0;
    const base=p.mode==='crawl'?.95:p.mode==='crouch'?1.45:run?4.6:2.65;
    const step=base*(p.hunter?.92:1)*(1-.45*p.slow/2.2)*dt/Math.max(1,mag);
    const a=p.x,b=p.z,sn=Math.sin(p.yaw),cs=Math.cos(p.yaw);
    move(s,w,p,(-z*sn-x*cs)*step,(-z*cs+x*sn)*step,dt);
    const travel=Math.hypot(p.x-a,p.z-b);
    p.speed=travel/dt;
    if(travel>.0001){
      const surface=w.surface(p.x,p.z,s.map);
      const volume=p.mode==='crawl'?1:p.mode==='crouch'?2:run?4:3;
      p.noise=Math.max(1,volume-(surface==='carpet'?1:0));
      p.step+=travel;
      if(p.step>=[0,.85,1.05,1.28,1.61][volume]){
        p.step=0;
        const creak=Math.random()<({old:.52,stairs:.38,parquet:.14}[surface]||0);
        event(s,p,'step',{volume,surface,creak})
      }
      if(run)w.clutter.forEach((c,j)=>{
        if(!s.broken[j]&&dist(p,c)<.61){
          s.broken[j]=j%3===0?2:1;
          event(s,p,'clatter',{broken:s.broken[j]===2,x:c.x,z:c.z})
        }
      })
    }
  }
  if(p.heal){
    p.heal=Math.max(0,p.heal-dt);
    if(!p.heal){p.med=0;p.hits=Math.max(0,p.hits-1);event(s,p,'healed')}
  }
  if(!p.hunter){
    p.stamina=clamp(p.stamina+(run?-dt/6.5:dt/(p.tired?10:5.5)),0,1);
    if(!p.stamina&&!p.tired){p.tired=true;event(s,p,'tired')}
    if(p.stamina>=1)p.tired=false
  }
}
function disconnect(s,w,id,voluntary){
  const k=s.players.findIndex(q=>q.id===id);if(k<0)return;
  const p=s.players[k];
  if(s.phase==='play'&&!voluntary&&!p.hunter&&p.offline<60){
    p.offline=p.offline||.001;p.cam=-1;p.speed=0;p.heal=0;return
  }
  if(s.phase==='play'){
    if(free(p))dropAll(s,w,p);
    p.reward=reward(p,'',true);s.history.push({...p,key:false,left:true})
  }
  if(k<s.rotation)s.rotation--;
  s.players.splice(k,1);
  s.rotation%=Math.max(1,s.players.length);
  if(s.phase!=='play')return;
  if(p.hunter){
    const live=s.players.filter(free);
    if(live.length<=1){finish(s,live.length?'survivors':'hunters');return}
    const order=s.players.slice(s.rotation).concat(s.players.slice(0,s.rotation));
    const replacement=order.find(q=>free(q)&&!q.offline);
    if(!replacement){finish(s,'survivors');return}
    dropAll(s,w,replacement);
    const slot=md(s).guards.findIndex(([x,z])=>!s.players.some(q=>q.hunter&&Math.hypot(q.x-x,q.z-z)<.7));
    arm(replacement,Math.max(0,slot),s);s.rotation=(s.players.indexOf(replacement)+1)%s.players.length;
    event(s,replacement,'replace')
  }
  if(!s.players.some(q=>q.key)&&!s.items.some(o=>o.type==='key'))newKey(s,w);
  victory(s)
}
function tick(s,w,commands,dt){
  if(s.phase!=='play'||dt<=0)return;
  // Phase de cachette : le chrono de la manche ne tourne pas encore.
  // Seul le surplus éventuel au-delà de la libération compte dans s.time.
  let hunt=dt;
  if(s.hide>0){
    hunt=Math.max(0,dt-s.hide);
    s.hide=Math.max(0,s.hide-dt);
    if(s.hide>0)hunt=0;
  }
  s.time=Math.min(s.duration,s.time+hunt);s.gate=Math.max(0,s.gate-dt);
  if(s.hide<=0&&s.time>=s.duration){finish(s,'survivors');return}
  coastCartons(s,w,Math.min(dt,.25));
  for(const p of [...s.players]){
    if(p.offline&&(p.offline+=dt)>=60){disconnect(s,w,p.id,false);if(s.phase!=='play')return;continue}
    // Le chasseur est figé devant sa vidéo pendant la cachette.
    const cmd=p.hunter&&s.hide>0?null:commands.get(p.id);
    // Aucun déplacement en rattrapant une suspension longue du navigateur.
    if(dt>.25)update(s,w,p,null,dt);
    else for(let t=0;t<dt-1e-8;t+=.04)update(s,w,p,cmd,Math.min(dt-t,.04))
  }
}
root.DarkMatch={resetCartons,syncCartons,pushAxis,coastCartons,intersects,mapId,lobby,join,start,action,tick,interact,disconnect,floorBlocked,ray,trace,aim,gain,dist,height,reward,maps,labels,free,cells,guards,hideTime,MAPDATA};
})(globalThis);
