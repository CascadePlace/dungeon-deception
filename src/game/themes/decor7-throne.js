function decorThrone(D,k){const G=THEME_GEO,{r,rf}=D,S=decorS;
 const carp=decorB('carpet',G.flat,themeMat('carpetM',()=>new THREE.MeshStandardMaterial({map:THEME_TX.carpet,color:0x8a7a7a,roughness:.95,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})));
 for(const t of D.tiles){if(t.kind==='boss'||t.kind==='secret'||t.hole||!t.open.length)continue;const F={x:t.x,z:t.z,yaw:0,y:t.y},o=t.open;
  const straight=t.kind==='corr'&&o.length===2&&o[0][0]===-o[1][0]&&o[0][1]===-o[1][1];
  if(straight){decorAdd(carp,F,0,.012,0,0,o[0][0]?PI/2:0,0,1.5,1,4);continue}
  decorAdd(carp,F,0,.016,0,0,0,0,1.5,1,1.5);for(const [dx,dy] of o)decorAdd(carp,F,dx*1.375,.012,dy*1.375,0,dx?PI/2:0,0,1.5,1,1.25)}
 if(k>=1){const gx=map.gate[0],gy=map.gate[1];for(let x=gx+1;x<=gx+8;x++){const cx=x*TILE+2,cz=gy*TILE+2;decorAdd(carp,{x:cx,z:cz,yaw:0,y:decorFl(cx,cz)},0,.012,0,0,PI/2,0,2.0,1,4)}}
 // palace furnishings: gilt, white and black marble, velvet, dark mirror glass
 const gO={metalness:.7,roughness:.3},gM=themeStd(0xd69e36,gO),gS=themeStd(0xd69e36,Object.assign({flatShading:false},gO)),wM=themeStd(0xe6dfd2,{roughness:.3,flatShading:false}),
  B=(n,g,m)=>decorB('t7'+n,g,m),
  gBox=B('gB',G.box,gM),gCyl=B('gC',G.cylC,gS),gSph=B('gS',G.sph,gS),gRing=B('gR',G.ringT,gS),gCone=B('gK',G.cone,gM),
  gBowl=B('gW',G.bowl,themeStd(0xd69e36,Object.assign({flatShading:false,side:THREE.DoubleSide},gO))),
  wSph=B('wS',G.sph,wM),wCol=B('wCol',G.cyl,wM),wBox=B('wB',G.box,themeStd(0xe6dfd2,{roughness:.3})),kBox=B('kB',G.box,themeStd(0x18131a,{roughness:.18})),
  rBox=B('rB',G.box,themeStd(0x3c0910,{roughness:.2})),wax=B('wax',G.cyl,themeStd(0xf2e8d4,{roughness:.6,flatShading:false})),
  rope=B('rope',G.cylC,themeStd(0x86101a,{roughness:.95,flatShading:false})),leaf=B('leaf',G.ico,themeStd(0x1c3418,{roughness:.9})),
  cry=B('cry',G.ico,themeMat('t7cry',()=>new THREE.MeshStandardMaterial({color:0xfff4e4,emissive:0x40220c,metalness:.3,roughness:.08,flatShading:true}))),
  glass=B('gl',G.plane,themeMat('t7glass',()=>new THREE.MeshStandardMaterial({color:0x060405,emissive:0x060104,metalness:1,roughness:.06}))),
  shim=decorTri('t7shim',themeMat('t7shimM',()=>new THREE.MeshBasicMaterial({map:THEME_TX.smoke,color:0x6a2c48,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})));
 S.pulse.push({m:shim.mat,b:.13,a:.6,s:.7,p:0});
 let ng=0;const glow=(x,y,z,c,i,d)=>{if(ng++<8)S.glows.push({x,y,z,c,i,d,fl:1})},cap=n=>Math.ceil(n*k);
 const candle=(F,lx,ly,lz,h)=>{decorAdd(wax,F,lx,ly,lz,0,0,0,.021,h,.021);const [x,z]=D.wp(F,lx,lz),y=(F.y||0)+ly+h+.045;
  decorHalo('t7fl',0xffc860,.19,.95,x,y,z);decorHalo('t7gl',0xffa040,.75,.22,x,y+.02,z)};
 // white marble column on black marble base and capital, gilt bands
 const column=(f,lx)=>{const H=WH-f.y;decorAdd(wCol,f,lx,0,.2,0,0,0,.22,H,.22);
  decorAdd(kBox,f,lx,.13,.17,0,0,0,.6,.26,.44);decorAdd(kBox,f,lx,H-.13,.17,0,0,0,.6,.26,.44);
  decorAdd(gBox,f,lx,.28,.17,0,0,0,.5,.04,.4);decorAdd(gBox,f,lx,H-.28,.17,0,0,0,.5,.04,.4);
  for(const y of [.42,H-.42])decorAdd(gRing,f,lx,y,.2,0,0,0,.25,.8,.25)};
 // dark mirror in a gilt frame; a faint shape stirs in the glass
 const mirror=(f,lx)=>{const [x,z]=D.wp(f,lx,.1),room=WH-f.y;if(room<3.3||!D.ok(x,z,.6))return false;
  const w=.95,h=1.5,yc=Math.min(2.05,room-1.15);
  decorAdd(glass,f,lx,yc,.035,0,0,0,w,h,1);
  decorAdd(gBox,f,lx,yc+h/2+.05,.04,0,0,0,w+.2,.1,.07);decorAdd(gBox,f,lx,yc-h/2-.05,.04,0,0,0,w+.2,.1,.07);
  decorAdd(gBox,f,lx-w/2-.05,yc,.04,0,0,0,.1,h,.07);decorAdd(gBox,f,lx+w/2+.05,yc,.04,0,0,0,.1,h,.07);
  for(const s of [-1,1])for(const sy of [-1,1])decorAdd(gSph,f,lx+s*(w/2+.05),yc+sy*(h/2+.05),.07,0,0,0,.075);
  decorAdd(gSph,f,lx,yc+h/2+.19,.05,0,0,0,.13,.12,.05);decorAdd(gCone,f,lx,yc+h/2+.29,.05,0,0,0,.045,.16,.045);decorAdd(gSph,f,lx,yc-h/2-.15,.05,0,0,0,.08,.09,.04);
  decorQuad(shim,f,[[lx-w*.42,yc-h*.42,.042],[lx+w*.42,yc-h*.42,.042],[lx+w*.42,yc+h*.42,.042],[lx-w*.42,yc+h*.42,.042]],[0,0,1,0,1,1,0,1]);
  D.mark(x,z,.75);return true};
 // velvet rope between two gilt stanchions
 const ropeAt=(f,l0,l1,lz)=>{for(const px of [l0,l1]){decorAdd(gCone,f,px,0,lz,0,0,0,.11,.05,.11);decorAdd(gCyl,f,px,.46,lz,0,0,0,.022,.86,.022);decorAdd(gSph,f,px,.92,lz,0,0,0,.045)}
  const n=6,top=.84,sag=.2;let pv=null;for(let i=0;i<=n;i++){const t=i/n,px=l0+(l1-l0)*t,py=top-sag*4*t*(1-t);
   if(pv){const dx=px-pv[0],dy=py-pv[1];decorAdd(rope,f,(px+pv[0])/2,(py+pv[1])/2,lz,0,0,Math.atan2(-dx,dy),.022,Math.hypot(dx,dy)+.012,.022)}pv=[px,py]}};
 // crowned marble bust on a rosso plinth
 let nRope=0;
 const bust=(f,lx,wantRope)=>{const [x,z]=D.wp(f,lx,.42);if(!D.ok(x,z,.5))return false;const F={x,z,yaw:f.yaw,y:f.y};
  let rp=null;if(wantRope){const [rx,rz]=D.wp(f,lx,.98);if(D.ok(rx,rz,.7))rp=[rx,rz]}
  decorAdd(rBox,F,0,.55,0,0,0,0,.38,1,.38);decorAdd(kBox,F,0,.04,0,0,0,0,.5,.08,.5);decorAdd(kBox,F,0,1.08,0,0,0,0,.48,.06,.48);
  decorAdd(gBox,F,0,.1,0,0,0,0,.42,.04,.42);decorAdd(gBox,F,0,1.02,0,0,0,0,.42,.04,.42);
  decorAdd(wCol,F,0,1.11,0,0,0,0,.12,.08,.12);decorAdd(wSph,F,0,1.36,0,0,0,0,.27,.22,.155);decorAdd(wCol,F,0,1.46,0,0,0,0,.065,.15,.065);
  decorAdd(wSph,F,0,1.72,.015,0,0,0,.125,.155,.14);decorAdd(wBox,F,0,1.70,.15,-.25,0,0,.032,.06,.04);
  decorAdd(gRing,F,0,1.83,.015,0,0,0,.128,.35,.138);for(let i=0;i<3;i++){const a=PI/2+(i-1)*.9;decorAdd(gCone,F,Math.cos(a)*.122,1.84,.015+Math.sin(a)*.13,0,0,0,.024,.085,.024)}
  props.push({x,z,r:.32});D.mark(x,z,.6);
  if(rp){ropeAt(f,lx-.55,lx+.55,.98);props.push({x:rp[0],z:rp[1],r:.4});D.mark(rp[0],rp[1],.8);nRope++}return true};
 // floor-standing gilt candelabrum, three lights
 const candelabrum=(f,lx,lz)=>{const [x,z]=D.wp(f,lx,lz);if(!D.ok(x,z,.45))return false;const F={x,z,yaw:f.yaw,y:f.y};
  decorAdd(gCone,F,0,0,0,0,0,0,.17,.2,.17);decorAdd(gSph,F,0,.22,0,0,0,0,.06);
  decorAdd(gCyl,F,0,.85,0,0,0,0,.022,1.26,.022);decorAdd(gSph,F,0,.78,0,0,0,0,.05,.06,.05);decorAdd(gSph,F,0,1.22,0,0,0,0,.04);
  decorAdd(gBox,F,0,1.47,0,0,0,0,.68,.028,.028);for(const s of [-1,1])decorAdd(gSph,F,s*.36,1.47,0,0,0,0,.025);
  for(const ax of [-.32,0,.32]){const top=ax?1.5:1.6;decorAdd(gCyl,F,ax,(1.47+top)/2,0,0,0,0,.014,top-1.46,.014);decorAdd(gBowl,F,ax,top+.03,0,0,0,0,.05,.035,.05);candle(F,ax,top+.02,0,.18)}
  glow(x,F.y+1.8,z,0xffbe68,.9,6);props.push({x,z,r:.22});D.mark(x,z,.7);return true};
 // gilt urn with a clipped topiary, in a corner
 const urn=c=>{const [x,z]=D.wp(c,0,.62);if(!D.ok(x,z,.4))return false;const F={x,z,yaw:c.yaw,y:c.y};
  decorAdd(kBox,F,0,.07,0,0,0,0,.34,.14,.34);decorAdd(gBox,F,0,.15,0,0,0,0,.3,.02,.3);decorAdd(gCyl,F,0,.2,0,0,0,0,.07,.08,.07);
  decorAdd(gSph,F,0,.4,0,0,0,0,.19,.2,.19);decorAdd(gRing,F,0,.53,0,0,0,0,.16,.5,.16);decorAdd(gCyl,F,0,.6,0,0,0,0,.1,.12,.1);decorAdd(gRing,F,0,.66,0,0,0,0,.13,.5,.13);
  for(const s of [-1,1])decorAdd(gRing,F,s*.2,.48,0,PI/2,0,0,.07,.5,.07);
  decorAdd(leaf,F,0,.88,0,0,r()*3,0,.24,.26,.24);decorAdd(leaf,F,.07,1.08,.03,0,r()*3,0,.14);
  props.push({x,z,r:.3});D.mark(x,z,.55);return true};
 // gilt chandelier with crystal drops over a chamber
 const chand=t=>{const ry=Math.max(WH-1.15,t.y+2.45);if(ry>WH-.45)return false;const F={x:t.x,z:t.z,yaw:0,y:0},len=WH-ry;
  decorAdd(gRing,F,0,ry,0,0,0,0,.62,.7,.62);decorAdd(gRing,F,0,ry+.2,0,0,0,0,.3,.6,.3);
  decorAdd(gBowl,F,0,ry+.02,0,0,0,0,.2,.24,.2);decorAdd(gSph,F,0,ry-.26,0,0,0,0,.05,.07,.05);
  decorAdd(gCyl,F,0,ry+len/2,0,0,0,0,.018,len,.018);for(const a of [PI/4,-PI/4])decorAdd(gCyl,F,0,ry,0,0,a,PI/2,.014,1.24,.014);
  for(let i=0;i<6;i++){const a=i/6*PI*2,cx=Math.cos(a)*.62,cz=Math.sin(a)*.62,b=a+PI/6;decorAdd(gBowl,F,cx,ry+.04,cz,0,0,0,.05,.035,.05);candle(F,cx,ry+.03,cz,.14);
   decorAdd(cry,F,Math.cos(b)*.6,ry-.09,Math.sin(b)*.6,0,0,0,.022,.05,.022)}
  glow(t.x,ry,t.z,0xffc070,1.0,8);return true};
 let nCol=0,nMir=0,nBust=0,nCan=0;
 for(const f of D.faces){const room=f.t.kind==='cell'||f.t.kind==='boss',q=r();
  if(room&&q<.22*k){if(nCol>=cap(14))continue;const [ax,az]=D.wp(f,-1.25,.25),[bx2,bz]=D.wp(f,1.25,.25),[mx,mz]=D.wp(f,0,.1);
   if(D.ok(ax,az,.35)&&D.ok(bx2,bz,.35)&&D.ok(mx,mz,.6)){column(f,-1.25);column(f,1.25);decorBanner(f,0,'banR');D.mark(ax,az,.4);D.mark(bx2,bz,.4);D.mark(mx,mz,.7);nCol++}}
  else if(q<.3*k){if(nMir<cap(14)&&mirror(f,rf(-.8,.8)))nMir++}
  else if(q<.37*k){if(nBust<cap(14)&&bust(f,rf(-.9,.9),room&&nRope<cap(5)))nBust++}
  else if(q<.45*k){if(nCan<cap(12)&&candelabrum(f,rf(-1.1,1.1),.42))nCan++}
  else if(q<.48*k){const lx=rf(-1,1),[x,z]=D.wp(f,lx,.1);if(D.ok(x,z,.75)&&decorBanner(f,lx,'banR'))D.mark(x,z,.8)}}
 let nCh=0;for(const t of D.tiles){if(t.kind!=='cell'||t.hole||r()>=.3*k||nCh>=cap(7))continue;if(chand(t))nCh++}
 let nUrn=0;for(const c of D.corners){if(c.t.kind==='boss'||c.t.kind==='secret'||r()>=.22*k||nUrn>=cap(12))continue;if(urn(c))nUrn++}
 for(const c of D.corners)if(c.t.kind==='boss')decorBrazier(c,0,.85,true)}

