/* 虹レア家具の候補（見本用）。ゲームを開いたページで読み込み、TRS._.H の道具で作る。
   決まったものは treasure.js の FURN に移す。座標：y が上、+z が正面。大きさは交換所の見本（部屋では FS=2 倍） */
(function(){
const H=TRS._.H,{M,mk,rod,rbox,glowS,cv}=H,PI=Math.PI,V2=(x,y)=>new THREE.Vector2(x,y);
const C7=[0xff5a7a,0xffa84a,0xffe65a,0x6aff9a,0x5ad0ff,0x6a7aff,0xc07aff],C7s=['#ff5a7a','#ffa84a','#ffe65a','#6aff9a','#5ad0ff','#6a7aff','#c07aff'];
let XM=null;
function X(){if(XM)return XM;
  const rib=cv(64,256),g=rib.getContext('2d');const gr=g.createLinearGradient(0,0,0,256);C7s.forEach((c,i)=>gr.addColorStop(i/6,c));g.fillStyle=gr;g.fillRect(0,0,64,256);
  const fade=g.createLinearGradient(0,0,64,0);g.globalCompositeOperation='destination-in';fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(.5,'rgba(0,0,0,1)');fade.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=fade;g.fillRect(0,0,64,256);
  const rt=new THREE.CanvasTexture(rib);rt.encoding=THREE.sRGBEncoding;
  XM={pr:C7.map(c=>M({color:c,emissive:c,emissiveIntensity:.42,roughness:.05,metalness:.35,flatShading:true,transparent:true,opacity:.95})),
    prG:C7.map(c=>M({color:c,emissive:c,emissiveIntensity:.9,roughness:.3})),
    pipe:C7.map(c=>M({color:c,emissive:c,emissiveIntensity:.45,roughness:.12,metalness:.4,transparent:true,opacity:.9})),
    au:M({color:0xf2c868,metalness:.55,roughness:.28,emissive:0x3a2400,emissiveIntensity:.25}),auD:M({color:0xc89440,metalness:.6,roughness:.34}),
    pearl:M({color:0xf4f0ff,roughness:.22,metalness:.25,emissive:0x2a2050,emissiveIntensity:.3}),
    silk:M({color:0xe8d8ff,roughness:.7,transparent:true,opacity:.32,side:THREE.DoubleSide,depthWrite:false}),
    velN:M({color:0x2a1460,roughness:.85,side:THREE.DoubleSide}),
    sun:M({color:0xfff4d0,emissive:0xffc860,emissiveIntensity:2.2,roughness:.4}),
    star:M({color:0xffffff,emissive:0xfff0c0,emissiveIntensity:2,roughness:.5}),
    ribbon:new THREE.MeshBasicMaterial({map:rt,transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),
    rwater:M({color:0xc8e8ff,emissive:0x6a7aff,emissiveIntensity:.45,roughness:.05,metalness:.3,transparent:true,opacity:.72}),
    key:M({color:0xf8f4ea,roughness:.35}),keyB:M({color:0x1a1424,roughness:.4})};return XM;}
// 六角柱の結晶（先がとがる）
function crys(p,mat,x,y,z,r,h,rx,rz){const L=new THREE.LatheGeometry([V2(0,0),V2(r*.8,h*.06),V2(r,h*.2),V2(r,h*.72),V2(0,h)],6);const m=mk(L,mat,x,y,z,p,{rx:rx||0,rz:rz||0});return m;}
// 曲がった金の腕（2次曲線を棒でつなぐ）
function arm(p,mat,a,b,c,r){const cu=new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a),new THREE.Vector3(...b),new THREE.Vector3(...c));return mk(new THREE.TubeGeometry(cu,20,r,8,false),mat,0,0,0,p);}
function lathe(p,mat,pts,y,seg){return mk(new THREE.LatheGeometry(pts.map(q=>V2(q[0],q[1])),seg||40),mat,0,y||0,0,p);}

const CAND_F={
// 1. プリズムの大燭樹
ptree:{n:'プリズムの大燭樹',d:'七つの枝の先で、虹の結晶が炎のように燃える金の燭台',r:.62,b(F){const x=X(),g=new THREE.Group();
  lathe(g,F.marble,[[.5,0],[.52,.05],[.46,.1],[.34,.14],[.3,.22],[0,.24]]);lathe(g,x.au,[[.53,.0],[.54,.03],[.53,.06],[.5,.06]],.04);
  for(let i=0;i<4;i++){const a=i/4*PI*2+PI/4;arm(g,x.au,[Math.cos(a)*.18,.24,Math.sin(a)*.18],[Math.cos(a)*.42,.3,Math.sin(a)*.42],[Math.cos(a)*.5,.02,Math.sin(a)*.5],.03,4);mk(new THREE.SphereGeometry(.05,12,8),x.au,Math.cos(a)*.5,.04,Math.sin(a)*.5,g);}
  lathe(g,x.au,[[.1,0],[.13,.06],[.06,.2],[.05,.6],[.09,.66],[.05,.72],[.045,1.2],[.08,1.26],[.05,1.32],[.04,1.7],[.07,1.74],[0,1.78]],.22,24);
  const tops=[];for(let lv=0;lv<2;lv++)for(let i=0;i<(lv?3:4);i++){const a=i/(lv?3:4)*PI*2+(lv?PI/3:0),R=lv?.36:.56,y0=lv?1.3:.82,ex=[Math.cos(a)*R,y0+(lv?.36:.46),Math.sin(a)*R];
    arm(g,x.au,[0,y0,0],[Math.cos(a)*R*1.1,y0-.06,Math.sin(a)*R*1.1],ex,.024);lathe(g,x.au,[[.02,0],[.07,.03],[.08,.07],[.06,.08]],0).position.set(ex[0],ex[1],ex[2]);
    const ci=(lv*4+i)%7,c=crys(g,x.pr[ci],ex[0],ex[1]+.06,ex[2],.045,.22);g.add(glowS(C7s[ci],.55,.55,ex[0],ex[1]+.2,ex[2]));tops.push(c);
    for(const d of[-1,1]){const q=[ex[0]+Math.cos(a+d*1.2)*.07,ex[1]-.02,ex[2]+Math.sin(a+d*1.2)*.07];rod(q,[q[0],q[1]-.08,q[2]],.004,x.au,g);crys(g,x.pr[(ci+3)%7],q[0],q[1]-.08,q[2],.016,.07,PI);}}
  for(const yy of[.72,1.26]){mk(new THREE.TorusGeometry(.1,.018,8,24),x.au,0,yy,0,g,{rx:PI/2});for(let i=0;i<8;i++){const a=i/8*PI*2;mk(new THREE.ConeGeometry(.018,.07,6),x.au,Math.cos(a)*.1,yy+.04,Math.sin(a)*.1,g);}}
  for(let i=0;i<9;i++){const a=i/9*PI*2+.2,R2=.28+(i%2)*.08;crys(g,x.pr[i%7],Math.cos(a)*R2,.2,Math.sin(a)*R2,.03+(i%3)*.01,.12+(i%3)*.05,Math.sin(a)*.35,-Math.cos(a)*.35);}
  const top=crys(g,x.pr[6],0,2.0,0,.09,.42);g.add(glowS('#ffd0ff',1.3,.6,0,2.24,0));
  const ring=new THREE.Group();ring.position.y=.62;g.add(ring);for(let i=0;i<7;i++){const a=i/7*PI*2;const c=crys(ring,x.pr[i],Math.cos(a)*.42,0,Math.sin(a)*.42,.03,.12);c.rotation.z=.3;}
  g.userData.tick=t=>{ring.rotation.y=t*.4;ring.position.y=.62+Math.sin(t*1.2)*.03;tops.forEach((c,i)=>c.scale.set(1,1+Math.sin(t*6+i*1.7)*.08,1));top.rotation.y=t*.5;};return g;}},
// 2. 星海の天蓋ベッド
canopy:{n:'星海の天蓋ベッド',d:'天蓋に星がまたたく、ベルベットと金のベッド',r:1.2,b(F){const x=X(),g=new THREE.Group();const W=1.5,D=2.1;
  mk(rbox(W,.3,D,.05),F.wood,0,.22,0,g);mk(new THREE.BoxGeometry(W+.04,.04,D+.04),x.au,0,.38,0,g);mk(new THREE.BoxGeometry(W+.04,.04,D+.04),x.au,0,.08,0,g);
  mk(rbox(W-.08,.22,D-.1,.08),x.pearl,0,.5,.02,g);mk(rbox(W-.02,.07,1.25,.03),F.vel,0,.63,.38,g);mk(new THREE.BoxGeometry(W,.02,.05),x.au,0,.65,-.24,g);
  for(const s of[-1,1])mk(rbox(.55,.14,.32,.07),x.pearl,s*.36,.68,-.78,g,{rx:-.25});
  const hb=new THREE.Shape();hb.moveTo(-W/2,0);hb.lineTo(W/2,0);hb.lineTo(W/2,.9);hb.quadraticCurveTo(W/2,1.35,0,1.45);hb.quadraticCurveTo(-W/2,1.35,-W/2,.9);hb.lineTo(-W/2,0);
  mk(new THREE.ExtrudeGeometry(hb,{depth:.08,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:16}),x.au,0,.3,-D/2,g);
  const hi=new THREE.Shape();hi.moveTo(-W/2+.12,0);hi.lineTo(W/2-.12,0);hi.lineTo(W/2-.12,.84);hi.quadraticCurveTo(W/2-.12,1.22,0,1.3);hi.quadraticCurveTo(-W/2+.12,1.22,-W/2+.12,.84);hi.lineTo(-W/2+.12,0);
  mk(new THREE.ExtrudeGeometry(hi,{depth:.06,bevelEnabled:false,curveSegments:16}),F.vel,0,.36,-D/2+.08,g);
  const hg=crys(g,x.pr[6],0,1.42,-D/2+.16,.07,.24,PI/2);hg.rotation.x=0;g.add(glowS('#e0a0ff',.8,.6,0,1.55,-D/2+.2));
  for(const[sx,sz] of[[-1,-1],[1,-1],[-1,1],[1,1]]){const px=sx*(W/2+.02),pz=sz*(D/2+.02);lathe(g,x.au,[[.05,0],[.07,.06],[.04,.14],[.035,2.1],[.06,2.14],[0,2.18]],0,16).position.set(px,0,pz);
    crys(g,x.pr[(sx+1)*2+(sz+1)/2|0],px,2.18,pz,.045,.2);g.add(glowS('#ffe0ff',.5,.5,px,2.3,pz));}
  const top=new THREE.Group();top.position.y=2.12;g.add(top);
  for(const s of[-1,1]){rod([-W/2,0,s*D/2],[W/2,0,s*D/2],.03,x.au,top);rod([s*W/2,0,-D/2],[s*W/2,0,D/2],.03,x.au,top);}
  const roofG=new THREE.PlaneGeometry(W,D,8,8),rp=roofG.attributes.position;for(let i=0;i<rp.count;i++){const a=rp.getX(i)/W*2,b=rp.getY(i)/D*2;rp.setZ(i,(1-a*a)*(1-b*b)*.18);}roofG.computeVertexNormals();
  for(const s of[-1,1]){mk(new THREE.BoxGeometry(W+.08,.14,.03),x.au,0,-.02,s*(D/2+.02),top);mk(new THREE.BoxGeometry(.03,.14,D+.08),x.au,s*(W/2+.02),-.02,0,top);}
  for(let i=0;i<14;i++){const u=i/13-.5;for(const s of[-1,1]){crys(top,x.pr[i%7],u*(W-.1),-.2,s*(D/2+.03),.014,.06,PI);}}
  const roof=mk(roofG,x.velN,0,.02,0,top,{rx:PI/2});roof.material=x.velN;roof.castShadow=false;
  const stars=[];for(let i=0;i<26;i++){const sx=(Math.random()-.5)*(W-.2),sz=(Math.random()-.5)*(D-.2),a=sx/W*2,b=sz/D*2,y=-(1-a*a)*(1-b*b)*.18+.0;const s=mk(new THREE.SphereGeometry(.014,6,4),x.star,sx,y,sz,top);stars.push(s);}
  for(const[sx,sz] of[[-1,-1],[1,-1],[-1,1],[1,1]]){const cg=new THREE.CylinderGeometry(.22,.3,1.9,10,8,true,0,PI*.9),cp=cg.attributes.position;for(let i=0;i<cp.count;i++){const y=cp.getY(i);cp.setX(i,cp.getX(i)*(1+Math.sin(i*1.3)*.08));cp.setZ(i,cp.getZ(i)*(1+Math.sin(i*1.3)*.08)+(y<-.2?0:0));}
    const cu=mk(cg,x.silk,sx*(W/2-.05),1.12,sz*(D/2-.05),g);cu.rotation.y=Math.atan2(sx,sz)+PI*.55;cu.castShadow=false;}
  g.userData.tick=t=>{stars.forEach((s,i)=>s.scale.setScalar(.6+Math.abs(Math.sin(t*2+i*2.3))*.9));};return g;}},
// 3. 天空のオーレリー（大天球儀）
orrery:{n:'天空のオーレリー',d:'虹の惑星たちが、光る太陽のまわりをめぐる金の天球儀',r:.9,b(F){const x=X(),g=new THREE.Group();
  lathe(g,F.marble,[[.55,0],[.58,.05],[.5,.1],[.3,.16],[0,.18]]);mk(new THREE.TorusGeometry(.56,.02,8,48),x.au,0,.07,0,g,{rx:PI/2});
  for(let i=0;i<3;i++){const a=i/3*PI*2;arm(g,x.au,[Math.cos(a)*.1,.18,Math.sin(a)*.1],[Math.cos(a)*.42,.5,Math.sin(a)*.42],[Math.cos(a)*.08,1.0,Math.sin(a)*.08],.026,6);}
  lathe(g,x.au,[[.04,0],[.12,.04],[.1,.08],[0,.1]],.98,24);rod([0,1.0,0],[0,1.3,0],.02,x.au,g);
  const sun=mk(new THREE.IcosahedronGeometry(.16,2),x.sun,0,1.42,0,g);g.add(glowS('#ffd080',1.5,.75,0,1.42,0));
  const zod=mk(new THREE.TorusGeometry(.95,.025,8,64),x.au,0,1.42,0,g,{rx:PI/2});for(let i=0;i<12;i++){const a=i/12*PI*2;crys(g,x.pr[i%7],Math.cos(a)*.95,1.4,Math.sin(a)*.95,.035,.13);}
  const arms=new THREE.Group();arms.position.y=1.42;g.add(arms);const rings=[];for(let i=0;i<2;i++){const r=mk(new THREE.TorusGeometry(.74-i*.1,.012,6,64),x.auD,0,0,0,arms);r.rotation.x=PI/2+.35*(i?1:-1);rings.push(r);}
  const pl=[];[.32,.44,.56,.66,.76,.86].forEach((R,i)=>{const p=new THREE.Group();arms.add(p);rod([0,0,0],[R,0,0],.006,x.au,p);const b=mk(new THREE.SphereGeometry(.075+i%3*.025,20,14),x.pr[i],R,0,0,p);b.material=x.pr[i];
    if(i===3)mk(new THREE.TorusGeometry(.1,.01,6,32),x.au,R,0,0,p,{rx:1.2});p.add(glowS(C7s[i],.3,.4,R,0,0));p.rotation.y=i*1.1;p.userData.sp=.7/(1+i*.5);pl.push(p);});
  g.userData.tick=t=>{pl.forEach(p=>p.rotation.y+=p.userData.sp*.016);rings.forEach((r,i)=>r.rotation.z=t*(i?.2:-.15));sun.rotation.y=t*.3;};return g;}},
// 4. 虹竜の玉座
dragon:{n:'虹竜の玉座',d:'竜の翼をかたどった金の背もたれに、虹の結晶がかがやく玉座',r:.95,seat:[[0,.12,.72]],b(F){const x=X(),g=new THREE.Group();
  mk(rbox(1.7,.12,1.5,.04),F.marble,0,.06,.05,g);mk(rbox(1.4,.1,.35,.04),F.marble,0,.05,.88,g);mk(new THREE.BoxGeometry(1.74,.03,1.54),x.au,0,.12,.05,g);
  mk(rbox(1.1,.4,.9,.05),F.wood,0,.34,0,g);mk(new THREE.BoxGeometry(1.14,.04,.94),x.au,0,.54,0,g);mk(rbox(1.0,.16,.82,.08),F.velR,0,.62,.04,g);
  const bk=new THREE.Shape();bk.moveTo(-.48,0);bk.lineTo(.48,0);bk.lineTo(.48,1.3);bk.quadraticCurveTo(.4,1.75,0,1.95);bk.quadraticCurveTo(-.4,1.75,-.48,1.3);bk.lineTo(-.48,0);
  mk(new THREE.ExtrudeGeometry(bk,{depth:.12,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:16}),x.au,0,.52,-.46,g);
  const bi=new THREE.Shape();bi.moveTo(-.38,0);bi.lineTo(.38,0);bi.lineTo(.38,1.2);bi.quadraticCurveTo(.3,1.58,0,1.75);bi.quadraticCurveTo(-.3,1.58,-.38,1.2);bi.lineTo(-.38,0);
  mk(new THREE.ExtrudeGeometry(bi,{depth:.06,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:16}),F.velR,0,.6,-.32,g);
  const crest=crys(g,x.pr[6],0,2.42,-.4,.1,.46);g.add(glowS('#ffb0ff',1.6,.6,0,2.6,-.36));for(let i=0;i<6;i++){const a=-PI/2+(i-2.5)*.42;crys(g,x.pr[i],Math.cos(a)*.0+Math.sin(a)*.3,2.2+Math.cos(a)*.12,-.4,.035,.16,0,-a*.9);}
  const wing=new THREE.Shape();wing.moveTo(0,0);wing.bezierCurveTo(.15,.7,.3,1.4,.95,2.25);wing.quadraticCurveTo(.92,1.92,.7,1.78);wing.quadraticCurveTo(.88,1.58,.72,1.38);wing.quadraticCurveTo(.82,1.12,.58,.98);wing.quadraticCurveTo(.66,.7,.42,.6);wing.quadraticCurveTo(.44,.28,.22,.2);wing.lineTo(.18,0);wing.lineTo(0,0);
  const wg=new THREE.ExtrudeGeometry(wing,{depth:.05,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:12});
  const studs=[[.7,1.78],[.72,1.38],[.58,.98],[.42,.6],[.95,2.25]];
  for(const s of[-1,1]){const w=new THREE.Group();w.position.set(s*.44,.5,-.42);w.rotation.y=s*-.45;w.scale.x=s;g.add(w);mk(wg,x.au,0,0,0,w);studs.forEach(([a,b],i)=>crys(w,x.pr[(i+(s>0?2:0))%7],a,b,.05,.03,.1,PI/2));
    rod([.1,.2,.03],[.8,2.0,.03],.018,x.auD,w);rod([.2,.5,.03],[.66,1.4,.03],.014,x.auD,w);}
  for(const s of[-1,1]){mk(rbox(.16,.14,.86,.05),x.au,s*.58,.86,.02,g);mk(new THREE.CylinderGeometry(.06,.07,.3,12),x.auD,s*.58,.66,.38,g);
    for(let k=0;k<3;k++){const a=k/3*PI*2;arm(g,x.au,[s*.58,.92,.42],[s*.58+Math.cos(a)*.12,1.0,.42+Math.sin(a)*.12],[s*.58+Math.cos(a)*.06,1.1,.42+Math.sin(a)*.06],.012,3);}
    const orb=mk(new THREE.IcosahedronGeometry(.08,1),x.pr[s>0?4:0],s*.58,1.04,.42,g);orb.userData.o=1;g.add(glowS(s>0?'#5ad0ff':'#ff5a7a',.6,.6,s*.58,1.04,.42));}
  g.userData.tick=t=>{crest.rotation.y=t*.6;g.children.forEach(o=>{if(o.userData.o)o.rotation.y=t;});};return g;}},
// 5. オーロラの大噴水
aurora:{n:'オーロラの大噴水',d:'虹の結晶から、オーロラの光と水がわき上がる三段の噴水',r:1.05,b(F){const x=X(),g=new THREE.Group();
  lathe(g,F.marble,[[1.0,0],[1.04,.06],[1.02,.34],[1.06,.38],[1.04,.42],[.9,.42],[.88,.18],[0,.18]],0,48);mk(new THREE.TorusGeometry(1.04,.02,8,64),x.au,0,.4,0,g,{rx:PI/2});
  const w1=mk(new THREE.CircleGeometry(.89,48),x.rwater,0,.36,0,g,{rx:-PI/2});w1.castShadow=false;
  lathe(g,F.marble,[[.16,0],[.2,.06],[.12,.2],[.1,.62],[.14,.7],[.5,.76],[.54,.84],[.46,.88],[.1,.86]],.18,32);const w2=mk(new THREE.CircleGeometry(.45,40),x.rwater,0,1.05,0,g,{rx:-PI/2});w2.castShadow=false;
  lathe(g,F.marble,[[.08,0],[.06,.3],[.08,.34],[.28,.4],[.3,.46],[.24,.48],[.06,.46]],1.06,28);const w3=mk(new THREE.CircleGeometry(.24,32),x.rwater,0,1.5,0,g,{rx:-PI/2});w3.castShadow=false;
  mk(new THREE.TorusGeometry(.5,.012,6,48),x.au,0,1.04,0,g,{rx:PI/2});mk(new THREE.TorusGeometry(.29,.01,6,40),x.au,0,1.5,0,g,{rx:PI/2});
  const cl=new THREE.Group();cl.position.y=1.5;g.add(cl);for(let i=0;i<7;i++){const a=i/7*PI*2,tl=i?.35:0;crys(cl,x.pr[i],i?Math.cos(a)*.07:0,0,i?Math.sin(a)*.07:0,i?.04:.06,i?.24:.38,Math.sin(a)*tl,-Math.cos(a)*tl);}
  g.add(glowS('#e0c0ff',1.8,.6,0,1.75,0));
  const rbs=[];for(let k=0;k<3;k++){const pg=new THREE.PlaneGeometry(.22,1.3,1,16),pp=pg.attributes.position;for(let i=0;i<pp.count;i++){const y=pp.getY(i)+.65,a=y*2.4+k*2.1,R=.12+y*.32;pp.setXYZ(i,Math.cos(a)*R+pp.getX(i)*Math.sin(a)*.0,y,Math.sin(a)*R+pp.getX(i));}
    const rb=new THREE.Mesh(pg,x.ribbon);rb.position.y=1.62;rb.renderOrder=3;g.add(rb);rbs.push(rb);}
  const drops=[];for(let i=0;i<14;i++){const d=mk(new THREE.SphereGeometry(.022,8,6),x.rwater,0,0,0,g);d.castShadow=false;drops.push(d);}
  g.userData.tick=t=>{rbs.forEach((r,i)=>{r.rotation.y=t*.5+i*2.1;r.scale.y=1+Math.sin(t*1.3+i)*.08;});cl.rotation.y=-t*.3;
    drops.forEach((d,i)=>{const a=i/14*PI*2,u=(t*.6+i*.071)%1,lo=i%2;const R0=lo?.46:.25,R1=lo?.86:.5,y0=lo?1.04:1.48,y1=lo?.36:1.05;d.position.set(Math.cos(a)*(R0+u*(R1-R0)),y0-(y0-y1)*u*u,Math.sin(a)*(R0+u*(R1-R0)));});};return g;}},
// 6. 七色のパイプオルガン
organ:{n:'七色のパイプオルガン',d:'七色のガラスのパイプが、音に合わせて光るオルガン',r:.9,b(F){const x=X(),g=new THREE.Group();
  mk(rbox(1.5,.85,.6,.04),F.wood,0,.43,.12,g);mk(new THREE.BoxGeometry(1.54,.04,.64),x.au,0,.86,.12,g);mk(new THREE.BoxGeometry(1.54,.04,.64),x.au,0,.04,.12,g);
  mk(rbox(1.3,.06,.3,.02),F.wood,0,.78,.5,g);for(let i=0;i<22;i++)mk(new THREE.BoxGeometry(.052,.025,.18),x.key,-.58+i*.0552,.82,.52,g);
  for(let i=0;i<21;i++){if([2,6,9,13,16,20].includes(i))continue;mk(new THREE.BoxGeometry(.03,.025,.11),x.keyB,-.555+i*.0552,.84,.48,g);}
  mk(rbox(1.24,.05,.26,.02),F.wood,0,.95,.38,g);for(let i=0;i<14;i++)mk(new THREE.BoxGeometry(.05,.02,.14),x.key,-.4+i*.06,.98,.4,g);
  mk(rbox(1.56,.3,.5,.04),F.wood,0,1.0,-.12,g);mk(new THREE.BoxGeometry(1.6,.04,.54),x.au,0,1.16,-.12,g);
  const pipes=[];const HT=[1.0,1.3,1.6,1.95,1.6,1.3,1.0];for(let i=0;i<7;i++){const px=(i-3)*.21,h=HT[i];for(let j=0;j<2;j++){const ox=px+(j?.06:-.06),hh=h-j*.18-(Math.abs(i-3)*.02),r=.045-j*.008;
      const p=mk(new THREE.CylinderGeometry(r,r,hh,16),x.pipe[i],ox,1.18+hh/2,-.12-j*.1,g);p.castShadow=false;mk(new THREE.CylinderGeometry(r*1.15,r*1.15,.03,16),x.au,ox,1.18+hh,-.12-j*.1,g);
      mk(new THREE.BoxGeometry(r*1.2,.05,.01),x.auD,ox,1.34,-.12-j*.1+r,g);if(!j)pipes.push(p);}g.add(glowS(C7s[i],.5,.5,px,1.2+h,-.12));}
  const ar=new THREE.Shape();ar.moveTo(-.82,0);ar.lineTo(-.82,1.6);ar.quadraticCurveTo(-.7,2.45,0,2.75);ar.quadraticCurveTo(.7,2.45,.82,1.6);ar.lineTo(.82,0);ar.lineTo(.72,0);ar.lineTo(.72,1.6);ar.quadraticCurveTo(.6,2.32,0,2.62);ar.quadraticCurveTo(-.6,2.32,-.72,1.6);ar.lineTo(-.72,0);ar.lineTo(-.82,0);
  mk(new THREE.ExtrudeGeometry(ar,{depth:.08,bevelEnabled:true,bevelSize:.015,bevelThickness:.015,bevelSegments:1,curveSegments:20}),x.au,0,.0,-.38,g);
  crys(g,x.pr[6],0,2.76,-.34,.08,.36);g.add(glowS('#ffc0ff',1.3,.6,0,2.94,-.32));
  g.userData.tick=t=>{pipes.forEach((p,i)=>{p.material.emissiveIntensity=.25+Math.max(0,Math.sin(t*3.2-i*.9))*1.1;});};return g;}}
};
window.CAND_F=CAND_F;
})();
