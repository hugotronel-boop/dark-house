/* L’Alcyon. Les ponts A, B, C et D sont raccordés par deux escaliers
   indépendants par paire. La même géométrie sert à la visite et aux manches. */
(function(root){
'use strict';
const H=3.4,P=Math.PI,R=P/2;
const stairs=[];
for(const [i,side] of ['bâbord','tribord'].entries()){
  stairs.push({x:0,z:i?-1.55:-11.45,dx:1,dz:0,lo:-1,name:'Machines · '+side},
    {x:i?16.65:6.5,z:0,dx:0,dz:1,lo:0,name:'Cabines · '+side},
    {x:0,z:i?11.45:1.55,dx:-1,dz:0,lo:1,name:'Piscine · '+side})
}
const flight=(x,z)=>stairs.find(s=>Math.abs(x-s.x)<=(s.dx?H:1.1)&&Math.abs(z-s.z)<=(s.dz?H:1.1));
function ground(x,z){
  const s=flight(x,z);
  if(s)return H*(s.lo+.5)+((x-s.x)*s.dx+(z-s.z)*s.dz)/2;
  return x<0?(z<0?-H:2*H):(z<0?0:H)
}
// Numéro, limites latérales et côté de la coursive.
const cabins=[[201,7.6,11.58,1],[203,11.58,15.55,1],[202,4.6,9,-1],[204,9,13.5,-1],[206,13.5,18,-1]];
const rooms=[
  [-1,-18,-13,-13,-8,'Cellule','concrete'],[-1,-13,-13,-7,-8,'Poste de garde','concrete'],
  [-1,-7,-13,0,-8,'Soute à bagages','concrete'],[-1,-18,-8,-12,0,'Vestiaire équipage','tile'],
  [-1,-12,-8,0,0,'Salle des machines','concrete'],
  [0,0,-13,5.6,-8.25,'Office','tile'],[0,5.6,-13,10.6,-8.25,'Cuisines','tile'],
  [0,10.6,-13,18,-4.94,'Restaurant','parquet'],[0,0,-8.25,10.6,-3.4,'Réception','parquet'],
  [0,0,-3.4,7.6,0,'Réception','parquet'],[0,7.6,-3.4,10.6,0,'Salon panoramique','carpet'],
  [0,10.6,-4.94,18,0,'Salon panoramique','carpet'],
  [1,0,0,5.4,2.65,'Palier bâbord','parquet'],
  [1,3.65,2.65,5.4,5.2,'Palier bâbord','parquet'],[1,0,2.65,3.65,5.2,'Infirmerie','tile'],
  [1,5.4,0,7.6,5.2,'Palier avant','parquet'],[1,15.55,0,18,5.2,'Palier arrière','parquet'],
  ...cabins.map(([n,x,X,side])=>[1,x,side>0?0:7.8,X,side>0?5.2:13,'Cabine '+n,'carpet']),
  [1,0,5.2,18,7.8,'Coursive','carpet'],[1,0,7.8,4.6,13,'Palier tribord','parquet'],
  [2,-18,0,-10.6,7.5,'Passerelle','parquet'],[2,-18,7.5,-10.6,13,'Cabine du capitaine','carpet'],
  [2,-10.6,0,0,13,'Piscine couverte','tile']
];
const at=(x,z)=>rooms.find(r=>x>=r[1]&&x<r[3]&&z>=r[2]&&z<r[4]);
const name=(x,z)=>flight(x,z)?.name||at(x,z)?.[5]||'L’Alcyon';
const surface=(x,z)=>flight(x,z)?'stairs':at(x,z)?.[6]||'parquet';
// Hublots et baies de la timonerie, orientés vers l'intérieur.
const windows=[
  ...[7.35,12.4,14.55,16.7].map(x=>[x,-12.72,0,0]),
  ...[-10.15,-7.85,-5.65].map(z=>[17.72,z,-R,0]),
  [0.28,-6.15,R,0],[.28,-3.96,R,0],
  ...[9.4,11.55,13.7].map(x=>[x,-.28,P,0,true]),
  ...cabins.map(([,a,b,side])=>[(a+b)/2,side>0?.28:12.72,side>0?0:P,H]),
  [17.72,6.53,-R,H],[.28,6.53,R,H],
  ...[1.46,3.72,5.98].map(z=>[-17.72,z,R,2*H,true]),
  ...[-7.55,-5.3].flatMap(x=>[[x,.28,0,2*H],[x,12.72,P,2*H]]),
  [-16.1,12.72,P,2*H],[-12.4,12.72,P,2*H]
];
function structure({floor,ceiling,partition,box,dbox,mat,m,tex,canvasTex,scene}){
  const brass=mat(0xe4b35b,.39,.56),iron=mat(0x263e48,.53,.42),ink=mat(0x102331,.62),
    teal=mat(0x17616a,.62),red=mat(0xc03c27,.57),cream=mat(0xead8ac,.77),oak=mat(0x663827,.69),
    metal=mat(0x687d83,.6,.4),white=mat(0xe5e4ce,.67),blue=mat(0x205d84,.6);
  const solid=(x,y,z,w,h,d,c)=>box(x,y,z,w,h,d,c,{structural:true,collide:true});
  // Les petites pièces circulaires partagent leur géométrie et leur matériau.
  const rings=new Map();
  function ring(x,y,z,r,thick,c,rot=0){
    const id=r+'/'+thick;
    if(!rings.has(id))rings.set(id,new THREE.TorusGeometry(r,thick,6,36));
    const o=new THREE.Mesh(rings.get(id),c);o.position.set(x,y,z);o.rotation.y=rot;scene.add(o)
  }
  function dial(x,y,z,r,c,rot=0){
    const o=new THREE.Mesh(new THREE.CircleGeometry(r,28),c);o.position.set(x,y,z);o.rotation.y=rot;scene.add(o)
  }
  const sea=canvasTex(256,256,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,0,150);
    sky.addColorStop(0,'#07132a');sky.addColorStop(1,'#577995');
    g.fillStyle=sky;g.fillRect(0,0,w,h);g.fillStyle='#b9daef';
    for(let i=0;i<66;i++)g.fillRect((i*97)%256,(i*i*73)%134,1+i%2,1);
    g.fillStyle='#0d2944';g.fillRect(0,142,256,114);
    for(let j=0;j<320;j++){
      g.fillStyle=['#284d6b','#162d47','#456c88','#061727'][j%4];
      g.fillRect(j*97%256,143+j*37%112,4+j%31,1+j%2)
    }
  });
  const lunar=canvasTex(256,256,g=>{
    g.drawImage(sea.image,0,0);g.fillStyle='#e2ecfe';g.beginPath();g.arc(147,88,22,0,2*P);g.fill();
    for(let j=0;j<38;j++){g.fillStyle=j%3?'#829dbb':'#ccdef3';g.fillRect(147+Math.sin(j*23)*(6+j*.61)-j*.4,144+j*2.7,6+j%17,1.5)}
  });
  const glass=[sea,lunar].map(map=>new THREE.MeshStandardMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.48}));
  for(const [x,z,r,y,wide] of windows){
    const cy=y+1.86,s=Math.sin(r),c=Math.cos(r);
    const moon=wide?(x===11.55||z===3.72):(x>9&&x<10&&z>0)||(x===15.75&&z>0);
    const o=new THREE.Mesh(wide?new THREE.PlaneGeometry(2.04,1.78,10,8):new THREE.CircleGeometry(.52,40),glass[+moon]);
    o.userData.nightSky=true;o.rotation.y=r;o.position.set(x,cy,z);scene.add(o);
    const trim=(u,v,a,b,col)=>dbox(x+u*c+s*.06,cy+v,z-u*s+c*.06,a,b,.12,col,r);
    if(wide){
      for(const side of [-1,1]){trim(1.02*side,0,.1,1.92,iron);trim(0,.91*side,2.13,.09,brass)}
      trim(0,.63,2.06,.044,iron)
    }else{
      ring(x,cy,z,.56,.09,brass,r);ring(x+s*.045,cy,z+c*.045,.49,.032,iron,r);
      for(let i=0;i<10;i++)trim(.565*Math.cos(i*P/5),.565*Math.sin(i*P/5),.057,.057,ink)
    }
  }
  // Découpage des planchers et plafonds à la hauteur des six volées.
  function cut(x,z,X,Z,draw){
    if(x>=X-.001||z>=Z-.001)return;
    for(const s of stairs){
      const a=s.x-(s.dx?H:1.1),b=s.z-(s.dz?H:1.1),A=2*s.x-a,D=2*s.z-b;
      if(x>=A-.001||z>=D-.001||X<=a+.001||Z<=b+.001)continue;
      cut(x,z,a,Z,draw);cut(A,z,X,Z,draw);
      cut(Math.max(a,x),z,Math.min(A,X),b,draw);cut(Math.max(a,x),D,Math.min(A,X),Z,draw);
      return
    }
    draw(x,z,X,Z)
  }
  const carpet=canvasTex(160,160,g=>{
    g.fillStyle='#193b50';g.fillRect(0,0,160,160);g.strokeStyle='#496068';g.lineWidth=2;
    for(let i=0;i<160;i+=40)for(let j=0;j<160;j+=40){
      g.beginPath();g.moveTo(i+20,j);g.lineTo(i+40,j+20);g.lineTo(i+20,j+40);g.lineTo(i,j+20);g.closePath();g.stroke();
      g.fillStyle='#ac874b';g.fillRect(i+18,j+18,4,4)
    }
  });
  for(const [n,x,z,X,Z,,type] of rooms)cut(x,z,X,Z,(a,b,c,d)=>floor(a,b,c,d,type==='carpet'?carpet:tex[type],n*H));
  for(const [x,z,n] of [[-18,-13,-1],[0,-13,0],[0,0,1],[-18,0,2]])
    cut(x,z,x+18,z+13,(a,b,c,d)=>ceiling(a,b,c,d,n*H));
  for(const s of stairs){
    const slope=Math.atan(.5),len=Math.hypot(H*2,H);
    function run(u,v,y,l,w,h,col,tilt=false){
      dbox(s.x+s.dx*u-s.dz*v,(s.lo+.5)*H+u*.5+y,s.z+s.dz*u+s.dx*v,
        s.dx?l:w,h,s.dx?w:l,col,0,tilt?-s.dz*slope:0,tilt?s.dx*slope:0)
    }
    run(0,0,3.37,len+.18,2.2,.17,iron,true);
    const step=H/9;
    for(let i=0;i<18;i++){
      const u=-H+(i+.5)*step;
      run(u,0,-.116,step+.01,2.2,.232,s.lo<0?metal:oak);
      run(u-.162,0,.008,.056,2.2,.032,s.lo<0?cream:brass)
    }
    for(const side of [-1,1]){
      const v=.85*side;
      run(0,v,1.02,len,.085,.085,brass,true);run(0,v,.54,len,.047,.047,metal,true);
      for(let j=-3;j<=3;j++)run(j,v,.48,.06,.06,1.04,iron);
      const x=s.x-s.dz*side*1.1,z=s.z+s.dx*side*1.1;
      partition(s.dx?'h':'v',s.dx?z:x,-H,H,iron,[],s.lo*H,2*H)
    }
  }
  const h=(z,x,X,n,col,gaps=[],height=H)=>partition('h',z,x,X,col,gaps,n*H,height);
  const v=(x,z,Z,n,col,gaps=[],height=H)=>partition('v',x,z,Z,col,gaps,n*H,height);
  // Coque et cloisons étanches. Les parois entre ponts couvrent deux hauteurs.
  h(-13,-18,0,-1,iron);h(-13,0,18,0,teal);v(-18,-13,0,-1,metal);v(-18,0,13,2,ink);
  v(18,-13,0,0,ink);v(18,0,13,1,ink);h(13,-18,0,2,teal);h(13,0,18,1,teal);
  for(const [a,b] of [[-13,-12.55],[-10.35,-2.65],[-.45,0]]){
    v(0,a,b,-1,iron,[],2*H);v(0,-b,-a,1,ink,[],2*H)
  }
  h(0,-18,0,-1,iron);h(0,-18,0,2,ink);
  for(const [a,b] of [[0,5.4],[7.6,15.55],[17.75,18]])h(0,a,b,0,ink,[],2*H);
  // A · sûreté et fret.
  h(-8,-18,0,-1,metal,[[-9.75,'du poste de garde'],[-5,'de la soute']]);
  v(-7,-13,-8,-1,iron,[[-10.25,'du fret']]);
  v(-12,-8,0,-1,teal,[[-6.5,'du vestiaire'],[-1.5,'des machines']]);
  // B · pont des passagers.
  h(-8.25,0,10.6,0,ink,[[4,null,1.75],[9.58,'des cuisines']]);
  v(5.6,-13,-8.25,0,teal,[[-10.5,'de l’office']]);
  v(10.6,-13,-4.94,0,teal,[[-10.5,'du restaurant'],[-6.2,null,2.2]]);
  h(-4.94,10.6,18,0,ink,[[13.5,null,2.8]]);
  // C · cinq cabines et poste de soins. Cabines 202 et 204 communicantes.
  h(5.2,0,3.65,1,teal,[[2.6,'de l’infirmerie']]);v(3.65,2.65,5.2,1,teal);
  // Le palier reste ouvert à droite du poste de soins.
  v(7.6,3.4,5.2,1,ink);v(11.58,0,5.2,1,teal);v(15.55,3.4,5.2,1,ink);
  h(5.2,7.6,15.55,1,ink,[[10.25,'de la 201'],[14.25,'de la 203']]);
  v(4.6,7.8,13,1,teal);v(9,7.8,13,1,teal,[[9.55,'communicante']]);v(13.5,7.8,13,1,teal);
  h(7.8,4.6,18,1,ink,[[6.25,'de la 202'],[10.75,'de la 204'],[15.25,'de la 206']]);
  // D · piscine, cabine du capitaine et navigation.
  v(-10.6,0,13,2,teal,[[2.15,'de la passerelle'],[10.6,'du capitaine']]);
  h(7.5,-18,-10.6,2,ink,[[-12.75,'du carré']]);

  // Les poutres des deux paliers portent le nom du pont d'arrivée.
  for(const s of stairs)for(const end of [-1,1]){
    const x=s.x+s.dx*end*H,z=s.z+s.dz*end*H,y=(s.lo+(end>0?1:0))*H;
    dbox(x,y+2.83,z,s.dx?.17:2.17,1.08,s.dx?2.17:.17,ink);
    for(const k of [2.34,2.99])dbox(x,y+k,z,s.dx?.21:2.17,.052,s.dx?2.17:.21,brass)
  }
  // Réception, comptoir cannelé et grand emblème de la compagnie.
  solid(6.5,.57,-7.01,3.54,1.14,.79,teal);
  for(const y of [.08,.95,1.13])dbox(6.5,y,-7.01,3.68,.065,.88,brass);
  dbox(6.5,1.19,-7.01,3.8,.08,.96,oak);
  for(let i=-9;i<=9;i++)dbox(6.5+i*.18,.51,-6.59,.045,.78,.045,iron);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)dbox(6.5+side*(1.12-.12*i),2.13+i*.115,-8.015,1.15-.24*i,.055,.05,brass);
    dbox(6.5+1.88*side,1.71,-7.99,.11,3.18,.09,cream)
  }
  ring(6.5,2.24,-7.99,.59,.049,brass);
  ring(6.5,2.56,-7.95,.094,.03,cream);
  dbox(6.5,2.22,-7.95,.066,.57,.06,cream);dbox(6.5,2.39,-7.95,.44,.057,.075,cream);
  for(const side of [-1,1])dbox(6.5+side*.165,1.99,-7.95,.4,.072,.062,cream,0,0,side*.54);
  for(const x of [3.15,9.85]){
    dbox(x,3.13,-5.88,.065,.51,.065,brass);
    for(const y of [2.71,2.82])ring(x,y,-5.88,.49,.038,brass);
    for(let i=0;i<7;i++)dbox(x+(i-3)*.116,2.75,-5.88,.071,.48-.058*Math.abs(i-3),.083,cream)
  }
  // Membrures et lignes dorées dans la coursive.
  for(const x of [1.01,5.08,7.99,12.41,16.76]){
    dbox(x,H+3.16,6.5,.165,.33,2.64,oak);
    for(const side of [-1,1]){
      dbox(x,H+2.84,6.5+side*.91,.165,.16,.68,brass,0,.78*side);
      dbox(x,H+1.54,6.5+side*1.07,.15,3.08,.12,oak)
    }
  }
  for(const z of [5.43,7.57]){
    const a=z<6?7.6:4.6,b=z<6?15.55:18;
    for(const off of [2.96,3.04])dbox((a+b)/2,H+off,z,b-a,.035,.075,brass)
  }
  for(const z of [5.78,7.22])dbox(9,H+.016,z,17.57,.026,.057,brass);
  // Bouées avec quatre bandes, fixées aux cloisons.
  function buoy(x,y,z,rot){
    ring(x,y,z,.406,.122,red,rot);ring(x,y,z,.57,.019,cream,rot);
    for(let i=0;i<4;i++){
      const u=.395*Math.cos(i*R),v=.395*Math.sin(i*R);
      dbox(x+u*Math.cos(rot),y+v,z-u*Math.sin(rot),i%2?.2:.264,i%2?.264:.2,.247,white,rot)
    }
  }
  buoy(2.07,1.95,-7.89,0);buoy(15.48,1.92,-5.32,P);
  buoy(12.38,H+1.83,5.58,0);buoy(-.4,2*H+1.92,6.5,-R);buoy(-11.61,-H+1.82,-4.08,R);
  // Deux blocs moteurs avec volants d'arrêt, pistons et conduits.
  for(const x of [-9,-5.44]){
    solid(x,-H+.88,-4.32,1.91,1.76,3.14,iron);
    for(const y of [.16,1.25,1.75])dbox(x,-H+y,-4.32,1.99,.09,3.22,metal);
    for(let i=-2;i<=2;i++){
      const z=-4.32+i*.56;
      dbox(x,-H+1.94,z,1.63,.32,.4,teal);
      for(const side of [-1,1])dbox(x+.974*side,-H+.79,z,.065,.83,.11,ink)
    }
    for(const i of [-1,1]){
      dbox(x+i*.46,-H+2.5,-4.32,.22,.93,.22,metal);
      dbox(x+i*.46,-.43,-4.77,.22,.22,6.26,metal);
      for(let j=0;j<4;j++)dbox(x+i*.46,-.43,-2-j*1.65,.27,.27,.11,red)
    }
    ring(x,-H+1.02,-2.62,.341,.046,red);
    for(let i=0;i<4;i++)dbox(x,-H+1.02,-2.62,.67,.042,.054,red,0,0,i*P/4)
  }
  // Piscine intérieure hors service, margelle, lignes d'eau et échelle.
  const poolX=-5.66,poolZ=6.5,deck=2*H;
  solid(poolX,deck+.11,poolZ,5.9,.22,4.58,blue);
  for(const side of [-1,1]){
    dbox(poolX+side*2.88,deck+.2,poolZ,.24,.4,4.65,white);
    dbox(poolX,deck+.2,poolZ+side*2.21,5.94,.4,.24,white);
    dbox(poolX+side*2.88,deck+.405,poolZ,.087,.015,4.65,teal);
    dbox(poolX,deck+.405,poolZ+side*2.21,5.94,.015,.087,teal);
    for(let i=-8;i<=8;i++)dbox(poolX+i*.306,deck+.257,poolZ+side*.79,.28,.072,.085,i%3?cream:red);
    dbox(-2.87,deck+.79,6.5+side*.34,.075,.94,.075,metal)
  }
  for(let i=0;i<3;i++)dbox(-2.87,deck+.49+i*.28,6.5,.082,.054,.71,metal);
  for(let i=-12;i<=12;i++)dbox(poolX+i*.21,deck+.225,poolZ+Math.sin(i)*.45,.131,.012,1.8+i%6*.31,mat(0x326c8d,.3),.15);
  for(const z of [3.75,6.5,9.25]){
    dbox(-5.3,deck+3.21,z,10.45,.32,.19,iron);
    for(const x of [-10.36,-.24])dbox(x,deck+1.62,z,.19,3.16,.19,metal)
  }
  // Timonerie. Barre à huit branches, compas et répétiteurs éteints.
  solid(-15.87,deck+.57,3.74,1.1,1.14,5.45,oak);
  dbox(-15.87,deck+1.14,3.74,1.22,.11,5.57,brass);
  for(const z of [1.83,5.6]){
    dbox(-15.84,deck+1.52,z,.47,.74,1.3,iron);
    dbox(-15.56,deck+1.54,z,.15,.57,1.12,ink);
    for(const side of [-1,1]){
      dial(-15.47,deck+1.55,z+side*.256,.194,cream,R);
      ring(-15.45,deck+1.55,z+side*.256,.197,.025,brass,R);
      dbox(-15.43,deck+1.58,z+side*.256,.03,.175,.023,ink,side*.7)
    }
    for(let i=0;i<7;i++)dbox(-15.45,deck+1.24,z-.48+i*.16,.094,.08,.094,i%2?red:teal)
  }
  ring(-15.04,deck+1.35,3.74,.65,.065,oak,R);
  ring(-15.04,deck+1.35,3.74,.585,.023,brass,R);
  for(let i=0;i<4;i++)dbox(-15.04,deck+1.35,3.74,.093,1.72,.071,oak,0,i*P/4);
  dial(-14.97,deck+1.35,3.74,.145,brass,R);
  dbox(-15.2,deck+1.35,3.74,.44,.14,.14,brass);
  for(const z of [1.25,12.2])dbox(-7,deck+3.21,z,6.78,.24,.15,metal)
}
function door(group,orient,slab,{box,mat}){
  slab.material=mat(0x193742,.6);
  for(const side of [-1,1]){
    const vert=orient==='v';
    box(vert?side*.118:.6,1.22,vert?.6:side*.118,vert?.024:.81,.044,vert?.81:.024,
      mat(0xe4b35b,.39,.56),{parent:group})
  }
}

