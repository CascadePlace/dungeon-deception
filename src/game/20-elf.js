/* ================= PLAYER ELF — realistic rebuild (Three r128, no addons) =================
   Drop-in replacement for the old makeElf(). Everything module-level is prefixed elf_/ELF_.
   Geometries, textures and shared materials are built once (lazily) and reused. */
const ELF={},ELF_BS=.025,ELF_HS=1.22,ELF_GRIP=[-.032,-.098,0],ELF_HOLE=[ELF_GRIP[0]*ELF_HS,ELF_GRIP[1]*ELF_HS,0];
function elf_sm(a,b,x){let t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t)}
function elf_cr(a,b,c,d,t){const t2=t*t,t3=t2*t;return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3)}
function elf_g2(x,y,cx,cy,rx,ry){const a=(x-cx)/rx,b=(y-cy)/ry;return Math.exp(-(a*a+b*b))}

/* ---- geometry toolkit ---- */
function elf_geo(P,U,I,C){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));if(C)g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return g}
/* average normals of coincident seam vertices (rows of W+1 verts, first/last of each row) */
function elf_seam(g,W,H){const p=g.attributes.position.array,n=g.attributes.normal.array;
 for(let i=0;i<=H;i++){const a=i*(W+1)*3,b=(i*(W+1)+W)*3;if(Math.abs(p[a]-p[b])+Math.abs(p[a+1]-p[b+1])+Math.abs(p[a+2]-p[b+2])>1e-5)continue;
  let x=n[a]+n[b],y=n[a+1]+n[b+1],z=n[a+2]+n[b+2];const l=Math.hypot(x,y,z)||1;n[a]=n[b]=x/l;n[a+1]=n[b+1]=y/l;n[a+2]=n[b+2]=z/l}}
/* make winding face away from centre c */
function elf_orient(g,c){const p=g.attributes.position.array,I=g.index.array;let s=0;
 for(let k=0;k<I.length;k+=3){const a=I[k]*3,b=I[k+1]*3,d=I[k+2]*3;const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[d]-p[a],vy=p[d+1]-p[a+1],vz=p[d+2]-p[a+2];
  s+=(uy*vz-uz*vy)*(p[a]-c[0])+(uz*vx-ux*vz)*(p[a+1]-c[1])+(ux*vy-uy*vx)*(p[a+2]-c[2])}
 if(s<0){for(let k=0;k<I.length;k+=3){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}g.computeVertexNormals()}return g}
/* generic (W x H) grid: f(j,i) -> [x,y,z] or {p,c} */
function elf_grid(W,H,f,o){o=o||{};const P=[],U=[],I=[],C=o.col?[]:null;
 for(let i=0;i<=H;i++)for(let j=0;j<=W;j++){const r=f(j,i);const p=r.p||r;P.push(p[0],p[1],p[2]);U.push(j/W*(o.us||1),i/H*(o.vs||1));if(C){const c=r.c||[1,1,1];C.push(c[0],c[1],c[2])}}
 for(let i=0;i<H;i++)for(let j=0;j<W;j++){const a=i*(W+1)+j,b=a+W+1;I.push(a,b,a+1,a+1,b,b+1)}
 const g=elf_geo(P,U,I,C);if(o.ctr)elf_orient(g,o.ctr);elf_seam(g,W,H);return g}
/* swept tube through key rings. key: {c:[x,y,z], r | rx,rf,rb, sq, A}. Cross-section: X*rx*sin(a) + F*(rf|rb)*cos(a)
   (a=0 -> F side). o: seg, sub, F (front reference), open (arc centred on a=PI with half-angle A), rip(a,t), off(a,t)->[dx,dz], col(p,a,t) */
function elf_sweep(keys,o){o=o||{};const seg=o.seg||12,sub=o.sub||3,n=keys.length,F0=new THREE.Vector3().fromArray(o.F||[0,0,1]);
 const K=keys.map(k=>{const rx=k.rx!=null?k.rx:k.r,rf=k.rf!=null?k.rf:(k.r!=null?k.r:rx);return {x:k.c[0],y:k.c[1],z:k.c[2],rx:rx,rf:rf,rb:k.rb!=null?k.rb:rf,sq:k.sq||1,A:k.A!=null?k.A:PI}});
 const R=[];for(let i=0;i<n-1;i++){const q0=K[Math.max(0,i-1)],q1=K[i],q2=K[i+1],q3=K[Math.min(n-1,i+2)],m=i===n-2?sub+1:sub;
  for(let s=0;s<m;s++){const t=s/sub,r={};for(const f in q1)r[f]=elf_cr(q0[f],q1[f],q2[f],q3[f],t);r.rx=Math.max(r.rx,2e-4);r.rf=Math.max(r.rf,2e-4);r.rb=Math.max(r.rb,2e-4);R.push(r)}}
 const H=R.length-1,C=R.map(r=>new THREE.Vector3(r.x,r.y,r.z)),L=[0];for(let i=1;i<=H;i++)L.push(L[i-1]+C[i].distanceTo(C[i-1]));
 const T=[],X=[],F=[];for(let i=0;i<=H;i++){const t=C[Math.min(H,i+1)].clone().sub(C[Math.max(0,i-1)]).normalize();let f=F0.clone();
  if(Math.abs(f.dot(t))>.985)f=new THREE.Vector3().fromArray(o.F2||[0,1,0]);f.addScaledVector(t,-f.dot(t)).normalize();T.push(t);F.push(f);X.push(f.clone().cross(t))}
 const us=o.uvs||.25,mid=R[H>>1],per=PI*(mid.rx+(mid.rf+mid.rb)/2)*(o.open?mid.A/PI:1),uR=o.open?per/us:Math.max(1,Math.round(per/us));
 const P=[],U=[],I=[],CL=o.col?[]:null,p=new THREE.Vector3();
 for(let i=0;i<=H;i++){const r=R[i],t=i/H;for(let j=0;j<=seg;j++){const u=j/seg,a=o.open?PI+r.A*(2*u-1):2*PI*u;const s=Math.sin(a),c=Math.cos(a),q=r.sq;
   const k=o.rip?o.rip(a,t,u):1;let dx=r.rx*Math.sign(s)*Math.pow(Math.abs(s),q)*k,dz=(c>=0?r.rf:r.rb)*Math.sign(c)*Math.pow(Math.abs(c),q)*k;
   if(o.off){const w=o.off(a,t,u);dx+=w[0];dz+=w[1]}
   p.copy(C[i]).addScaledVector(X[i],dx).addScaledVector(F[i],dz);P.push(p.x,p.y,p.z);U.push(u*uR,L[i]/us);if(CL){const cc=o.col(p,a,t);CL.push(cc[0],cc[1],cc[2])}}}
 for(let i=0;i<H;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;I.push(a,b,a+1,a+1,b,b+1)}
 const g=elf_geo(P,U,I,CL);elf_seam(g,seg,H);return g}
