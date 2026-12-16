function decorKeep(D,k){const G=THEME_GEO,{r,rf,rI}=D,S=decorS,T=THEME_TX,K=KP2,BAY=K.bay,
  mine=lookOf()===LOOK[2],PZ=mine?-.13:-.02,TZ=mine?-.024:-.02;   // face-frame depth of the plaster / of the timber fronts (box walls: the face)
 if(!T.k2oak)T.k2oak=kp2OakTex();if(!T.k2shield)T.k2shield=kp2ShieldTex();
 const iM=themeStd(0x26241f,{metalness:.6,roughness:.5}),sM=themeStd(0x3e4146,{metalness:.7,roughness:.42}),wM=themeStd(0xe8dcc0,{roughness:.7}),
  oak=decorB('k2oak',G.box,themeMat('k2oakM',()=>new THREE.MeshStandardMaterial({map:T.k2oak,color:0xb8a898,roughness:.88}))),
  chr=decorB('k2char',G.box,themeStd(0x17120f,{roughness:.95})),
  iron=decorB('k2iron',G.box,iM),ironC=decorB('k2ironC',G.cylC,iM),
  stB=decorB('k2stB',G.box,sM),stC=decorB('k2stC',G.cylC,sM),stS=decorB('k2stS',G.sph,sM),stP=decorB('k2stP',G.cap,sM),stK=decorB('k2stK',G.cone,sM),
  wax=decorB('wax',G.cyl,wM),drip=decorB('k2drip',G.sph,wM),
  ash=decorB('k2ash',G.cap,themeStd(0x4c4a47,{roughness:1})),plas=decorB('k2plas',G.ico,themeStd(0x8e877a,{roughness:1})),
  blk=decorB('k2blk',G.box,themeMat('k2blkM',()=>new THREE.MeshBasicMaterial({color:0x040303}))),
  pew=decorB('k2pew',G.cyl,themeStd(0x77756e,{metalness:.5,roughness:.42})),dish=decorB('k2dish',G.disc,themeStd(0x67655e,{metalness:.4,roughness:.5})),
  leath=decorB('k2leath',G.box,themeStd(0x3a2416,{roughness:.8})),
  scorch=decorB('scorch',G.disc,themeMat('scorchM',()=>new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}))),
  pane=decorB('k2pane',G.plane,themeMat('moonPane',()=>new THREE.MeshBasicMaterial({color:0xa8c4ff}))),
  shield=decorTri('k2shield',themeMat('k2shieldM',()=>new THREE.MeshStandardMaterial({map:T.k2shield,alphaTest:.5,roughness:.6,metalness:.2,side:THREE.DoubleSide}))),
  shaft=decorTri('beam',themeMat('beamM',()=>new THREE.MeshBasicMaterial({map:T.beam,color:0x5a78c8,transparent:true,opacity:.32,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})));
 // heraldic shield over two crossed swords, hung in an upper plaster bay
 const trophy=(f,lx,ly)=>{
  for(const s of [-1,1]){const a=s*.72,sn=Math.sin(a),cs=Math.cos(a),at=d=>[lx-sn*d,ly-.04+cs*d];let p=at(0);
   decorAdd(stB,f,p[0],p[1],PZ+.008,0,0,a,.042,.8,.008);p=at(.43);decorAdd(iron,f,p[0],p[1],PZ+.014,0,0,a,.2,.03,.03);
   p=at(.51);decorAdd(leath,f,p[0],p[1],PZ+.014,0,0,a,.032,.14,.032);p=at(.6);decorAdd(stS,f,p[0],p[1],PZ+.014,0,0,0,.032)}
  const c=rI(0,3),u0=(c&1)*.5,v1=1-(c>>1)*.5,v0=v1-.5,w=.27,h=.33,z=PZ+.04;
  decorQuad(shield,f,[[lx-w,ly-h,z],[lx+w,ly-h,z],[lx+w,ly+h,z],[lx-w,ly+h,z]],[u0,v0,u0+.5,v0,u0+.5,v1,u0,v1])};
 // iron candle sconce on the centre stud, wax run down the candle and over the pan
 const candle=f=>{const ly=Math.min(2.3,Math.max(1.75,f.y+1.05))-f.y,z=TZ+.17;
  decorAdd(iron,f,0,ly,TZ+.01,0,0,0,.08,.22,.02);decorAdd(iron,f,0,ly-.07,TZ+.09,0,0,0,.025,.025,.16);decorAdd(ironC,f,0,ly-.055,z,0,0,0,.075,.014,.075);
  const ch=rf(.06,.17),cy=ly-.048;decorAdd(wax,f,0,cy,z,0,0,0,.024,ch,.024);
  for(let i=0;i<3;i++){const a=rf(0,6.28);decorAdd(drip,f,Math.cos(a)*.022,cy+ch*rf(.25,.85),z+Math.sin(a)*.022,0,0,0,.008,rf(.018,.04),.008)}
  for(let i=0;i<2;i++){const a=rf(0,6.28);decorAdd(drip,f,Math.cos(a)*.072,ly-.075,z+Math.sin(a)*.072,0,0,0,.009,rf(.02,.045),.009)}
  if(r()<.6){const [x,zw]=D.wp(f,0,z),y=f.y+cy+ch+.035;decorHalo('candle',0xffc070,.14,.95,x,y,zw);decorHalo('candleG',0xff9a40,.7,.2,x,y+.02,zw)}
  else decorAdd(blk,f,0,cy+ch+.01,z,0,0,0,.005,.02,.005)};
 // a suit of plate on an oak plinth, halberd at its side
 const armour=(f,x,z)=>{const F={x,z,yaw:f.yaw+rf(-.2,.2),y:f.y};
  decorAdd(oak,F,0,.05,0,0,0,0,.58,.1,.46);
  for(const s of [-1,1]){decorAdd(stB,F,s*.1,.15,.05,0,0,0,.11,.08,.24);decorAdd(stC,F,s*.1,.39,0,0,0,0,.065,.42,.065);decorAdd(stS,F,s*.1,.62,.025,0,0,0,.075,.07,.075);
   decorAdd(stC,F,s*.1,.84,0,0,0,0,.08,.38,.08);decorAdd(stP,F,s*.25,1.45,0,0,0,-s*.55,.13,.1,.14);
   decorAdd(stC,F,s*.28,1.17,.03,-.15,0,s*.1,.055,.46,.055);decorAdd(stS,F,s*.3,.92,.07,0,0,0,.055,.06,.07)}
  decorAdd(stC,F,0,1.08,0,0,0,0,.2,.18,.15);decorAdd(stS,F,0,1.31,.015,0,0,0,.22,.27,.15);decorAdd(stC,F,0,1.6,0,0,0,0,.07,.07,.07);
  decorAdd(stC,F,0,1.75,0,0,0,0,.125,.24,.125);decorAdd(stP,F,0,1.87,0,0,0,0,.125,.08,.125);decorAdd(blk,F,0,1.78,.12,0,0,0,.17,.016,.02);
  decorAdd(oak,F,.4,1.15,.1,0,0,0,.032,2.3,.032);decorAdd(stB,F,.4,2.08,.18,0,0,0,.014,.24,.15);decorAdd(stK,F,.4,2.28,.1,0,0,0,.03,.24,.03)};
 // a weapon rack with spears leant in it
 const rack=(f,x,z)=>{const F={x,z,yaw:f.yaw,y:f.y};
  for(const s of [-1,1])decorAdd(oak,F,s*.52,.78,0,0,0,0,.07,1.56,.07);
  decorAdd(oak,F,0,1.32,0,0,0,0,1.12,.06,.08);decorAdd(oak,F,0,.42,0,0,0,0,1.12,.06,.08);decorAdd(oak,F,0,.04,.06,0,0,0,1.12,.08,.22);
  const n=rI(2,4);for(let i=0;i<n;i++){const px=-.36+i*.24+rf(-.03,.03),t=rf(-.07,.07),L=rf(1.75,2);
   decorAdd(oak,F,px-Math.sin(t)*L/2,.04+Math.cos(t)*L/2,.05,0,0,t,.028,L,.028);decorAdd(stK,F,px-Math.sin(t)*L,.04+Math.cos(t)*L,.05,0,0,t,.032,.24,.032)}};
 // a leaded window in an upper bay, cold moonlight slanting in
 const win=(f,lx)=>{const yb=K.g1+.12-f.y,yt=K.tp-.1-f.y,yc=(yb+yt)/2,hh=yt-yb;
  decorAdd(pane,f,lx,yc,PZ+.003,0,0,0,.5,hh,1);decorAdd(iron,f,lx,yc,PZ+.012,0,0,0,.018,hh,.01);
  for(const t of [-1,1])decorAdd(iron,f,lx,yc+t*hh/6,PZ+.012,0,0,0,.5,.016,.01);
  for(const s of [-1,1])decorAdd(oak,f,lx+s*.29,yc,PZ+.03,0,0,0,.08,hh+.1,.06);
  decorAdd(oak,f,lx,yb-.05,PZ+.05,0,0,0,.7,.08,.1);decorAdd(oak,f,lx,yt+.05,PZ+.03,0,0,0,.7,.08,.06);
  decorQuad(shaft,f,[[lx-.6,.02,2.4],[lx+.6,.02,2.4],[lx+.22,yt,PZ+.01],[lx-.22,yt,PZ+.01]],[0,0,1,0,1,1,0,1]);
  const [fx,fz]=D.wp(f,lx,2.2);decorHalo('moonF',0x5a7ac8,1.8,.16,fx,f.y+.05,fz);S.glows.push({x:fx,y:f.y+1.2,z:fz,c:0x8aa8ff,i:.6,d:5.5})};
 // a trestle table with benches, some knocked over, tankards and guttered candles on top (only in straight runs or dead ends, laid along the passage)
 const table=t=>{const yaw=t.open.some(o=>o[0])?0:t.open.some(o=>o[1])?PI/2:r()<.5?0:PI/2,
   F={x:t.x+rf(-.2,.2),z:t.z+rf(-.2,.2),yaw,y:t.y},burnt=r()<.35;
  decorAdd(burnt?chr:oak,F,0,.76,0,0,0,burnt?rf(-.04,.04):0,2.3,.07,.82);
  for(const s of [-1,1]){decorAdd(oak,F,s*.85,.38,0,0,0,0,.08,.7,.1);decorAdd(oak,F,s*.85,.04,0,0,0,0,.1,.08,.72);decorAdd(oak,F,s*.85,.7,0,0,0,0,.1,.06,.72)}
  decorAdd(oak,F,0,.3,0,0,0,0,1.62,.06,.06);
  for(const s of [-1,1]){if(r()<.3)decorAdd(oak,F,rf(-.2,.2),.15,s*rf(.92,1.05),s*1.45,0,0,2,.05,.3);
   else{decorAdd(oak,F,0,.44,s*.64,0,0,0,2,.05,.3);for(const e of [-.8,.8])decorAdd(oak,F,e,.21,s*.64,0,0,0,.05,.42,.24)}}
  const n=rI(2,5);for(let i=0;i<n;i++){const px=rf(-.95,.95),pz=rf(-.26,.26),q=r();
   if(q<.35)decorAdd(dish,F,px,.797,pz,0,0,0,.11);
   else if(q<.7){if(r()<.3)decorAdd(pew,F,px,.84,pz,PI/2,0,0,.045,.12,.045);else decorAdd(pew,F,px,.795,pz,0,0,0,.045,.12,.045)}
   else{const h=rf(.04,.1);decorAdd(wax,F,px,.795,pz,0,0,0,.03,h,.03);decorAdd(drip,F,px+.028,.795+h*.5,pz,0,0,0,.008,.03,.008);decorAdd(drip,F,px,.797,pz,0,0,0,.06,.005,.05)}}
  for(const e of [-.65,.65]){const [px,pz]=D.wp(F,e,0);props.push({x:px,z:pz,r:.55})}D.mark(F.x,F.z,1.6)};
 for(const f of D.faces){const ub=3.23-f.y,roll=r(),side=r()<.5?-BAY:BAY;
  if(roll<.12*k){const [x,z]=D.wp(f,side,.1);if(D.ok(x,z,.75)&&decorBanner(f,side,'banB'))D.mark(x,z,.8)}
  else if(roll<.21*k){const [x,z]=D.wp(f,side,.1);if(ub>1.3&&D.ok(x,z,.6)){trophy(f,side,ub);D.mark(x,z,.65)}}
  else if(roll<.33*k){const [x,z]=D.wp(f,0,.1);if(D.ok(x,z,.5)){candle(f);D.mark(x,z,.55)}}
  else if(roll<.385*k){const [x,z]=D.wp(f,side,.42);if(D.ok(x,z,.6)){armour(f,x,z);props.push({x,z,r:.38});D.mark(x,z,.75)}}
  else if(roll<.44*k){const [x,z]=D.wp(f,side,.25);if(D.ok(x,z,.65)){rack(f,x,z);props.push({x,z,r:.4});D.mark(x,z,.8)}}
  else if(roll<.49*k){const [x,z]=D.wp(f,side,.1);if(D.ok(x,z,.6)){win(f,side);D.mark(x,z,.7)}}
  // ash, charred timber and fallen daub along the foot of the walls
  if(r()<.3*k){const lx=rf(-1.5,1.5),lz=rf(.2,.8),[x,z]=D.wp(f,lx,lz);
   if(D.ok(x,z,.3)){const t=r();
    if(t<.4){decorAdd(ash,f,lx,0,lz,0,rf(0,6),0,rf(.25,.5),rf(.05,.12),rf(.2,.38));const n=rI(1,3);
     for(let j=0;j<n;j++)decorAdd(chr,f,lx+rf(-.3,.3),.03,lz+rf(-.2,.2),rf(-.3,.3),rf(0,6),rf(-.2,.2),rf(.12,.35),rf(.04,.07),rf(.05,.09))}
    else if(t<.72){decorAdd(scorch,f,lx,.012,lz+.2,0,rf(0,6),0,rf(.5,.9),1,rf(.4,.7));const n=rI(1,3);
     for(let j=0;j<n;j++)decorAdd(chr,f,lx+rf(-.3,.3),.03+j*.045,lz+rf(-.12,.12),rf(-.06,.06),rf(-.7,.7),rf(-.08,.08),rf(.6,1.3),.045,rf(.1,.18))}
    else{const n=rI(3,6);for(let j=0;j<n;j++)decorAdd(plas,f,lx+rf(-.35,.35),.025,lz*.5+rf(-.08,.2),rf(0,3),rf(0,3),rf(0,3),rf(.04,.11),rf(.02,.04),rf(.04,.09));
     decorAdd(ash,f,lx,0,lz*.5+.05,0,rf(0,6),0,rf(.2,.35),rf(.03,.06),rf(.15,.25))}
    D.mark(x,z,.3)}}}
 for(const t of D.tiles){
  // heavy ceiling beams: across corridors, in long runs through rooms, carried on corbels where they meet a wall
  if(mine){const ax=t.walls.filter(w=>w.dx).length===2&&t.walls.filter(w=>w.dy).length<2,F={x:t.x,z:t.z,yaw:ax?0:PI/2,y:0},F0={x:t.x,z:t.z,yaw:0,y:0};
   decorAdd(oak,F,0,WH-.12,0,0,0,0,TILE,.24,.26);
   for(const w of t.walls)if((ax?w.dx:w.dy)&&r()<.7)decorAdd(oak,F0,w.dx*1.87,WH-.37,w.dy*1.87,0,0,0,w.dx?.26:.3,.26,w.dx?.3:.26)}
  if(t.hole)continue;
  let tab=false;
  if(t.kind==='cell'&&r()<.16*k&&!(t.open.some(o=>o[0])&&t.open.some(o=>o[1]))&&D.ok(t.x,t.z,1.6)){table(t);tab=true}
  if((t.kind==='cell'||t.kind==='boss')&&r()<(tab?.6:.09)*k)decorChandelier(t);
  else if(r()<.1*k){const x=t.x+rf(-1,1),z=t.z+rf(-1,1);if(D.ok(x,z,.8)){const F={x,z,yaw:0,y:t.y};
   decorAdd(scorch,F,0,.011,0,0,rf(0,6),0,rf(.8,1.4),1,rf(.6,1.1));decorAdd(ash,F,rf(-.3,.3),0,rf(-.3,.3),0,rf(0,6),0,rf(.3,.55),rf(.06,.12),rf(.25,.4))}}}
 for(const c of D.corners)if(r()<.4*k)decorWeb(c,rf(.6,1.3))}

