/* ---------- monsters: goblins & orcs (procedural sculpted models, geometry cached per kind) ---------- */
const MON_C={};
const MON_q=v=>v*v;
function mon_ss(a,b,v){let t=(v-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t)}
const mon_v=(x,y,z)=>new THREE.Vector3(x,y,z);
const mon_T=(x,y,z)=>new THREE.Matrix4().makeTranslation(x,y,z);
const mon_Rx=a=>new THREE.Matrix4().makeRotationX(a),mon_Ry=a=>new THREE.Matrix4().makeRotationY(a),mon_Rz=a=>new THREE.Matrix4().makeRotationZ(a);
const mon_S=(x,y,z)=>new THREE.Matrix4().makeScale(x,y==null?x:y,z==null?x:z);
function mon_mul(){const m=new THREE.Matrix4();for(let i=0;i<arguments.length;i++)m.multiply(arguments[i]);return m}
/* +Y of a part along direction d, base at p (off = distance from base to the part's origin) */
function mon_dir(p,d,off,s){const n=d.clone().normalize();return new THREE.Matrix4().compose(p.clone().addScaledVector(n,off||0),new THREE.Quaternion().setFromUnitVectors(mon_v(0,1,0),n),mon_v(s||1,s||1,s||1))}

/* procedural textures (once, neutral so the material colour reads) */
const MON_TEX=(()=>{
 const mk=(n,fn)=>{const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d');fn(x,n);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t};
 const R=Math.random,wrap=(n,f)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)f(i*n,j*n)};
 const blot=(x,n,cnt,r0,r1,cols)=>{for(let k=0;k<cnt;k++){const px=R()*n,py=R()*n,r=r0+R()*(r1-r0),c=cols[(R()*cols.length)|0];wrap(n,(ox,oy)=>{const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,r);g.addColorStop(0,c);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px+ox-r,py+oy-r,r*2,r*2)})}};
 const lines=(x,n,cnt,len,col,w)=>{x.strokeStyle=col;x.lineWidth=w;for(let k=0;k<cnt;k++){let px=R()*n,py=R()*n,a=R()*6.28;wrap(n,(ox,oy)=>{x.beginPath();x.moveTo(px+ox,py+oy);let qx=px,qy=py,b=a;for(let s=0;s<4;s++){b+=(R()-.5)*.9;qx+=Math.cos(b)*len/4;qy+=Math.sin(b)*len/4;x.lineTo(qx+ox,qy+oy)}x.stroke()})}};
 return {
  skin:mk(128,(x,n)=>{x.fillStyle='#ece8e0';x.fillRect(0,0,n,n);
   blot(x,n,60,10,28,['rgba(110,100,80,.13)','rgba(150,100,90,.1)','rgba(255,250,235,.12)']);
   blot(x,n,90,2,5,['rgba(90,75,55,.1)','rgba(255,245,230,.08)'])}),
  grime:mk(128,(x,n)=>{x.fillStyle='#d8d4cc';x.fillRect(0,0,n,n);
   for(let k=0;k<1400;k++){const v=(R()*60)|0;x.fillStyle=`rgba(${v},${v},${v},${.06+R()*.1})`;x.fillRect(R()*n,R()*n,1+R()*2,1+R()*2)}
   blot(x,n,40,6,22,['rgba(40,30,20,.25)','rgba(255,250,240,.12)']);lines(x,n,40,20,'rgba(30,25,20,.3)',1)}),
  rust:mk(128,(x,n)=>{x.fillStyle='#d0d0cc';x.fillRect(0,0,n,n);
   blot(x,n,50,3,14,['rgba(140,70,30,.35)','rgba(110,55,25,.3)','rgba(60,40,30,.3)']);
   for(let k=0;k<900;k++){x.fillStyle=`rgba(${(R()*90)|0},${(R()*50)|0},20,${.1+R()*.2})`;x.fillRect(R()*n,R()*n,1,1)}
   lines(x,n,50,24,'rgba(255,255,255,.25)',1)})};
})();
const MON_MAT={
 gear:new THREE.MeshStandardMaterial({vertexColors:true,map:MON_TEX.grime,roughness:.88,side:THREE.DoubleSide}),
 metal:new THREE.MeshStandardMaterial({vertexColors:true,map:MON_TEX.rust,metalness:.6,roughness:.48,side:THREE.DoubleSide}),
 gold:new THREE.MeshStandardMaterial({vertexColors:true,metalness:.9,roughness:.3,side:THREE.DoubleSide}),
 cape:new THREE.MeshStandardMaterial({color:0x7a1612,map:MON_TEX.grime,roughness:.92,side:THREE.DoubleSide}),
 eye:{}};
function mon_eyeMat(c){return MON_MAT.eye[c]||(MON_MAT.eye[c]=new THREE.MeshBasicMaterial({color:c}))}

/* smooth normals across duplicated seam/pole vertices */
function mon_norm(g){g.computeVertexNormals();const p=g.attributes.position,n=g.attributes.normal,map={};
 for(let i=0;i<p.count;i++){const k=Math.round(p.getX(i)*2e4)+'_'+Math.round(p.getY(i)*2e4)+'_'+Math.round(p.getZ(i)*2e4);(map[k]||(map[k]=[])).push(i)}
 for(const k in map){const a=map[k];if(a.length<2)continue;let x=0,y=0,z=0;for(const i of a){x+=n.getX(i);y+=n.getY(i);z+=n.getZ(i)}const l=Math.hypot(x,y,z)||1;for(const i of a)n.setXYZ(i,x/l,y/l,z/l)}
 return g}
/* catmull-rom interpolation of key rows [t, ...values] */
function mon_cr(a,b,c,d,u){const u2=u*u,u3=u2*u;return .5*(2*b+(-a+c)*u+(2*a-5*b+4*c-d)*u2+(-a+3*b-3*c+d)*u3)}
function mon_keys(K,t){let i=0;while(i<K.length-2&&t>K[i+1][0])i++;
 const k0=K[Math.max(0,i-1)],k1=K[i],k2=K[i+1],k3=K[Math.min(K.length-1,i+2)],u=Math.min(1,Math.max(0,(t-k1[0])/((k2[0]-k1[0])||1))),o=[];
 for(let j=1;j<7;j++)o.push(mon_cr(k0[j]||0,k1[j]||0,k2[j]||0,k3[j]||0,u));return o}
/* sculpted blob: sphere re-mapped along Y by key rows [t, y, rx, rFront(+z), rBack(-z), zOff, xOff] (t: 0 bottom pole .. 1 top pole) */
const MON_P=new THREE.Vector3();
function mon_blob(K,ws,hs,hook){const g=new THREE.SphereGeometry(1,ws,hs),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),t=1-Math.acos(Math.max(-1,Math.min(1,y)))/PI,s=Math.hypot(x,z),dx=s>1e-6?x/s:0,dz=s>1e-6?z/s:0,k=mon_keys(K,t);
  const rx=Math.max(0,k[1]),rz=Math.max(0,dz>0?k[2]:k[3]);MON_P.set(k[5]+dx*rx,k[0],k[4]+dz*rz);
  if(hook)hook(MON_P,t,dx,dz,k);p.setXYZ(i,MON_P.x,MON_P.y,MON_P.z)}
 if(K[0][1]>K[K.length-1][1]){const a=g.index.array;for(let i=0;i<a.length;i+=3){const t=a[i+1];a[i+1]=a[i+2];a[i+2]=t}}
 return mon_norm(g)}