function elf_xf(g,pos,rot,scl){const m=new THREE.Matrix4().compose(new THREE.Vector3().fromArray(pos||[0,0,0]),new THREE.Quaternion().setFromEuler(new THREE.Euler().fromArray(rot||[0,0,0])),new THREE.Vector3().fromArray(scl||[1,1,1]));
 g.applyMatrix4(m);if(m.determinant()<0&&g.index){const I=g.index.array;for(let k=0;k<I.length;k+=3){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}}return g}
function elf_merge(list){let nv=0,ni=0;const hc=list.some(g=>g.attributes.color);
 for(const g of list){nv+=g.attributes.position.count;ni+=g.index?g.index.count:g.attributes.position.count}
 const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),C=hc?new Float32Array(nv*3).fill(1):null,I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let vo=0,io=0;
 for(const g of list){const a=g.attributes,c=a.position.count;P.set(a.position.array,vo*3);N.set(a.normal.array,vo*3);if(a.uv)U.set(a.uv.array,vo*2);if(C&&a.color)C.set(a.color.array,vo*3);
  if(g.index){const ia=g.index.array;for(let k=0;k<ia.length;k++)I[io++]=ia[k]+vo}else for(let k=0;k<c;k++)I[io++]=k+vo;vo+=c}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(U,2));
 if(C)g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();return g}
function elf_tint(g,c){const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c[0];a[i*3+1]=c[1];a[i*3+2]=c[2]}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
function elf_sphere(r,w,h,pos,scl,rot,col){const g=new THREE.SphereGeometry(r,w,h);elf_xf(g,pos,rot,scl);if(col)elf_tint(g,col);return g}

/* ---- procedural textures (grayscale so material colour tints them) ---- */
function elf_canvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h);fn(d.data,w,h);x.putImageData(d,0,0);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;t.anisotropy=2;return t}
function elf_noise(w,h,cell,seed){/* tileable value noise */const gw=Math.ceil(w/cell),gh=Math.ceil(h/cell),R=[];let s=seed||7;for(let i=0;i<gw*gh;i++){s=(s*16807)%2147483647;R.push(s/2147483647)}
 return (x,y)=>{const fx=x/cell,fy=y/cell,x0=Math.floor(fx),y0=Math.floor(fy),tx=fx-x0,ty=fy-y0,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),v=(a,b)=>R[((b%gh+gh)%gh)*gw+((a%gw+gw)%gw)];
  return (v(x0,y0)*(1-sx)+v(x0+1,y0)*sx)*(1-sy)+(v(x0,y0+1)*(1-sx)+v(x0+1,y0+1)*sx)*sy}}
function elf_tex(){if(ELF.tx)return ELF.tx;const T={};
 T.cloth=elf_canvas(128,128,(d,w,h)=>{const n1=elf_noise(w,h,16,3),n2=elf_noise(w,h,4,9);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const wv=((x>>1)&1)^((y>>1)&1)?14:-10,th=(Math.sin(x*1.57)*.5+.5)*6+(Math.sin(y*1.57+1)*.5+.5)*6;let v=226+wv*.35+th*.5-n1(x,y)*12-n2(x,y)*10;v=v<0?0:v>255?255:v;const i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}});
 T.leather=elf_canvas(128,128,(d,w,h)=>{const n1=elf_noise(w,h,32,5),n2=elf_noise(w,h,6,11),n3=elf_noise(w,h,2,17);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let v=232-n1(x,y)*26-Math.pow(n2(x,y),2)*22-n3(x,y)*10;v=v<0?0:v>255?255:v;const i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}});
 T.hair=elf_canvas(128,128,(d,w,h)=>{const col=[];let s=13;for(let x=0;x<w;x++){s=(s*16807)%2147483647;col.push(s/2147483647)}const n1=elf_noise(w,h,8,21);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const a=col[x],b=col[(x+1)%w],c=col[(x+w-1)%w];let v=178+((a*.6+b*.2+c*.2))*77-n1(x,y)*24;v=v<0?0:v>255?255:v;const i=(y*w+x)*4;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}});
 /* eye: sphere uv, top rows = front pole (pupil), iris ring, sclera */
 T.eye=elf_canvas(64,64,(d,w,h)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,st=.75+.25*Math.sin(x*2.1)*Math.sin(x*.7+1);let r,g,b;
  if(y<4){r=g=b=8}else if(y<12){const k=(y-4)/8,e=k>.78?.45:1;r=(46+40*k)*st*e;g=(96+50*k)*st*e;b=(84+30*k)*st*e}else{const k=(y-12)/52;r=232-30*k;g=222-60*k;b=212-60*k}
  d[i]=r;d[i+1]=g;d[i+2]=b;d[i+3]=255}});
 T.eye.wrapT=THREE.ClampToEdgeWrapping;
 return ELF.tx=T}

