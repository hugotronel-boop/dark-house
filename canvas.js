/* Secours Canvas 2D pour un navigateur sans WebGL. Même scène Three,
   projection et tampon de profondeur sur CPU, éclairage simplifié. */
(function(root){
'use strict';
class HouseCanvas{
  constructor(){
    this.domElement=document.createElement('canvas');
    this.ctx=this.domElement.getContext('2d',{alpha:false});
    this.shadowMap={};this.textures=new WeakMap();this.vertex=new Float32Array(0);
    this.mv=new THREE.Matrix4();this.instance=new THREE.Matrix4();
    this.vp=new THREE.Matrix4();this.frustum=new THREE.Frustum();
    this.cut=new Float64Array(20);this.prev=0
  }
  setPixelRatio(){}
  setSize(width,height){
    const scale=Math.min(1,Math.sqrt(235000/(width*height)));
    const w=this.w=this.domElement.width=Math.max(1,Math.round(scale*width));
    const h=this.h=this.domElement.height=Math.max(1,Math.round(scale*height));
    this.domElement.style.width=width+'px';this.domElement.style.height=height+'px';
    this.img=this.ctx.createImageData(w,h);
    this.pixels=new Uint32Array(this.img.data.buffer);
    this.depth=new Float32Array(w*h)
    this.surface=new Uint8Array(w*h)
  }
  texture(map){
    if(!map?.image?.width)return null;
    if(this.textures.has(map))return this.textures.get(map);
    let sample=null;
    try{
      const c=document.createElement('canvas');c.width=c.height=128;
      const ctx=c.getContext('2d');ctx.drawImage(map.image,0,0,128,128);
      sample=ctx.getImageData(0,0,128,128).data
    }catch(e){}
    this.textures.set(map,sample);return sample
  }
  render(scene,camera){
    const t=performance.now();if(t-this.prev<32)return;this.prev=t;
    scene.updateMatrixWorld();camera.updateMatrixWorld();
    this.ortho=camera.isOrthographicCamera;
    const proj=camera.projectionMatrix.elements;
    this.fx=this.w*.5*proj[0];this.fy=this.h*.5*proj[5];
    this.cx=this.w*.5*(1+proj[12]);this.cy=this.h*.5*(1-proj[13]);
    this.depth.fill(0);this.surface.fill(0);this.pixels.fill(0xff090503);
    this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.vp);
    const glowing=[],lights=[];this.light=0;this.dark=false;
    scene.traverseVisible(o=>{
      if(o.isSprite&&o.material.opacity>.15)lights.push(o);
      if(o.isHemisphereLight)this.dark=o.intensity<.35;
      if(o.isSpotLight&&o.castShadow&&!o.userData.cctv)this.light=o.intensity;
      if(!o.isMesh||!o.material.color||!o.material.visible||o.material.opacity<.14)return;
      if(o.frustumCulled&&!o.isInstancedMesh&&!this.frustum.intersectsObject(o))return;
      if(o.material.depthTest===false)glowing.push(o);
      else this.mesh(o,camera)
    });
    const lampCamera=camera.userData.flashlightCamera;
    const lampSpace=lampCamera&&this.light?this.mv.multiplyMatrices(lampCamera.matrixWorldInverse,camera.matrixWorld).elements:null;
    this.shade(camera.matrixWorld.elements,scene.userData.moonPool,lampSpace);
    if(!this.ortho)for(const o of lights)this.halo(o,camera);
    for(const g of glowing)this.mesh(g,camera);
    this.ctx.putImageData(this.img,0,0)
  }
  mesh(o,camera){
    const geom=o.geometry,mat=o.material,pos=geom.attributes.position,uv=geom.attributes.uv,
      attr=mat.vertexColors&&geom.attributes.color,idx=geom.index?.array,
      tex=uv&&this.texture(mat.map),c=mat.color,tint=mat.emissive,glow=mat.emissiveMap?0:mat.emissiveIntensity||0;
    this.kind=o.userData.nightSky?1:mat.lightMap?2:glow&&tint?.getHex()?3:0;
    // Ne détailler que les textures du décor. Les petits modèles conservent
    // le calcul par face pour limiter le coût sur mobile sans WebGL.
    const detail=tex&&mat.map.userData.houseDetail&&!this.ortho?tex:null;
    const rx=detail?mat.map.repeat.x*128:0,ry=detail?mat.map.repeat.y*128:0;
    const count=o.isInstancedMesh?o.count:1;
    this.overlay=mat.depthTest===false;
    if(this.vertex.length<pos.count*3)this.vertex=new Float32Array(pos.count*3);
    const a=this.vertex;
    for(let n=0;n<count;n++){
      this.mv.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld);
      if(o.isInstancedMesh){o.getMatrixAt(n,this.instance);this.mv.multiply(this.instance)}
      const m=this.mv.elements;
      for(let j=0,k=0;j<pos.count;j++,k+=3){
        const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
        a[k]=m[0]*x+m[4]*y+m[8]*z+m[12];
        a[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
        a[k+2]=-(m[2]*x+m[6]*y+m[10]*z+m[14])
      }
      const end=idx?idx.length:pos.count,near=.05;
      for(let i=0;i<end;i+=3){
        const ia=idx?idx[i]:i,A=ia*3,B=idx?idx[i+1]*3:A+3,C=idx?idx[i+2]*3:A+6;
        const z=a[A+2],q=a[B+2],d=a[C+2];
        if(Math.max(z,q,d)<near||Math.min(z,q,d)>32)continue;
        const x=a[A],y=a[A+1],u=a[B],v=a[B+1],j=a[C],k=a[C+1];
        const max=this.ortho?1:Math.max(z,q,d);
        if(Math.min(x,u,j)*this.fx>this.cx*max||Math.max(x,u,j)*this.fx< -this.cx*max||
          Math.min(y,v,k)*this.fy>this.cy*max||Math.max(y,v,k)*this.fy< -this.cy*max)continue;
        const nx=(q-z)*(k-y)-(v-y)*(d-z),ny=(u-x)*(d-z)-(q-z)*(j-x),nz=(u-x)*(k-y)-(v-y)*(j-x);
        const facing=this.ortho?nz:nz*z-nx*x-ny*y;
        if(facing<=0&&mat.side===THREE.FrontSide)continue;
        const normal=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
        const factor=this.kind===1?.55:(.36+.84*Math.max(0,(-.36*nx+.61*ny+.71*nz)/normal))*(this.overlay?mat.opacity:1);
        let r=c.r,g=c.g,b=c.b;
        if(attr){r*=attr.getX(ia);g*=attr.getY(ia);b*=attr.getZ(ia)}
        if(tex&&!detail){
          const tx=(uv.getX(ia)*128|0)&127,ty=((mat.map.flipY?1-uv.getY(ia):uv.getY(ia))*128|0)&127;
          const adr=(tx+ty*128)*4;
          if(tex[adr+3]){r*=tex[adr]**2/65025;g*=tex[adr+1]**2/65025;b*=tex[adr+2]**2/65025}
        }
        const red=Math.min(255,255*Math.sqrt(Math.max(0,r*factor+(tint?tint.r*glow:0))))|0;
        const green=Math.min(255,255*Math.sqrt(Math.max(0,g*factor+(tint?tint.g*glow:0))))|0;
        const blue=Math.min(255,255*Math.sqrt(Math.max(0,b*factor+(tint?tint.b*glow:0))))|0;
        const col=0xff000000|(blue<<16)|(green<<8)|red;
        if(Math.min(z,q,d)>=near){
          if(detail)this.tri(x,y,z,u,v,q,j,k,d,col,detail,
            uv.getX(ia)*rx,uv.getY(ia)*ry,uv.getX(B/3)*rx,uv.getY(B/3)*ry,uv.getX(C/3)*rx,uv.getY(C/3)*ry);
          else this.tri(x,y,z,u,v,q,j,k,d,col)
        }
        else{
          const cut=this.cut;let size=0;
          for(let edge=0;edge<3;edge++){
            const start=edge===0?C:edge===1?A:B,finish=edge===0?A:edge===1?B:C;
            const za=a[start+2],zb=a[finish+2];
            if((za>=near)!==(zb>=near)){
              const ratio=(near-za)/(zb-za);
              cut[size++]=a[start]+(a[finish]-a[start])*ratio;
              cut[size++]=a[start+1]+(a[finish+1]-a[start+1])*ratio;cut[size++]=near;
              if(detail){
                cut[size++]=(uv.getX(start/3)*(1-ratio)+uv.getX(finish/3)*ratio)*rx;
                cut[size++]=(uv.getY(start/3)*(1-ratio)+uv.getY(finish/3)*ratio)*ry
              }
            }
            if(zb>=near){
              cut[size++]=a[finish];cut[size++]=a[finish+1];cut[size++]=zb;
              if(detail){cut[size++]=uv.getX(finish/3)*rx;cut[size++]=uv.getY(finish/3)*ry}
            }
          }
          const stride=detail?5:3;
          for(let l=2*stride;l<size;l+=stride){
            const b=l-stride;
            this.tri(cut[0],cut[1],cut[2],cut[b],cut[b+1],cut[b+2],cut[l],cut[l+1],cut[l+2],col,
              detail,cut[3],cut[4],cut[b+3],cut[b+4],cut[l+3],cut[l+4])
          }
        }
      }
    }
  }
  tri(x,y,z,u,v,q,j,k,d,col,detail,s0,t0,s1,t1,s2,t2){
    const ortho=this.ortho;
    z=ortho?32-z:1/z;q=ortho?32-q:1/q;d=ortho?32-d:1/d;
    x=this.cx+x*this.fx*(ortho?1:z);y=this.cy-y*this.fy*(ortho?1:z);
    u=this.cx+u*this.fx*(ortho?1:q);v=this.cy-v*this.fy*(ortho?1:q);
    j=this.cx+j*this.fx*(ortho?1:d);k=this.cy-k*this.fy*(ortho?1:d);
    const left=Math.max(0,Math.ceil(Math.min(x,u,j))),right=Math.min(this.w-1,Math.floor(Math.max(x,u,j))),
      top=Math.max(0,Math.ceil(Math.min(y,v,k))),bottom=Math.min(this.h-1,Math.floor(Math.max(y,v,k)));
    if(left>right||top>bottom)return;
    // Interpoler u/z et v/z, puis diviser par la profondeur inverse.
    if(detail){
      s0*=z;t0*=z;s1=s1*q-s0;t1=t1*q-t0;s2=s2*d-s0;t2=t2*d-t0
    }
    u-=x;v-=y;j-=x;k-=y;q-=z;d-=z;
    const det=u*k-v*j;if(Math.abs(det)<.01)return;
    const stepA=k/det,stepB=-v/det;
    for(let row=top;row<=bottom;row++){
      let i=row*this.w+left,A=((left-x)*k-(row-y)*j)/det,B=((row-y)*u-(left-x)*v)/det;
      for(let X=left;X<=right;X++,i++,A+=stepA,B+=stepB){
        if(A<0||B<0||A+B>1)continue;
        const depth=z+q*A+d*B;
        if(depth>this.depth[i]||this.overlay){
          this.depth[i]=depth;this.surface[i]=this.kind;
          if(!detail){this.pixels[i]=col;continue}
          const inv=1/depth;
          const tx=Math.floor((s0+s1*A+s2*B)*inv)&127,ty=Math.floor(-(t0+t1*A+t2*B)*inv)&127;
          const p=(tx+ty*128)*4;
          this.pixels[i]=0xff000000|((col&255)*detail[p]/255)|
            (((col>>8&255)*detail[p+1]/255)<<8)|(((col>>16&255)*detail[p+2]/255)<<16)
        }
      }
    }
  }
  halo(o,camera){
    const p=new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    const d=-p.z;if(d<.1)return;
    const cx=this.cx+p.x*this.fx/d,cy=this.cy-p.y*this.fy/d;
    const r=Math.max(2,Math.min(75,o.scale.x*this.fx/(2*d)));
    const color=o.material.color,opacity=o.material.opacity;
    for(let y=Math.max(0,Math.floor(cy-r));y<Math.min(this.h,cy+r);y++){
      for(let x=Math.max(0,Math.floor(cx-r));x<Math.min(this.w,cx+r);x++){
        const i=y*this.w+x;
        if(this.depth[i]>1/(d-.08))continue;
        const f=1-((x-cx)**2+(y-cy)**2)/(r*r);
        if(f<=0)continue;
        const a=opacity*230*f**4,col=this.pixels[i];
        this.pixels[i]=0xff000000|(Math.min(255,(col>>16&255)+a*color.b)<<16)|
          (Math.min(255,(col>>8&255)+a*color.g)<<8)|(Math.min(255,(col&255)+a*color.r)|0)
      }
    }
  }
  shade(m,pool,lampSpace){
    if(this.ortho)return;
    const power=Math.min(1.6,this.light/19);
    for(let y=0,i=0;y<this.h;y++){
      const v=(this.cy-y)/this.fy,dy=v*v;
      for(let x=0;x<this.w;x++,i++){
        const inv=this.depth[i],kind=this.surface[i];if(!inv||kind===1||kind===3)continue;
        const dist=1/inv,col=this.pixels[i];
        const u=(x-this.cx)/this.fx;
        let beam=power*Math.max(0,1-2.55*(dy+u*u))**2*Math.max(0,1-dist/8);
        if(lampSpace){
          const a=lampSpace,px=u*dist,py=v*dist;
          const lx=a[0]*px+a[4]*py-a[8]*dist+a[12],ly=a[1]*px+a[5]*py-a[9]*dist+a[13];
          const forward=-(a[2]*px+a[6]*py-a[10]*dist+a[14]);
          beam=forward>.02?power*Math.max(0,1-2.55*(lx*lx+ly*ly)/(forward*forward))**2*Math.max(0,1-forward/8):0
        }
        let moon=0;
        if(kind===2&&pool){
          const wx=m[12]+dist*(u*m[0]+v*m[4]-m[8]),wz=m[14]+dist*(u*m[2]+v*m[6]-m[10]);
          const px=Math.floor((wx+18)*pool.width/36),pz=Math.floor((wz+13)*pool.height/26);
          if(px>=0&&pz>=0&&px<pool.width&&pz<pool.height)moon=pool.data[4*(pz*pool.width+px)+2]/255
        }
        const amb=(this.dark?.135:.78)/(1+dist*dist*.006);
        const r=Math.min(255,(col&255)*(.68*amb+.29*moon+1.35*beam));
        const g=Math.min(255,(col>>8&255)*(.91*amb+.44*moon+1.12*beam));
        const b=Math.min(255,(col>>16&255)*(amb*1.32+.67*moon+.92*beam)+2);
        this.pixels[i]=0xff000000|(b<<16)|(g<<8)|r
      }
    }
  }
}
root.HouseCanvas=HouseCanvas
})(globalThis);