function mon_ring(y0,y1,rx,rf,rb,z,hook,ws,hs){return mon_blob([[0,y0,rx*.7,rf*.7,rb*.7,z],[.12,y0,rx,rf,rb,z],[.88,y1,rx,rf,rb,z],[1,y1,rx*.7,rf*.7,rb*.7,z]],ws||10,hs||5,hook)}
function mon_ell(sx,sy,sz,w,h){const g=new THREE.SphereGeometry(1,w||8,h||6);g.scale(sx,sy,sz);return g}
/* merge parts [{g, m:Matrix4, c:hex, uv}] into one indexed geometry with vertex colours */
function mon_merge(parts){let n=0;for(const q of parts)n+=q.g.attributes.position.count;
 const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=new Float32Array(n*3),I=[],v=new THREE.Vector3(),nm=new THREE.Matrix3(),col=new THREE.Color();let o=0;
 for(const q of parts){const g=q.g,p=g.attributes.position,nn=g.attributes.normal,uu=g.attributes.uv,cc=g.attributes.color,m=q.m||new THREE.Matrix4(),us=q.uv||1;nm.getNormalMatrix(m);col.set(q.c==null?0xffffff:q.c);
  for(let i=0;i<p.count;i++){const j=o+i;v.fromBufferAttribute(p,i).applyMatrix4(m);P[j*3]=v.x;P[j*3+1]=v.y;P[j*3+2]=v.z;
   v.fromBufferAttribute(nn,i).applyMatrix3(nm).normalize();N[j*3]=v.x;N[j*3+1]=v.y;N[j*3+2]=v.z;
   if(uu){U[j*2]=uu.getX(i)*us;U[j*2+1]=uu.getY(i)*us}
   if(cc&&q.c==null){C[j*3]=cc.getX(i);C[j*3+1]=cc.getY(i);C[j*3+2]=cc.getZ(i)}else{C[j*3]=col.r;C[j*3+1]=col.g;C[j*3+2]=col.b}}
  const s=I.length;if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)I.push(a[i]+o)}else for(let i=0;i<p.count;i++)I.push(o+i);
  if(m.determinant()<0)for(let i=s;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}
  o+=p.count}
 const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(P,3));out.setAttribute('normal',new THREE.BufferAttribute(N,3));out.setAttribute('uv',new THREE.BufferAttribute(U,2));out.setAttribute('color',new THREE.BufferAttribute(C,3));out.setIndex(I);
 out.computeBoundingSphere();out.userData.keep=1;return out}
/* per-vertex colour (baked occlusion / tint) */
function mon_vcol(g,fn){const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const r=fn(p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i),i);c[i*3]=r[0];c[i*3+1]=r[1];c[i*3+2]=r[2]}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
let MON_R=1;
const mon_up=(k)=>(x,y,z,nx,ny)=>{const f=1-k+k*(ny*.5+.5);return [f,f,f]};
const mon_mirror=g=>mon_merge([{g,m:mon_S(-1,1,1)}]);
function mon_clampY(g,y){const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)<y)p.setY(i,y);g.computeVertexNormals();return g}
/* raycast helper against a geometry (rays from inside, first hit) */
function mon_hitter(geo){const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),rc=new THREE.Raycaster();m.updateMatrixWorld();
 return (o,d)=>{rc.set(o,d.clone().normalize());const h=rc.intersectObject(m);return h.length?h[0]:null}}
/* points on a surface around the vertical axis (x=0,z=cz): y = yf(angle) */
function mon_loop(hit,cz,yf,a0,a1,steps,closed){const pts=[];for(let i=0;i<(closed?steps:steps+1);i++){const a=a0+(a1-a0)*i/steps,y=yf(a),d=mon_v(Math.sin(a),0,Math.cos(a)),h=hit(mon_v(0,y,cz),d);if(h)pts.push({p:h.point.clone(),n:d.clone().lerp(h.face.normal,.5).normalize()})}return pts}
/* box-section strap following surface points */
function mon_ribbon(pts,w,th,closed,off){const N=pts.length,L=closed?N:N-1,P=[],I=[],cs=[];
 for(let i=0;i<N;i++){const a=pts[closed?(i-1+N)%N:Math.max(0,i-1)].p,c=pts[closed?(i+1)%N:Math.min(N-1,i+1)].p,tg=c.clone().sub(a).normalize(),n=pts[i].n.clone();n.addScaledVector(tg,-n.dot(tg)).normalize();
  const bn=new THREE.Vector3().crossVectors(tg,n).normalize(),p0=pts[i].p.clone().addScaledVector(n,off==null?.003:off);
  cs.push([p0.clone().addScaledVector(bn,-w/2),p0.clone().addScaledVector(bn,w/2),p0.clone().addScaledVector(bn,w/2).addScaledVector(n,th),p0.clone().addScaledVector(bn,-w/2).addScaledVector(n,th)])}
 for(let f=1;f<4;f++){const b0=P.length/3;for(let i=0;i<N;i++){const A=cs[i][f],B=cs[i][(f+1)%4];P.push(A.x,A.y,A.z,B.x,B.y,B.z)}
  for(let i=0;i<L;i++){const j=(i+1)%N,a=b0+i*2,b=a+1,c=b0+j*2,d=c+1;I.push(a,b,c,b,d,c)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
/* hanging cloth / leather flap: top edge at y=0, hangs to -h, faces +z */
function mon_flap(w,h,curve,rag,ws,hs){const g=new THREE.PlaneGeometry(w,h,ws||4,hs||4),p=g.attributes.position;g.translate(0,-h/2,0);
 for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i);const v=-y/h;if(v>.99&&rag)y-=Math.random()*h*rag;p.setXYZ(i,x*(1+v*.12),y,-curve*x*x+.012*Math.sin(x*45+v*4)*v+.01*v)}
 g.computeVertexNormals();return g}
/* sheet conforming to a surface: grid over angle a0..a1 and height y0..y1, pushed out by off(u,v,a) */
function mon_sheet(hit,cz,y0,y1,a0,a1,ws,hs,off,yf){const g=new THREE.PlaneGeometry(1,1,ws,hs),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=.5-p.getY(i),a=a0+(a1-a0)*u,y=yf?yf(u,v):y1+(y0-y1)*v,d=mon_v(Math.sin(a),0,Math.cos(a)),h=hit(mon_v(0,y,cz),d);
  const P=h?h.point.clone():mon_v(d.x*.05,y,cz+d.z*.05),n=h?d.clone().lerp(h.face.normal,.5).normalize():d;P.addScaledVector(n,off(u,v,a));p.setXYZ(i,P.x,P.y,P.z)}
 g.computeVertexNormals();return g}
/* spiky fur hook (radial jitter) */
const mon_fur=(amp,f)=>(v,t,dx,dz)=>{const a=Math.atan2(dx,dz),n=Math.sin(a*f+t*9)*Math.sin(a*f*.63-t*17+1.3)+.5*Math.sin(a*f*2.3+t*31);const r=amp*n;v.x+=dx*r;v.z+=dz*r;v.y+=amp*.6*Math.sin(a*f*1.7+t*5)}

/* ---- head sculpt ---- */
function mon_headPos(orc,d,out){const x=d.x,y=d.y,z=d.z,fr=Math.max(0,z),E=Math.exp,q=MON_q;let R=1;
 R+=(orc?.2:.16)*E(-q((y-(orc?.24:.19)-.2*Math.abs(x))/(orc?.11:.085)))*mon_ss(.3,.75,z)*(1-.35*x*x);
 for(const s of[-1,1]){
  R-=(orc?.1:.14)*E(-(q(x-s*.35)/.018+q(y-.1)/.011))*fr;
  R+=(orc?.08:.085)*E(-(q(x-s*.56)/.02+q(y+.1)/.014))*fr;
  if(!orc){R-=.07*E(-(q(x-s*.55)/.025+q(y+.4)/.02))*fr;R+=.03*E(-(q(x-s*.42)/.01+q(y+.36)/.004))*fr}
  R-=.035*E(-(q(x-s*.82)/.03+q(y-.35)/.03))}
 R-=.05*E(-q((y+.45)/.05))*mon_ss(.5,.85,z)*E(-x*x/.3);
 R+=.04*E(-q((y+.38)/.06))*mon_ss(.6,.9,z)*E(-x*x/.08);
 if(orc)R+=.1*E(-q((y+.72)/.16))*mon_ss(0,.6,z);
 else{R+=.13*E(-(x*x/.02+q(y+.78)/.03))*fr;R+=.012*Math.sin(y*55)*mon_ss(.38,.5,y)*(1-mon_ss(.64,.78,y))*fr}
 const sx=orc?.13:.116,sy=orc?.13:.134,sz=orc?.135:.132;let X=x*R*sx,Y=y*R*sy,Z=z*R*sz;
 if(orc&&y>0)Y*=1-.22*y;if(orc)Z+=.018*fr*mon_ss(.4,-.2,y);if(z<0){Z*=orc?1.05:1.24;if(!orc)Y+=.025*(-z)*mon_ss(-.4,.4,y)}
 if(orc&&y<-.15){const k=mon_ss(-.15,-.75,y);X*=1+.3*k;Z+=.03*k*fr}
 if(!orc&&y<-.2)X*=1-.28*mon_ss(-.2,-.9,y);
 MON_R=R;return out.set(X,Y,Z+.03)}