/* ---- the head: direction -> sculpted surface point (head frame, origin at head group) ---- */
const ELF_HC=[0,.028,-.008];
function elf_hp(dx,dy,dz){
 const sy=.116+.03*elf_sm(.05,-.55,dy)*elf_sm(-.7,.4,dz);
 let x=dx*.096,y=dy*sy+ELF_HC[1],z=dz*(dz>0?.104:.117)+ELF_HC[2];
 const low=elf_sm(.0,-.125,y),fr=elf_sm(.1,.75,dz);
 x*=1-.1*low-.34*elf_sm(-.05,-.13,y)*fr;                                   /* jaw/chin taper */
 z-=low*.006*fr;                                          /* lower face sits back from the brow */
 z+=.014*elf_sm(-.01,.05,y)*(1-elf_sm(.07,.15,y))*elf_sm(.3,.85,dz); /* upright forehead */
 z-=elf_sm(.03,.08,Math.abs(x))*fr*.012*(1-low*.5);      /* flatter, angular face plane */
 if(dy<0&&dz<0){y+=elf_sm(0,-.6,dz)*elf_sm(-.2,-.8,dy)*.03} /* occiput -> nape */
 const ax=Math.abs(x);
 let dzF=0;                                               /* frontal features (add along z) */
 dzF-=.012*elf_g2(ax,y,.034,.012,.02,.014);               /* eye sockets */
 dzF+=.007*elf_g2(ax,y,.036,.036,.026,.009);              /* brow ridge */
 const nh=(y>-.034?.006+.024*elf_sm(.03,-.034,y):.03*(1-elf_sm(-.034,-.05,y)))*elf_sm(.05,.022,y),nw=.007+.007*elf_sm(.0,-.04,y);
 dzF+=nh*Math.exp(-(x/nw)*(x/nw));                       /* nose */
 dzF+=.006*elf_g2(ax,y,.013,-.042,.008,.007);             /* alae */
 dzF+=.006*elf_g2(ax,y,.055,-.012,.02,.016);              /* cheekbones */
 dzF+=.003*elf_g2(x,y,0,-.064,.018,.006);                /* upper lip */
 dzF+=.0034*elf_g2(x,y,0,-.078,.016,.0065);                /* lower lip */
 dzF-=.0042*elf_g2(x,y,0,-.0705,.02,.0022);               /* mouth line */
 dzF-=.002*elf_g2(x,y,0,-.09,.02,.006);                  /* mentolabial groove */
 dzF+=.012*elf_g2(x,y,0,-.104,.022,.016);                  /* chin */
 z+=dzF*fr;
 x+=dx*.006*elf_g2(ax,y,.055,-.012,.02,.02)*fr;            /* cheekbone width */
 return [x,y,z]}
/* find the frontal surface point at (x,y) */
function elf_front(x,y){let d=[x,y-ELF_HC[1],.1];for(let k=0;k<8;k++){const l=Math.hypot(d[0],d[1],d[2]),p=elf_hp(d[0]/l,d[1]/l,d[2]/l);
 d=[d[0]+(x-p[0])*1.2,d[1]+(y-p[1])*1.2,p[2]-ELF_HC[2]]}const l=Math.hypot(d[0],d[1],d[2]);return elf_hp(d[0]/l,d[1]/l,d[2]/l)}
function elf_headCol(x,y,z){let r=1,g=1,b=1;const fr=elf_sm(.02,.07,z);
 const lip=elf_g2(x,y,0,-.071,.019,.01)*fr;r-=.2*lip;g-=.46*lip;b-=.42*lip;const ml=elf_g2(x,y,0,-.0705,.018,.0025)*fr;r-=.3*ml;g-=.4*ml;b-=.38*ml;
 const ch=elf_g2(Math.abs(x),y,.052,-.03,.025,.022)*fr;g-=.07*ch;b-=.08*ch;
 const so=elf_g2(Math.abs(x),y,.034,.014,.022,.016)*fr;r-=.08*so;g-=.13*so;b-=.1*so;
 const ns=elf_g2(x,y,0,-.034,.012,.01)*fr;g-=.05*ns;b-=.05*ns;return [r,g,b]}

function elf_buildHead(){
 /* skull grid with its pole at the nose tip: rings get dense around the face */
 const ax=new THREE.Vector3(0,-.42,.91).normalize(),e1=new THREE.Vector3(1,0,0),e2=ax.clone().cross(e1).normalize();
 const W=28,H=20,dir=(j,i,warp)=>{const th=PI*Math.pow(i/H,warp),ph=-PI/2+2*PI*j/W;return new THREE.Vector3().addScaledVector(e1,Math.sin(th)*Math.cos(ph)).addScaledVector(e2,Math.sin(th)*Math.sin(ph)).addScaledVector(ax,Math.cos(th))};
 const parts=[];
 parts.push(elf_grid(W,H,(j,i)=>{const d=dir(j,i,1.28),p=elf_hp(d.x,d.y,d.z);return {p:p,c:elf_headCol(p[0],p[1],p[2])}},{col:1,ctr:ELF_HC}));
 /* ears: pointed leaves growing up/back out of the head */
 [1,-1].forEach(s=>{
  const root=elf_hp(s*.995,-.07,-.07);
  const g=elf_sweep([{c:[0,-.012,0],rx:.012,rf:.004,rb:.006},{c:[0,.006,0],rx:.02,rf:.004,rb:.007},{c:[0,.03,-.002],rx:.024,rf:.0035,rb:.006},{c:[0,.058,-.006],rx:.017,rf:.003,rb:.005},{c:[0,.08,-.01],rx:.007,rf:.0025,rb:.003},{c:[0,.092,-.013],rx:.001,rf:.001,rb:.001}],
   {seg:8,sub:2,F:[0,0,1],off:(a,t)=>[0,-.0045*Math.max(0,Math.cos(a))*Math.pow(Math.cos(a*.5),2)*Math.sin(PI*Math.min(1,t*1.2))],
    rip:(a,t)=>1+.35*Math.pow(Math.sin(a),8)*elf_sm(.1,.4,t)*(1-elf_sm(.7,.95,t)),col:(p,a,t)=>{const k=elf_sm(.5,1,t);return [1,1-.08*k-.06*Math.max(0,Math.cos(a)),1-.1*k-.06*Math.max(0,Math.cos(a))]}});
  /* orient: length along (out, up, back); ear face looks outward/forward */
  const up=new THREE.Vector3(s*.5,.62,-.6).normalize(),fw=new THREE.Vector3(s*.85,0,.52),xs=up.clone().cross(fw).normalize();fw.copy(xs).cross(up).normalize();
  const m=new THREE.Matrix4().makeBasis(xs,up,fw);m.setPosition(root[0]-s*.004,root[1],root[2]);g.applyMatrix4(m);if(m.determinant()<0){const I=g.index.array;for(let k=0;k<I.length;k+=3){const t=I[k+1];I[k+1]=I[k+2];I[k+2]=t}g.computeVertexNormals()}
  parts.push(g)});
 /* eyelids (skin) with a dark lash line on the edge */
 ELF.eyeC=[];
 [1,-1].forEach(s=>{const f=elf_front(s*.034,.013),c=[f[0]-s*.001,f[1],f[2]-.0055];ELF.eyeC.push(c);
  const lid=(r,th,up,tilt,dark)=>{const g=new THREE.SphereGeometry(r,8,3,0,2*PI,0,th),n=g.attributes.position.count,cl=new Float32Array(n*3),pp=g.attributes.position.array;
   for(let k=0;k<n;k++){const a=Math.acos(Math.max(-1,Math.min(1,pp[k*3+1]/r))),e=elf_sm(th*.7,th,a);cl[k*3]=1-e*dark;cl[k*3+1]=1-e*dark*1.1;cl[k*3+2]=1-e*dark*1.15}
   g.setAttribute('color',new THREE.BufferAttribute(cl,3));if(!up)g.rotateX(PI);g.rotateX(tilt);g.rotateZ(-s*.12);g.translate(c[0],c[1],c[2]);return g};
  parts.push(lid(.0148,1.2,1,.32,.75),lid(.0144,.62,0,-.15,.25))});
 const head=elf_merge(parts);
 /* eyes */
 const eyes=elf_merge(ELF.eyeC.map(c=>{const g=new THREE.SphereGeometry(.0136,9,7);g.rotateX(PI/2);g.translate(c[0],c[1],c[2]);return g}));
 return {head,eyes}}