// Les hauteurs des objets sont exprimées à partir du plancher du pont.
const spots=rows=>rows.map(([x,z,y=.2])=>[x,z,ground(x,z)+y]);
const keys=spots([[-15.6,-.84,1],[-1.95,-6.7,1.02],[-8.26,-12.34,1.08],[11.28,-11.63,1.08],
  [13.32,-10.51,1.02],[8.65,-12.25,1.28],[2.06,9.76,1.02],[9.83,.72,.84],
  [11.53,12.41,.84],[-11.75,4.98,1],[-14.64,12.35,.84],[-1.05,9.61,1.02]]);
const batteries=spots([[-16.94,-4.75,1.16],[-6.3,-12.02,1.02],[-3.63,-6.6],[17.29,-6.06,1.02],
  [15.16,-7.39,1.02],[10.78,-1.03,.72],[13.84,.72,.84],[7.12,12.41,.84],
  [16,12.41,.84],[-14.65,6.65,1.02],[-12.31,12.41,1.08],[-7.05,2.03]]);
const supplies=spots([[-14.32,-5.5],[-10.73,-2.14],[-5.74,-9.89],[3.86,-7.02],[9.1,-10.7],
  [11.78,-8.25],[14.68,-3.39],[4.4,6.37],[12.72,6.12],[15.4,9.65],[-9.5,7.53],[-13.55,2],[-5.65,10.36]]);
