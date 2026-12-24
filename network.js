/* Salons entre amis, via WebRTC. Chaque pair parle aux autres directement.
   L'hôte arbitre les commandes. Les votes de rôle, stocks et dégâts ne sont
   jamais acceptés comme valeurs déclarées par le joueur. */
(function(root){
'use strict';
const M=root.DarkMatch, prefix='darkhouse-v4-';
function code(){
  const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>chars[n%32]).join('')
}
function valid(id){return typeof id==='string'&&/^darkhouse-v4-[A-HJ-NP-Z2-9]{8}$/.test(id)}
function send(c,data){
  if(!c||!c.open)return false;
  try{c.send(data);return true}catch(e){return false}
}
// Deux onglets d'un même navigateur peuvent se retrouver sans candidat ICE.
// Chaque boîte reçoit uniquement les paquets destinés à son identifiant.
class TabLink{
  constructor(room,peer,token){
    this.peer=peer;this.token=token;this.room=room;this.listeners={};
    this.channel=new BroadcastChannel('dh.in.'+peer);
    this.open=false;this.closed=false
  }
  on(event,fn){this.listeners[event]=fn}
  post(kind,payload){
    if(!this.closed)this.channel.postMessage({from:this.room.id,token:this.token,kind,payload})
  }
  start(){if(!this.closed&&!this.open){this.open=true;this.listeners.open()}}
  send(data){this.post('packet',data)}
  close(remote=false){
    if(this.closed)return;
    if(!remote)this.post('close');
    this.closed=true;this.open=false;this.channel.close();
    if(this.room.tabs.get(this.peer)===this)this.room.tabs.delete(this.peer);
    this.listeners.close?.()
  }
}
class Room{
  constructor(Peer,profile,host,ui,resume){
    this.ui=ui;this.profile=profile;this.id=resume||prefix+code();
    this.leader=host?prefix+host:this.id;
    this.peers=new Map();this.waiting=new Map();this.seen=new Map();this.commands=new Map();
    this.s=M.lobby();this.s.map=profile.map?1:0;this.term=0;this.closed=false;this.connected=false;
    this.born=this.last=performance.now();this.lastPing=this.lastFrame=this.sent=0;
    this.pc=new Peer(this.id,{secure:true,debug:0});
    this.tabs=new Map();
    if(typeof window!=='undefined'&&typeof BroadcastChannel==='function')try{
      this.inbox=new BroadcastChannel('dh.in.'+this.id);
      this.inbox.onmessage=({data})=>this.tabMessage(data)
    }catch(e){this.inbox=null}
    this.pc.on('open',()=>{
      if(this.closed)return;
      if(this.lead&&!this.connected){
        this.connected=true;M.join(this.s,this.id,profile.name,profile.dye);this.publish()
      }else if(!this.lead)this.dial(this.leader)
    });
    this.pc.on('connection',c=>this.bind(c));
    this.pc.on('call',call=>{
      if(!this.member(call.peer)||!this.peers.has(call.peer)||this.s.phase!=='play')return call.close();
      this.ui.voice(call);call.answer()
    });
    this.pc.on('error',e=>{
      if(this.closed)return;
      if(e.type==='unavailable-id'||e.type==='invalid-id')this.fail('Identifiant déjà utilisé. Ferme l’ancien onglet et réessaie.');
      else if(!this.connected){
        this.lastProblem=e.type;
        ui.info(e.type==='peer-unavailable'?'Salon introuvable. Vérification du code…':'Nouvelle tentative de connexion…')
      }
    });
    this.timer=setInterval(()=>this.loop(),33)
  }
  get lead(){return this.id===this.leader}
  get code(){return this.leader.slice(prefix.length)}
  member(id){return this.s.players.find(p=>p.id===id)}
  get me(){return this.member(this.id)}
  tabMessage(m){
    if(this.closed||!m||!valid(m.from)||m.from===this.id||!valid(m.token))return;
    const id=m.from;
    let c=this.tabs.get(id);
    if(m.kind==='probe'){
      if(this.peers.has(id)||(!this.lead&&!this.member(id)))return;
      if(c)c.close();
      c=new TabLink(this,id,m.token);this.tabs.set(id,c);this.bind(c);
      c.post('ready');c.start();return
    }
    if(!c||c.token!==m.token)return;
    if(m.kind==='ready')c.start();
    if(m.kind==='packet'&&c.open)c.listeners.data(m.payload);
    if(m.kind==='close')c.close(true)
  }
  localFallback(id){
    if(!this.inbox||this.closed||this.peers.has(id)||this.tabs.has(id))return;
    const c=new TabLink(this,id,prefix+code());
    this.tabs.set(id,c);this.bind(c);c.post('probe');
    setTimeout(()=>{if(!c.open)c.close()},3000)
  }
  dial(id){
    if(this.closed||id===this.id||!valid(id)||this.peers.has(id)||this.waiting.has(id)||!this.pc.open)return;
    this.waiting.set(id,performance.now());
    if(this.inbox)setTimeout(()=>this.localFallback(id),3200);
    try{
      const c=this.pc.connect(id,{reliable:true,serialization:'json'});
      if(c)this.bind(c)
    }catch(e){this.lastProblem='webrtc'}
  }
  bind(c){
    const id=c.peer;
    if(!valid(id)||this.closed)return c.close();
    const ready=()=>{
      if(this.peers.get(id)===c)return;
      if(this.closed||this.peers.has(id))return c.close();
      if(id!==this.leader&&!this.member(id)&&(!this.lead||this.s.phase!=='lobby'||this.s.players.length>=8)){
        send(c,{t:'deny'});setTimeout(()=>c.close(),300);return
      }
      this.waiting.delete(id);this.peers.set(id,c);this.seen.set(id,performance.now());
      send(c,{t:'hi',name:this.profile.name,dye:this.profile.dye});
      if(this.member(id))this.ui.link(id)
    };
    c.on('open',ready);
    c.on('data',m=>{
      if(!this.closed&&c===this.peers.get(id)&&m&&typeof m==='object')this.receive(id,m)
    });
    const close=()=>{if(this.peers.get(id)===c){this.peers.delete(id);this.commands.delete(id);this.ui.unlink(id)}};
    c.on('close',close);c.on('error',close);
    if(c.open)ready()
  }
  receive(id,m){
    const now=performance.now(),p=this.member(id),s=this.s;
    if(m.t==='deny'&&id===this.leader)return this.fail('Salon complet, manche déjà lancée ou reconnexion expirée.');
    if(m.t==='hi'&&this.lead){
      if(p?.offline>=60)return send(this.peers.get(id),{t:'deny'});
      if(!p&&!M.join(s,id,m.name,m.dye))return send(this.peers.get(id),{t:'deny'});
      this.member(id).offline=0;this.seen.set(id,now);this.publish();this.ui.link(id);return
    }
    if(m.t==='frame'){
      const handover=p&&m.term>this.term&&(!this.live(this.leader)||m.previous===this.leader);
      if(id!==this.leader&&!handover)return;
      if(!m.s||!Array.isArray(m.s.players)||m.s.players.length>8||m.term<this.term)return;
      this.s=m.s;this.term=m.term;this.leader=id;this.seen.set(id,now);
      if(!this.me)return this.fail('Tu as quitté la manche.');
      if(this.retryAt){this.ui.info('Connexion rétablie');this.retryAt=0}
      this.connected=true;this.lastFrame=now;this.ui.state(this.s);
      return
    }
    if(!p)return;
    if(this.lead&&p.offline&&m.t==='ping')p.offline=0;
    this.seen.set(id,now);
    if(m.t==='bye'){
      this.seen.set(id,-Infinity);
      if(this.lead){M.disconnect(s,this.ui.world(),id,true);this.publish()}
      else if(id===this.leader)this.elect(true);
      return
    }
    if(m.round!==s.round||s.phase!=='play'||p.offline)return;
    if(m.t==='chat'&&this.me&&!this.me.hunter&&!p.hunter&&typeof m.text==='string'){
      this.ui.message(p,m.text.slice(0,200));return
    }
    if(!this.lead)return;
    if(m.t==='input'&&m.i&&typeof m.i==='object'){
      this.commands.set(id,{...m.i,stamp:now});
      // Les navigateurs ralentissent les minuteries des onglets en arrière-plan.
      if(now-this.last>=33)this.loop()
    }
    if(m.t==='action')M.action(s,this.ui.world(),id,m.a)
  }
  live(id){return id===this.id||performance.now()-(this.seen.get(id)??-Infinity)<3900}
  elect(voluntary){
    const old=this.leader;
    if(!voluntary&&(globalThis.navigator?.onLine===false||this.pc.disconnected))return;
    if(!voluntary&&this.s.players.length>2&&!this.s.players.some(q=>q.id!==old&&q.id!==this.id&&this.live(q.id)))return;
    const next=this.s.players.find(p=>p.id!==old&&!p.offline&&this.live(p.id));
    if(!next||next.id!==this.id||!this.connected)return;
    this.previous=old;this.term++;this.leader=this.id;
    this.retryAt=0;
    M.disconnect(this.s,this.ui.world(),old,voluntary);
    if(!voluntary&&this.s.phase==='play')M.tick(this.s,this.ui.world(),new Map(),Math.max(0,(performance.now()-this.lastFrame)/1000));
    this.s.players.forEach(p=>{if(p.id!==this.id&&!p.offline&&!this.seen.has(p.id))this.seen.set(p.id,performance.now())});
    this.publish()
  }
  publish(){
    if(!this.lead||this.closed)return;
    this.sent=performance.now();this.ui.state(this.s);
    if(this.closed)return;
    const s={...this.s,events:this.s.events.slice(-24)};
    const payload={t:'frame',s,term:this.term,previous:this.previous};
    this.peers.forEach((c,id)=>{
      if(this.member(id)&&(c.dataChannel?.bufferedAmount||0)<64000){
        // Le prochain hôte garde une copie de secours pour la migration.
        const backup=s.players.find(q=>q.id!==this.id&&!q.offline);
        if(id===backup?.id||s.phase!=='play')send(c,payload);
        else send(c,{...payload,s:{...s,players:s.players.map(q=>q.id===id?q:{...q,key:false})}})
      }
    })
  }
  setMap(map){
    if(!this.lead||this.s.phase!=='lobby')return;
    this.s.map=map?1:0;this.publish()
  }
  start(count,duration,map){
    if(!this.lead||this.s.phase!=='lobby'||this.s.players.length<2||count>=this.s.players.length)return false;
    map=typeof map==='number'?map:(this.s.map?1:0);this.s.map=map;
    this.ui.prepare(map);this.commands.clear();
    if(!M.start(this.s,this.ui.world(),count,duration,map))return false;
    this.last=performance.now();this.publish();return true
  }
  again(){
    if(!this.lead||this.s.phase!=='results')return;
    this.s.players=this.s.players.filter(p=>!p.offline);
    this.s.phase='lobby';this.s.events=[];this.publish()
  }
  act(a){
    if(this.closed||this.retryAt||!this.me||this.me.offline||this.s.phase!=='play')return;
    if(this.lead)M.action(this.s,this.ui.world(),this.id,a);
    else send(this.peers.get(this.leader),{t:'action',round:this.s.round,a})
  }
  chat(text){
    if(!this.me||this.me.hunter||this.s.phase!=='play')return;
    this.ui.message(this.me,text);
    for(const p of this.s.players)if(!p.hunter&&p.id!==this.id&&!p.offline)
      if(!send(this.peers.get(p.id),{t:'chat',text,round:this.s.round}))this.ui.info('Message non reçu par '+p.name)
  }
  loop(){
    if(this.closed)return;
    const now=performance.now(),dt=(now-this.last)/1000;this.last=now;
    if(now-this.lastPing>850){
      this.lastPing=now;
      if(this.pc.disconnected&&!this.pc.destroyed)try{this.pc.reconnect()}catch(e){}
      for(const [id,t] of this.waiting)if(now-t>4200)this.waiting.delete(id);
      if(!this.lead)this.dial(this.leader);
      if(this.lead&&this.s.phase==='play'&&this.s.players.length>1&&
        !this.s.players.some(q=>q.id!==this.id&&this.live(q.id))&&globalThis.navigator?.onLine===false){
        if(!this.retryAt){this.retryAt=now;this.ui.info('Connexion perdue · reconnexion en cours…')}
        if(now-this.retryAt>=60000)return this.fail('Reconnexion expirée après 60 secondes.')
      }
      if(this.lead&&this.retryAt){
        if(this.s.players.some(q=>q.id!==this.id&&this.live(q.id)))this.retryAt=0;
        else{
          for(const q of this.s.players)this.dial(q.id);
          if(now-this.retryAt>=60000)return this.fail('Reconnexion expirée après 60 secondes.');
          return
        }
      }
      for(const p of this.s.players){
        if(p.id===this.id)continue;
        if(!this.live(p.id)&&this.peers.has(p.id)){
          const c=this.peers.get(p.id);c.close();this.peers.delete(p.id);this.ui.unlink(p.id)
        }
        if((!this.lead&&this.id<p.id)||p.id===this.leader)this.dial(p.id);
        send(this.peers.get(p.id),{t:'ping'})
      }
      if(!this.connected&&!this.lead&&this.peers.has(this.leader))
        send(this.peers.get(this.leader),{t:'hi',name:this.profile.name,dye:this.profile.dye});
      if(!this.connected&&now-this.born>20000){
        if(this.lastProblem==='peer-unavailable')return this.fail('Salon introuvable. Vérifie le code et que l’hôte est en ligne.');
        if(!this.pc.open)return this.fail('Le service de mise en relation est injoignable.');
        return this.fail('Liaison directe indisponible. Essaie sur le même Wi-Fi que l’hôte.')
      }
      if(this.connected&&!this.lead&&!this.live(this.leader)){
        if(!this.retryAt){this.retryAt=now;this.ui.info('Connexion perdue · reconnexion en cours…')}
        this.elect(false);
        if(!this.lead&&now-this.lastFrame>=60000)return this.fail('Reconnexion expirée après 60 secondes.')
      }
      if(this.lead)for(const p of this.s.players.slice()){
        if(!p.offline&&!this.live(p.id)){M.disconnect(this.s,this.ui.world(),p.id,false);if(p.offline)p.offline=Math.min(59,(now-(this.seen.get(p.id)??now))/1000);this.commands.delete(p.id)}
      }
    }
    if(!this.connected||!this.me||this.retryAt)return;
    if(this.s.phase==='play'){
      const i=this.ui.input();
      if(this.lead){
        this.commands.set(this.id,{...i,stamp:now});
        for(const [id,v] of this.commands)if(now-v.stamp>260)this.commands.delete(id);
        M.tick(this.s,this.ui.world(),this.commands,dt)
      }else if(!this.me.offline){
        const c=this.peers.get(this.leader);
        if(c&&(c.dataChannel?.bufferedAmount||0)<8192)send(c,{t:'input',round:this.s.round,i})
      }
    }
    if(this.lead&&now-this.sent>(this.s.phase==='play'?62:520))this.publish()
  }
  fail(msg){this.stop(false);this.ui.error(msg)}
  stop(announce=true){
    if(this.closed)return;
    this.closed=true;clearInterval(this.timer);
    if(announce)this.peers.forEach(c=>send(c,{t:'bye'}));
    this.tabs.forEach(c=>c.close());this.inbox?.close();
    setTimeout(()=>this.pc.destroy(),announce?240:0)
  }
}
root.DarkRoom=Room
})(globalThis);