/* ---- hair (combed back into a tied tail) ---- */
function elf_buildHair(){
 const ax=new THREE.Vector3(0,.12,1).normalize(),e1=new THREE.Vector3(1,0,0),e2=ax.clone().cross(e1).normalize(),parts=[];
 const W=32,H=12,earDir=[new THREE.Vector3(1,-.07,-.07).normalize(),new THREE.Vector3(-1,-.07,-.07).normalize()];
 const ths=ph=>{const s=Math.sin(ph);return s>0?1.22-.8*Math.pow(s,1.2):1.22+.98*Math.pow(-s,1.5)};
 const surf=(ph,th,lift)=>{const d=new THREE.Vector3().addScaledVector(e1,Math.sin(th)*Math.cos(ph)).addScaledVector(e2,Math.sin(th)*Math.sin(ph)).addScaledVector(ax,Math.cos(th)),p=elf_hp(d.x,d.y,d.z);
  const v=new THREE.Vector3(p[0]-ELF_HC[0],p[1]-ELF_HC[1],p[2]-ELF_HC[2]),l=v.length();return v.multiplyScalar((l+lift)/l).add(new THREE.Vector3().fromArray(ELF_HC))};
 parts.push(elf_grid(W,H,(j,i)=>{const ph=-PI/2+2*PI*j/W,t0=ths(ph),k=i/H,th=t0+(PI-t0)*Math.pow(k,.85);
  const d=new THREE.Vector3().addScaledVector(e1,Math.sin(th)*Math.cos(ph)).addScaledVector(e2,Math.sin(th)*Math.sin(ph)).addScaledVector(ax,Math.cos(th));
  let ear=0;for(const e of earDir)ear=Math.max(ear,Math.exp(-Math.pow(d.angleTo(e)/.32,2)));
  const edge=elf_sm(0,.22,k),cl=.5+.5*Math.sin(ph*13+th*2.2),top=elf_sm(-.2,.9,Math.sin(ph))*(1-elf_sm(.75,1,k));
  let lift=(.003+.014*edge+.01*top*edge+.006*cl*edge)*(1-ear*.85)*(1-.45*elf_sm(.82,1,k));
  return {p:surf(ph,th,lift).toArray(),c:[1-.1*(1-cl),1-.12*(1-cl),1-.14*(1-cl)]}},{col:1,ctr:ELF_HC,us:4,vs:1.6}));
 /* tied tail falling over the back */
 const tie=surf(0,PI,.012);ELF.tie=tie;
 const tk=[[0,0,0,.022,.02],[0,-.012,-.016,.028,.024],[0,-.045,-.045,.042,.032],[0,-.11,-.066,.05,.036],[0,-.2,-.074,.05,.034],[0,-.3,-.072,.044,.03],[0,-.39,-.066,.032,.024],[0,-.46,-.058,.014,.012],[0,-.5,-.052,.002,.002]];
 parts.push(elf_sweep(tk.map(k=>({c:[tie.x+k[0],tie.y+k[1],tie.z+k[2]],rx:k[3],rf:k[4]})),{seg:12,sub:2,F:[0,0,-1],uvs:.08,
  rip:(a,t)=>1+(.1+.22*t)*(Math.abs(Math.sin(2.5*a+t*5))*2-1)*elf_sm(0,.15,t)+.05*Math.sin(11*a+1),off:(a,t)=>[.012*Math.sin(t*7)*t,0],
  col:(p,a,t)=>{const c=1-Math.abs(Math.sin(2.5*a+t*5));return [1-.2*c,1-.24*c,1-.28*c]}}));
 /* leather tie */
 const tg=new THREE.TorusGeometry(.024,.007,5,10);tg.rotateX(PI/2);tg.rotateX(-.75);tg.translate(tie.x,tie.y-.012,tie.z-.012);parts.push(elf_tint(tg,[.32,.2,.12]));
 /* locks framing the face, in front of the ears */
 /* eyebrows */
 [1,-1].forEach(s=>{const k=[[.012,.033,.0028],[.03,.037,.0027],[.048,.04,.0018],[.06,.044,.0007]].map(q=>{const f=elf_front(s*q[0],q[1]);return {c:[f[0],f[1],f[2]+.0012],rx:q[2],rf:.0011}});
  parts.push(elf_tint(elf_sweep(k,{seg:4,sub:2,F:[0,0,1],F2:[0,0,1]}),[.86,.76,.6]))});
 return elf_merge(parts)}