function mon_surf(orc,dx,dy){const d=mon_v(dx,dy,Math.sqrt(Math.max(0,1-dx*dx-dy*dy)));return mon_headPos(orc,d,new THREE.Vector3())}

function mon_geo(kind){
 if(MON_C[kind])return MON_C[kind];
 const orc=kind==='orc',W=orc?1.35:1,G={};MON_C[kind]=G;
 const Lt=G.Lt=orc?.25:.24,Ls=orc?.205:.215,a=G.a=orc?.12:.3,drop=.5-(Lt+Ls)*Math.cos(a);
 const Lu=G.Lu=.24,Lf=.2,FB=G.fb=orc?-.22:-.3,HC=G.hc=-.26,SP=G.splay=orc?.1:.06;G.az=orc?.02:.03;
 const C={leather:0x4e3624,leatherD:0x2e2018,cloth:orc?0x3c3026:0x5c4a30,rag:0x7a6848,bone:0xd8cba8,claw:0x2a2018,tooth:0xd6c890,mouth:0x080303,pupil:0x050101,wood:0x4a3020,fur:orc?0x3a2c20:0x463626,hair:0x141010,iron:0x55575c,steel:0x96948c,gold:0xd8a840,gem:0xc01010};
 const sk=[],gr=[],mt=[];
 /* ---- torso ---- */
 const TK=orc?[[0,.4,0,0,0,0],[.08,.42,.13,.1,.1,0],[.2,.48,.19,.135,.12,.01],[.38,.62,.19,.155,.12,.03],[.55,.76,.22,.15,.13,.045],[.72,.9,.27,.155,.16,.06],[.85,.99,.31,.135,.19,.06],[.93,1.06,.2,.11,.16,.08],[.98,1.12,.13,.09,.1,.1],[1,1.15,0,0,0,.11]]
  :[[0,.4,0,0,0,0],[.08,.42,.1,.07,.08,0],[.2,.47,.145,.1,.1,0],[.38,.6,.125,.11,.08,.012],[.55,.74,.15,.1,.1,.03],[.72,.87,.18,.095,.15,.055],[.85,.96,.225,.085,.15,.065],[.93,1.03,.13,.075,.11,.08],[.98,1.09,.065,.055,.06,.1],[1,1.12,0,0,0,.11]];
 const E=Math.exp,q=MON_q;
 const torso=mon_blob(TK,orc?18:16,16,(v,t,dx,dz)=>{const fr=Math.max(0,dz),bk=Math.max(0,-dz),ax=Math.abs(dx);let r=0;
  if(orc){r+=.04*E(-q((t-.72)/.08))*E(-q((ax-.42)/.3))*fr;r-=.014*E(-dx*dx/.01)*mon_ss(.55,.65,t)*(1-mon_ss(.8,.88,t))*fr;
   r+=.009*Math.abs(Math.sin(t*42))*E(-dx*dx/.1)*mon_ss(.33,.4,t)*(1-mon_ss(.58,.64,t))*fr;r+=.03*E(-q((t-.62)/.1))*mon_ss(.6,.85,ax);
   r+=.02*E(-q((t-.75)/.08))*E(-q((ax-.5)/.25))*bk;r+=.03*E(-q((t-.84)/.06))*mon_ss(.75,.98,ax);r-=.012*E(-dx*dx/.006)*mon_ss(.3,.9,t)*bk}
  else{r+=.006*Math.sin(t*78)*mon_ss(.48,.55,t)*(1-mon_ss(.72,.8,t))*mon_ss(.2,.7,ax)*(dz>-.4?1:0);
   r+=.007*Math.max(0,Math.sin(t*95))*mon_ss(.3,.4,t)*(1-mon_ss(.86,.92,t))*mon_ss(-.88,-1,dz);
   r+=.025*E(-q((t-.38)/.09))*fr*E(-dx*dx/.4);r+=.008*E(-q((t-.86)/.025))*fr*mon_ss(.1,.4,ax);
   r+=.016*E(-q((t-.76)/.07))*E(-q((ax-.55)/.22))*bk;r+=.025*E(-q((t-.84)/.06))*mon_ss(.75,.98,ax)}
  v.x+=dx*r;v.z+=dz*r});
 mon_vcol(torso,(x,y,z,nx,ny,nz)=>{const f=(.74+.26*mon_ss(.41,.58,y))*(.84+.16*(ny*.5+.5))*(1-.18*mon_ss(.6,.95,Math.abs(nx))*mon_ss(.78,.86,y)*(1-mon_ss(.93,1,y)));return [f,f*.98,f*.96]});
 sk.push({g:torso,uv:2});
 const hitT=mon_hitter(torso),cz=.03;
 /* belt + flaps */
 const beltY=orc?.52:.5,bw=orc?.065:.035;
 gr.push({g:mon_ribbon(mon_loop(hitT,cz,()=>beltY,0,PI*2,20,true),bw,orc?.014:.008,true),c:C.leatherD});
 const fz=hitT(mon_v(0,beltY-bw/2,cz),mon_v(0,0,1)).point.z,bz=hitT(mon_v(0,beltY-bw/2,cz),mon_v(0,0,-1)).point.z;
 gr.push({g:mon_flap(orc?.17:.14,orc?.2:.17,orc?1.6:2.4,.25),m:mon_mul(mon_T(0,beltY-bw*.3,fz+.008),mon_Rx(-.05)),c:C.cloth});
 gr.push({g:mon_flap(orc?.24:.18,orc?.24:.21,orc?1.2:2,.3),m:mon_mul(mon_T(0,beltY-bw*.3,bz-.008),mon_Ry(PI),mon_Rx(-.08)),c:C.cloth});
 if(orc){/* leather tassets with iron studs, chest cross straps, buckle */
  for(const s of[-1,1]){const an=s*1.05,h=hitT(mon_v(0,beltY,cz),mon_v(Math.sin(an),0,Math.cos(an))).point,m=mon_mul(mon_T(h.x,beltY-bw*.2,h.z),mon_Ry(an),mon_T(0,0,.012),mon_Rx(-.22));
   gr.push({g:mon_flap(.16,.17,1.4,.05,3,3),m,c:C.leather});
   for(const[sx,sy]of[[-.045,-.05],[.045,-.05],[0,-.12]])mt.push({g:mon_ell(.011,.011,.008,4,3),m:mon_mul(m,mon_T(sx,sy,.006+.0)),c:C.iron})}
  for(const s of[-1,1])gr.push({g:mon_ribbon(mon_loop(hitT,cz,an=>.79+s*.17*Math.sin(an),0,PI*2,20,true),.04,.01,true),c:C.leather});
  mt.push({g:new THREE.TorusGeometry(.03,.009,4,10),m:mon_T(0,.79,hitT(mon_v(0,.79,cz),mon_v(0,0,1)).point.z+.018),c:C.iron});
  mt.push({g:new THREE.BoxGeometry(.085,.075,.018,2,2,1),m:mon_T(0,beltY,fz+.016),c:C.iron});
  mt.push({g:new THREE.TorusGeometry(.022,.006,4,8),m:mon_T(0,beltY,fz+.026),c:0x3a3a3e});
 }else{/* bandolier, pouch, buckle */
  gr.push({g:mon_ribbon(mon_loop(hitT,cz,an=>.76+.15*Math.sin(an),0,PI*2,26,true),.022,.006,true),c:C.leather});
  const ph=hitT(mon_v(0,beltY,cz),mon_v(Math.sin(-1.15),0,Math.cos(-1.15))).point;
  gr.push({g:mon_blob([[0,-.035,0,0,0],[.15,-.03,.03,.02,.012],[.8,.02,.034,.022,.012],[1,.03,0,0,0]],10,6),m:mon_mul(mon_T(ph.x*1.08,beltY-.045,ph.z*1.08),mon_Ry(-1.15)),c:C.leather});
  gr.push({g:mon_ell(.032,.012,.02,8,4),m:mon_mul(mon_T(ph.x*1.1,beltY-.012,ph.z*1.1),mon_Ry(-1.15)),c:C.leatherD});
  mt.push({g:new THREE.BoxGeometry(.04,.04,.01),m:mon_T(0,beltY,fz+.012),c:0x6a6050});
 }
 G.torsoSkin=mon_merge(sk);G.torsoGear=mon_merge(gr);G.torsoMetal=mon_merge(mt);
 /* goblin bone necklace (optional per instance) */
 if(!orc){const pts=mon_loop(hitT,.05,an=>1.0+.06*(1-Math.cos(an))*.5+.035*(1-Math.cos(an)),0,PI*2,20,true),np=[{g:mon_ribbon(pts,.006,.005,true,.002),c:0x2a1e14}];
  for(let i=-2;i<=2;i++){const an=i*.32,h=hitT(mon_v(0,1.0,.05),mon_v(Math.sin(an),0,Math.cos(an)));if(!h)continue;const p=h.point;np.push({g:new THREE.ConeGeometry(.007,.032,5),m:mon_dir(mon_v(p.x,p.y-.004,p.z+.01),mon_v(0,-1,.25),.016),c:C.bone})}
  G.neck=mon_merge(np)}
 /* fur mantle (orc random / bosses) */
 G.fur=mon_merge([{g:mon_sheet(hitT,cz,orc?.84:.86,1.1,PI*.28,PI*1.72,orc?18:16,4,(u,v,a)=>{const k=Math.sin(PI*Math.min(1,v*1.15))*mon_ss(0,.12,Math.min(u,1-u));return (orc?.02:.016)+(orc?.03:.022)*k*(.75+.25*Math.cos(a))+(orc?.012:.009)*Math.sin(a*23+v*9)*Math.sin(a*11-v*5)*(.4+v)},
  (u,v)=>{const y=1.1-(1.1-(orc?.84:.85))*v;return v>.99?y-.05*Math.abs(Math.sin(u*PI*14)*Math.sin(u*PI*6+1)):y}),c:C.fur}]);
 /* cape (bosses) */
 {const top=orc?1.0:.97,H=orc?.85:.75,hw=orc?.24:.18,g=new THREE.PlaneGeometry(1,1,8,10),p=g.attributes.position;
  const bk0=hitT(mon_v(0,top-.1,cz),mon_v(0,0,-1)).point.z;
  for(let i=0;i<p.count;i++){const u=p.getX(i)*2,v=.5-p.getY(i),y0=top-v*H*(1+(v>.99?Math.random()*.08:0)),an=u*1.25,d=mon_v(Math.sin(an),0,-Math.cos(an));
   const h=y0>.42?hitT(mon_v(0,y0,cz),d):null;let P;const free=mon_v(u*hw*(1+.7*v),y0,bk0-.03-.16*v*v+.35*u*u*hw*(1-v));
   if(h){const s=h.point.clone().addScaledVector(d,.018);P=s.lerp(free,mon_ss(0,.5,v));const r=Math.hypot(P.x,P.z-cz),rh=Math.hypot(h.point.x,h.point.z-cz)+.015;if(r<rh){P.x*=rh/r;P.z=cz+(P.z-cz)*rh/r}}else P=free;
   P.z+=.014*Math.sin(u*7.5+1)*v;p.setXYZ(i,P.x,P.y,P.z)}
  g.computeVertexNormals();g.userData.keep=1;G.cape=g}
 /* ---- legs ---- */
 const thK=orc?[[0,-Lt-.03,0,0,0],[.1,-Lt-.01,.06,.065,.058],[.35,-Lt*.7,.072,.08,.068],[.65,-Lt*.35,.088,.095,.084],[.88,-.01,.095,.09,.09,0,-.006],[1,.06,0,0,0]]
  :[[0,-Lt-.03,0,0,0],[.1,-Lt-.01,.034,.038,.034],[.35,-Lt*.7,.038,.044,.04],[.65,-Lt*.35,.046,.05,.046],[.88,-.01,.054,.05,.05,0,-.004],[1,.05,0,0,0]];
 const thigh=mon_blob(thK,9,8,(v,t,dx,dz)=>{v.z+=(orc?.016:.01)*E(-q((t-.14)/.07))*Math.max(0,dz)});
 G.thighL=mon_vcol(mon_merge([{g:thigh}]),(x,y,z,nx,ny)=>{const f=(.86+.14*(ny*.5+.5))*(.8+.2*mon_ss(-.02,-.08,y));return [f,f,f]});G.thighR=mon_mirror(G.thighL);
 const shK=orc?[[0,-Ls-.015,0,0,0],[.12,-Ls,.045,.05,.05],[.4,-Ls*.62,.05,.054,.066],[.72,-Ls*.28,.06,.062,.08],[.9,-.005,.064,.07,.064],[1,.035,0,0,0]]
  :[[0,-Ls-.015,0,0,0],[.12,-Ls,.023,.025,.025],[.4,-Ls*.62,.026,.027,.034],[.72,-Ls*.28,.033,.033,.044],[.9,-.005,.036,.042,.036],[1,.03,0,0,0]];
 const MF=mon_mul(mon_T(0,-Ls,0),mon_Rx(-a)),lsk=[{g:mon_blob(shK,9,8,(v,t,dx,dz)=>{v.z+=.006*E(-q((t-.5)/.2))*Math.max(0,dz)})}],lgr=[];
 if(orc){/* leather boot with fur trim */
  const boot=mon_clampY(mon_merge([{g:mon_blob([[0,-.08,0,0,0],[.1,-.07,.05,.034,.05],[.4,0,.058,.04,.068],[.75,.09,.064,.036,.04],[.92,.15,.055,.03,.028],[1,.165,0,0,0]],10,7),m:mon_mul(mon_T(0,-drop+.036,.0),mon_Rx(PI/2))}]),-drop);
  lgr.push({g:boot,m:MF,c:C.leather});
  lgr.push({g:mon_ring(-Ls-.03,-Ls*.5,.066,.07,.08,0,(v,t)=>{const r=.004*Math.sin(t*30);v.x*=1+r*8;v.z*=1+r*8},8,5),c:C.leather});
  lgr.push({g:mon_ring(-Ls*.56,-Ls*.4,.082,.088,.095,0,mon_fur(.012,9),8,3),c:C.fur});
 }else{/* bare clawed foot with rag wrap */
  const foot=mon_clampY(mon_merge([{g:mon_blob([[0,-.055,0,0,0],[.12,-.045,.025,.02,.03],[.4,0,.03,.024,.038],[.7,.055,.034,.02,.024],[.9,.09,.032,.016,.016],[1,.1,0,0,0]],10,8),m:mon_mul(mon_T(0,-drop+.02,0),mon_Rx(PI/2))}]),-drop);
  lsk.push({g:foot,m:MF});
  const toeK=[[0,-.004,0,0,0],[.15,0,.011,.01,.01],[.55,.028,.0105,.009,.009],[.8,.045,.008,.007,.007],[1,.056,0,0,0]],toe=mon_blob(toeK,5,4);
  for(const tx of[-.022,0,.021]){const p=mon_v(tx,-drop+.011,.075),d=mon_v(tx*2.2,-.12,1),mm=mon_dir(p,d,0);lsk.push({g:toe,m:mon_mul(MF,mm)});
   const tip=p.clone().addScaledVector(d.clone().normalize(),.054);lgr.push({g:new THREE.ConeGeometry(.0055,.024,4),m:mon_mul(MF,mon_dir(tip,mon_v(tx,-.6,1),.01)),c:C.claw})}
  lgr.push({g:mon_ring(-Ls-.012,-Ls+.06,.031,.033,.034,0,(v,t,dx,dz)=>{const r=.0035*Math.sin(t*26+Math.atan2(dx,dz)*1.2);v.x+=dx*r;v.z+=dz*r}),c:C.rag});
 }
 G.lowL=mon_vcol(mon_merge(lsk),mon_up(.2));G.lowR=mon_mirror(G.lowL);G.lowGL=mon_merge(lgr);G.lowGR=mon_mirror(G.lowGL);
 /* ---- arms ---- */
 const uK=orc?[[0,-Lu-.03,0,0,0],[.1,-Lu-.01,.05,.055,.055],[.3,-Lu*.75,.056,.072,.06],[.55,-Lu*.45,.06,.078,.064],[.78,-Lu*.12,.08,.08,.084,0,-.02],[.9,.03,.09,.078,.086,0,-.045],[1,.08,0,0,0,0,-.05]]
  :[[0,-Lu-.03,0,0,0],[.1,-Lu-.01,.027,.029,.031],[.3,-Lu*.75,.029,.035,.032],[.55,-Lu*.45,.031,.035,.033],[.78,-Lu*.12,.042,.041,.043,0,-.016],[.9,.02,.047,.041,.046,0,-.032],[1,.055,0,0,0,0,-.036]];
 const upper=mon_blob(uK,9,9,(v,t,dx,dz)=>{if(orc){v.z+=.014*E(-q((t-.42)/.12))*Math.max(0,dz);v.x+=.008*E(-q((t-.6)/.15))*dx}});
 G.upL=mon_vcol(mon_merge([{g:upper}]),(x,y,z,nx,ny)=>{const f=(.84+.16*(ny*.5+.5))*(1-.15*mon_ss(-.05,-.25,nx)*mon_ss(-.15,.0,y));return [f,f,f]});G.upR=mon_mirror(G.upL);
 const fK=orc?[[0,-Lf-.035,0,0,0],[.1,-Lf-.012,.04,.034,.036],[.35,-Lf*.65,.05,.045,.048],[.68,-Lf*.3,.064,.058,.06],[.88,-.01,.062,.055,.06],[1,.04,0,0,0]]
  :[[0,-Lf-.04,0,0,0],[.1,-Lf-.018,.019,.016,.018],[.35,-Lf*.65,.024,.022,.024],[.68,-Lf*.3,.031,.028,.03],[.88,-.01,.03,.026,.03],[1,.03,0,0,0]];
 const fore=mon_blob(fK,8,7,(v,t,dx,dz)=>{v.z-=(orc?.012:.008)*E(-q((t-.9)/.06))*Math.max(0,-dz)});
 const ft=orc?.0135:.009,hr=G.hr=orc?.021:.012,sp=orc?.028:.018;
 /* right: fist around the weapon handle (built in wpn frame, handle along +Z, back of hand outward = -x) */
 const MW=mon_mul(mon_T(0,HC,0),mon_Rx(-FB)),fsk=[{g:fore}],fgr=[],R0=hr+ft*.55;
 fsk.push({g:mon_ell(ft*1.15,ft*2.9,sp*2.05,7,5),m:mon_mul(MW,mon_T(-hr-ft*.1,hr*.7+ft*1.7,0),mon_Rz(-.4))});
 const fing=new THREE.TorusGeometry(R0,ft*.62,4,7,4.1);
 for(let i=0;i<4;i++){const z=(i-1.5)*sp,sc=i===0?.88:1;fsk.push({g:fing,m:mon_mul(MW,mon_T(0,0,z),mon_Rz(2.85),mon_S(sc,sc,1))});
  const ka=3.5;fsk.push({g:mon_ell(ft*.7,ft*.7,ft*.72,4,3),m:mon_mul(MW,mon_T(Math.cos(ka)*(R0+ft*.35),Math.sin(ka)*(R0+ft*.35),z))});
  const ea=2.85+4.1,tp=mon_v(Math.cos(ea)*R0,Math.sin(ea)*R0,z);fgr.push({g:new THREE.ConeGeometry(ft*.42,ft*1.6,4),m:mon_mul(MW,mon_dir(tp,mon_v(-Math.sin(ea),Math.cos(ea),0),ft*.5)),c:C.claw})}
 fsk.push({g:new THREE.TorusGeometry(R0,ft*.7,4,5,2.2),m:mon_mul(MW,mon_T(0,0,2*sp+ft*.3),mon_Rz(-.3))});
 fsk.push({g:mon_ell(ft*.9,ft*1.4,ft*1.6,5,4),m:mon_mul(MW,mon_T(hr*.6,hr+ft*.9,1.7*sp))});
 /* left: open clawed hand, palm toward the body (-x) */
 const lsk2=[{g:fore}],lgr2=[],FL=orc?.085:.1,fr=ft*1.05;
 lsk2.push({g:mon_ell(ft*1.6,ft*3.8,sp*2.2,7,5),m:mon_T(0,-Lf-ft*2.6,0)});
 const fgK=c=>[[0,-FL-.004,0,0,0,0,-c],[.12,-FL,fr*.75,fr*.75,fr*.75,0,-c*.95],[.4,-FL*.6,fr*.92,fr*.92,fr*.92,0,-c*.5],[.62,-FL*.38,fr*1.12,fr*1.1,fr*1.1,0,-c*.22],[.85,-FL*.1,fr,fr,fr,0,-.002],[1,.006,0,0,0]];
 const fgr0=mon_blob(fgK(FL*.5),5,6),thb=mon_blob(fgK(FL*.3),5,5);
 for(let i=0;i<4;i++){const z=(i-1.5)*sp*1.1,rx=(i-1.5)*.1,m=mon_mul(mon_T(ft*.2,-Lf-ft*5.2,z),mon_Rx(rx),mon_S(1,i===0?.82:i===3?.95:1,1));lsk2.push({g:fgr0,m});
  lgr2.push({g:new THREE.ConeGeometry(fr*.62,fr*2.6,4),m:mon_mul(m,mon_dir(mon_v(-FL*.5,-FL-.002,0),mon_v(-.9,-1,0),fr*1.1)),c:C.claw})}
 {const m=mon_mul(mon_T(-ft*.5,-Lf-ft*3.4,2.0*sp),mon_Rx(-.6),mon_Rz(.25),mon_S(1,.7,1));lsk2.push({g:thb,m});lgr2.push({g:new THREE.ConeGeometry(fr*.62,fr*2.4,4),m:mon_mul(m,mon_dir(mon_v(-FL*.3,-FL,0),mon_v(-.6,-1,0),fr))  ,c:C.claw})}
 /* wrist wraps / bracers */
 const wrap=orc?mon_ring(-Lf*.92,-Lf*.38,.056,.05,.054,0,(v,t)=>{const r=1+.05*Math.sin(t*28);v.x*=r;v.z*=r}):mon_ring(-Lf*.95,-Lf*.68,.027,.023,.025,0,(v,t,dx,dz)=>{const r=.003*Math.sin(t*22+Math.atan2(dx,dz));v.x+=dx*r;v.z+=dz*r});
 fgr.push({g:wrap,c:orc?C.leather:C.rag});lgr2.push({g:wrap,c:orc?C.leather:C.rag});
 G.foreR=mon_vcol(mon_merge(fsk),mon_up(.22));G.foreGR=mon_merge(fgr);G.foreL=mon_vcol(mon_merge(lsk2),mon_up(.22));G.foreGL=mon_merge(lgr2);
 if(orc){const bm=[];for(const yy of[-Lf*.62])bm.push({g:mon_ring(yy-.008,yy+.008,.061,.056,.059,0,null,10,3),c:C.iron});G.foreM=mon_merge(bm)}
 /* pauldron (orc: left always; boss: both, spiked) */
 const paul=spikes=>{const P=[],shell=(sx,sy,sz)=>{const g=new THREE.SphereGeometry(1,10,4,0,PI*2,0,PI*.48);g.scale(sx,sy,sz);return mon_norm(g)};
  P.push({g:shell(.108,.075,.112),m:mon_mul(mon_T(-.012,.04,0),mon_Rz(-.25)),c:C.iron});
  P.push({g:shell(.1,.06,.106),m:mon_mul(mon_T(.006,-.01,0),mon_Rz(-.5)),c:0x4a4c50});
  P.push({g:shell(.094,.05,.1),m:mon_mul(mon_T(.02,-.05,0),mon_Rz(-.7)),c:C.iron});
  for(let i=0;i<5;i++){const an=i/5*PI*2+.3;P.push({g:mon_ell(.008,.008,.008,4,3),m:mon_mul(mon_T(-.012,.04,0),mon_Rz(-.25),mon_T(Math.cos(an)*.094,.022,Math.sin(an)*.094)),c:0x2e2e30})}
  if(spikes)for(const[px,pz]of[[.02,-.05],[.05,.0],[.02,.05]]){const base=mon_v(px,.1,pz);P.push({g:new THREE.ConeGeometry(.016,.09,6),m:mon_dir(base,mon_v(px*3,1,pz*2),.04),c:0x3a3a3e})}
  return mon_merge(P)};
 if(orc){G.paulL=paul(false);G.paulLS=paul(true);G.paulRS=mon_mirror(G.paulLS)}
 /* ---- head ---- */
 const hd=new THREE.SphereGeometry(1,18,13),hp=hd.attributes.position,dv=new THREE.Vector3();
 const hao=[];for(let i=0;i<hp.count;i++){dv.set(hp.getX(i),hp.getY(i),hp.getZ(i)).normalize();mon_headPos(orc,dv,MON_P);hp.setXYZ(i,MON_P.x,MON_P.y,MON_P.z);
  const ao=Math.min(1.1,Math.max(.5,1+(MON_R-1)*3.2))*(dv.y<-.6?.85+.15*mon_ss(-1,-.6,dv.y):1);hao.push(ao)}
 mon_norm(hd);mon_vcol(hd,(x,y,z,nx,ny,nz,i)=>[hao[i],hao[i]*.97,hao[i]*.95]);
 const hs=[{g:hd}],hg=[],eyeR=orc?.014:.018;G.eyes=[];
 for(const s of[-1,1]){const d=mon_v(s*.35,orc?.12:.1,0);d.z=Math.sqrt(1-d.x*d.x-d.y*d.y);const p=mon_headPos(orc,d,new THREE.Vector3()),c=p.clone().addScaledVector(d,eyeR*.15);G.eyes.push(c);
  hs.push({g:(()=>{const g=new THREE.SphereGeometry(eyeR*1.25,8,3,0,PI*2,0,PI*.5);return g})(),m:mon_mul(mon_T(c.x,c.y+eyeR*.3,c.z-eyeR*.15),mon_Rx(.15),mon_Rz(s*.6))});
  hs.push({g:(()=>{const g=new THREE.SphereGeometry(eyeR*1.15,8,2,0,PI*2,PI*.7,PI*.3);return g})(),m:mon_mul(mon_T(c.x,c.y,c.z),mon_Rx(.25))});
  hg.push({g:mon_ell(eyeR*.16,eyeR*.62,eyeR*.3,5,4),m:mon_T(c.x+s*.001,c.y,c.z+eyeR*.86),c:C.pupil})}
 const nf=mon_surf(orc,0,0).z;
 if(orc){hs.push({g:mon_blob([[0,.03,0,0,0,nf-.025],[.15,.022,.015,.012,.012,nf-.006],[.5,.0,.021,.018,.016,nf+.014],[.8,-.02,.029,.02,.018,nf+.02],[1,-.03,0,0,0,nf+.01]],8,7,(v,t,dx,dz)=>{v.x+=.006*dx*E(-q((t-.78)/.1))})});
  for(const s of[-1,1])hg.push({g:mon_ell(.007,.005,.006,5,3),m:mon_T(s*.012,-.024,nf+.022),c:C.mouth})}
 else{hs.push({g:mon_blob([[0,.03,0,0,0,nf-.028],[.1,.024,.012,.01,.01,nf-.012],[.4,.0,.0135,.014,.012,nf+.02],[.7,-.022,.016,.018,.014,nf+.052],[.88,-.036,.016,.014,.014,nf+.066],[1,-.047,0,0,0,nf+.058]],8,9,(v,t,dx,dz)=>{v.x+=.006*dx*E(-q((t-.84)/.08))})});
  for(const s of[-1,1])hg.push({g:mon_ell(.005,.004,.006,5,3),m:mon_T(s*.009,-.04,nf+.05),c:C.mouth})}
 /* mouth slit, teeth / tusks */
 const mc0=mon_surf(orc,0,-.45);hg.push({g:mon_ell(orc?.06:.055,orc?.011:.01,.02,8,4),m:mon_T(0,mc0.y,mc0.z-.012),c:C.mouth});
 if(orc){for(let i=0;i<5;i++){const dx=-.24+i*.12,p=mon_surf(orc,dx,-.5);hg.push({g:new THREE.ConeGeometry(.006,.014,4),m:mon_dir(mon_v(p.x,p.y-.004,p.z-.002),mon_v(0,1,.15),.007),c:C.tooth})}
  const tk=mon_blob([[0,-.012,0,0,0],[.15,0,.0135,.015,.0135],[.5,.035,.011,.012,.011,.004,.004],[.85,.062,.006,.006,.006,.002,.012],[1,.072,0,0,0,0,.016]],6,6);
  for(const s of[-1,1]){const p=mon_surf(orc,s*.34,-.52);hg.push({g:tk,m:mon_mul(mon_T(p.x,p.y-.006,p.z-.006),mon_Rx(.2),mon_Rz(-s*.15),mon_S(s,1,1)),c:C.tooth})}
 }else{for(let i=0;i<7;i++){const dx=-.36+i*.12,p=mon_surf(orc,dx,-.41),L=(i===1||i===5)?.024:.013+Math.random()*.005;hg.push({g:new THREE.ConeGeometry(.0055,L,4),m:mon_dir(mon_v(p.x,p.y,p.z-.003),mon_v(dx*.2,-1,.25),L/2),c:C.tooth})}
  for(let i=0;i<6;i++){const dx=-.3+i*.12,p=mon_surf(orc,dx,-.5),L=.011+Math.random()*.006;hg.push({g:new THREE.ConeGeometry(.005,L,4),m:mon_dir(mon_v(p.x,p.y,p.z-.004),mon_v(0,1,.3),L/2),c:C.tooth})}}
 G.head=mon_merge(hs);G.headGear=mon_merge(hg);
 G.eyeGeo=new THREE.SphereGeometry(eyeR,7,5);G.eyeGeo.userData.keep=1;
 /* ears: two variants (clean / torn) */
 const L=orc?.15:.23,ew=orc?.03:.052;
 const earK=[[0,-.01,0,0,0],[.08,0,ew*.6,.012,.012],[.3,L*.27,ew,.012,.012,.006,-.006],[.55,L*.54,ew*.88,.01,.01,.01,0],[.8,L*.8,ew*.48,.008,.008,.008,.008],[1,L,0,0,0,0,.014]];
 const ear=torn=>mon_vcol(mon_merge([{g:mon_blob(earK,orc?7:8,orc?7:9,(v,t,dx,dz)=>{if(dz>0)v.z-=.017*Math.max(0,1-dx*dx*1.3)*Math.sin(PI*mon_ss(.06,.85,t));
   if(torn){const n=E(-q((t-.5)/.05))*mon_ss(.2,.9,dx);v.x-=ew*.55*n;const n2=E(-q((t-.72)/.035))*mon_ss(.2,.9,-dx);v.x+=ew*.3*n2}})}]),(x,y,z,nx,ny,nz)=>{const k=Math.max(0,nz)*(1-Math.min(1,Math.abs(x)/ew))*mon_ss(.01,.05,y)*(1-mon_ss(L*.7,L,y));return [1-.12*k,1-.38*k,1-.36*k]});
 G.ears=[ear(false),ear(true)];G.earsR=G.ears.map(mon_mirror);
 G.hoopX=ew+.012;G.hoopY=L*.3;G.earPos=mon_surf(orc,.96,.1);G.earPos.z-=.02;G.earPos.x*=.9;
 if(orc)G.hair=mon_merge([{g:mon_blob([[0,-.03,0,0,0],[.2,0,.03,.03,.035],[.6,.05,.022,.022,.026,-.01],[1,.09,0,0,0,-.04]],6,5,mon_fur(.004,7)),m:mon_mul(mon_T(0,.12,-.07),mon_Rx(-.6)),c:C.hair},{g:mon_ring(-.012,.012,.026,.026,.03,0),m:mon_mul(mon_T(0,.14,-.07),mon_Rx(-.6)),c:C.leather}]);
 /* ---- boss head gear ---- */
 if(orc){/* horned helm conforming to the skull */
  const hm=new THREE.SphereGeometry(1,20,9,0,PI*2,0,PI*.53),p=hm.attributes.position,rot=mon_Rx(-.34);
  for(let i=0;i<p.count;i++){dv.set(p.getX(i),p.getY(i),p.getZ(i)).normalize().applyMatrix4(rot);mon_headPos(orc,dv,MON_P);MON_P.z-=.03;MON_P.multiplyScalar(1.12);MON_P.z+=.03;p.setXYZ(i,MON_P.x,MON_P.y,MON_P.z)}
  mon_norm(hm);const P=[{g:hm,c:0x4a4c52}];
  const nz=mon_surf(orc,0,.2);P.push({g:new THREE.BoxGeometry(.02,.09,.012),m:mon_mul(mon_T(0,nz.y-.02,nz.z+.018),mon_Rx(-.12)),c:0x3a3c40});
  for(let i=0;i<9;i++){const an=-1.3+i*.325,d=mon_v(Math.sin(an),.42,Math.cos(an)).normalize().applyMatrix4(mon_Rx(-.0)),pp=mon_headPos(orc,d,new THREE.Vector3());pp.z-=.03;pp.multiplyScalar(1.14);pp.z+=.03;P.push({g:mon_ell(.008,.008,.008,5,4),m:mon_T(pp.x,pp.y,pp.z),c:0x2a2a2c})}
  G.helm=mon_merge(P);
  const horn=mon_blob([[0,-.02,0,0,0],[.1,0,.032,.032,.032],[.4,.1,.025,.025,.025,.0,.035],[.7,.16,.017,.017,.017,.02,.1],[.9,.18,.009,.009,.009,.04,.16],[1,.18,0,0,0,.05,.19]],8,13,(v,t,dx,dz)=>{const r=.0025*Math.sin(t*55);v.x+=dx*r;v.z+=dz*r})
  ,hl=[];for(const s of[-1,1]){const pp=mon_surf(orc,s*.72,.55);pp.multiplyScalar(1.05);hl.push({g:horn,m:mon_mul(mon_T(pp.x,pp.y,pp.z),mon_Rz(-s*.65),mon_S(s,1,1)),c:0xd2c4a2})}
  G.horns=mon_merge(hl);
 }else{/* gold crown */
  const cg=new THREE.CylinderGeometry(1,1,1,22,1,true),p=cg.attributes.position,P=[];
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i)+.5,z=p.getZ(i),an=Math.atan2(x,z),d=mon_v(Math.sin(an)*.82,.57,Math.cos(an)*.82).normalize(),pp=mon_headPos(orc,d,new THREE.Vector3());pp.z-=.03;pp.x*=1.04+y*.12;pp.z*=1.04+y*.12;pp.z+=.03;pp.y+=y*.04;p.setXYZ(i,pp.x,pp.y,pp.z)}
  mon_norm(cg);P.push({g:cg,c:C.gold});
  for(let i=0;i<8;i++){const an=i/8*PI*2,d=mon_v(Math.sin(an)*.82,.57,Math.cos(an)*.82).normalize(),pp=mon_headPos(orc,d,new THREE.Vector3());pp.z-=.03;pp.x*=1.16;pp.z*=1.16;pp.z+=.03;pp.y+=.04;
   P.push({g:new THREE.ConeGeometry(.013,i%2?.04:.065,4),m:mon_dir(pp,mon_v(pp.x*1.5,1,(pp.z-.03)*1.5),i%2?.02:.032),c:C.gold})}
  G.crown=mon_merge(P);const f=mon_headPos(orc,mon_v(0,.57,.82).normalize(),new THREE.Vector3());
  G.gems=mon_merge([{g:mon_ell(.014,.016,.008,8,6),m:mon_T(0,f.y+.02,(f.z-.03)*1.15+.035),c:C.gem}]);
  G.hoop=new THREE.TorusGeometry(.018,.0035,5,14);G.hoop.userData.keep=1;
 }
 /* boss chest pieces */
 if(orc){const pl=new THREE.SphereGeometry(1,14,7,PI*.08,PI*.84,PI*.22,PI*.42),p=pl.attributes.position;
  for(let i=0;i<p.count;i++){dv.set(p.getX(i),p.getY(i),p.getZ(i));const y=.62+(dv.y+1)*.25,h=hitT(mon_v(0,y,cz),mon_v(dv.x,0,dv.z));if(h){const n=mon_v(dv.x,0,dv.z).normalize();p.setXYZ(i,h.point.x+n.x*.022,y,h.point.z+n.z*.022)}}
  pl.computeVertexNormals();G.plate=mon_merge([{g:pl,c:0x4e5056},{g:mon_ell(.03,.03,.012,10,6),m:mon_T(0,.86,hitT(mon_v(0,.86,cz),mon_v(0,0,1)).point.z+.03),c:C.bone}]);
  G.skull=mon_merge([{g:mon_blob([[0,-.03,0,0,0],[.2,-.025,.022,.024,.02],[.6,.01,.03,.03,.03],[1,.035,0,0,0]],10,8),m:mon_T(0,beltY-.005,fz+.045),c:C.bone},{g:mon_ell(.008,.008,.004,6,4),m:mon_T(-.011,beltY+.004,fz+.07),c:C.pupil},{g:mon_ell(.008,.008,.004,6,4),m:mon_T(.011,beltY+.004,fz+.07),c:C.pupil}]);
 }else{const pts=mon_loop(hitT,.05,an=>.99+.08*(1-Math.cos(an))*.5,0,PI*2,30,true);const P=[{g:mon_ribbon(pts,.008,.006,true,.002),c:C.gold}];
  const h=hitT(mon_v(0,.92,.05),mon_v(0,0,1)).point;P.push({g:new THREE.CylinderGeometry(.026,.026,.008,14),m:mon_mul(mon_T(0,.9,h.z+.01),mon_Rx(PI/2-.25)),c:C.gold});
  G.chain=mon_merge(P);G.amulet=mon_merge([{g:mon_ell(.015,.015,.007,8,6),m:mon_T(0,.9,h.z+.018),c:C.gem}])}
 /* ---- weapons (wpn frame: fist centre, handle along +Z, edge toward -Y) ---- */
 const wm=[],wg=[],RX=mon_Rx(PI/2);
 if(orc){
  wg.push({g:mon_blob([[0,-.17,0,0,0],[.04,-.165,hr,hr,hr],[.5,.15,hr*.95,hr*.95,hr*.95],[.96,.44,hr*.9,hr*.9,hr*.9],[1,.45,0,0,0]],7,6),m:RX,c:C.wood});
  wg.push({g:mon_ring(-.06,.06,hr*1.15,hr*1.15,hr*1.15,0,(v,t,dx,dz)=>{const r=1+.12*Math.abs(Math.sin(t*20));v.x*=r;v.z*=r},7,5),m:RX,c:C.leatherD});
  wm.push({g:new THREE.TorusGeometry(hr*1.4,hr*.45,4,8),m:mon_T(0,0,-.165),c:C.iron});
  const bl=new THREE.BoxGeometry(1,1,1,1,3,6),p=bl.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),yy=p.getY(i)+.5,u=p.getZ(i)+.5;let Y=-.2+yy*.25+.035*q(2*u-1)*(1-yy);if(u>.8&&yy>.5)Y-=(u-.8)/.2*.07*(yy-.5)*2;if(yy<.01)Y+=.006*Math.sin(u*37)+(Math.random()-.5)*.006;
   p.setXYZ(i,x*(.005+.02*Math.pow(yy,.7)),Y,.24+u*.36)}
  bl.computeVertexNormals();wm.push({g:bl,c:0x7a7a76});
  for(const zz of[.29,.37])for(const s of[-1,1])wm.push({g:mon_ell(.006,.009,.009,4,3),m:mon_T(s*.0125,.01,zz),c:0x3a3a3c});
  G.wpnM=mon_merge(wm);G.wpnG=mon_merge(wg);
  const sp2=[];for(const zz of[.32,.42,.52])sp2.push({g:new THREE.ConeGeometry(.012,.07,5),m:mon_dir(mon_v(0,.045,zz),mon_v(0,1,.4),.03),c:0x3a3a3e});G.wpnSpikes=mon_merge(sp2);
 }else{
  wg.push({g:mon_blob([[0,-.065,0,0,0],[.06,-.06,hr,hr,hr],[.94,.06,hr*1.05,hr*1.05,hr*1.05],[1,.065,0,0,0]],6,8,(v,t,dx,dz)=>{const r=1+.12*Math.abs(Math.sin(t*26));v.x*=r;v.z*=r}),m:RX,c:C.leatherD});
  wm.push({g:mon_ell(.015,.015,.015,8,6),m:mon_T(0,0,-.07),c:0x5a5048});
  wm.push({g:new THREE.BoxGeometry(.012,.06,.012),m:mon_T(0,-.006,.068),c:0x5a5048});
  const blade=s=>mon_blob([[0,.062,0,0,0],[.06,.068,.005,.013*s,.008,0],[.4,.16*s,.0055,.021*s,.009,0],[.75,.24*s,.0042,.018*s,.008,-.008*s],[.92,.28*s,.0028,.01,.006,-.016*s],[1,.3*s,0,0,0,-.024*s]],6,12,(v,t,dx,dz)=>{if(dz>0){v.x*=1-.78*dz;v.z+=.003*Math.sin(t*61)*dz}});
  wm.push({g:blade(1),m:RX,c:C.steel});G.wpnM=mon_merge(wm);G.wpnG=mon_merge(wg);
  const bb=[{g:blade(1.45),m:RX,c:0x8a8680}];for(let i=0;i<6;i++){const zz=.11+i*.045;bb.push({g:new THREE.ConeGeometry(.006,.02,4),m:mon_dir(mon_v(0,.006,zz),mon_v(0,1,-.5),.008),c:0x8a8680})}
  bb.push({g:mon_ell(.015,.015,.015,8,6),m:mon_T(0,0,-.07),c:C.gold},{g:new THREE.BoxGeometry(.014,.08,.016),m:mon_T(0,-.006,.068),c:C.gold});G.wpnBoss=mon_merge(bb);
 }
 return G}

