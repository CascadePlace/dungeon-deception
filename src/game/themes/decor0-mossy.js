/* ----- per-theme decor (k = density multiplier, < 1 when mixed into an endless level) ----- */
function decorMossy(D,k){const G=THEME_GEO,{r,rf,rI}=D,S=decorS,A=l0Assets();
 const wood=decorB('l0wood',G.box,themeMat('l0woodM',()=>new THREE.MeshStandardMaterial({map:A.wood,bumpMap:A.wood,bumpScale:.05,color:0xd8c4a8,roughness:.9}))),
  root=decorB('l0root',G.cone,themeStd(0x46301c,{roughness:.95})),rootT=decorB('l0rootT',G.cyl,themeStd(0x3a2716,{roughness:.95})),
  stem=decorB('l0stem',G.cyl,themeStd(0xcfc2a2)),cap=decorB('l0cap',G.cap,themeStd(0xffffff,null,'tintCap'),1),
  gcap=decorB('l0glow',G.cap,themeMat('mGlowM',()=>new THREE.MeshStandardMaterial({color:0xa8ffd0,emissive:0x38ff9a,emissiveIntensity:1.1,roughness:.4,flatShading:true}))),
  moss=decorB('l0moss',G.cap,themeStd(0x46642a,{roughness:1})),fern=decorB('l0fern',A.frond,A.fernM),grass=decorB('l0grass',A.up,A.grassM),
  rock=decorB('l0rock',G.ico,themeStd(0xffffff,{roughness:.95},'l0rk'),1),
  capCols=[0x9a7650,0x7a5a3a,0xb08a5a,0x8a3a2a,0xc0a070],rockCols=[0x5a5248,0x665846,0x4a443c,0x6e624e,0x40382e];
 let nGlow=0,hm=null;
 const rocks=(F,lx,lz,n,s0,s1)=>{for(let j=0;j<n;j++){const s=rf(s0,s1);decorAdd(rock,F,lx+rf(-.3,.3),s*.3,lz+rf(-.12,.12),rf(0,3),rf(0,3),rf(0,3),s*rf(1,1.4),s*rf(.55,.8),s,rockCols[rI(0,4)])}};
 // timber shoring across straight passages: two posts, a cap beam under the earth ceiling, knee braces
 for(const t of D.tiles){if(t.hole)continue;const has=(dx,dy)=>t.walls.some(w=>w.dx===dx&&w.dy===dy),ew=has(1,0)&&has(-1,0),ns=has(0,1)&&has(0,-1);
  if(ew===ns||r()>=.24*k)continue;const F={x:t.x,z:t.z,yaw:ew?0:PI/2,y:t.y},ph=WH-t.y-.26,[ax,az]=D.wp(F,-1.84,0),[bx,bz]=D.wp(F,1.84,0);
  if(ph<2.4||!D.ok(ax,az,.3)||!D.ok(bx,bz,.3))continue;
  decorAdd(wood,F,-1.84,ph/2,0,0,rf(-.3,.3),rf(-.035,.035),.22,ph,.22);decorAdd(wood,F,1.84,ph/2,0,0,rf(-.3,.3),rf(-.035,.035),.22,ph,.22);
  decorAdd(wood,F,0,ph+.13,0,rf(-.02,.02),0,PI/2,.25,3.96,.26);
  decorAdd(wood,F,-1.48,ph-.26,0,0,0,-.785,.12,.62,.12);decorAdd(wood,F,1.48,ph-.26,0,0,0,.785,.12,.62,.12);
  rocks(F,-1.6,0,rI(1,3),.05,.12);rocks(F,1.6,0,rI(1,3),.05,.12);D.mark(ax,az,.4);D.mark(bx,bz,.4)}
 for(const f of D.faces){
  // plank revetment holding back the earth: two posts with boards behind them
  if(r()<.12*k){const [cx,cz]=D.wp(f,0,.3),[p1x,p1z]=D.wp(f,-1.72,.2),[p2x,p2z]=D.wp(f,1.72,.2),ph=WH-f.y-.02;
   if(ph>2.4&&D.ok(cx,cz,1)&&D.ok(p1x,p1z,.25)&&D.ok(p2x,p2z,.25)){
    decorAdd(wood,f,-1.72,ph/2,.2,0,0,rf(-.03,.03),.2,ph,.2);decorAdd(wood,f,1.72,ph/2,.2,0,0,rf(-.03,.03),.2,ph,.2);
    const nb=rI(3,6);for(let j=0;j<nb;j++)decorAdd(wood,f,rf(-.06,.06),.16+j*.25,.068,rf(-.02,.02),0,PI/2+rf(-.025,.025),.23,3.5,.05);
    rocks(f,rf(-1.2,1.2),.35,rI(1,3),.05,.13);D.mark(cx,cz,.9);continue}}
  // roots hanging from the earth overhead, a few long tendrils down the wall
  if(r()<.34*k){const C0=D.C(f),lx0=rf(-1.4,1.4),n=rI(2,5);
   for(let j=0;j<n;j++)decorAdd(root,C0,lx0+rf(-.45,.45),WH,rf(.06,.55),PI+rf(-.2,.2),0,rf(-.2,.2),rf(.02,.055),rf(.3,1.4),rf(.02,.055));
   if(r()<.7){const n2=rI(1,3);for(let j=0;j<n2;j++)decorAdd(rootT,C0,lx0+rf(-.5,.5),WH,rf(.03,.2),PI+rf(-.08,.08),0,rf(-.08,.08),.012,rf(.9,2.4),.012)}}
  // mushroom clusters, some glowing
  if(r()<.26*k){const lx=rf(-1.5,1.5),[wx,wz]=D.wp(f,lx,.25);
   if(D.ok(wx,wz,.45)){const glow=r()<.3,n=rI(3,7);
    for(let j=0;j<n;j++){const ox=lx+rf(-.4,.4),oz=rf(.05,.42),h=rf(.05,.24),rad=rf(.05,.12)+h*.2;
     decorAdd(stem,f,ox,0,oz,0,0,rf(-.15,.15),rad*.28,h,rad*.28);decorAdd(glow?gcap:cap,f,ox,h*.9,oz,rf(-.2,.2),0,rf(-.2,.2),rad,rad*.55,rad,capCols[rI(0,4)])}
    if(glow){hm=decorHalo('l0mush',0x60ffa0,.9,.32,wx,f.y+.2,wz);if(nGlow<8){nGlow++;S.glows.push({x:wx,y:f.y+.45,z:wz,c:0x50ff90,i:.75,d:5})}}
    D.mark(wx,wz,.5)}}
  // ferns arching out of the wall foot
  if(r()<.16*k){const lx=rf(-1.5,1.5),[wx,wz]=D.wp(f,lx,rf(.22,.4));
   if(D.ok(wx,wz,.4)){const n=rI(5,8),s=rf(.45,.85);
    for(let j=0;j<n;j++)decorAdd(fern,{x:wx,z:wz,y:f.y,yaw:f.yaw-1.8+3.6*(j+rf(.15,.85))/n},0,.02,0,rf(.35,.85),0,rf(-.15,.15),s*rf(.28,.38),s*rf(.8,1.1),s);
    D.mark(wx,wz,.35)}}
  // grass tufts
  if(r()<.3*k){const nT=rI(1,3);for(let q=0;q<nT;q++){const lx=rf(-1.7,1.7),[wx,wz]=D.wp(f,lx,rf(.08,.4));if(!D.ok(wx,wz,.15))continue;const s=rf(.22,.42),a0=rf(0,3);
   for(let j=0;j<3;j++)decorAdd(grass,{x:wx,z:wz,y:f.y,yaw:a0+j*1.047},0,0,0,rf(-.12,.12),0,0,s*rf(.9,1.2),s,1)}}
  // loose stones and moss cushions along the foot
  if(r()<.32*k){const lx=rf(-1.6,1.6),[wx,wz]=D.wp(f,lx,.2);if(D.ok(wx,wz,.25))rocks(f,lx,.2,rI(2,4),.05,.17)}
  if(r()<.26*k){const lx=rf(-1.6,1.6),[wx,wz]=D.wp(f,lx,.2);if(D.ok(wx,wz,.3)){const n=rI(2,4);for(let j=0;j<n;j++)decorAdd(moss,f,lx+rf(-.4,.4),-.01,rf(.02,.25),0,rf(0,6),0,rf(.15,.35),rf(.04,.1),rf(.12,.25))}}}
 // boulders settled into corners
 for(const c of D.corners){if(r()>=.3*k)continue;const x=c.x-c.dx*.38,z=c.z-c.dy*.38;
  if(D.ok(x,z,.4)){const s=rf(.24,.42);decorAdd(rock,{x,z,y:c.y,yaw:rf(0,6)},0,s*.25,0,rf(0,.4),0,rf(0,.4),s*1.2,s*.7,s,rockCols[rI(0,4)]);D.mark(x,z,.5)}}
 // short root clumps hanging over the middle of passages and rooms
 for(const t of D.tiles){if(r()>=.3*k)continue;const F={x:t.x+rf(-1.2,1.2),z:t.z+rf(-1.2,1.2),yaw:rf(0,6),y:0},n=rI(3,6);
  for(let j=0;j<n;j++)decorAdd(root,F,rf(-.35,.35),WH,rf(-.35,.35),PI+rf(-.25,.25),0,rf(-.25,.25),rf(.015,.04),rf(.2,.75),rf(.015,.04))}
 if(hm)S.pulse.push({m:hm,b:.32,a:.3,s:1.3,p:0})}