/* ---- hands: left-hand fist, wrist at origin, fingers down -y, palm faces -x, thumb +z ---- */
function elf_buildHand(){
 /* fingers wrap a grip channel (axis z) centred at ELF_GRIP, against the palm */
 const parts=[elf_sphere(1,8,6,[-.002,-.048,0],[.0165,.048,.036])],C=ELF_GRIP,R=.027;
 const fz=[.025,.0085,-.008,-.0235],fl=[1,1.08,1.02,.82];
 fz.forEach((z,f)=>{const k=fl[f],kn=new THREE.Vector3(-.006,-.084+(f===3?.006:0)-(f===1?.002:0),z),pts=[kn.clone().add(new THREE.Vector3(.004,.014,0)),kn.clone()];
  let a=Math.atan2(kn.y-C[1],kn.x-C[0]);
  [.032*k,.024*k,.019*k].forEach(L=>{a-=2*Math.asin(Math.min(1,L/(2*R)));pts.push(new THREE.Vector3(C[0]+R*Math.cos(a),C[1]+R*Math.sin(a),z))});
  const n=pts.length,tip=pts[n-1].clone().add(pts[n-1].clone().sub(pts[n-2]).setLength(.005));pts.push(tip);
  const r=.0104*(f===3?.85:1);parts.push(elf_sweep(pts.map((q,i)=>({c:q.toArray(),r:i===n?r*.25:r*(1-.05*i)})),{seg:6,sub:1,F:[1,0,0],F2:[0,0,1]}))});
 parts.push(elf_sweep([[-.002,-.014,.026],[-.01,-.03,.036],[-.024,-.05,.04],[-.042,-.066,.034],[-.058,-.076,.024]].map((q,i)=>({c:q,r:i===4?.0055:.0108-.0008*i})),{seg:6,sub:1,F:[1,0,0],F2:[0,0,1]}));
 return elf_xf(elf_merge(parts),[0,0,0],[0,0,0],[ELF_HS,ELF_HS,ELF_HS])}

