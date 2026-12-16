function decorOrc(D,k){const G=THEME_GEO,{r,rf,rI}=D;
 const pole=decorB('oPole',G.cyl,themeStd(0x5a3c22)),rod=decorB('oRod',G.cylC,themeStd(0x4a321c)),tip=decorB('oTip',G.cone,themeStd(0x9a7a50)),
  rope=decorB('oRope',G.box,themeStd(0x86704a)),horn=decorB('oHorn',G.cone,themeStd(0xe2d4b0,{roughness:.6})),
  iron=decorB('oIron',G.cone,themeStd(0x77736a,{metalness:.7,roughness:.38})),blade=decorB('oBlade',G.box,themeStd(0x5e5a52,{metalness:.7,roughness:.4})),
  fur=decorB('oFur',G.sph,themeStd(0x5e4630,{roughness:1})),furD=decorB('oFurD',G.sph,themeStd(0x2e241c,{roughness:1})),meat=decorB('oMeat',G.sph,themeStd(0x7a3420,{roughness:.6})),
  bone=decorB('bone',G.cylC,themeStd(0xd6caac,{roughness:.75})),
  hq=decorTri('oHide',themeMat('oHideM',()=>new THREE.MeshStandardMaterial({map:orcHideTex(),alphaTest:.5,side:THREE.DoubleSide,roughness:.95})));
 // heap of gnawed bones at the foot of the palisade
 const pile=(f,lx)=>{const n=rI(5,9);for(let j=0;j<n;j++)decorBone(f,lx+rf(-.45,.45),rf(.025,.1),rf(.08,.45),rf(0,PI),rf(-.3,.3),rf(.22,.45));
  const ns=rI(0,2);for(let j=0;j<ns;j++)decorSkull(f,lx+rf(-.35,.35),.1,rf(.15,.35),rf(-.6,.6),rf(.9,1.15));
  if(r()<.5)decorAdd(horn,f,lx+rf(-.4,.4),.05,rf(.2,.4),PI/2-.2,rf(0,PI*2),0,.04,.35,.04)};
 // a hide stretched on a stick frame and laced to the logs
 const hide=(f,lx)=>{const y0=rf(.85,1.05),y1=y0+rf(1.3,1.55),hw=rf(.55,.66),lz=.1,fl=r()<.5,uA=fl?.496:.004,uB=fl?.004:.496,cy=(y0+y1)/2,H=y1-y0+.3,W=hw*2+.3;
  decorQuad(hq,f,[[lx-hw,y1,lz],[lx+hw,y1,lz],[lx+hw,y0,lz],[lx-hw,y0,lz]],[uA,1,uB,1,uB,0,uA,0]);
  for(const sx of [-1,1])decorAdd(rod,f,lx+sx*hw,cy,lz+.02,0,0,rf(-.04,.04),.028,H,.028);
  for(const yy of [y0,y1])decorAdd(rod,f,lx,yy,lz+.05,0,0,PI/2+rf(-.04,.04),.026,W,.026);
  for(const sx of [-1,1])for(const yy of [y0,y1])decorAdd(rope,f,lx+sx*hw,yy,lz+.05,0,0,PI/4,.07,.07,.07)};
 // crossed bones, a skull and two tusks lashed onto the logs
 const charm=(f,lx,y)=>{decorAdd(bone,f,lx,y,.08,0,0,PI/4,.026,.62,.026);decorAdd(bone,f,lx,y,.1,0,0,-PI/4,.026,.62,.026);
  decorAdd(rope,f,lx,y,.1,0,0,PI/4,.07,.07,.05);decorSkull(f,lx,y+.02,.16,0,1.25);
  decorAdd(horn,f,lx-.16,y-.12,.14,.25,0,.55,.035,.3,.035);decorAdd(horn,f,lx+.16,y-.12,.14,.25,0,-.55,.035,.3,.035)};
 // weapon rack: two posts and two bars, spears (and the odd axe) leaning on it
 const rack=(f,lx)=>{const n=rI(3,5),W=n*.3+.3;
  for(const sx of [-1,1]){decorAdd(pole,f,lx+sx*W/2,0,.3,0,0,0,.045,1.55,.045);decorAdd(rope,f,lx+sx*W/2,1.38,.3,0,0,PI/4,.09,.09,.09)}
  decorAdd(rod,f,lx,1.38,.3,0,0,PI/2,.035,W+.25,.035);decorAdd(rod,f,lx,.32,.36,0,0,PI/2,.035,W+.25,.035);
  for(let j=0;j<n;j++){const px=lx-W/2+.3+j*.3+rf(-.04,.04),ax=r()<.25,tl=-rf(.17,.24),L=ax?rf(1.5,1.7):rf(2.1,2.45),bz=.62,ty=L*Math.cos(tl),tz=bz+L*Math.sin(tl);
   decorAdd(pole,f,px,0,bz,tl,0,0,.022,L,.022);
   if(ax)decorAdd(blade,f,px+.09,ty-.14,tz+.02,tl,0,0,.18,.22,.03);
   else{decorAdd(iron,f,px,ty,tz,tl,0,0,.04,.3,.025);decorAdd(rope,f,px,ty-.03,tz+.005,tl,0,0,.05,.08,.05)}}};
 // spiked barricade (cheval-de-frise) along a corridor wall
 const cheval=(f,lx,n)=>{const sp=.5,L=(n-1)*sp,bz=.72,by=.5;decorAdd(rod,f,lx,by,bz,0,0,PI/2,.07,L+.5,.07);
  for(let j=0;j<n;j++){const px=lx-L/2+j*sp,b=.78+rf(-.06,.06);
   for(const sg of [1,-1]){const a=sg*b,len=1.6;decorAdd(rod,f,px+sg*.03,by,bz,a,0,0,.04,len,.04);decorAdd(tip,f,px+sg*.03,by+Math.cos(a)*len/2,bz+Math.sin(a)*len/2,a,0,0,.04,.22,.04)}
   decorAdd(rope,f,px,by,bz,0,0,0,.1,.1,.16)}
  for(let j=0;j<n;j+=2){const [x,z]=D.wp(f,lx-L/2+j*sp,bz);props.push({x,z,r:.42})}};
 // skull totem on a pole
 const totem=(f,lx)=>{const H=rf(1.7,2.4),lz=.38;decorAdd(pole,f,lx,0,lz,rf(-.05,.05),0,rf(-.05,.05),.055,H,.055);
  decorSkull(f,lx,H+.05,lz,rf(-.3,.3),1.35);decorAdd(tip,f,lx,H+.12,lz,0,0,0,.03,.26,.03);
  decorAdd(horn,f,lx-.12,H+.12,lz,0,0,.9,.035,.3,.035);decorAdd(horn,f,lx+.12,H+.12,lz,0,0,-.9,.035,.3,.035);
  decorAdd(rod,f,lx,H-.45,lz,0,0,PI/2,.03,.7,.03);
  for(const s of [-.3,.3]){decorAdd(bone,f,lx+s,H-.65,lz,0,0,rf(-.1,.1),.02,.36,.02);decorAdd(rope,f,lx+s,H-.46,lz,0,0,0,.012,.06,.012)}
  decorSkull(f,lx,H-.85,lz+.06,0,.9)};
 // hide lean-to against the back of a dead end, with furs to sleep on
 const leanTo=f=>{const W=1.5,yb=2.5,yf=1.55,zf=1.15;
  decorQuad(hq,f,[[-W,yb,.04],[W,yb,.04],[W,yf,zf],[-W,yf,zf]],[.504,1,.996,1,.996,0,.504,0]);
  for(const sx of [-1.38,1.38]){decorAdd(pole,f,sx,0,zf+.03,0,0,0,.05,yf+.1,.05);decorAdd(rope,f,sx,yf,zf+.03,0,0,PI/4,.1,.1,.1)}
  decorAdd(rod,f,0,yf,zf+.03,0,0,PI/2,.045,W*2+.2,.045);decorAdd(rod,f,0,yb,.07,0,0,PI/2,.04,W*2+.1,.04);
  decorAdd(fur,f,-.5,.04,.55,0,.3,0,.55,.07,.4);decorAdd(furD,f,.55,.05,.6,0,-.2,0,.5,.08,.38);
  decorSkull(f,1.1,.1,.35,-.5,1.1);decorAdd(horn,f,-1.1,.06,.4,PI/2-.15,.8,0,.05,.4,.05)};
 // roasting spit over a campfire
 const spit=(T,yaw)=>{const F={x:T.x,z:T.z,yaw,y:T.y};
  for(const sx of [-.62,.62]){decorAdd(pole,F,sx,0,0,0,0,0,.025,.8,.025);decorAdd(rod,F,sx-.05,.85,0,0,0,.5,.016,.18,.016);decorAdd(rod,F,sx+.05,.85,0,0,0,-.5,.016,.18,.016)}
  decorAdd(rod,F,0,.8,0,0,0,PI/2,.018,1.45,.018);decorAdd(meat,F,0,.78,0,0,0,0,.17,.12,.12)};
 // dead ends first: a lean-to camp with a fire (at most four fires)
 let fires=0;
 for(const de of D.deadEnds){if(r()>=.75*k)continue;const f=de.f,[x,z]=D.wp(f,0,.62);let tent=false;
  if(D.ok(x,z,1.35)){leanTo(f);tent=true;for(const sx of [-.85,.85]){const [px,pz]=D.wp(f,sx,.55);props.push({x:px,z:pz,r:.5});D.mark(px,pz,.9)}D.mark(x,z,1)}
  if(fires<4){const [fx,fz]=D.wp(f,0,tent?2.55:1.98),T={x:fx,z:fz,y:f.y};if(decorCampfire(T)){fires++;spit(T,f.yaw)}}}
 // wall faces: at most one feature each
 for(const f of D.faces){const q=r()/k,kind=f.t.kind;
  if(q<.09){const lx=rf(-1.3,1.3),[x,z]=D.wp(f,lx,.28);if(D.ok(x,z,.55)){pile(f,lx);D.mark(x,z,.55)}}
  else if(q<.16){const lx=rf(-.9,.9),[x,z]=D.wp(f,lx,.15);if(D.ok(x,z,.75)){hide(f,lx);D.mark(x,z,.8)}}
  else if(q<.21){const lx=rf(-.8,.8),[x,z]=D.wp(f,lx,.2);if(D.ok(x,z,.6)){charm(f,lx,rf(1.9,2.4));D.mark(x,z,.6)}}
  else if(q<.27){if(kind==='corr'){const n=rI(3,5),L=(n-1)*.5,lx=rf(-1.6+L/2,1.6-L/2),[x,z]=D.wp(f,lx,.72);if(D.ok(x,z,L/2+.5)){cheval(f,lx,n);D.mark(x,z,L/2+.7)}}
   else{const lx=rf(-.9,.9),[x,z]=D.wp(f,lx,.45);if(D.ok(x,z,.85)){rack(f,lx);D.mark(x,z,.9)}}}
  else if(q<.32){const lx=rf(-1.4,1.4),[x,z]=D.wp(f,lx,.38);if(D.ok(x,z,.45)){totem(f,lx);D.mark(x,z,.5)}}
  else if(q<.36&&kind!=='corr'){const lx=rf(-1,1),[x,z]=D.wp(f,lx,.2);if(D.ok(x,z,.7)&&decorBanner(f,lx,'banO'))D.mark(x,z,.7)}}
 // great skull totems in room corners
 for(const c of D.corners){if(c.t.kind!=='cell'||r()>=.14*k)continue;const [x,z]=D.wp(c,0,.55);if(!D.ok(x,z,.45))continue;
  const H=Math.min(2.4,WH-c.y-.7),T={x,z,yaw:c.yaw,y:c.y};
  decorAdd(pole,T,0,0,0,0,0,0,.07,H,.07);decorAdd(rod,T,0,H-.55,0,0,0,PI/2,.035,.9,.035);
  decorSkull(T,0,H+.08,0,0,1.25);decorSkull(T,0,H-.3,.03,0,1.05);
  decorAdd(horn,T,.1,H+.14,0,0,0,-1.0,.03,.22,.03);decorAdd(horn,T,-.1,H+.14,0,0,0,1.0,.03,.22,.03);
  for(const s of [-.38,.38])decorAdd(bone,T,s,H-.8,0,0,0,0,.02,.4,.02);
  D.mark(x,z,.6)}}