const cameras=[
  [-12.01,-H+2.86,-8.64,-15.5,-H+1,-10.5,'Cellule'],
  [1.01,2.76,-7.68,6.9,1,-5.4,'Réception'],
  [17.33,H+2.72,7.21,6,H+1,6.35,'Coursive'],
  [-1,2*H+2.77,9.65,-6,2*H+.8,6.4,'Piscine']
];
const patrol=[[-9.75,-10.25],[-4.75,-10.5],[-14.2,-4],[-7.25,-3.25],[-2.25,-4.5],[4.6,-10.35],
  [6.5,-4.75],[9,-10.6],[11.7,-9.8],[13.5,-4],[13.45,-2.14],[2.75,4.32],[4.1,6.25],[12,6.5],[16.65,4.4],
  ...cabins.map(([,a,b,side])=>[(a+b)/2,side>0?3.5:9.5]),[-9.5,5.75],[-12.6,3.35],[-12.9,10.5],[-1.5,6.5]];
function furnish({place,placeProc,dbox,mat,bookStack,mug,bottle,crate,barrel,wallClock}){
  const put=(type,x,z,ry=0,y=0,...dims)=>place(type,x,ground(x,z)+y,z,ry,...dims);
  const props=rows=>rows.forEach(a=>put(...a));
  const crateAt=(x,z,n=1)=>{for(let i=0;i<n;i++)crate(x,z,ground(x,z)+.86*i,1,i%2?.09:0)};
  const sign=(text,x,z,r=0,h=2.65,w=1.35,base=ground(x,z))=>
    placeProc('proc_sign',x,base+h,z,r,w,.45,.06,{lines:[text],bg:'#102634',fg:'#ffe0a2'});
  const rug=(x,z,w,d)=>put('proc_rug_red',x,z,0,0,w,.04,d);
  const gold=mat(0xe4b35b,.39,.56),leather=mat(0x7d3b28,.76);
  // Valises cerclées, empilées sur les coffres ou les banquettes.
  function bag(x,z,h){
    const y=ground(x,z)+h;
    dbox(x,y+.2,z,.69,.4,.32,leather);
    for(const side of [-1,1]){
      dbox(x+.19*side,y+.2,z,.051,.424,.34,gold);
      dbox(x+.095*side,y+.436,z,.03,.095,.03,gold)
    }
    dbox(x,y+.484,z,.22,.036,.035,leather)
  }
  // Soute et vestiaire des mécaniciens.
  props([['benchCushionLow',-17.35,-10.6,R],['proc_mug',-17.34,-10.1,0,.52],
    ['sideTableDrawers',-8.51,-12.34],['radio',-8.97,-12.39,0,.92],['chair_A_wood',-8.85,-11.33,P],
    ['bookcaseClosedDoors',-7.7,-8.82,-R],['wardrobe_double',-17.33,-6.52,R],
    ['wardrobe_double',-17.33,-2.9,R],['benchCushionLow',-15,-4.32,R],
    ['desk',-15.31,-.85,P],['lamp_table',-14.54,-.84,P,.84],['chair_B',-14.29,-1.92],
    ['bookcaseClosedDoors',-12.72,-3.64,-R],['washer',-15.42,-7.25],['washer',-14.41,-7.25],
    ['bathroomSinkSquare',-16.94,-4.75,R,0,1.09,1,.61],['bookcaseClosedDoors',-9.61,-.74,P]]);
  for(const [x,z,n] of [[-6.3,-12.02],[-5.39,-12.02,2],[-4.55,-8.84],[-6.23,-8.92,2],
      [-1.95,-6.7],[-1,-6.74,2],[-1.1,-9.25,2],[-2.13,-9.29]])crateAt(x,z,n);
  bag(-4.55,-8.84,.86);bag(-2.13,-9.29,.86);
  barrel(-11.09,-.9,-H);barrel(-.9,-3.59,-H);
  sign('CELLULE',-12.78,-10.5,R,2.86);sign('SOUTE',-5,-7.76);
  sign('MACHINES',-9.76,-8.24,P);
  // Salle à manger, office et salon des passagers.
  props([['benchCushion',1.72,-7.68],['couch_pillows',2.03,-4.75,R,0,2.22,1.18,.98,'sage'],
    ['table_low',3.65,-4.84,R],['bookcaseClosedDoors',4.72,-.74,P],['stoolBar',5.81,-7.72,P],
    ['radio',7.76,-7.12,0,1.23],['proc_mug',6.01,-7.02,0,1.23],
    ['coatRackStanding',5.04,-6.11],
    ['kitchenCabinet',2.52,-8.97,P],
    ['kitchenCoffeeMachine',2.5,-9,P,1.12],['kitchenFridgeLarge',6.48,-9.09,P],
    ['kitchenCabinetUpper',9.75,-12.47,0,1.91],['kitchenMicrowave',9.78,-12.27,0,1.12],
    ['sideTableDrawers',11.24,-11.95,R],['lampRoundTable',11.24,-12.37,R,.92],
    ['pottedPlant',17.19,-12.19],['radio',14.04,-10.53,P,.86],
    ['couch',10.53,-2.55,0,0,2.58,1.2,.96,'rose'],['table_low',10.13,-1.01],
    ['armchair_pillows',8.39,-1.19,R],['lampRoundFloor',12.23,-.76],
    ['armchair',14.63,-1.01,-2.3]]);
  for(const [i,t] of ['kitchenCabinetDrawer','kitchenSink','kitchenCabinet','kitchenStoveElectric'].entries())
    put(t,6.55+i*1.05,-12.25);
  for(const [x,z] of [[13.53,-10.51],[15.26,-7.39]]){
    put('table_medium_long',x,z);bottle(x-.79,.86,z-.29,0x35493c);mug(x+.69,.86,z+.2,0xa27b48);
    for(const shift of [-.69,.69])put('chair_C',x+shift,z+1.12,P);
    put('chair_C',x+1.59,z,-R)
  }
  put('cardboardBoxClosed',1.08,-9.06);crateAt(17.29,-6.06);
  crateAt(-14.65,6.65);put('cardboardBoxOpen',-1.15,-5.65);
  bag(1.71,-7.68,.82);rug(6.5,-5.14,3.59,2.11);rug(10.49,-1.97,3.39,2.54);
  bookStack(3.64,.56,-4.9,3,.12);bookStack(9.67,.56,-1,2,.19);
  sign('ALCYON',6.5,-6.55,0,.57,1.47);sign('CUISINES',9.58,-8.01);
  sign('REPAS',10.36,-6.21,-R,3.04);
  const decks=['A · CALE','B · HALL','C · CABINES','D · PISCINE'];
  for(const s of stairs)for(const end of [-1,1]){
    const x=s.x+s.dx*end*(H+.135),z=s.z+s.dz*end*(H+.135);
    sign(decks[s.lo+1+(end<0?1:0)],x,z,Math.atan2(s.dx*end,s.dz*end),2.66,1.76)
  }
  // Liserés des cabines, liseuses et effets personnels.
  const art=(kind,x,z,rot,y=1.96)=>put('proc_picture_'+kind,x,z,rot,y,.84,1.08,.1);
  art('portrait',-17.71,10.65,R);art('landscape',-14.74,7.77,0);
  art('landscape',7.88,-1.65,R);
  // Chaque cabine garde une sortie libre à côté du lit et devant l'armoire.
  for(const [i,[n,a,b,side]] of cabins.entries()){
    const z=side>0?1.54:11.46,wall=side>0?.72:12.41,r=side>0?0:P;
    const x=(a+b)/2+.34;
    put('bed_single_A',a+1.13,z,r,0,1.55,.8,2.38,['cool','rose','sage','warm','deep'][i]);
    put('cabinetBedDrawerTable',x,wall,r);
    if(n===202)put('bookcaseClosedDoors',8.23,12.06,P);
    else put('bookcaseClosedDoors',b-.67,side>0?3.45:10.48,-R);
    put('pillowBlueLong',a+1.14,z-.64*side,r,.8);
    const bedZ=z-.95*side;
    put('proc_sconce',a+.31,bedZ,R,1.76);
    art(i===0||i===3?'landscape':i===1?'house':'portrait',a+.28,z+1.06*side,R);
    for(const h of [2.81,2.91])dbox(a+.222,H+h,side>0?2.65:10.4,.046,.032,4.62,gold);
    if(i===0)bookStack(a+1.18,H+.8,z+.61*side,2,-.18);
    if(i===4)bag(a+1.17,z+.64*side,.8);
    if(i===2)put('bear',a+1.28,z+.4*side,r,.8);
    if(i%2)put('pictureframe_standing_A',x+.24,wall,r,.68,.22,.33,.16);
    put('rugDoormat',side>0?a+2.63:a+1.72,side>0?4.7:8.29,r);
    sign(String(n),[10.25,14.25,6.25,10.75,15.25][i],side>0?5.44:7.56,r,2.67,.88)
  }
  props([['sideTableDrawers',2.36,3.2],['bathroomCabinet',2.49,2.99,0,1.64],
    ['bookcaseClosedDoors',.79,3.87,R],
    ['bookcaseClosedDoors',.72,8.66,R],['radio',1.81,3.22,0,.92]]);
  crateAt(2.06,9.76);bag(1.03,9.69,.86);crateAt(1.03,9.69);
  sign('SOINS',2.6,5.44);
  // Quart du capitaine, cartes marines et salon de la piscine.
  props([['bed_double_B',-16.15,10.98,P,0,2.04,1.12,2.94,'rose'],
    ['cabinetBedDrawerTable',-14.64,12.35,P],['bookcaseClosedDoors',-17.26,8.47,R],
    ['sideTableDrawers',-12.31,12.41,P],['bookcaseClosedDoors',-11.29,8.44,-R],
    ['desk',-11.47,5.19,-R],['radio',-11.41,5.89,-R,.84],['chairDesk',-12.75,5.09,R],
    ['armchair',-13.77,3.73,-R],['bookcaseClosedDoors',-12.19,.7],
    ['benchCushionLow',-7.34,12.31,P],['benchCushionLow',-7.35,.71],
    ['wardrobe_double',-1.02,4.91,-R],['benchCushion',-.91,7.95,-R],
    ['bookcaseClosedDoors',-9.64,12.27,P]]);
  crateAt(-1.05,9.61);rug(-13.14,10.26,2.14,2.94);
  bookStack(-11.33,2*H+.84,4.52,3,.15);bag(-7.74,.72,.52);bag(-7.57,12.29,.52);
  sign('PASSERELLE',-10.36,2.15,R,2.72,1.71);sign('CAPITAINE',-10.36,10.6,R);
  wallClock(-14.53,2*H+2.16,.27,0);
  for(const [i,[x,z]] of [[-11.17,-6.69],[-3.78,-5.7],[-13.53,-2.53],[8.72,-5.67],[12.41,-7.38],[4.48,-2.88],
    [6.35,5.74],[13.26,7.04],[2.5,8.6],[-6.85,3.47],[-12.37,9.55],[-14.47,1.64]].entries())
    placeProc('proc_clutter',x,ground(x,z)+.28,z,0,.29,.52,.29,{color:i%2?0x2d746c:0xb27536})
}
root.Alcyon={ground,stairs,flight,rooms,name,surface,windows,structure,door,furnish,keys,batteries,supplies,patrol,cameras};
})(globalThis);
