/* Les Ormes. Coordonnées en mètres dans le plan de navigation commun.
   Les quatre plateaux se touchent uniquement aux trois volées d'escalier. */
(function(root){
'use strict';
const H=3.4, R=Math.PI/2, B=Math.PI;
const stairs=[
  {x:0,z:-1.6,dx:1,dz:0,width:2,lo:-1,name:'Escalier du sous-sol'},
  {x:16.7,z:0,dx:0,dz:1,width:2.6,lo:0,name:'Grand escalier'},
  {x:0,z:11.4,dx:-1,dz:0,width:2,lo:1,name:'Escalier du grenier'}
];
function flight(x,z){
  return stairs.find(s=>Math.abs(x-s.x)<=(s.dx?H:s.width/2)&&Math.abs(z-s.z)<=(s.dz?H:s.width/2))
}
function ground(x,z){
  const s=flight(x,z);
  if(s)return H*(s.lo+.5)+((x-s.x)*s.dx+(z-s.z)*s.dz)/2;
  return x<0?(z<0?-H:H*2):(z<0?0:H)
}
// Seuils et matériaux du sol suivent le découpage des pièces.
const rooms=[
  [-1,-18,-13,-13,-8,'Cellule','concrete'],[-1,-13,-13,-7,-8,'Salle de garde','concrete'],
  [-1,-7,-13,0,-8,'Buanderie','tile'],[-1,-18,-8,-11,0,'Chaufferie','concrete'],
  [-1,-11,-4,-6.5,0,'Cave à vin','concrete'],[-1,-11,-8,-6.5,-4,'Sous-sol','concrete'],
  [-1,-6.5,-8,0,0,'Sous-sol','concrete'],
  [0,0,-13,6.3,-7.65,'Cuisine','tile'],[0,6.3,-13,12,-7.65,'Salle à manger','parquet'],
  [0,12,-13,18,-7.65,'Bureau','parquet'],[0,0,-7.65,12,-2.6,'Salon','parquet'],
  [0,0,-2.6,10,0,'Entrée','parquet'],[0,10,-2.6,12.5,0,'WC','tile'],
  [0,12,-7.65,18,-2.6,'Galerie','parquet'],[0,12.5,-2.6,18,0,'Galerie','parquet'],
  [1,0,0,6.5,3.8,'Chambre parentale','carpet'],[1,0,3.8,2.6,6.5,'Dressing','carpet'],
  [1,2.6,3.8,6.5,6.5,'Chambre parentale','carpet'],
  [1,6.5,0,11.8,6.5,'Chambre d’enfant','carpet'],[1,11.8,0,15.4,6.5,'Salle de bain','tile'],
  [1,15.4,0,18,6.5,'Palier','parquet'],[1,6.5,6.5,18,8.95,'Palier','parquet'],
  [1,0,6.5,6.5,8.95,'Palier','parquet'],[1,0,8.95,4.8,13,'Palier','parquet'],
  [1,4.8,8.95,10.6,13,'Chambre d’amis','carpet'],[1,10.6,8.95,18,13,'Bibliothèque','parquet'],
  [2,-18,0,-11,6,'Atelier du grenier','old'],[2,-18,6,-11,13,'Grenier','old'],
  [2,-11,0,-5,13,'Grenier','old'],[2,-5,0,0,5,'Archives','old'],[2,-5,5,0,13,'Grenier','old']
];
function room(x,z){return rooms.find(r=>x>=r[1]&&z>=r[2]&&x<r[3]&&z<r[4])}
const name=(x,z)=>flight(x,z)?.name||room(x,z)?.[5]||'Les Ormes';
const surface=(x,z)=>flight(x,z)?'stairs':room(x,z)?.[6]||'parquet';
const windows=[
  [2.4,-12.72,0,0],[9,-12.72,0,0],[15.2,-12.72,0,0],[17.72,-5.7,-R,0],
  [5,.28,0,H],[9.3,.28,0,H],[17.72,7.15,-R,H],
  [8.8,12.72,B,H],[14.5,12.72,B,H],[-17.72,3,R,2*H],[-17.72,9.3,R,2*H]
];
function structure({floor,ceiling,partition,dbox,box,mat,m,tex,lamp}){
  const oak=mat(0x513328,.86),nut=mat(0x352521,.86),honey=mat(0xaf7750,.7),
    brass=mat(0xbd965b,.44,.55),velvet=mat(0x712632,.96),linen=mat(0xd1bb93,.96),
    plaster=mat(0x98846a,.94),slate=mat(0x33474a,.87),iron=mat(0x36393b,.58,.52);
  // Découper les trémies dans les dalles, y compris au niveau supérieur.
  function cut(x,z,X,Z,draw){
    if(x>=X-.001||z>=Z-.001)return;
    for(const s of stairs){
      const a=s.x-(s.dx?H:s.width/2),b=s.z-(s.dz?H:s.width/2),A=2*s.x-a,D=2*s.z-b;
      if(x>=A-.001||z>=D-.001||X<=a+.001||Z<=b+.001)continue;
      cut(x,z,a,Z,draw);cut(A,z,X,Z,draw);
      cut(Math.max(a,x),z,Math.min(A,X),b,draw);cut(Math.max(a,x),D,Math.min(A,X),Z,draw);
      return
    }
    draw(x,z,X,Z)
  }
  for(const [n,x,z,X,Z,,type] of rooms)cut(x,z,X,Z,(a,b,c,d)=>floor(a,b,c,d,tex[type],n*H));
  for(const [x,z,n] of [[-18,-13,-1],[0,-13,0],[0,0,1]])cut(x,z,x+18,z+13,(a,b,c,d)=>ceiling(a,b,c,d,n*H));
  for(const s of stairs){
    const len=Math.hypot(H*2,H),tilt=Math.atan(.5),w=s.width;
    function tread(u,v,y,l,d,h,color,slope=false){
      dbox(s.x+s.dx*u-s.dz*v,(s.lo+.5)*H+u*.5+y,s.z+s.dz*u+s.dx*v,
        s.dx?l:d,h,s.dx?d:l,color,0,slope?-s.dz*tilt:0,slope?s.dx*tilt:0)
    }
    tread(0,0,3.38,len+.11,w,.16,m.ceiling,true);
    const step=2*H/18;
    for(let i=0;i<18;i++){
      const u=-H+(i+.5)*step;
      tread(u,0,-.116,step+.01,w,.232,oak);
      tread(u-.165,0,.066,.055,w,.045,honey);
      if(s.lo===0){
        tread(u,0,.014,step,0.99,.027,velvet);
        for(const v of [-.44,.44])tread(u,v,.03,step,.032,.009,brass);
        tread(u-.18,0,-.003,.026,.99,.19,velvet)
      }
    }
    for(const side of [-1,1]){
      const v=side*(w/2-.275);
      tread(0,v,1.02,len,.09,.09,oak,true);
      tread(0,v,.966,len,.07,.025,brass,true);
      for(let i=-3;i<=3;i++){
        tread(i,side*(w/2-.21),.9,.05,.18,.07,iron);
        if(Math.abs(i)===3){
          tread(i,v,.55,.13,.13,1.1,nut);
          tread(i,v,1.12,.16,.16,.075,brass)
        }
      }
    }
  }
  function wall(axis,fixed,a,b,n,color,gaps=[],height=H){partition(axis,fixed,a,b,color,gaps,n*H,height)}
  const h=(...p)=>wall('h',...p),v=(...p)=>wall('v',...p);
  const c=m.wallConcrete,t=m.wall2,g=m.wallGreen,p=m.wallPlum;
  // Deux faces par séparation verticale. Les murs montent jusqu'au plafond du niveau haut.
  h(-13,-18,0,-1,c);h(-13,0,18,0,g);
  v(-18,-13,0,-1,c);v(-18,0,13,2,oak,[],4.85);
  v(18,-13,-3.4,0,t);v(18,-3.4,3.4,0,t,[],2*H);v(18,3.4,13,1,t);
  h(13,0,18,1,t);h(13,-18,0,2,oak);
  v(0,-13,-2.6,-1,g,[],2*H);v(0,-.6,0,-1,c,[],2*H);
  h(0,0,15.4,0,t,[],2*H);
  v(0,0,10.4,1,p,[],H+4.85);v(0,12.4,13,1,oak,[],2*H);
  h(0,-18,0,-1,c);h(0,-18,0,2,oak);
  h(-2.6,-3.4,3.4,-1,c,[],2*H);h(-.6,-3.4,3.4,-1,c,[],2*H);
  v(15.4,-3.4,3.4,0,t,[],2*H);
  h(10.4,-3.4,3.4,1,oak,[],2*H);h(12.4,-3.4,3.4,1,oak,[],2*H);
  // Deux chemins depuis la grille, par la salle de garde ou la buanderie.
  h(-8,-18,0,-1,c,[[-9.75,'de la salle de garde'],[-3.75,'de la buanderie']]);
  v(-7,-13,-8,-1,c,[[-10.25,'de service']]);
  v(-11,-8,0,-1,c,[[-5.75,'de la chaufferie'],[-2,'de la cave']]);
  h(-4,-11,-6.5,-1,c,[[-8.75,'de la cave à vin']]);v(-6.5,-4,0,-1,c);
  // Le passage entre l'entrée et le salon cadre la cheminée et le piano.
  h(-7.65,0,18,0,t,[[3.75,'de la cuisine'],[9,null,3.5],[14.75,'du bureau']]);
  v(6.3,-13,-7.65,0,g,[[-9.75,null,2]]);v(12,-13,-7.65,0,g,[[-10.25,'du bureau']]);
  h(-2.6,3.4,12.5,0,t,[[6.25,null,2.8]]);
  v(10,-2.6,0,0,m.bathTile,[[-1.25,'des WC']]);v(12.5,-2.6,0,0,m.bathTile);
  v(12,-7.65,-2.6,0,t,[[-5,null,2.4]]);
  // Suite traversante et couloir en L, ouvrant sur le coin lecture.
  h(3.8,0,2.6,1,p);v(2.6,3.8,6.5,1,p,[[5.17,null,1.55]]);
  h(6.5,0,6.5,1,p,[[1.25,'du dressing'],[4.25,'de la chambre parentale']]);
  v(6.5,0,6.5,1,p);h(6.5,6.5,15.4,1,t,[[9.25,'de la chambre d’enfant'],[13.75,'de la salle de bain']]);
  v(11.8,0,6.5,1,m.bathTile);v(15.4,3.4,6.5,1,m.bathTile);
  v(4.8,8.95,13,1,g);v(10.6,8.95,13,1,g);
  h(8.95,4.8,10.6,1,g,[[8.75,'de la chambre d’amis']]);
  // Grenier en enfilade, atelier ouvert sur la partie centrale.
  h(6,-18,-11,2,oak,[[-15.25,null,2.3]],4.65);
  v(-11,0,6,2,oak,[[3.25,'de l’atelier']],4.65);
  h(5,-5,0,2,oak,[[-2.25,'des archives']],4.65);v(-5,0,5,2,oak,[],4.65);
  const angle=Math.atan(2.05/6.5),run=Math.hypot(6.5,2.05);
  for(const side of [-1,1]){
    const z=6.5+3.25*side;
    dbox(-9,H*2+3.575,z,18,.16,run+.1,m.ceiling,0,side*angle);
    for(const x of [-17.6,-14,-10.65,-7.5,-4.45,-.4]){
      dbox(x,H*2+3.41,z,.19,.23,run+.06,nut,0,side*angle);
      dbox(x,H*2+2.72,6.5+side*5.2,.19,.2,2.1,honey,0,-side*.75)
    }
  }
  for(const x of [-14,-10.65,-7.5,-4.45]){
    dbox(x,H*2+3.06,6.5,.22,.24,9,nut);
    dbox(x,H*2+3.76,6.5,.19,1.45,.19,oak);
    for(const side of [-1,1])dbox(x,H*2+3.53,6.5+side*.85,.15,.15,1.92,oak,0,side*.5)
  }
  dbox(-9,H*2+4.4,6.5,18,.24,.25,nut);
  // Encadrements en chêne avec impostes à petits bois.
  for(const [x,z,rot,w] of [[6.25,-2.6,0,2.8],[9,-7.65,0,3.5],[12,-5,R,2.4],[6.3,-9.75,R,2]]){
    const beam=(u,y,a,b,d,col)=>dbox(x+Math.cos(rot)*u,y,z-Math.sin(rot)*u,a,b,d,col,rot);
    for(const side of [-1,1]){
      const u=side*w/2;
      beam(u,1.27,.15,2.54,.48,oak);beam(u,.15,.235,.3,.56,nut);
      beam(u,2.38,.26,.12,.55,honey);beam(u,2.49,.33,.09,.59,brass)
    }
    beam(0,2.51,w,.08,.45,oak);
    for(let i=-3;i<=3;i++)beam(i*w/8,2.61,.045,.19,.39,brass);
    beam(0,2.79,w+.54,.11,.58,honey)
  }
  // Soubassement à panneaux et filets de laiton sur les murs du vestibule et du palier.
  function panels(x,z,length,rot,by){
    const n=Math.round(length/.86);
    const rail=(u,y,w,h,d,m)=>dbox(x+Math.cos(rot)*u,by+y,z-Math.sin(rot)*u,w,h,d,m,rot);
    rail(0,.57,length,.91,.05,slate);rail(0,1.08,length,.065,.11,oak);
    rail(0,1.045,length,.023,.12,brass);rail(0,.16,length,.15,.09,nut);
    for(let i=0;i<=n;i++)rail((i/n-.5)*length,.615,.061,.79,.087,oak)
  }
  panels(6.7,-.215,6.3,B,0);panels(13.9,-.215,2.53,B,0);
  panels(6.85,-7.43,.68,0,0);panels(14.55,12.78,6.94,B,H);
  panels(17.78,8.12,8.8,-R,H);panels(.22,2.45,4.33,R,H);
  // Porte d'entrée condamnée et vitraux bleu nuit.
  const blue=mat(0x203446,.5);
  dbox(6.25,1.31,-.29,1.87,2.62,.14,nut);
  for(const side of [-1,1]){
    const x=6.25+.43*side;
    dbox(x,.62,-.375,.71,.96,.08,oak);dbox(x,1.84,-.38,.71,1.18,.08,blue);
    dbox(x,1.85,-.44,.045,1.18,.03,honey);
    for(const y of [1.65,2.02])dbox(x,y,-.44,.72,.045,.03,honey);
    dbox(6.25+.95*side,1.31,-.36,.13,2.62,.22,honey);
    dbox(6.25+.12*side,1.08,-.46,.08,.24,.09,brass)
  }
  dbox(6.25,2.66,-.34,2.23,.17,.26,honey);
  // Foyer en pierre et boiseries. La cheminée reste éteinte.
  box(.61,1.68,-5.08,.82,3.36,2.36,plaster,{collide:true,structural:true});
  dbox(1.04,.64,-5.08,.08,1.22,1.48,m.black);
  for(const dz of [-.93,.93]){
    dbox(1.06,.68,-5.08+dz,.3,1.36,.3,linen);
    dbox(1.11,1.32,-5.08+dz,.42,.18,.42,honey)
  }
  dbox(1.1,1.47,-5.08,.54,.16,2.61,oak);dbox(1.09,.075,-5.08,.52,.15,2.49,nut);
  for(let i=-1;i<=1;i++)dbox(1.17,.23+Math.abs(i)*.08,-5.08+i*.18,.15,.17,.76,oak,0,i*.22);
  for(let i=-3;i<=3;i++)dbox(1.33,.28,-5.08+i*.21,.04,.32,.035,iron);
  dbox(1.33,.45,-5.08,.05,.05,1.36,iron);
  // Un piano droit et son clavier ivoire dans le salon.
  box(9.61,.74,-3.16,2.34,1.48,.65,nut,{collide:true,structural:true});
  for(const y of [.12,.87,1.38,1.5])dbox(9.61,y,-3.18,2.43,.068,.72,oak);
  dbox(9.61,1.15,-3.5,2,.34,.06,oak);dbox(9.61,.81,-3.6,2.35,.105,.36,nut);
  for(let i=0;i<36;i++){
    const x=8.595+i*.058;
    dbox(x,.888,-3.62,.054,.04,.27,linen);
    if(i<35&&![2,6].includes(i%7))dbox(x+.029,.93,-3.56,.032,.052,.15,m.black)
  }
  for(const x of [8.52,10.7])dbox(x,.39,-3.62,.11,.78,.11,nut);
  for(const x of [9.47,9.61,9.75])dbox(x,.11,-3.58,.058,.043,.28,brass);
  // Chaudière en fonte et conduites au plafond.
  box(-16.65,-H+1.12,-4.15,1.9,2.24,2.36,iron,{collide:true,structural:true});
  dbox(-15.68,-H+1.13,-4.15,.09,1.79,1.73,nut);
  for(let k=0;k<8;k++)dbox(-15.59,-H+.59+k*.116,-4.15,.1,.047,1.31,m.black);
  for(const x of [-16.95,-16.3]){
    dbox(x,-H+2.6,-4.15,.19,.98,.19,honey);
    dbox(x,-.34,-5.99,.19,.19,3.88,honey);
    for(const z of [-5,-6.6,-7.5])dbox(x,-.34,z,.26,.26,.1,iron)
  }
  for(const [x,z,y] of [[-15.35,-10.5,-H],[-9.75,-10.5,-H],[-3.75,-10.6,-H],[-13.55,-4,-H],[-5.5,-5.8,-H],
    [3,-10.25,0],[9,-10.5,0],[15.2,-10,0],[6.25,-1.43,0],[14,-5,0],
    [3.4,3,H],[9.15,3.6,H],[13.62,3.75,H],[7.8,10.9,H],[14.42,10.85,H],[8.6,7.7,H]])lamp(x,z,y);
  // Lustre éteint à six branches au-dessus de la table basse.
  dbox(2.94,3.03,-5.08,.06,.74,.06,brass);
  for(let i=0;i<6;i++){
    const a=i*B/3,x=Math.cos(a)*.59,z=-Math.sin(a)*.59;
    dbox(2.94+x/2,2.68,-5.08+z/2,.64,.055,.05,brass,a);
    dbox(2.94+x,2.74,-5.08+z,.13,.15,.13,nut);
    dbox(2.94+x,2.9,-5.08+z,.085,.23,.085,linen)
  }
}


// Coordonnées des objets sur les plateaux, marches exclues. Les hauteurs
// correspondent au dessus des meubles sur lesquels reposent les objets.
const atHeight=([x,z,y=.2])=>[x,z,ground(x,z)+y];
const keys=[[2.45,-9.86,1.26],[9.78,-10.25,1.02],[16.97,-9.82,1],[2.67,-4.65,.71],
  [5.82,5.19,1.07],[7.34,4.35,.99],[12.52,4.83,1.43],[12.42,11.38,.83],
  [-15.15,1,1],[-6.9,8.35,1.01],[-3.25,-12.1,1.27],[-14,-.94,1]].map(atHeight);
const batteries=[[3.69,-12.17,1.29],[11.38,-11.89,1.09],[13.17,-12.18,1.09],
  [8.36,-.63,1.09],[4.67,.62,.85],[11.23,1.65,1.44],[9.93,11.6,1.09],
  [16.96,6.93,.2],[-15.17,11.97,1.03],[-1.13,1.01,1.03],[-7.45,-1.32,.22],[-5.48,-.88,1.03]].map(atHeight);
const supplies=[[5.25,-8.55],[7.06,-10.65],[16.77,-6.84],[11.1,-5.7],[13.23,-1.9],
  [3.48,4.52],[9.59,2.78],[16.08,9.23],[7.13,9.78],[-9.6,8.6],[-16.16,4.39],[-4.5,-6.85],[-14.5,-2.3]].map(atHeight);
const patrol=[[4.75,-10.25],[9,-8.25],[15.25,-9.5],[6.25,-5.25],[14.25,-4.75],[6.25,-1.5],
  [4.25,5.5],[9.25,4.5],[8.75,10.75],[13.75,3.75],[9.25,7.75],[16.5,6.25],[12.85,9.27],
  [-9,6.5],[-15.25,3],[-2.25,3],[-5,-4.5],[-14.5,-4],[-3.75,-10.5],[-9.75,-10.25],[-8.75,-2]];
// Position du boîtier, cible et libellé de chaque caméra fixe.
const cameras=[
  [17.36,2.78,-12.34,14,1,-9,'Bureau'],[6.78,2.76,-7.27,3,1,-4.48,'Salon'],
  [17.39,H+2.78,8.36,9,H+1,7.75,'Palier'],[-11.3,-H+2.78,-8.42,-15.5,-H+1,-10.5,'Sous-sol']
];
function furnish({place,placeProc,dbox,mat,m,bookStack,mug,bottle,crate,barrel,cobweb,plaque,wallClock}){
  const put=(type,x,z,ry=0,offset=0,w,h,d,tint)=>place(type,x,ground(x,z)+offset,z,ry,w,h,d,tint);
  const props=rows=>rows.forEach(a=>put(...a));
  const art=(kind,x,z,ry=0,scale=1,y=2.06)=>put('proc_picture_'+kind,x,z,ry,y,1.18*scale,1.48*scale,.1);
  const rug=(x,z,w,d,color='red',ry=0)=>put('proc_rug_'+color,x,z,ry,0,w,.04,d);
  const books=(x,z,top,n=3)=>bookStack(x,ground(x,z)+top,z,n,.13);
  const light=(x,z,ry)=>put('proc_sconce',x,z,ry,2.12);
  const trunk=(x,z,ry=0,n=1)=>{crate(x,z,ground(x,z),1,ry);if(n>1)crate(x,z,ground(x,z)+.86,.8,ry+.12)};
  const oak=mat(0x513328,.86),gold=mat(0xbd965b,.44,.55);
  // Livres sur les trois tablettes du modèle Kenney. Les piles et les
  // reliures laissent des espaces libres entre les deux montants.
  function library(x,z,ry,seed){
    for(const side of [-.48,.48])for(const [i,y] of [.313,.891,1.47].entries()){
      const n=seed+i+(side>0?3:0),u=side+(n%2?.068:-.065);
      const a=x+Math.cos(ry)*u,b=z-Math.sin(ry)*u;
      if(n%5===0)bookStack(a,ground(x,z)+y,b,3,ry+.08);
      else put('book_set',a,b,ry,y,.53+(n%3)*.06,.36+.035*(n%4),.35,['dark','warm','sage','rose'][n%4])
    }
  }
  // Sous-sol. La bande devant la grille reste libre pour la libération collective.
  props([['benchCushionLow',-17.35,-10.55,R],['proc_mug',-17.34,-10.2,R,.52],
    ['proc_bottle',-17.28,-10.92,R,.52],['rugDoormat',-14.08,-10.55,R],
    ['sideTableDrawers',-8.55,-12.39],['radio',-8.94,-12.39,0,.92],
    ['chair_A_wood',-9.08,-11.38,-2.8],['coatRackStanding',-7.66,-8.65],
    ['washerDryerStacked',-5.86,-12.26],['washer',-4.84,-12.26],
    ['kitchenCabinetDrawer',-3.78,-12.27],['kitchenSink',-2.74,-12.27],
    ['kitchenCabinetUpper',-3.78,-12.48,0,1.8],['kitchenCabinetUpper',-2.74,-12.48,0,1.8],
    ['wardrobe_double',-.68,-10.94,-R],['cardboardBoxOpen',-1.08,-8.92],
    ['benchCushionLow',-5.73,-8.62,B],['shelf_double',-.57,-6.33,-R],
    ['cardboardBoxClosed',-1.02,-4.61],['bookcaseClosedDoors',-7.65,-4.65,B],
    ['desk',-14.47,-.94,B],['lamp_table',-15.15,-.94,B,.84],
    ['shelf_double',-17.47,-6.87,R],['bookcaseClosedDoors',-14.26,-7.28],
    ['shelf_double',-7,-2,-R],['shelf_double',-9.16,-.54,B]]);
  plaque('CELLULE',-12.77,-H+2.86,-10.5,R);
  // Plaque côté vestibule près de la descente.
  plaque('SOUS-SOL',4.14,2.23,-2.35,0);
  cobweb(-17.7,-H+2.65,-7.1,R);cobweb(-.28,-H+2.72,-9,-R);
  trunk(-5.48,-.88);trunk(-5.38,-1.95,.06,2);
  trunk(-12.34,-7.19,.08,2);trunk(-12.2,-.81,.1);
  barrel(-16.91,-1.08,-H);barrel(-10.14,-3.2,-H);barrel(-7.63,-.9,-H);
  for(const z of [-2.7,-2.48,-1.85,-1.44,-1.24]){
    bottle(-7,-H+.313,z,0x354738);
    if(z<-1.5)bottle(-7,-H+.891,z,0x543228)
  }
  for(const x of [-9.88,-9.6,-9.42,-8.84,-8.65])bottle(x,-H+.891,-.54,0x263e34);
  // Entrée, vestiaire et couloir jusqu'au grand escalier.
  props([['rugDoormat',6.25,-1.1],['coatRackStanding',4.24,-.71],
    ['sideTableDrawers',8.49,-.64,B],['lampRoundTable',9,-.64,B,.92],['proc_shoes',4.72,-.74,.35],
    ['toiletSquare',11.77,-1.88,-R],['bathroomSinkSquare',11.4,-.64,B,0,1,.98,.58],
    ['bathroomMirror',11.4,-.32,B,1.24,.89,.98,.12],
    ['wardrobe_double',14,-.7,B],['pottedPlant',14.73,-2.88],
    ['benchCushion',13.28,-7.08],['proc_shoes',13.17,-6.52,-.19],
    ['proc_radiator',17.6,-5.68,-R]]);
  art('portrait',8.5,-.31,B,.84);light(4.79,-.32,B);
  art('landscape',13.28,-7.39,0,.93);rug(14.55,-4.96,2.04,3.51,'red');
  // Salon de musique. Deux passages de part et d'autre du canapé.
  props([['couch_pillows',4.26,-5.14,-R,0,2.55,1.24,1.06,'sage'],
    ['table_low',2.67,-5.14,R],['lamp_standing',.71,-3.24],
    ['bookcaseOpen',.56,-6.84,R],['pottedPlant',3.85,-3.23],
    ['chair_stool_wood',9.61,-4.28],['book_set',10.22,-3.15,B,1.54],
    ['pictureframe_standing_A',9.17,-3.19,B,1.54],
    ['proc_candle',1.09,-4.15,0,1.55],['proc_candle',1.09,-6,0,1.55],
    ['cabinet_small_decorated',11.16,-6.88,-.08],['lampRoundFloor',11.47,-3.25]]);
  rug(2.94,-5.08,3.64,3.73,'blue');art('portrait',1.07,-5.08,R,.86,2.32);
  put('book_set',.56,-6.84,R,.891);put('book_set',.56,-6.84,R,1.47,.56,.37,.31,'sage');
  books(2.66,-5.53,.56);art('house',6.3,-7.38,0,1.05);light(5.36,-7.34,0);
  wallClock(9.63,2.37,-2.88,B);
  // Cuisine en L avec îlot, puis table de famille sur tapis.
  ['kitchenCabinet','kitchenSink','kitchenCabinetDrawer','kitchenCabinet','kitchenStoveElectric'].forEach((type,i)=>{
    const x=1.02+1.04*i;
    put(type,x,-12.27);
    if(i===4||i===3)put(i===4?'hoodModern':'kitchenCabinetUpper',x,-12.48,0,1.92)
  });
  props([['kitchenFridgeLarge',.75,-11.04,R],['kitchenCabinetDrawer',.73,-9.92,R],
    ['kitchenCoffeeMachine',.75,-9.92,R,1.12],['trashcan',.72,-8.64],
    ['kitchenBar',3,-9.85],['stoolBar',2.62,-9.13,B],['toaster',4.14,-12.23,0,1.12],
    ['table_medium_long',9,-10.25],['sideTableDrawers',11.41,-11.91,-R],
    ['kitchenCabinet',7.03,-12.14],['kitchenMicrowave',7.05,-12.16,0,1.12],
    ['plantSmall2',9,-10.3,0,.86],['lampRoundFloor',6.89,-8.32]]);
  mug(3.47,1.12,-9.86,0x963735);wallClock(.27,2.28,-9.45,R);
  rug(9,-10.25,4.26,3.41);
  for(const x of [8.32,9.68])for(const side of [-1,1])put('chair_C',x,-10.25+side*1.04,side>0?B:0);
  mug(8.27,.86,-9.98,0x796142);bottle(8.46,.86,-10.55,0x324436);
  // Bureau de l'écrivain.
  props([['desk',16.95,-10.45,-R],['chairDesk',15.84,-10.44,R],
    ['laptop',17.1,-10.44,-R,.84],['lamp_table',16.92,-11.21,-R,.84],
    ['sideTableDrawers',13.16,-12.22],['shelf_double',12.52,-8.93,R],
    ['bookcaseClosedDoors',17.21,-8.45,-R],['armchair_pillows',13.22,-11.1,.72],
    ['proc_plant',16.96,-12.17],['lampRoundTable',12.77,-12.24,0,.92]]);
  library(12.52,-8.93,R,0);
  books(13.65,-12.23,.92,4);art('landscape',13.14,-12.74);rug(14.98,-10.04,2.7,3.24,'blue');
  // Étage. Suite et dressing traversant.
  props([['bed_double_B',3.12,1.83,0,0,2.32,1.06,2.93,'rose'],
    ['wardrobe_double',.73,5.13,R],['cabinet_medium',.83,2.68,R],
    ['benchCushionLow',3.62,3.67,B,0,1.42,.52,.56],['sideTableDrawers',5.88,5.02,-R],
    ['pictureframe_standing_A',5.87,4.55,-R,.92],['lamp_standing',.68,9.82],
    ['benchCushionLow',.62,8.65,R,0,1.42,.52,.57],['proc_shoes',2.03,4.28,.24],
    ['proc_radiator',6.11,2.88,-R]]);
  for(const x of [1.61,4.67]){
    put('cabinetBedDrawerTable',x,.62);
    if(x<3)put('lampRoundTable',x,.62,0,.68)
  }
  rug(3.65,4.1,4.15,2.21);art('landscape',2.94,.27,0,.97);
  art('portrait',6.19,5.12,-R,.78);light(.31,1.93,R);
  // Chambre d'enfant et devoirs.
  props([['bed_single_A',7.61,1.58],['bear',7.62,2.09,.21,.78],['pillowBlueLong',7.63,.88,0,.78],
    ['bookcaseOpenLow',11.25,1.5,-R],['bear',11.26,.94,-R,1.27],
    ['desk',7.33,4.8,R,0,1.99,.84,.97],['chairDesk',8.37,4.93,-R],
    ['wardrobe_double',11.06,4.64,-R],['lamp_table',7.32,5.4,R,.84],
    ['rug_oval_A',9.32,3.22],['cardboardBoxOpen',10.87,3.04],
    ['bear',10.83,3.04,-.46,.56]]);
  for(let i=0;i<12;i++)dbox(7.03+i*.098,H+1.66+(i*7%11)*.102,.27,.078,.078,.02,gold,0,0,.78);
  put('book_set',11.25,1.85,-R,.413,.63,.4,.32,'rose');
  art('house',6.77,4.65,R,.72);
  // Salle de bain et chambre d'amis.
  props([['bathtub',13.61,1.22,0,0,2.89,.86,1.76],
    ['bathroomSinkSquare',14.72,3.57,-R],['bathroomMirror',15.09,3.57,-R,1.31],
    ['bathroomCabinetDrawer',12.51,4.89,R],['bathroomCabinet',12.28,4.89,R,1.61],
    ['toiletSquare',12.55,2.98,R],['rugRectangle',13.67,3.67,R,0,2.1,.04,.79],
    ['bed_single_A',6.31,11.13,R],['cabinetBedDrawerTable',5.48,12.28,B],
    ['lampRoundTable',5.48,12.28,B,.68],['sideTableDrawers',9.97,11.62,-R],
    ['bookcaseClosedDoors',9.92,9.87,-R],['pottedPlant',7.67,12.34],
    ['proc_radiator',8.83,12.6,B]]);
  art('landscape',5.07,11.03,R,.85);rug(7.99,10.89,1.21,2.87,'blue');
  // Bibliothèque du palier. Le tapis rouge indique la direction du grenier.
  rug(10.73,7.77,7.7,1.23);rug(4.14,10.89,1.03,2.81);
  props([['shelf_double',11.17,10.1,R],['shelf_double',12.2,12.46,B],
    ['sideTableDrawers',15.92,12.39,B],['radio',16.37,12.39,B,.92],
    ['couch',14.12,10.25,B,0,2.32,1.2,1.03],['table_small',12.42,11.38],
    ['armchair_pillows',16.96,11.21,-1.88],['lampRoundFloor',17.32,12.17],
    ['proc_plant',17.32,5.08],['proc_radiator',17.59,7.16,-R]]);
  rug(14.44,10.42,4.34,2.49,'blue');art('portrait',17.66,10.44,-R);
  art('house',6.56,8.67,B,.81);wallClock(11.12,H+2.21,6.78,0);
  library(11.17,10.1,R,2);library(12.2,12.46,B,1);
  plaque('GRENIER',2.62,H+2.1,10.16,B);
  // Atelier de peinture, tréteaux et tableaux en attente au grenier.
  props([['desk',-15.29,1.01],['chair_B',-15.34,2.03,B],
    ['lamp_table',-16.05,1,0,.84],['shelf_double',-12.46,.54],
    ['table_medium',-12.96,4.96,B],['chair_stool_wood',-12.93,4.06],
    ['proc_plant',-17.09,5.17],['cardboardBoxOpen',-11.86,1.49],
    ['cabinet_medium_decorated',-9.08,.94],['shelf_double',-5.56,2.36,-R],
    ['wardrobe_double',-10.29,4.04,R],['bookcaseClosedDoors',-4.29,2.42,R],
    ['shelf_double',-2.84,.52],['shelf_double',-.51,3.09,-R],
    ['cardboardBoxOpen',-3.61,4.22],['cardboardBoxClosed',-6.37,1.53],
    ['bookcaseOpenLow',-7.64,4.39,R],['radio',-7.65,4.1,R,1.27],
    ['couch_pillows',-14.12,9.04,R,0,2.63,1.18,1.05,'dark'],
    ['table_low',-12.53,9.04,R],['armchair',-11.01,7.97,-1.15],
    ['lamp_standing',-13.95,7.09],['cardboardBoxOpen',-16.82,12.03],
    ['benchCushionLow',-17.31,9.32,R],['wardrobe_double',-10.22,12.27,B],
    ['cardboardBoxClosed',-7.93,12.04],['cardboardBoxOpen',-7.06,11.97],
    ['shelf_double',-.5,8.42,-R],['bookcaseClosedWide',-4.03,5.57],
    ['desk',-3.69,8.03,B],['chair_A_wood',-3.57,6.84,.22],
    ['lamp_table',-2.98,8.08,B,.84]]);
  rug(-13.21,9.01,4.26,4.12);rug(-15.27,3.58,2.35,2.1,'blue');
  library(-2.84,.52,0,3);library(-.51,3.09,-R,4);
  put('book_set',-7.64,4.78,R,.413);books(-7.65,4.02,.413,4);
  // Petit chevalet sur la table de l'atelier.
  for(const side of [-1,1])dbox(-12.58+.22*side,2*H+1.38,5.08,.055,1.1,.07,oak,0,0,side*.23);
  dbox(-12.58,2*H+1.3,5.28,.07,.98,.066,oak,0,-.4);
  dbox(-12.58,2*H+1.03,5,.79,.05,.17,oak);
  art('portrait',-12.58,4.99,B,.53,1.45);
  mug(-13.18,2*H+.84,4.72,0x435f65);
  for(let i=-1;i<2;i++)dbox(-13.18+i*.038,2*H+1.05,4.72,.016,.28,.016,gold,0,0,-i*.17);
  books(-13.36,4.93,.84,4);books(-4.27,8.03,.84,5);books(-12.55,9.31,.56,2);
  art('house',-14.96,.29,0,.85);art('landscape',-11.27,1.47,-R,.86);
  art('portrait',-15.27,12.68,B,.85);art('portrait',-6.04,12.71,B,.74);
  art('landscape',-12.65,5.72,B,.9);art('house',-1.62,10.1,B,.86);
  for(const [x,z,n] of [[-1.13,1.01,1],[-15.17,11.97,1],[-6.9,8.35,1],[-7.91,8.15,2],
    [-7.23,7.16,1],[-6.3,7.35,2],[-5.25,7.31,1],[-9.18,5.17,1],[-16.87,7.06,2]])trunk(x,z,.03,n);
  barrel(-1.18,6.08,2*H);barrel(-8.57,1.93,2*H);
  cobweb(-17.7,H*2+2.45,7.12,R);cobweb(-.27,H*2+2.42,1.65,-R);
  // Vases renversables en bordure des passages.
  [[4.83,-8.39],[7.26,-6.51],[15.98,-8.45],[13.34,-3.64],[8.99,-1.57],
   [5.38,3.69],[8.35,3.1],[12.72,7.02],[9.24,12.06],[15.93,9.47],
   [-2.63,-8.75],[-13.06,-3.08],[-2.27,-5.67],[-8.83,3.77],[-11.96,10.72],[-5.45,9.13]].forEach(([x,z],i)=>{
    placeProc('proc_clutter',x,ground(x,z)+.28,z,0,.34,.56,.34,{color:[0x935438,0x435f65,0xa1805d,0x516844][i%4]})
  })
}
root.Ormes={ground,stairs,flight,name,surface,windows,structure,furnish,keys,batteries,supplies,patrol,cameras,rooms}
})(globalThis);

