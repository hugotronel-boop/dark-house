const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function html(file){return fs.readFileSync(path.join(__dirname,'..',file),'utf8')}

for(const embedded of [false,true])test('musique de menu · '+(embedded?'coquille':'jeu direct'),()=>{
  // Aucun son réel. Comme sur certains mobiles, ignorer le volume logiciel.
  const tracks=[];
  class Audio{
    constructor(){this.paused=true;this.currentTime=12;tracks.push(this)}
    set volume(_value){}
    play(){this.paused=false;return Promise.resolve()}
    pause(){this.paused=true}
  }
  const screens=new Set(['menu']),frame={};
  const document={hidden:false,addEventListener(){},getElementById(id){
    if(id==='frame')return frame;
    return {classList:{contains:()=>!screens.has(id)}}
  }};
  const location={origin:'https://example.test',search:''};
  const parent={Audio,document,location,URLSearchParams,addEventListener(){}};
  parent.window=parent;
  if(embedded)vm.runInNewContext(html('index.html').split('<script>')[1].split('</script>')[0],parent);
  const game={Audio,document,location,parent,DH_EMBED:embedded,G:{state:'menu'},
    transitioning:false,soundOn:true,addEventListener(){}};
  game.window={addEventListener(){}};frame.contentWindow=game.window;
  const source=html('jeu.html');
  vm.runInNewContext(source.slice(source.indexOf('var menuMusic='),source.indexOf('/* Continuité musicale')),game);
  const track=tracks[0];
  assert.equal(tracks.length,1);
  function check(playing){
    game.updateMenuMusic(true);
    assert.equal(track.paused,!playing);
    assert.equal(!track.paused&&!track.muted,playing)
  }
  game.musicReady=true;check(false);game.unlockMusic();check(true);
  screens.delete('menu');screens.add('cast');check(true);
  screens.delete('cast');screens.add('menu');check(true);
  game.transitioning=true;game.stopMenuMusic();assert(track.paused);game.unlockMusic();check(false);
  game.transitioning=false;screens.clear();
  for(const mode of ['solo','visite','multi']){
    game.G.visit=mode==='visite';game.G.state='playing';game.unlockMusic();check(false);
    game.G.state='paused';check(false);game.G.state='ended';check(false)
  }
  game.G.state='menu';screens.add('online');game.unlockMusic();check(false);
  screens.add('menu');check(false);
  screens.delete('online');check(true);assert.equal(track.currentTime,12);
  document.hidden=true;check(false);document.hidden=false;check(true);
  game.soundOn=false;check(false);game.soundOn=true;check(true)
});