const ELF_SH={x:.226,y:1.432};
function elf_assets(){if(ELF.G)return ELF;const tx=elf_tex(),G={};
 const sq=(rx,rf,rb)=>({rx,rf,rb});
 /* torso (tunic) */
 G.torso=elf_sweep([
  {c:[0,.84,0],rx:.162,rf:.106,rb:.114},{c:[0,.95,0],rx:.158,rf:.1,rb:.11},{c:[0,1.02,.004],rx:.146,rf:.093,rb:.096},{c:[0,1.12,.006],rx:.154,rf:.104,rb:.094},
  {c:[0,1.24,.006],rx:.176,rf:.118,rb:.1,sq:.92},{c:[0,1.34,.004],rx:.206,rf:.118,rb:.106,sq:.85},{c:[0,1.42,0],rx:.212,rf:.104,rb:.1,sq:.8},{c:[0,1.475,-.004],rx:.19,rf:.08,rb:.084,sq:.75},
  {c:[0,1.535,-.008],rx:.12,rf:.062,rb:.07},{c:[0,1.555,-.01],rx:.062,rf:.056,rb:.06},{c:[0,1.605,-.01],rx:.062,rf:.058,rb:.062},{c:[0,1.615,-.01],rx:.056,rf:.052,rb:.058}],
  {seg:20,sub:2,uvs:.2,rip:(a,t)=>1+.012*Math.sin(11*a)*elf_sm(.15,.25,t)*(1-elf_sm(.3,.4,t))});
 /* skirt with folds + rolled hem */
 G.skirt=elf_sweep([{c:[0,1.02,.004],rx:.15,rf:.098,rb:.1},{c:[0,.95,.004],rx:.172,rf:.12,rb:.124},{c:[0,.84,.006],rx:.2,rf:.15,rb:.155},{c:[0,.74,.008],rx:.222,rf:.172,rb:.176},{c:[0,.68,.01],rx:.232,rf:.182,rb:.186},{c:[0,.672,.01],rx:.226,rf:.176,rb:.18}],
  {seg:26,sub:2,uvs:.2,rip:(a,t)=>1+Math.pow(t,1.4)*(.055*Math.sin(9*a+.5)+.022*Math.sin(17*a+1.3))});
 /* neck */
 G.neck=elf_sweep([{c:[0,1.47,-.012],rx:.055,rf:.052,rb:.055},{c:[0,1.56,-.012],rx:.05,rf:.047,rb:.054},{c:[0,1.64,-.014],rx:.051,rf:.048,rb:.058},{c:[0,1.7,-.01],rx:.05,rf:.05,rb:.056}],{seg:14,sub:2});
 /* belt, pouches, sheath, bracers etc (leather) */
 const belt=elf_sweep([{c:[0,.968,.004],rx:.166,rf:.112,rb:.118},{c:[0,.974,.004],rx:.172,rf:.118,rb:.124},{c:[0,1.034,.004],rx:.166,rf:.112,rb:.116},{c:[0,1.04,.004],rx:.158,rf:.104,rb:.108}],{seg:24,sub:1,uvs:.12});
 const pouch=(x,z,ry,w)=>{const g=elf_merge([elf_sphere(1,7,5,[0,0,0],[w,.042,.024]),elf_sphere(1,7,3,[0,.026,.006],[w*1.08,.018,.026])]);return elf_xf(g,[x,.93,z],[0,ry,0])};
 const dagP=[.178,.925,.045],dagR=[.25,.35,.32];
 const sheath=elf_merge([elf_sweep([{c:[0,0,0],rx:.017,rf:.009},{c:[0,-.08,0],rx:.015,rf:.008},{c:[0,-.15,0],rx:.007,rf:.005},{c:[0,-.165,0],rx:.001,rf:.001}],{seg:8,sub:2}),
  elf_sphere(1,6,5,[0,.05,0],[.011,.04,.011])]);elf_xf(sheath,dagP,dagR);
 G.leather=elf_merge([belt,pouch(-.17,-.03,-1.75,.032),pouch(-.1,-.135,-2.7,.03),sheath]);
 /* gold: buckle, cloak brooch, dagger fittings */
 const buck=[];[[0,.026,.046,.007],[0,-.026,.046,.007],[.024,0,.007,.052],[-.024,0,.007,.052]].forEach(q=>buck.push(new THREE.BoxGeometry(q[2],q[3],.008).translate(q[0],1.004+q[1],.124)));
 buck.push(new THREE.BoxGeometry(.006,.04,.006).translate(0,1.004,.13));
 const brooch=new THREE.TorusGeometry(.017,.005,5,10);brooch.translate(.075,1.49,.07);
 const bro2=elf_sphere(.009,6,4,[.075,1.49,.074]);
 const guard=elf_xf(new THREE.BoxGeometry(.05,.009,.016).translate(0,.006,0),dagP,dagR),pom=elf_xf(elf_sphere(.012,6,4,[0,.098,0]),dagP,dagR);
 G.gold=elf_merge([...buck,brooch,bro2,guard,pom]);
 /* dagger grip (dark leather) folded into leather mesh above */
 /* cloak: hangs from the shoulders behind the arms, folds widen to the hem */
 G.cloak=elf_sweep([
  {c:[0,1.575,-.02],rx:.08,rf:.062,rb:.078,A:2.5},{c:[0,1.525,-.03],rx:.15,rf:.075,rb:.105,A:2.1},{c:[0,1.45,-.04],rx:.2,rf:.08,rb:.13,A:1.62},{c:[0,1.28,-.045],rx:.215,rf:.09,rb:.155,A:1.45},
  {c:[0,1.02,-.05],rx:.235,rf:.1,rb:.19,A:1.42},{c:[0,.76,-.06],rx:.265,rf:.12,rb:.22,A:1.45},{c:[0,.52,-.07],rx:.295,rf:.14,rb:.25,A:1.5},{c:[0,.43,-.075],rx:.305,rf:.15,rb:.26,A:1.52}],
  {seg:28,sub:2,open:1,uvs:.22,rip:(a,t)=>{const b=a-PI;return 1+elf_sm(.08,.5,t)*(.15*Math.sin(6.5*b+.4)+.05*Math.sin(13*b+1.1))*(.45+.55*t)},
   off:(a,t)=>[0,0]});
 /* hood (gear): dome over the head, face opening, cowl over the shoulders */
 G.hood=elf_sweep([
  {c:[0,.206,-.055],r:.001,A:PI},{c:[0,.196,-.05],rx:.075,rf:.075,rb:.085,A:PI},{c:[0,.16,-.03],rx:.135,rf:.14,rb:.15,A:PI},{c:[0,.09,-.015],rx:.158,rf:.152,rb:.172,A:2.65},
  {c:[0,.0,-.015],rx:.162,rf:.15,rb:.19,A:2.3},{c:[0,-.08,-.025],rx:.156,rf:.15,rb:.212,A:2.35},{c:[0,-.15,-.03],rx:.165,rf:.155,rb:.235,A:2.75},{c:[0,-.21,-.03],rx:.205,rf:.16,rb:.245,A:2.9},
  {c:[0,-.27,-.03],rx:.262,rf:.15,rb:.245,A:2.9},{c:[0,-.31,-.03],rx:.285,rf:.15,rb:.24,A:2.9}],
  {seg:20,sub:2,open:1,uvs:.2,rip:(a,t)=>1+elf_sm(.45,.8,t)*.05*Math.sin(6*(a-PI))+.025*elf_sm(.2,.5,t)*Math.sin(9*(a-PI)+.5),
   off:(a,t)=>{const fe=Math.pow(Math.max(0,Math.cos(a)),2)*elf_sm(.25,.4,t)*(1-elf_sm(.6,.75,t));return [0,.012*fe]}});
 /* helm (gear): domed cap with crest, rolled rim, nasal and rivets */
 const hW=24,hH=10,hc=[0,.03,-.012];
 const helmE=ph=>1.42+.52*elf_sm(.35,.95,-Math.cos(ph))-.05*elf_sm(.3,.9,Math.cos(ph));
 const hpt=(ph,th,k)=>{const sx=Math.sin(th)*Math.sin(ph),sz=Math.sin(th)*Math.cos(ph),sy=Math.cos(th);const crest=1+.045*Math.exp(-Math.pow(sx/.1,2))*elf_sm(1.5,.2,th*Math.abs(Math.sin(ph))+.0)*(1-elf_sm(1.1,1.6,th));
  return [sx*.134*k*crest,hc[1]+sy*.158*k*crest,hc[2]+sz*(sz>0?.136:.156)*k*crest]};
 const prof=[];for(let i=0;i<=hH-3;i++)prof.push([Math.pow(i/(hH-3),.9),1]);prof.push([1,1.035],[1.0,1.05],[.975,1.045]);
 const helmD=elf_grid(hW,hH,(j,i)=>{const ph=2*PI*j/hW+PI,pr=prof[i];return hpt(ph,helmE(ph)*pr[0],pr[1])},{ctr:hc,us:3,vs:1});
 const nas=elf_sweep([{c:[0,.075,.128],rx:.009,rf:.004},{c:[0,.03,.134],rx:.009,rf:.004},{c:[0,-.012,.14],rx:.012,rf:.004},{c:[0,-.02,.141],rx:.01,rf:.003}],{seg:8,sub:2,F:[0,0,1],F2:[0,0,1]});
 const riv=[];for(let k=0;k<6;k++){const ph=PI+2*PI*(k+.5)/6,p=hpt(ph,helmE(ph)*.95,1.06);riv.push(elf_sphere(.0055,4,3,p))}
 G.helm=elf_merge([helmD,nas,...riv]);
 /* leather cap (gear) + feather */
 const cE=ph=>1.36+.16*elf_sm(.4,.95,-Math.cos(ph));
 const cpt=(ph,th,k)=>{const sx=Math.sin(th)*Math.sin(ph),sz=Math.sin(th)*Math.cos(ph),sy=Math.cos(th);const pk=1+.06*Math.exp(-Math.pow(sx/.08,2))*Math.max(0,-sz);return [sx*.128*k,.03+sy*.152*k*pk+.0,-.014+sz*(sz>0?.13:.152)*k*pk]};
 const cprof=[];for(let i=0;i<=8;i++)cprof.push([Math.pow(i/8,.9),1]);cprof.push([1.0,1.05],[1.04,1.1],[1.0,1.11],[.96,1.07]);
 G.cap=elf_grid(20,cprof.length-1,(j,i)=>{const ph=2*PI*j/24+PI,pr=cprof[i];return cpt(ph,cE(ph)*pr[0],pr[1])},{ctr:[0,.03,-.014],us:3,vs:1});
 const fth=elf_sweep([{c:[0,0,0],rx:.002,rf:.001},{c:[0,.04,-.01],rx:.014,rf:.0015},{c:[0,.1,-.035],rx:.018,rf:.0015},{c:[0,.15,-.07],rx:.01,rf:.0012},{c:[0,.17,-.09],rx:.001,rf:.001}],{seg:6,sub:2,F:[1,0,0],F2:[0,0,1],off:(a,t)=>[0,.004*Math.sin(a)]});
 elf_xf(fth,[.115,.07,-.06],[-.35,0,-.55]);G.feather=fth;
 /* arms (left side; right side mirrored) */
 G.upperArm=elf_sweep([{c:[-.012,.058,-.004],r:.014},{c:[-.012,.05,-.004],rx:.046,rf:.044,rb:.046},{c:[-.006,.028,0],rx:.062,rf:.058,rb:.06},{c:[-.002,.002,0],rx:.064,rf:.06,rb:.06},{c:[.002,-.03,0],rx:.051,rf:.05,rb:.05},
  {c:[0,-.12,0],rx:.044,rf:.047,rb:.044},{c:[0,-.2,0],rx:.04,rf:.042,rb:.04},{c:[0,-.265,0],rx:.04,rf:.04,rb:.042},{c:[0,-.3,0],r:.024},{c:[0,-.31,0],r:.006}],
  {seg:10,sub:2,uvs:.2,rip:(a,t)=>1+.03*Math.sin(5*a+t*9)*elf_sm(.3,.6,t)});
 G.foreArm=elf_sweep([{c:[0,.042,-.006],r:.008},{c:[0,.03,-.004],r:.034},{c:[0,0,0],rx:.043,rf:.042,rb:.045},{c:[0,-.06,0],rx:.042,rf:.04,rb:.041},{c:[0,-.15,0],rx:.034,rf:.032,rb:.033},{c:[0,-.19,0],rx:.03,rf:.027,rb:.028},{c:[0,-.212,0],rx:.024,rf:.022,rb:.022}],
  {seg:10,sub:2,uvs:.2});
 G.bracer=elf_sweep([{c:[0,-.048,0],rx:.044,rf:.043,rb:.044},{c:[0,-.054,0],rx:.05,rf:.049,rb:.05},{c:[0,-.1,0],rx:.046,rf:.044,rb:.045},{c:[0,-.172,0],rx:.037,rf:.034,rb:.036},{c:[0,-.186,0],rx:.036,rf:.033,rb:.035},{c:[0,-.19,0],rx:.03,rf:.027,rb:.028}],
  {seg:12,sub:1,uvs:.1});
 G.handL=elf_buildHand();
 G.handR=elf_xf(elf_buildHand(),[0,0,0],[0,0,0],[-1,1,1]);
 /* legs */
 G.thigh=elf_sweep([{c:[0,.11,0],r:.05},{c:[0,.05,-.004],rx:.084,rf:.084,rb:.09},{c:[0,-.05,0],rx:.082,rf:.086,rb:.09},{c:[0,-.18,.004],rx:.074,rf:.078,rb:.074},
  {c:[0,-.31,.006],rx:.064,rf:.066,rb:.062},{c:[0,-.41,.006],rx:.057,rf:.06,rb:.055},{c:[0,-.455,0],r:.038},{c:[0,-.475,-.004],r:.01}],
  {seg:10,sub:2,uvs:.2,rip:(a,t)=>1+.035*Math.sin(6*a+t*14)*elf_sm(.45,.7,t)});
 const shaft=elf_sweep([{c:[0,-.02,.004],rx:.068,rf:.074,rb:.074},{c:[0,-.05,.002],rx:.07,rf:.074,rb:.076},{c:[0,-.075,0],rx:.06,rf:.062,rb:.066},{c:[0,-.08,0],rx:.056,rf:.058,rb:.062},
  {c:[0,-.14,-.004],rx:.055,rf:.056,rb:.066},{c:[0,-.24,-.004],rx:.046,rf:.048,rb:.052},{c:[0,-.33,0],rx:.04,rf:.043,rb:.044},{c:[0,-.37,0],rx:.041,rf:.046,rb:.042},{c:[0,-.39,.004],rx:.042,rf:.05,rb:.04}],
  {seg:12,sub:1,uvs:.12,rip:(a,t)=>1+.04*Math.sin(5*a+t*20)*elf_sm(.35,.55,t)*(1-elf_sm(.7,.85,t))});
 const foot=elf_sweep([{c:[0,-.405,-.076],r:.012},{c:[0,-.402,-.066],rx:.034,rf:.032,rb:.032},{c:[0,-.398,-.035],rx:.042,rf:.044,rb:.038},{c:[0,-.402,.01],rx:.044,rf:.042,rb:.034},{c:[0,-.412,.06],rx:.045,rf:.026,rb:.024},
  {c:[0,-.418,.11],rx:.041,rf:.02,rb:.018},{c:[0,-.422,.145],rx:.03,rf:.015,rb:.014},{c:[0,-.424,.163],rx:.01,rf:.006,rb:.006}],{seg:12,sub:1,F:[0,1,0],F2:[0,0,1],uvs:.12});
 G.boot=elf_merge([shaft,foot]);
 const fp=new THREE.Shape();fp.moveTo(0,-.078);fp.bezierCurveTo(.042,-.078,.042,-.02,.044,.03);fp.bezierCurveTo(.048,.1,.04,.168,0,.17);fp.bezierCurveTo(-.04,.168,-.048,.1,-.046,.03);fp.bezierCurveTo(-.044,-.02,-.042,-.078,0,-.078);
 const sole=new THREE.ExtrudeGeometry(fp,{depth:.01,bevelEnabled:false,curveSegments:5});sole.rotateX(PI/2);sole.translate(0,-.43,0);
 const hs=new THREE.Shape();hs.moveTo(0,-.074);hs.bezierCurveTo(.036,-.074,.038,-.04,.036,-.016);hs.lineTo(-.036,-.016);hs.bezierCurveTo(-.038,-.04,-.036,-.074,0,-.074);
 const heel=new THREE.ExtrudeGeometry(hs,{depth:.016,bevelEnabled:false,curveSegments:4});heel.rotateX(PI/2);heel.translate(0,-.424,0);
 G.sole=elf_merge([sole,heel]);
 /* torch */
 G.torchH=elf_merge([new THREE.CylinderGeometry(.03,.026,.55,8).translate(0,.2,0)]);
 G.torchW=elf_merge([new THREE.CylinderGeometry(.046,.04,.13,9).translate(0,.45,0),new THREE.CylinderGeometry(.035,.046,.03,9).translate(0,.53,0)]);
 const hd=elf_buildHead();G.head=hd.head;G.eyes=hd.eyes;G.hair=elf_buildHair();
 ELF.G=G;
 /* shared (never mutated) materials */
 const S=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.85,flatShading:false},o||{}));
 ELF.M={skinH:S(0xe6b896,{roughness:.6,vertexColors:true}),skin:S(0xe6b896,{roughness:.6}),eye:S(0xffffff,{roughness:.18,map:tx.eye}),
  hair:S(0xe2c27a,{roughness:.5,map:tx.hair,vertexColors:true}),pants:S(0x4a3826,{roughness:.92,map:tx.cloth,bumpMap:tx.cloth,bumpScale:ELF_BS}),
  cloak:S(0x2f1c6a,{roughness:.95,map:tx.cloth,bumpMap:tx.cloth,bumpScale:ELF_BS,side:THREE.DoubleSide}),leather:S(0x5a3a1e,{roughness:.7,map:tx.leather,bumpMap:tx.leather,bumpScale:ELF_BS}),
  gold:S(0xc89a48,{metalness:.8,roughness:.32}),sole:S(0x1e140c,{roughness:.9}),hood:S(0x1d1c21,{roughness:.93,map:tx.cloth,bumpMap:tx.cloth,bumpScale:ELF_BS,side:THREE.DoubleSide}),
  helm:S(0xa2a8b0,{metalness:.7,roughness:.35}),cap:S(0x6a4428,{roughness:.72,map:tx.leather,bumpMap:tx.leather,bumpScale:ELF_BS,side:THREE.DoubleSide}),
  feather:S(0xeae2d2,{roughness:.8,side:THREE.DoubleSide}),wood:S(0x4a2e18,{roughness:.85,map:tx.leather}),wrap:S(0x2a1a0e,{roughness:.95,map:tx.cloth})};
 return ELF}