function makeMonster(kind,boss){
 const orc=kind==='orc',W=orc?1.35:1,G=mon_geo(kind),R=Math.random;
 const col=new THREE.Color(boss?(orc?0x7a6a4a:0x3f6a2a):(orc?0x5e7046:0x7aa040)),hsl={};col.getHSL(hsl);
 col.setHSL(hsl.h+(R()-.5)*.025,Math.min(1,hsl.s*(.88+R()*.2)),hsl.l*(.9+R()*.18));
 const skin=new THREE.MeshStandardMaterial({color:col,roughness:.74,vertexColors:true,map:MON_TEX.skin,});
 const gear=MON_MAT.gear,metal=MON_MAT.metal,eyeM=mon_eyeMat(boss?0xff3020:(orc?0xff7a2a:0xffd23a));
 const mk=(geo,mat,par,x,y,z)=>{const m=new THREE.Mesh(geo,mat);if(x!=null)m.position.set(x,y,z);par.add(m);return m},grp=(par,x,y,z)=>{const o=new THREE.Group();o.position.set(x||0,y||0,z||0);par.add(o);return o};
 const g=new THREE.Group(),b=grp(g);
 const hip=grp(b,0,.5,0);
 const leg=s=>{const p=grp(hip,.12*W*s,0,0),tp=grp(p);tp.rotation.x=-G.a;mk(s>0?G.thighL:G.thighR,skin,tp);
  const knee=grp(tp,0,-G.Lt,0),sp=grp(knee);sp.rotation.x=2*G.a;mk(s>0?G.lowL:G.lowR,skin,sp);mk(s>0?G.lowGL:G.lowGR,gear,sp);return [p,knee]};
 const [legL,kneeL]=leg(1),[legR,kneeR]=leg(-1);
 mk(G.torsoSkin,skin,b);mk(G.torsoGear,gear,b);mk(G.torsoMetal,metal,b);
 if(boss){mk(G.cape,MON_MAT.cape,b);mk(G.fur,gear,b);if(orc){mk(G.plate,metal,b);mk(G.skull,gear,b)}else{mk(G.chain,MON_MAT.gold,b);mk(G.amulet,MON_MAT.gold,b)}}
 else if(orc?R()<.4:false)mk(G.fur,gear,b);
 if(!orc&&!boss&&R()<.55)mk(G.neck,gear,b);
 const arm=s=>{const p=grp(b,.28*W*s,1.02,0),ap=grp(p,0,0,G.az);ap.rotation.z=s*G.splay;mk(s>0?G.upL:G.upR,skin,ap);
  if(orc&&(boss||s>0))mk(boss?(s>0?G.paulLS:G.paulRS):G.paulL,metal,ap);
  const el=grp(ap,0,-G.Lu,0),fp=grp(el);fp.rotation.x=G.fb;mk(s>0?G.foreL:G.foreR,skin,fp);mk(s>0?G.foreGL:G.foreGR,gear,fp);if(orc)mk(G.foreM,metal,fp);return [p,el,fp]};
 const [armL,elbowL]=arm(1),[armR,elbowR,foreR]=arm(-1);
 const head=grp(b,0,1.2,.07);
 mk(G.head,skin,head);mk(G.headGear,gear,head);for(const e of G.eyes)mk(G.eyeGeo,eyeM,head,e.x,e.y,e.z);
 const ev=R()<.3?1:0,droop=(R()-.5)*.35,es=.9+R()*.2;
 [1,-1].forEach((s,i)=>{const e=mk((s>0?G.ears:G.earsR)[i===0?ev:0],skin,head,s*G.earPos.x,G.earPos.y,G.earPos.z);
  if(orc)e.rotation.set(-.15,s*(1.05+droop*.5),-s*(1.3+droop*.4));else e.rotation.set(-.05,s*(.38+droop*.4),-s*(1.22+droop+(R()-.5)*.12));e.scale.setScalar(es);
  if(boss&&!orc){const h=mk(G.hoop,MON_MAT.gold,e,G.hoopX,G.hoopY,0);h.rotation.x=PI/2}});
 if(boss){if(orc){mk(G.helm,metal,head);mk(G.horns,gear,head)}else{mk(G.crown,MON_MAT.gold,head);mk(G.gems,MON_MAT.gold,head)}}
 else if(orc&&R()<.6)mk(G.hair,gear,head);
 const wpn=grp(foreR,0,G.hc,0);wpn.rotation.x=-G.fb;
 if(orc){mk(G.wpnM,metal,wpn);mk(G.wpnG,gear,wpn);if(boss){mk(G.wpnSpikes,metal,wpn)}}
 else{mk(boss?G.wpnBoss:G.wpnM,boss?metal:metal,wpn);mk(G.wpnG,gear,wpn)}
 return {g,b,hip,legL,legR,armL,armR,head,wpn,skin,kneeL,kneeR,elbowL,elbowR}}