function decorCampfire(t){const D=decorD,G=THEME_GEO,{rf}=D,F={x:t.x,z:t.z,yaw:0,y:t.y};if(!D.ok(t.x,t.z,.75))return false;
 const st=decorB('fStone',G.ico,themeStd(0x4a4440)),log=decorB('fLog',G.cylC,themeStd(0x3a2412)),coal=decorB('coal',G.ico,themeMat('coalM',()=>new THREE.MeshStandardMaterial({color:0x2a0a00,emissive:0xff4a10,emissiveIntensity:1.2,flatShading:true})));
 for(let i=0;i<9;i++){const a=i/9*PI*2;decorAdd(st,F,Math.cos(a)*.5,.06,Math.sin(a)*.5,rf(0,3),rf(0,3),0,.12,.09,.11)}
 for(let i=0;i<3;i++)decorAdd(log,F,0,.12,0,rf(-.1,.1),i/3*PI+rf(0,.3),PI/2,.05,.8,.05);
 for(let i=0;i<5;i++)decorAdd(coal,F,rf(-.2,.2),.05,rf(-.2,.2),rf(0,3),rf(0,3),0,.07,.05,.07);
 decorFlame(t.x,t.y+.2,t.z,1.2);props.push({x:t.x,z:t.z,r:.6});decorS.glows.push({x:t.x,y:t.y+.7,z:t.z,c:0xff7a2a,i:1.6,d:8,fl:1});D.mark(t.x,t.z,1.3);return true}