function makeElf(){
 const A=elf_assets(),G=A.G,X=A.M,mk=(geo,mat)=>new THREE.Mesh(geo,mat);
 const tunic=M(0x1c1b1f,{flatShading:false,roughness:.9,map:A.tx.cloth,bumpMap:A.tx.cloth,bumpScale:ELF_BS,side:THREE.DoubleSide}),
       boot=M(0x3a2616,{flatShading:false,roughness:.7,map:A.tx.leather,bumpMap:A.tx.leather,bumpScale:ELF_BS});
 const sleeveM=tunic.clone();sleeveM.color.setHex(0x34206e);
 const g=new THREE.Group(),b=new THREE.Group();g.add(b);
 /* legs: hip -> leg (hip joint) -> knee */
 const hip=new THREE.Group();hip.position.y=.86;b.add(hip);
 const leg=s=>{const p=new THREE.Group();p.position.x=.1*s;hip.add(p);p.add(mk(G.thigh,X.pants));
  const k=new THREE.Group();k.position.y=-.42;p.add(k);k.add(mk(G.boot,boot),mk(G.sole,X.sole));return [p,k]};
 const [legL,kneeL]=leg(1),[legR,kneeR]=leg(-1);
 /* torso */
 b.add(mk(G.torso,tunic),mk(G.skirt,tunic),mk(G.neck,X.skin),mk(G.leather,X.leather),mk(G.gold,X.gold),mk(G.cloak,X.cloak));
 /* arms: arm (shoulder pivot, game drives .x) -> sh (fixed slight A-pose splay) -> elbow */
 const arm=s=>{const p=new THREE.Group();p.position.set(ELF_SH.x*s,ELF_SH.y,0);b.add(p);
  const sh=new THREE.Group();sh.rotation.set(s>0?0:.275,0,s>0?.06:-.12);p.add(sh);sh.add(mk(G.upperArm,sleeveM));
  const e=new THREE.Group();e.position.y=-.27;sh.add(e);e.add(mk(G.foreArm,sleeveM),mk(G.bracer,X.leather));
  const h=mk(s>0?G.handL:G.handR,X.skin);h.position.set(.004*s,-.205,0);h.rotation.x=s>0?-.47:-1.0;e.add(h);return [p,e,h]};
 const [armL,elbowL,handL]=arm(1),[armR,elbowR,handR]=arm(-1);
 /* head */
 const head=new THREE.Group();head.position.y=1.74;b.add(head);
 head.add(mk(G.head,X.skinH),mk(G.eyes,X.eye),mk(G.hair,X.hair));
 const hood=mk(G.hood,X.hood);head.add(hood);
 const helm=mk(G.helm,X.helm);head.add(helm);
 const cap=new THREE.Group();cap.add(mk(G.cap,X.cap),mk(G.feather,X.feather));head.add(cap);
 hood.visible=helm.visible=cap.visible=false;
 const wpn=new THREE.Group();b.add(wpn);
 /* torch: lives in the left fist (child of elbowL so it follows the forearm) */
 const torchG=new THREE.Group();torchG.rotation.x=1.1;
 const hole=new THREE.Vector3().fromArray(ELF_HOLE).applyEuler(handL.rotation).add(handL.position);torchG.position.copy(hole);elbowL.add(torchG);
 torchG.add(mk(G.torchH,X.wood),mk(G.torchW,X.wrap));
 const flame=makeFlame(.9,{n:30,smoke:10});flame.position.y=.5;torchG.add(flame);torchG.visible=false;
 return {g,b,hip,legL,legR,armL,armR,head,wpn,torchG,flame,tunic,boot,hood,helm,cap,kneeL,kneeR,elbowL,elbowR}}

