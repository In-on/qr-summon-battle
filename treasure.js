/* ===== 宝探し（採取エリア）・家具交換所・もようがえ =====
   index.html から、必要になったときだけ読み込まれる（openTreasure / openDeco / 部屋に家具を置いているとき）。
   セーブ（どちらも新しい項目。無ければ初期値を入れるだけで、今までのデータは変えない）
     save.tr   = { m:{素材:個数}, tool:'sh'|'px', s:[{ty,c,at}] }   … 素材・装備・採取ポイント（at = 出現する時刻）
     save.furn = [ {k, on, x, z, r} ]                             … 持っている家具（on=1 は部屋に置いている）
   時刻は gNow()（サーバー時刻）を使う。 */
(function(){
'use strict';
if(window.TRS)return;
const V3=THREE.Vector3,PI=Math.PI;
const now=()=>{try{return gNow();}catch(e){return Date.now();}};
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1));
const M=o=>new THREE.MeshStandardMaterial(o);
const $q=s=>document.querySelector(s);
const modalOn=()=>{const m=$q('#modal');return !!(m&&m.classList.contains('on'));};

/* ---------- 素材と道具 ---------- */
const MATS={iron:{n:'黒鉄鉱',c:'#a8b2d4',d:'#2e3448'},crys:{n:'紫水晶',c:'#d9adff',d:'#5a2aa0'},star:{n:'星のかけら',c:'#ffe58a',d:'#b07a20'},
  gold:{n:'砂金',c:'#ffd24a',d:'#9a5a08'},pearl:{n:'月のしずく',c:'#c8f2ff',d:'#2a6aa8'},rain:{n:'虹鉱石',c:'#ffb0e0',d:'#4a7ad8'}};
const MK=Object.keys(MATS);
const TOOLS={sh:{n:'スコップ',d:'×印の地面を掘って、鉱石や砂金をさがす'},px:{n:'ツルハシ',d:'空から落ちてきた隕石をくだく'}};
const ICON={};
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function icon(k){if(ICON[k])return ICON[k];const c=cv(96,96),g=c.getContext('2d'),m=MATS[k];g.translate(48,50);g.shadowColor=m.c;g.shadowBlur=12;
  const grad=(a,b)=>{const q=g.createLinearGradient(-30,-34,30,34);q.addColorStop(0,'#fff');q.addColorStop(.28,a);q.addColorStop(1,b);return q;};
  const poly=(P,f)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=f;g.fill();};
  if(k==='iron'){poly([[-30,8],[-20,-18],[2,-28],[26,-14],[32,10],[14,28],[-16,26]],grad(m.c,m.d));g.shadowBlur=0;poly([[-20,-18],[2,-28],[6,-6],[-12,0]],'rgba(255,255,255,.35)');poly([[6,-6],[26,-14],[32,10],[12,6]],'rgba(0,0,0,.28)');g.fillStyle='rgba(210,230,255,.95)';[[-6,10],[14,14],[-18,4]].forEach(p=>{g.beginPath();g.arc(p[0],p[1],3,0,7);g.fill();});}
  else if(k==='crys'){[[-15,8,.68,-.38],[15,9,.68,.38],[0,0,1,0]].forEach(([x,y,s,r])=>{g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);poly([[0,-40],[14,-18],[12,30],[-12,30],[-14,-18]],grad(m.c,m.d));g.shadowBlur=0;poly([[0,-40],[14,-18],[2,-12]],'rgba(255,255,255,.5)');poly([[2,-12],[14,-18],[12,30],[2,30]],'rgba(0,0,0,.2)');g.restore();});}
  else if(k==='star'){const P=[];for(let i=0;i<10;i++){const a=i/10*PI*2-PI/2,r=i%2?15:37;P.push([Math.cos(a)*r,Math.sin(a)*r]);}poly(P,grad(m.c,m.d));g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.65)';g.beginPath();g.arc(-6,-8,5,0,7);g.fill();}
  else if(k==='gold'){[[-14,12,16],[12,14,14],[0,-4,18],[20,-8,9],[-22,-6,8]].forEach(([x,y,r])=>{g.beginPath();g.ellipse(x,y,r,r*.8,.3,0,7);g.fillStyle=grad(m.c,m.d);g.fill();g.save();g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x-r*.35,y-r*.3,r*.25,0,7);g.fill();g.restore();});}
  else if(k==='pearl'){g.beginPath();g.moveTo(0,-38);g.bezierCurveTo(22,-8,28,10,0,32);g.bezierCurveTo(-28,10,-22,-8,0,-38);g.fillStyle=grad(m.c,m.d);g.fill();g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-8,4,5,10,.3,0,7);g.fill();}
  else{const q=g.createLinearGradient(-30,-30,30,30);['#ff7ab0','#ffd36a','#7affc0','#6ac8ff','#c08aff'].forEach((c2,i)=>q.addColorStop(i/4,c2));poly([[0,-36],[30,-12],[22,28],[-22,28],[-30,-12]],q);g.shadowBlur=0;poly([[0,-36],[30,-12],[0,-4],[-30,-12]],'rgba(255,255,255,.45)');poly([[0,-4],[22,28],[-22,28]],'rgba(0,0,0,.14)');}
  return ICON[k]=c.toDataURL();}
function toolIcon(k){const id='t_'+k;if(ICON[id])return ICON[id];const c=cv(128,128),g=c.getContext('2d');g.translate(64,64);g.rotate(-PI/4);g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=6;
  const wood=g.createLinearGradient(-6,0,6,0);wood.addColorStop(0,'#5a3418');wood.addColorStop(.5,'#b9783e');wood.addColorStop(1,'#4a2810');
  const met=g.createLinearGradient(-30,0,30,0);met.addColorStop(0,'#8a6a2a');met.addColorStop(.45,'#fff0b8');met.addColorStop(.6,'#e2b660');met.addColorStop(1,'#7a5418');
  if(k==='sh'){g.fillStyle=wood;g.fillRect(-5,-54,10,74);g.fillStyle=met;g.fillRect(-15,-58,30,7);g.beginPath();g.moveTo(-19,16);g.lineTo(19,16);g.lineTo(17,40);g.quadraticCurveTo(0,62,-17,40);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.35)';g.fillRect(-12,20,5,22);g.fillStyle='#b48cff';g.beginPath();g.arc(0,22,4,0,7);g.fill();}
  else{g.fillStyle=wood;g.fillRect(-5,-30,10,86);g.fillStyle=met;g.beginPath();g.moveTo(-54,-18);g.quadraticCurveTo(0,-48,54,-18);g.lineTo(46,-12);g.quadraticCurveTo(0,-30,-46,-12);g.closePath();g.fill();g.fillRect(-10,-40,20,22);g.fillStyle='#b48cff';g.beginPath();g.arc(0,-29,5,0,7);g.fill();}
  return ICON[id]=c.toDataURL();}
const chip=(k,n,need)=>`<span class="${need!==undefined&&n<need?'ng':''}"><img src="${icon(k)}" alt="">${need!==undefined?`${n}/${need}`:n}</span>`;

/* ---------- セーブ ---------- */
const SLOT={x:{n:5,d:[90,240]},m:{n:2,d:[180,420]}};
function sv(){if(!save.tr||typeof save.tr!=='object')save.tr={};const t=save.tr;if(!t.m||typeof t.m!=='object')t.m={};
  MK.forEach(k=>{const v=Math.floor(+t.m[k]||0);t.m[k]=isFinite(v)?Math.max(0,Math.min(9999,v)):0;});
  t.tool=t.tool==='px'?'px':'sh';if(!Array.isArray(t.s))t.s=[];
  if(!Array.isArray(save.furn))save.furn=[];save.furn=save.furn.filter(f=>f&&FURN[f.k]);return t;}

/* ---------- 共通の部品 ---------- */
const GT={};const gtex=c=>GT[c]||(GT[c]=radialTex(c));
function glowS(col,s,op,x,y,z){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex(col),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:op}));sp.scale.set(s,s,1);sp.position.set(x||0,y||0,z||0);return sp;}
function mk(geo,mat,x,y,z,p,o){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);if(o){if(o.rx)m.rotation.x=o.rx;if(o.ry)m.rotation.y=o.ry;if(o.rz)m.rotation.z=o.rz;}m.castShadow=true;m.receiveShadow=true;if(p)p.add(m);return m;}
function rbox(w,h,d,r,seg){const g=new THREE.BoxGeometry(w,h,d,seg||4,seg||4,seg||4),p=g.attributes.position,v=new V3(),c=new V3();const hw=w/2-r,hh=h/2-r,hd=d/2-r;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);c.set(Math.max(-hw,Math.min(hw,v.x)),Math.max(-hh,Math.min(hh,v.y)),Math.max(-hd,Math.min(hd,v.z)));const n=v.clone().sub(c);if(n.lengthSq()>1e-9)n.setLength(r);p.setXYZ(i,c.x+n.x,c.y+n.y,c.z+n.z);}g.computeVertexNormals();return g;}
function rockGeo(r,det,seed){const g=new THREE.IcosahedronGeometry(r,det),p=g.attributes.position,v=new V3();
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const h=Math.sin(v.x*12.9898/r+v.y*78.233/r+v.z*37.719/r+seed*1.7)*43758.5453;v.multiplyScalar(.76+(h-Math.floor(h))*.4);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();return g;}
function rod(a,b,r,mat,p){const A=new V3(...a),B=new V3(...b),d=B.clone().sub(A),L=d.length();const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,L,8),mat);m.position.copy(A).add(B).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new V3(0,1,0),d.normalize());m.castShadow=true;p.add(m);return m;}
function label(txt,h){const c=cv(16,16),g0=c.getContext('2d'),F='700 60px "Shippori Mincho B1","Zen Kaku Gothic New",serif';g0.font=F;const w=Math.ceil(g0.measureText(txt).width)+72;c.width=w;c.height=100;const g=c.getContext('2d');
  g.fillStyle='rgba(24,12,38,.82)';g.strokeStyle='#e2b660';g.lineWidth=4;const r=40;g.beginPath();g.moveTo(r,6);g.lineTo(w-r,6);g.arc(w-r,50,44,-PI/2,PI/2);g.lineTo(r,94);g.arc(r,50,44,PI/2,-PI/2);g.closePath();g.fill();g.stroke();
  g.font=F;g.textAlign='center';g.textBaseline='middle';const q=g.createLinearGradient(0,20,0,80);q.addColorStop(0,'#fff6d0');q.addColorStop(1,'#e2b660');g.fillStyle=q;g.fillText(txt,w/2,53);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(h*w/100,h,1);return s;}
function ctx2(w,h,fn,rep){return ctex(w,h,fn,rep);}
function crackTex(col){return ctx2(256,256,(c,w,h)=>{c.fillStyle='#000';c.fillRect(0,0,w,h);c.strokeStyle=col;c.shadowColor=col;c.shadowBlur=10;let s=5;const r=()=>((s=s*16807%2147483647)/2147483647);
  for(let i=0;i<14;i++){c.lineWidth=1+r()*3;c.beginPath();let x=r()*w,y=r()*h;c.moveTo(x,y);for(let k=0;k<6;k++){x+=(r()-.5)*70;y+=(r()-.5)*70;c.lineTo(x,y);}c.stroke();}
  for(let i=0;i<30;i++){c.fillStyle=col;c.globalAlpha=r()*.8;c.beginPath();c.arc(r()*w,r()*h,1+r()*3,0,7);c.fill();}c.globalAlpha=1;});}
function starTex(){return ctx2(512,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#0a0a3a');g.addColorStop(.5,'#2a1a6a');g.addColorStop(1,'#0a0a3a');c.fillStyle=g;c.fillRect(0,0,w,h);let s=9;const r=()=>((s=s*16807%2147483647)/2147483647);
  for(let i=0;i<260;i++){c.fillStyle=`rgba(255,${230+r()*25|0},${180+r()*75|0},${.4+r()*.6})`;c.beginPath();c.arc(r()*w,r()*h,r()<.1?2.2:.9,0,7);c.fill();}
  c.strokeStyle='rgba(255,220,150,.55)';c.lineWidth=1.2;for(let k=0;k<7;k++){c.beginPath();let x=r()*w,y=r()*h;c.moveTo(x,y);for(let j=0;j<4;j++){x+=(r()-.5)*90;y+=(r()-.5)*60;c.lineTo(x,y);c.fillStyle='#ffe9b0';c.fillRect(x-2,y-2,4,4);}c.stroke();}});}
function runeTex(){return ctx2(256,256,(c,w,h)=>{c.fillStyle='#f3e8cc';c.fillRect(0,0,w,h);c.fillStyle='rgba(120,80,40,.12)';for(let i=0;i<400;i++)c.fillRect(Math.random()*w,Math.random()*h,2,2);
  c.strokeStyle='#6a3aa8';c.lineWidth=3;c.beginPath();c.arc(w/2,h*.38,h*.2,0,7);c.stroke();c.beginPath();for(let i=0;i<=5;i++){const a=i/5*PI*4-PI/2;c.lineTo(w/2+Math.cos(a)*h*.2,h*.38+Math.sin(a)*h*.2);}c.stroke();
  c.fillStyle='#4a2a6a';c.font='bold 20px serif';const R='ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';for(let l=0;l<4;l++){let s='';for(let i=0;i<9;i++)s+=R[(Math.random()*R.length)|0];c.fillText(s,24,h*.7+l*22);}});}

/* ---------- 家具（高画質・ゲームの雰囲気に合わせた手作りモデル） ---------- */
let FMc=null;
function FMat(){if(FMc)return FMc;const wt=typeof drawWoodF==='function'?ctex(256,512,drawWoodF):null,fab=typeof drawFabric==='function'?ctex(128,128,drawFabric,[2,2]):null;
  FMc={gold:M({color:0xe2b660,metalness:.95,roughness:.25}),goldD:M({color:0xa8782e,metalness:.9,roughness:.35}),
    wood:M({map:wt,color:0x8a5a44,roughness:.5}),woodL:M({map:wt,color:0xd8aa88,roughness:.5}),
    vel:M({map:fab,color:0x4a1478,roughness:.85}),velR:M({map:fab,color:0x9a1c40,roughness:.85}),
    iron:M({color:0x2c2638,metalness:.75,roughness:.4}),marble:M({color:0xece4d8,roughness:.25,metalness:.05}),
    cry:M({color:0xe4c8ff,emissive:0x8a4af0,emissiveIntensity:.75,roughness:.12,metalness:.1,flatShading:true,transparent:true,opacity:.93}),
    cryB:M({color:0xc4ecff,emissive:0x2a7af0,emissiveIntensity:.8,roughness:.12,metalness:.1,flatShading:true,transparent:true,opacity:.93}),
    glow:M({color:0xfff0c0,emissive:0xffb850,emissiveIntensity:1.6,roughness:.5}),
    glowP:M({color:0xf0d8ff,emissive:0xb070ff,emissiveIntensity:1.8,roughness:.3}),
    rock:M({color:0x3a3048,roughness:.9,flatShading:true}),
    glass:M({color:0xe8f4ff,roughness:.05,metalness:.2,transparent:true,opacity:.26,depthWrite:false}),
    sand:M({color:0xffd060,emissive:0x8a5008,emissiveIntensity:.55,roughness:.8}),
    page:M({map:runeTex(),roughness:.85,side:THREE.DoubleSide}),
    pot:M({color:0x3a2a6a,roughness:.3,metalness:.25}),
    leaf:M({color:0x3f7a5a,roughness:.55,side:THREE.DoubleSide}),
    petal:M({color:0xe8f6ff,emissive:0x7ac8ff,emissiveIntensity:1.1,roughness:.4,side:THREE.DoubleSide}),
    orb:M({map:starTex(),emissive:0xffffff,emissiveIntensity:.85,roughness:.2})};
  FMc.orb.emissiveMap=FMc.orb.map;
  FMc.met=M({color:0x4a3a5a,roughness:.85,flatShading:true,emissive:0xffffff,emissiveMap:crackTex('#ff9a3a'),emissiveIntensity:1.3});
  return FMc;}
const FURN={
  crys:{n:'紫水晶のクラスター',d:'夜になると淡く光る、大きな水晶のかたまり',cost:{crys:5,iron:3},r:.75,b(F){const g=new THREE.Group();
    const base=mk(rockGeo(.62,1,3),F.rock,0,.16,0,g);base.scale.set(1,.42,1);
    [[0,0,1.25,0,0],[.3,.1,.82,.45,.2],[-.3,.12,.74,-.5,.1],[.08,-.3,.66,.2,-.5],[-.12,.32,.56,-.2,.55],[.36,-.22,.5,.6,-.3],[-.36,-.2,.46,-.6,-.4]].forEach(([x,z,h,rz,rx],i)=>{
      const c=mk(new THREE.OctahedronGeometry(.2,0),i%3===2?F.cryB:F.cry,x+Math.sin(rz)*h*.35,.2+h*.42,z-Math.sin(rx)*h*.35,g);c.scale.set(.78,h*2.3,.78);c.rotation.set(rx,i*.7,-rz);});
    g.add(glowS('#c89aff',2.4,.5,0,.9,0));return g;}},
  lamp:{n:'魔法のランタン台',d:'紫の炎がゆらめく、鉄と金のランタン',cost:{iron:4,crys:2},r:.4,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.28,.34,.08,24),F.iron,0,.04,0,g);mk(new THREE.CylinderGeometry(.18,.24,.1,24),F.gold,0,.13,0,g);
    mk(new THREE.CylinderGeometry(.035,.05,2.1,12),F.iron,0,1.15,0,g);[.45,1.2,1.95].forEach(y=>mk(new THREE.TorusGeometry(.055,.016,6,16),F.gold,0,y,0,g,{rx:PI/2}));
    rod([0,2.12,0],[.22,2.3,0],.022,F.iron,g);rod([.22,2.3,0],[.44,2.22,0],.022,F.iron,g);mk(new THREE.SphereGeometry(.05,12,8),F.gold,0,2.2,0,g);
    const L=new THREE.Group();L.position.set(.44,1.86,0);g.add(L);rod([0,.36,0],[0,.22,0],.008,F.gold,L);
    mk(new THREE.ConeGeometry(.15,.13,6),F.gold,0,.17,0,L);mk(new THREE.CylinderGeometry(.11,.09,.26,6,1,true),F.glass,0,-.02,0,L);
    for(let i=0;i<6;i++){const a=i/6*PI*2;rod([Math.cos(a)*.11,.11,Math.sin(a)*.11],[Math.cos(a)*.09,-.15,Math.sin(a)*.09],.008,F.gold,L);}
    mk(new THREE.CylinderGeometry(.1,.12,.04,6),F.gold,0,-.17,0,L);const fl=mk(new THREE.OctahedronGeometry(.07,0),F.glowP,0,-.02,0,L);fl.scale.y=1.6;
    L.add(glowS('#c08aff',1.3,.7,0,-.02,0));g.userData.tick=t=>{fl.rotation.y=t*2;fl.scale.y=1.5+Math.sin(t*9)*.15;};return g;}},
  chest:{n:'王家の宝箱',d:'金の飾りがついた、ずっしり重い宝箱',cost:{iron:6,gold:4},r:.8,b(F){const g=new THREE.Group();const W=1.3,H=.56,D=.82;
    mk(rbox(W,H,D,.03),F.wood,0,H/2+.08,0,g);mk(new THREE.CylinderGeometry(D/2,D/2,W,24,1,false,0,PI),F.wood,0,H+.08,0,g,{rz:PI/2});
    for(const x of[-.47,0,.47]){mk(new THREE.BoxGeometry(.08,H+.02,D+.03),F.gold,x,H/2+.08,0,g);const t=mk(new THREE.TorusGeometry(D/2+.012,.028,6,24,PI),F.gold,x,H+.08,0,g);t.rotation.y=PI/2;}
    for(const sx of[-1,1])for(const sz of[-1,1]){mk(new THREE.BoxGeometry(.12,.12,.12),F.gold,sx*(W/2-.03),.12,sz*(D/2-.03),g);mk(new THREE.SphereGeometry(.07,12,8),F.goldD,sx*(W/2-.08),.04,sz*(D/2-.08),g);}
    mk(new THREE.BoxGeometry(.26,.3,.05),F.gold,0,H+.02,D/2+.02,g);const gem=mk(new THREE.OctahedronGeometry(.07,0),F.cry,0,H+.04,D/2+.07,g);gem.scale.set(1,1.3,.6);
    g.add(glowS('#d8b0ff',.6,.6,0,H+.04,D/2+.1));return g;}},
  meteor:{n:'隕石のオブジェ',d:'星の力がこもった隕石を、金の台にのせて',cost:{star:5,iron:4,rain:1},r:.55,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.42,.5,.12,6),F.iron,0,.06,0,g);mk(new THREE.CylinderGeometry(.36,.42,.06,6),F.gold,0,.15,0,g);
    for(let i=0;i<3;i++){const a=i/3*PI*2;rod([Math.cos(a)*.3,.16,Math.sin(a)*.3],[Math.cos(a)*.15,1.05,Math.sin(a)*.15],.026,F.gold,g);}
    mk(new THREE.TorusGeometry(.18,.025,8,32),F.gold,0,1.05,0,g,{rx:PI/2});const rk=mk(rockGeo(.36,1,7),F.met,0,1.45,0,g);
    g.add(glowS('#ff9a4a',1.7,.45,0,1.45,0));g.userData.tick=t=>{rk.rotation.y=t*.4;rk.rotation.x=Math.sin(t*.3)*.2;rk.position.y=1.45+Math.sin(t*1.5)*.05;};return g;}},
  globe:{n:'星見の天球儀',d:'金の輪がゆっくり回る、星空の球',cost:{gold:6,star:3,crys:2},r:.55,b(F){const g=new THREE.Group();
    const pts=[[.42,0],[.44,.06],[.3,.12],[.22,.3],[.12,.42],[.1,.78],[.16,.84],[.1,.92]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(pts,32),F.marble,0,0,0,g);
    mk(new THREE.TorusGeometry(.43,.02,8,48),F.gold,0,.06,0,g,{rx:PI/2});mk(new THREE.CylinderGeometry(.028,.028,.5,10),F.gold,0,1.12,0,g);
    const sp=new THREE.Group();sp.position.y=1.42;g.add(sp);const orb=mk(new THREE.SphereGeometry(.24,32,20),F.orb,0,0,0,sp);
    const rings=[];[[.5,0,0],[.5,PI/2,0],[.44,PI/2,PI/2.6],[.56,.42,.3]].forEach(([r,rx,ry],i)=>{const q=new THREE.Group();q.rotation.set(rx,ry,0);sp.add(q);mk(new THREE.TorusGeometry(r,.017,8,64),i===3?F.goldD:F.gold,0,0,0,q);mk(new THREE.SphereGeometry(.035,10,8),F.glow,r,0,0,q);rings.push(q);});
    mk(new THREE.TorusGeometry(.6,.03,8,64),F.gold,0,0,0,sp,{rx:PI/2});sp.add(glowS('#8ac0ff',1.3,.45));
    g.userData.tick=t=>{rings.forEach((q,i)=>{q.rotation.z=t*.25*(i+1)*(i%2?-1:1);});orb.rotation.y=t*.2;};return g;}},
  lect:{n:'魔導書の書見台',d:'開いたページから、光る文字がうかび上がる',cost:{iron:3,gold:2,pearl:1},r:.55,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.34,.4,.1,8),F.wood,0,.05,0,g);mk(new THREE.CylinderGeometry(.26,.3,.06,8),F.gold,0,.13,0,g);
    const pts=[[.1,0],[.07,.2],[.11,.4],[.06,.62],[.09,.8],[.13,.86]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(pts,16),F.wood,0,.15,0,g);
    const top=new THREE.Group();top.position.set(0,1.08,0);top.rotation.x=-.42;g.add(top);mk(rbox(.86,.06,.6,.02),F.wood,0,0,0,top);mk(new THREE.BoxGeometry(.86,.07,.04),F.gold,0,.03,.3,top);
    mk(new THREE.BoxGeometry(.74,.03,.5),F.velR,0,.05,0,top);
    for(const s of[-1,1]){const pg=new THREE.PlaneGeometry(.34,.46,8,1),p=pg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin((x+.17)/.34*PI)*.04);}pg.computeVertexNormals();const pm=mk(pg,F.page,s*.18,.075,0,top,{rx:-PI/2});pm.castShadow=false;}
    const rn=glowS('#d8b8ff',.9,.75,0,.35,0);top.add(rn);g.userData.tick=t=>{rn.material.opacity=.5+Math.sin(t*2)*.25;rn.position.y=.32+Math.sin(t*1.2)*.04;};return g;}},
  flower:{n:'月花の鉢植え',d:'月の光をあびて、青白く光る花',cost:{pearl:2,crys:2},r:.45,b(F){const g=new THREE.Group();
    const pts=[[.2,0],[.24,.04],[.3,.2],[.36,.42],[.34,.5],[.38,.54],[.36,.58]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(pts,32),F.pot,0,0,0,g);
    mk(new THREE.TorusGeometry(.37,.025,8,40),F.gold,0,.56,0,g,{rx:PI/2});mk(new THREE.TorusGeometry(.31,.015,6,40),F.gold,0,.3,0,g,{rx:PI/2});mk(new THREE.CircleGeometry(.34,24),M({color:0x2a1a14,roughness:1}),0,.53,0,g,{rx:-PI/2});
    const lf=new THREE.Shape();lf.moveTo(0,0);lf.bezierCurveTo(.09,.08,.1,.24,0,.36);lf.bezierCurveTo(-.1,.24,-.09,.08,0,0);const lg=new THREE.ShapeGeometry(lf,6);
    for(let i=0;i<7;i++){const a=i/7*PI*2+.3,h=.55+(i%3)*.22,x=Math.cos(a)*.12,z=Math.sin(a)*.12,tx=Math.cos(a)*(.18+(i%2)*.1),tz=Math.sin(a)*(.18+(i%2)*.1);
      rod([x,.53,z],[tx,.53+h,tz],.012,F.leaf,g);const l=new THREE.Mesh(lg,F.leaf);l.position.set(x*1.5,.6+h*.3,z*1.5);l.rotation.set(.6,-a+PI/2,0);g.add(l);
      const fw=new THREE.Group();fw.position.set(tx,.55+h,tz);fw.rotation.set(-.4*Math.cos(a),0,.4*Math.sin(a));g.add(fw);
      for(let k=0;k<5;k++){const p=mk(new THREE.SphereGeometry(.07,10,6),F.petal,Math.cos(k/5*PI*2)*.06,.02,Math.sin(k/5*PI*2)*.06,fw);p.scale.set(1,.3,.6);p.rotation.y=-k/5*PI*2;p.castShadow=false;}
      mk(new THREE.SphereGeometry(.03,8,6),F.glow,0,.04,0,fw);if(i%2===0)fw.add(glowS('#9ad8ff',.55,.55,0,.05,0));}
    return g;}},
  hour:{n:'金の砂時計',d:'こぼれ落ちる砂金が、時をきざむ',cost:{gold:5,star:2},r:.45,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.4,.44,.09,6),F.gold,0,.045,0,g);mk(new THREE.CylinderGeometry(.4,.36,.09,6),F.gold,0,1.42,0,g);mk(new THREE.CylinderGeometry(.33,.33,.05,6),F.wood,0,.11,0,g);mk(new THREE.CylinderGeometry(.33,.33,.05,6),F.wood,0,1.35,0,g);
    for(let i=0;i<3;i++){const a=i/3*PI*2+PI/6;const x=Math.cos(a)*.32,z=Math.sin(a)*.32;mk(new THREE.CylinderGeometry(.028,.028,1.24,10),F.goldD,x,.74,z,g);for(const y of[.35,.74,1.13])mk(new THREE.SphereGeometry(.045,10,8),F.gold,x,y,z,g);}
    const pts=[];for(let i=0;i<=24;i++){const t=i/24,y=.14+t*1.18,u=Math.abs(t-.5)*2;pts.push(new THREE.Vector2(.035+.21*Math.pow(u,.7),y));}const gl=mk(new THREE.LatheGeometry(pts,28),F.glass,0,0,0,g);gl.castShadow=false;
    mk(new THREE.ConeGeometry(.19,.24,24),F.sand,0,.27,0,g);const top=mk(new THREE.ConeGeometry(.12,.16,24),F.sand,0,.86,0,g,{rx:PI});const st=mk(new THREE.CylinderGeometry(.008,.008,.5,6),F.sand,0,.48,0,g);
    mk(new THREE.SphereGeometry(.06,12,8),F.gold,0,1.5,0,g);const gm=mk(new THREE.OctahedronGeometry(.08,0),F.cry,0,1.62,0,g);gm.scale.y=1.5;g.add(glowS('#ffd27a',.9,.4,0,.5,0));
    g.userData.tick=t=>{st.material.emissiveIntensity=.5+Math.sin(t*6)*.1;gm.rotation.y=t;};return g;}},
  throne:{n:'ベルベットの玉座',d:'紫のベルベットと金で仕立てた、召喚士の椅子',cost:{gold:8,crys:4,pearl:2,rain:1},r:.85,b(F){const g=new THREE.Group();
    mk(rbox(1.15,.42,.95,.04),F.wood,0,.27,.05,g);mk(new THREE.BoxGeometry(1.19,.05,.99),F.gold,0,.08,.05,g);mk(new THREE.BoxGeometry(1.19,.05,.99),F.gold,0,.46,.05,g);
    mk(rbox(1.0,.16,.84,.07),F.vel,0,.56,.08,g);
    const sh=new THREE.Shape();const W=.6,H=1.45;sh.moveTo(-W,0);sh.lineTo(W,0);sh.lineTo(W,H);sh.quadraticCurveTo(W,H+.5,0,H+.62);sh.quadraticCurveTo(-W,H+.5,-W,H);sh.lineTo(-W,0);
    const bk=mk(new THREE.ExtrudeGeometry(sh,{depth:.14,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:16}),F.gold,0,.45,-.44,g);
    const s2=new THREE.Shape();const w2=.46,h2=1.3;s2.moveTo(-w2,0);s2.lineTo(w2,0);s2.lineTo(w2,h2);s2.quadraticCurveTo(w2,h2+.4,0,h2+.5);s2.quadraticCurveTo(-w2,h2+.4,-w2,h2);s2.lineTo(-w2,0);
    mk(new THREE.ExtrudeGeometry(s2,{depth:.08,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3,curveSegments:16}),F.vel,0,.58,-.3,g);
    for(const s of[-1,1]){mk(rbox(.16,.12,.92,.04),F.gold,s*.62,.86,.06,g);mk(new THREE.CylinderGeometry(.05,.06,.34,10),F.goldD,s*.62,.64,.44,g);mk(new THREE.SphereGeometry(.08,12,8),F.gold,s*.62,.92,.52,g);mk(new THREE.SphereGeometry(.07,12,8),F.gold,s*.64,2.0,-.37,g);
      for(const z of[-.36,.42])mk(new THREE.SphereGeometry(.08,12,8),F.goldD,s*.5,.07,z,g);}
    const gm=mk(new THREE.OctahedronGeometry(.13,0),F.cry,0,2.62,-.33,g);gm.scale.y=1.5;g.add(glowS('#c89aff',1.2,.55,0,2.62,-.3));
    const em=mk(new THREE.OctahedronGeometry(.07,0),F.cryB,0,1.75,-.2,g);em.scale.set(1,1.4,.5);return g;}},
};
const FK=Object.keys(FURN);
const FMAX=15;
function buildF(k){const o=FURN[k].b(FMat());o.userData.k=k;return o;}
const THUMB={};
function thumbs(rd){const need=FK.filter(k=>!THUMB[k]);if(!need.length||!rd)return;const S=160;
  try{const rt=new THREE.WebGLRenderTarget(S,S);rt.texture.encoding=THREE.sRGBEncoding;const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xfff0e0,0x403050,.8));const dl=new THREE.DirectionalLight(0xffffff,1.0);dl.position.set(2,4,3);sc.add(dl);
    const cam=new THREE.PerspectiveCamera(30,1,.05,60),buf=new Uint8Array(S*S*4),c=cv(S,S),cx=c.getContext('2d'),id=cx.createImageData(S,S);
    const prev=rd.getRenderTarget(),pc=new THREE.Color();rd.getClearColor(pc);const pa=rd.getClearAlpha();rd.setClearColor(0x000000,0);
    for(const k of need){const o=buildF(k);sc.add(o);o.updateMatrixWorld(true);const bb=new THREE.Box3();o.traverse(m=>{if(m.isMesh)bb.expandByObject(m);});const ce=bb.getCenter(new V3()),sz=bb.getSize(new V3());
      const r=Math.max(sz.x,sz.y,sz.z)*.5,d=r/Math.sin(THREE.MathUtils.degToRad(15));const dir=new V3(.55,.42,.8).normalize();cam.position.copy(ce).addScaledVector(dir,d);cam.lookAt(ce);
      if(o.userData.tick)o.userData.tick(1.3);rd.setRenderTarget(rt);rd.clear();rd.render(sc,cam);rd.readRenderTargetPixels(rt,0,0,S,S,buf);
      for(let y=0;y<S;y++){const sr=(S-1-y)*S*4;id.data.set(buf.subarray(sr,sr+S*4),y*S*4);}cx.putImageData(id,0,0);THUMB[k]=c.toDataURL();sc.remove(o);o.traverse(m=>{if(m.geometry)m.geometry.dispose();});}
    rd.setRenderTarget(prev);rd.setClearColor(pc,pa);rt.dispose();}catch(e){console.warn('thumb',e);}}
const thumbHTML=k=>THUMB[k]?`<img class="th" src="${THUMB[k]}" alt="">`:`<i class="th"></i>`;

/* ---------- 宝探しエリアの地形（決まった配置） ---------- */
const AR=16.2,ALT=[0,-1.5],ALT_R=2.6;
const PORTAL=[0,15.4],SHOP=[-9.6,7.4],SPAWN=[0,11.2];
const TREES=[[-12.5,1.8,1.1],[12.2,4.6,1.2],[-6.5,-9.5,1.25],[9.2,-10.2,1.1],[-13.2,-6.5,1.3],[13.6,-3.6,1],[6,10.8,1.15],[-4.8,12.4,1],[2,-13.4,1.2]];
const CRYS=[[10.5,-6.5,1.2],[-10.6,10.2,1],[3.8,-8.6,.9],[-9.2,-11.2,1.1],[11.6,8.8,.9]];
const PILL=[[5.9,-7.3,2.6],[8.3,-6.4,2.9],[-4.2,-8.4,1.6]];
const LANT=[[1.75,4.4],[-1.75,4.4],[1.75,9.4],[-1.75,9.4],[-6.2,6.2],[-1.6,-5.6],[1.6,-5.6]];
const OBST=[];TREES.forEach(t=>OBST.push([t[0],t[1],.6*t[2]]));CRYS.forEach(c=>OBST.push([c[0],c[1],1.0*c[2]]));PILL.forEach(p=>OBST.push([p[0],p[1],.55]));LANT.forEach(l=>OBST.push([l[0],l[1],.22]));
OBST.push([SHOP[0]-.4,SHOP[1]-1.1,1.05],[SHOP[0]-.4,SHOP[1]+1.1,1.05],[SHOP[0]-.9,SHOP[1],1.0],[PORTAL[0]-1.75,PORTAL[1],.5],[PORTAL[0]+1.75,PORTAL[1],.5],[ALT[0],ALT[1],1.25]);
const CAND=(function(){let sd=20261205;const sr=()=>((sd=sd*16807%2147483647)/2147483647);
  const ok=(x,z,m)=>Math.hypot(x,z)<AR-1.3&&Math.hypot(x-ALT[0],z-ALT[1])>ALT_R+1.4&&OBST.every(o=>Math.hypot(x-o[0],z-o[1])>o[2]+m)&&Math.hypot(x-PORTAL[0],z-PORTAL[1])>3.4&&Math.hypot(x-SPAWN[0],z-SPAWN[1])>1.6&&Math.hypot(x-SHOP[0],z-SHOP[1])>3.6&&!(Math.abs(x)<1.3&&z>1&&z<14);
  const gen=(n,sp,m)=>{const L=[];let tries=0;while(L.length<n&&tries<6000){tries++;const x=(sr()-.5)*30,z=(sr()-.5)*30;if(ok(x,z,m)&&L.every(p=>Math.hypot(p[0]-x,p[1]-z)>sp))L.push([+x.toFixed(2),+z.toFixed(2)]);}return L;};
  const X=gen(26,2.6,1.2),Mt=gen(12,3.4,1.6);
  return {x:X,m:Mt};})();

/* ---------- 宝探しエリアの見た目 ---------- */
function drawSky(c,w,h){let g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#04031a');g.addColorStop(.28,'#140c3e');g.addColorStop(.45,'#3a2272');g.addColorStop(.5,'#6a3c92');g.addColorStop(.56,'#24143e');g.addColorStop(1,'#0a0614');c.fillStyle=g;c.fillRect(0,0,w,h);
  let sd=11;const r=()=>((sd=sd*16807%2147483647)/2147483647);
  for(let i=0;i<5;i++){const y=h*(.12+r()*.22),a=r()*.5+.2;c.save();c.globalAlpha=a*.5;for(let x=0;x<w;x+=6){const yy=y+Math.sin(x*.004+i)*h*.04+Math.sin(x*.013)*h*.012;g=c.createLinearGradient(0,yy-60,0,yy+60);g.addColorStop(0,'rgba(120,255,200,0)');g.addColorStop(.5,i%2?'rgba(170,120,255,.55)':'rgba(110,240,210,.45)');g.addColorStop(1,'rgba(120,255,200,0)');c.fillStyle=g;c.fillRect(x,yy-60,6,120);}c.restore();}
  for(let i=0;i<1400;i++){const x=r()*w,y=r()*h*.5,s=r()<.05?1.8:.7;c.fillStyle=`rgba(255,${235+r()*20|0},${210+r()*45|0},${.25+r()*.75})`;c.beginPath();c.arc(x,y,s,0,7);c.fill();}
  const moon=(x,y,R0,c1,c2)=>{g=c.createRadialGradient(x,y,R0*.8,x,y,R0*3);g.addColorStop(0,'rgba(220,190,255,.4)');g.addColorStop(1,'rgba(220,190,255,0)');c.fillStyle=g;c.fillRect(x-R0*3,y-R0*3,R0*6,R0*6);g=c.createRadialGradient(x-R0*.3,y-R0*.3,R0*.1,x,y,R0);g.addColorStop(0,c1);g.addColorStop(1,c2);c.fillStyle=g;c.beginPath();c.arc(x,y,R0,0,7);c.fill();c.fillStyle='rgba(90,60,130,.18)';for(let k=0;k<8;k++){c.beginPath();c.arc(x+(r()-.5)*R0*1.2,y+(r()-.5)*R0*1.2,R0*(.06+r()*.14),0,7);c.fill();}};
  moon(w*.3,h*.24,80,'#fff6e8','#b8a0d8');moon(w*.78,h*.3,36,'#d8b8ff','#5a3a9a');}
function drawGrass(c,w,h){c.fillStyle='#1f2a36';c.fillRect(0,0,w,h);let sd=3;const r=()=>((sd=sd*16807%2147483647)/2147483647);
  for(let i=0;i<60;i++){const x=r()*w,y=r()*h,R0=60+r()*120,g=c.createRadialGradient(x,y,0,x,y,R0);g.addColorStop(0,r()<.5?'rgba(60,40,100,.35)':'rgba(40,90,80,.35)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;for(const dx of[-w,0,w])for(const dy of[-h,0,h])c.fillRect(x-R0+dx,y-R0+dy,R0*2,R0*2);}
  for(let i=0;i<9000;i++){const x=r()*w,y=r()*h,l=r();c.strokeStyle=l<.5?`rgba(70,140,110,${.25+r()*.4})`:l<.85?`rgba(50,100,90,${.3+r()*.4})`:`rgba(120,90,180,${.3+r()*.4})`;c.lineWidth=1+r();c.beginPath();c.moveTo(x,y);c.lineTo(x+(r()-.5)*5,y-4-r()*7);c.stroke();}
  for(let i=0;i<160;i++){const x=r()*w,y=r()*h,col=r()<.6?'#c89aff':r()<.5?'#ffe08a':'#9ad8ff';c.fillStyle=col;c.globalAlpha=.7+r()*.3;for(let k=0;k<5;k++){c.beginPath();c.arc(x+Math.cos(k*1.26)*2.4,y+Math.sin(k*1.26)*2.4,1.8,0,7);c.fill();}c.globalAlpha=1;c.fillStyle='#fff3c0';c.beginPath();c.arc(x,y,1.2,0,7);c.fill();}}
function drawWater(c,w,h){const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#1a2a7a');g.addColorStop(.5,'#2a4ab8');g.addColorStop(1,'#1a2a7a');c.fillStyle=g;c.fillRect(0,0,w,h);let sd=5;const r=()=>((sd=sd*16807%2147483647)/2147483647);
  for(let i=0;i<120;i++){const x=r()*w,y=r()*h,L=20+r()*70;c.strokeStyle=`rgba(${150+r()*80|0},${200+r()*55|0},255,${.15+r()*.4})`;c.lineWidth=1+r()*2;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+L/2,y+(r()-.5)*6,x+L,y);c.stroke();if(x+L>w){c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x-w+L/2,y,x-w+L,y);c.stroke();}}}
function drawPath(c,w,h){c.fillStyle='#2a2436';c.fillRect(0,0,w,h);let sd=8;const r=()=>((sd=sd*16807%2147483647)/2147483647);const n=6;
  for(let j=0;j<n*2;j++)for(let i=0;i<n;i++){const x=(i+(j%2)*.5)*w/n,y=j*h/(n*2),cw=w/n-6,ch=h/(n*2)-5,l=70+r()*40;c.fillStyle=`rgb(${l*.85|0},${l*.8|0},${l|0})`;c.beginPath();c.moveTo(x+4+r()*4,y+3);c.lineTo(x+cw-r()*4,y+2+r()*3);c.lineTo(x+cw,y+ch-r()*3);c.lineTo(x+3,y+ch);c.closePath();c.fill();c.fillStyle='rgba(255,255,255,.07)';c.fillRect(x+6,y+4,cw*.5,3);}
  c.globalAlpha=.6;for(let i=0;i<60;i++){c.fillStyle=r()<.5?'#3a6a52':'#5a3a8a';c.fillRect(r()*w,r()*h,3,3);}c.globalAlpha=1;}
function drawStone(c,w,h){c.fillStyle='#5a5468';c.fillRect(0,0,w,h);let sd=4;const r=()=>((sd=sd*16807%2147483647)/2147483647);for(let y=0;y<h;y+=32)for(let x=-(y/32%2)*40;x<w;x+=80){const l=80+r()*30;c.fillStyle=`rgb(${l*.85|0},${l*.82|0},${l|0})`;c.fillRect(x+2,y+2,76,28);c.fillStyle='rgba(0,0,0,.15)';c.fillRect(x+2,y+26,76,4);}
  for(let i=0;i<500;i++){c.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},${r()*.08})`;c.fillRect(r()*w,r()*h,3,3);}}
function drawX(c,w,h){c.translate(w/2,h/2);c.lineCap='round';c.shadowColor='#ffb04a';c.shadowBlur=24;
  for(const a of[PI/4,-PI/4]){c.save();c.rotate(a);const g=c.createLinearGradient(-w*.4,0,w*.4,0);g.addColorStop(0,'#ff5a3a');g.addColorStop(.5,'#ffe08a');g.addColorStop(1,'#ff5a3a');c.strokeStyle=g;c.lineWidth=w*.13;c.beginPath();c.moveTo(-w*.36,0);c.lineTo(w*.36,0);c.stroke();c.restore();}
  c.shadowBlur=0;c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=w*.025;for(const a of[PI/4,-PI/4]){c.save();c.rotate(a);c.beginPath();c.moveTo(-w*.3,-w*.02);c.lineTo(w*.3,-w*.02);c.stroke();c.restore();}}
function drawSwirl(c,w,h){c.translate(w/2,h/2);const R0=w/2;let g=c.createRadialGradient(0,0,0,0,0,R0);g.addColorStop(0,'rgba(255,240,255,1)');g.addColorStop(.25,'rgba(200,140,255,.9)');g.addColorStop(.7,'rgba(90,40,200,.75)');g.addColorStop(1,'rgba(40,10,90,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,R0,0,7);c.fill();
  c.lineCap='round';for(let k=0;k<7;k++){c.strokeStyle=`rgba(255,${200+k*7},255,${.35+k*.05})`;c.lineWidth=3+k%3*2;c.beginPath();for(let i=0;i<60;i++){const t=i/60,a=k/7*PI*2+t*PI*2.2,r=R0*(.08+t*.85);i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r);}c.stroke();}}
function drawAwning(c,w,h){for(let i=0;i<8;i++){c.fillStyle=i%2?'#e2b660':'#5a2a8a';c.fillRect(i*w/8,0,w/8,h*.8);}c.fillStyle='rgba(0,0,0,.18)';c.fillRect(0,h*.7,w,h*.1);
  c.clearRect(0,h*.8,w,h*.2);for(let i=0;i<8;i++){c.fillStyle=i%2?'#e2b660':'#5a2a8a';c.beginPath();c.moveTo(i*w/8,h*.8);c.quadraticCurveTo((i+.5)*w/8,h*1.02,(i+1)*w/8,h*.8);c.fill();}}

const TR={on:false};
function buildArea(){const sc=TR.sc,G=gfx(),F=FMat();sc.background=new THREE.Color(0x0b0818);sc.fog=new THREE.Fog(0x1c1236,26,70);
  TR.ticks=[];TR.anim=[];
  const sky=new THREE.Mesh(new THREE.SphereGeometry(90,40,20),new THREE.MeshBasicMaterial({map:ctex(2048,1024,drawSky),side:THREE.BackSide,fog:false,toneMapped:false}));sky.position.y=-12;sc.add(sky);
  // 地面
  const gr=new THREE.Mesh(new THREE.CircleGeometry(46,64),M({map:ctex(1024,1024,drawGrass,[9,9]),roughness:.95}));gr.rotation.x=-PI/2;gr.receiveShadow=true;sc.add(gr);
  // 石の道
  const pT=(len,wd)=>{const t=ctex(256,256,drawPath,[1,len/wd]);return M({map:t,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});};
  const path=(x,z,len,wd,ry)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(wd,len),pT(len,wd));m.rotation.set(-PI/2,0,ry||0);m.position.set(x,.012,z);m.receiveShadow=true;sc.add(m);};
  path(0,7.3,13.6,2.3);path(-4.8,SHOP[1],8,1.9,PI/2);path(0,-7.6,8,2.1);
  // 外周の岩壁
  {const N=74,geo=rockGeo(1,1,2),im=new THREE.InstancedMesh(geo,M({color:0x3a3050,roughness:.92,flatShading:true}),N),o=new THREE.Object3D();let s=6;const r=()=>((s=s*16807%2147483647)/2147483647);
    for(let i=0;i<N;i++){const a=i/N*PI*2+r()*.05,R0=17.6+r()*2.2,sc2=1.1+r()*1.8;o.position.set(Math.cos(a)*R0,sc2*.35,Math.sin(a)*R0);o.scale.set(sc2*(1+r()*.6),sc2*(.8+r()*.9),sc2*(1+r()*.6));o.rotation.set(r()*3,r()*3,r()*3);o.updateMatrix();im.setMatrixAt(i,o.matrix);}
    im.castShadow=false;im.receiveShadow=true;sc.add(im);}
  // 遠くの山
  {const mm=M({color:0x1e1636,roughness:1,flatShading:true});let s=13;const r=()=>((s=s*16807%2147483647)/2147483647);for(let i=0;i<20;i++){const a=i/20*PI*2+r()*.2,R0=36+r()*10,h=9+r()*14;const m=new THREE.Mesh(new THREE.ConeGeometry(5+r()*6,h,6+(r()*3|0)),mm);m.position.set(Math.cos(a)*R0,h/2-1,Math.sin(a)*R0);m.rotation.y=r()*3;sc.add(m);}}
  // 浮かぶ小島
  for(const[x,y,z,s] of[[-22,11,-20,1.4],[24,14,-12,1.1],[14,9,26,.9]]){const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s);sc.add(g);
    const cn=new THREE.Mesh(new THREE.ConeGeometry(3,5,7),M({color:0x3a2c50,roughness:1,flatShading:true}));cn.rotation.x=PI;cn.position.y=-2.5;g.add(cn);const tp=new THREE.Mesh(new THREE.CylinderGeometry(3,3,.4,7),M({color:0x2a5a4a,roughness:1,flatShading:true}));g.add(tp);
    for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.OctahedronGeometry(.4,0),F.cry);c.scale.set(.8,2.6,.8);c.position.set(Math.cos(i*1.7)*1.4,.9,Math.sin(i*1.7)*1.4);c.rotation.z=(i-1.5)*.2;g.add(c);}g.add(glowS('#c89aff',6,.35,0,1,0));
    TR.anim.push(t=>{g.position.y=y+Math.sin(t*.5+x)*.5;g.rotation.y=t*.03;});}
  // 星の祭壇（中央の広場）
  {const g=new THREE.Group();g.position.set(ALT[0],0,ALT[1]);sc.add(g);const st=M({map:ctex(256,128,drawStone,[3,1]),roughness:.8});
    mk(new THREE.CylinderGeometry(ALT_R+.6,ALT_R+.8,.12,48),st,0,.06,0,g);mk(new THREE.TorusGeometry(ALT_R+.62,.05,8,64),F.gold,0,.12,0,g,{rx:PI/2});
    const mc=new THREE.Mesh(new THREE.CircleGeometry(ALT_R+.4,64),new THREE.MeshBasicMaterial({map:ctex(512,512,typeof drawMagic==='function'?drawMagic:drawSwirl),color:0xd8b8ff,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));mc.rotation.x=-PI/2;mc.position.y=.13;g.add(mc);
    mk(new THREE.CylinderGeometry(.9,1.1,.5,8),st,0,.37,0,g);mk(new THREE.CylinderGeometry(.75,.9,.12,8),F.gold,0,.66,0,g);
    for(let i=0;i<4;i++){const a=i/4*PI*2+PI/4;mk(new THREE.BoxGeometry(.18,.9,.18),st,Math.cos(a)*(ALT_R+.1),.55,Math.sin(a)*(ALT_R+.1),g);const c=mk(new THREE.OctahedronGeometry(.16,0),F.cryB,Math.cos(a)*(ALT_R+.1),1.18,Math.sin(a)*(ALT_R+.1),g);c.scale.y=1.5;g.add(glowS('#8ac8ff',1,.6,Math.cos(a)*(ALT_R+.1),1.18,Math.sin(a)*(ALT_R+.1)));}
    const cr=mk(new THREE.OctahedronGeometry(.55,0),F.cry,0,2.0,0,g);cr.scale.y=1.7;const gl=glowS('#c89aff',4.5,.55,0,2,0);g.add(gl);
    const rg=[];for(let i=0;i<2;i++){const q=mk(new THREE.TorusGeometry(.95+i*.25,.025,8,48),F.gold,0,2.0,0,g);rg.push(q);}
    TR.anim.push(t=>{cr.rotation.y=t*.5;cr.position.y=2.0+Math.sin(t*1.2)*.12;mc.rotation.z=t*.1;rg[0].rotation.set(t*.6,t*.3,0);rg[1].rotation.set(-t*.4,0,t*.5);gl.material.opacity=.45+Math.sin(t*2)*.12;});
    const pl=new THREE.PointLight(0xb08aff,1.0,10,2);pl.position.set(0,2.4,0);g.add(pl);}
  // 木
  const bark=M({color:0x3a2638,roughness:.9,flatShading:true}),lv=[M({color:0x6a3aa8,emissive:0x1a0838,roughness:.8,flatShading:true}),M({color:0x8a4ac0,emissive:0x220a40,roughness:.8,flatShading:true}),M({color:0x2a7a7a,emissive:0x06201e,roughness:.8,flatShading:true})];
  const fr=M({color:0xfff0b0,emissive:0xffc050,emissiveIntensity:1.5,roughness:.4});
  TREES.forEach(([x,z,s],ti)=>{const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);g.rotation.y=ti*1.3;sc.add(g);
    const tg=new THREE.CylinderGeometry(.16,.34,2.7,8,5),p=tg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)+Math.sin(y*1.3+ti)*.16);}tg.computeVertexNormals();mk(tg,bark,0,1.35,0,g);
    for(let i=0;i<3;i++){const a=i/3*PI*2;mk(new THREE.ConeGeometry(.14,.9,5),bark,Math.cos(a)*.3,.2,Math.sin(a)*.3,g,{rz:Math.cos(a)*1.1,rx:-Math.sin(a)*1.1});}
    [[0,3.3,0,1.35],[.8,2.9,.3,.95],[-.7,3.0,-.3,1.0],[.1,3.9,-.2,.85]].forEach(([cx,cy,cz,cr],i)=>{const m=mk(new THREE.IcosahedronGeometry(cr,1),lv[(i+ti)%3],cx,cy,cz,g);m.scale.y=.8;});
    for(let i=0;i<3;i++){const a=i/3*PI*2+ti;const fx=Math.cos(a)*1.05,fz=Math.sin(a)*1.05;mk(new THREE.SphereGeometry(.09,10,8),fr,fx,2.55,fz,g).castShadow=false;g.add(glowS('#ffd27a',.7,.55,fx,2.55,fz));}});
  // 水晶の岩場
  const crM=[F.cry,F.cryB];CRYS.forEach(([x,z,s],ci)=>{const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);sc.add(g);const b=mk(rockGeo(.9,1,ci+4),M({color:0x2e2840,roughness:.9,flatShading:true}),0,.2,0,g);b.scale.set(1.2,.5,1.1);
    for(let i=0;i<6;i++){const a=i/6*PI*2+ci,h=.9+((i*7+ci)%5)*.3,c=mk(new THREE.OctahedronGeometry(.3,0),crM[(i+ci)%2],Math.cos(a)*.45,.35+h*.5,Math.sin(a)*.45,g);c.scale.set(.75,h*1.9,.75);c.rotation.set(Math.sin(a)*.35,a,-Math.cos(a)*.35);}
    g.add(glowS(ci%2?'#8ac8ff':'#c89aff',4,.42,0,1.2,0));});
  // 遺跡の柱
  const stm=M({map:ctex(256,128,drawStone,[1,2]),roughness:.85});
  PILL.forEach(([x,z,h])=>{const g=new THREE.Group();g.position.set(x,0,z);sc.add(g);mk(new THREE.BoxGeometry(1.1,.3,1.1),stm,0,.15,0,g);const cg=new THREE.CylinderGeometry(.4,.45,h,12,3),p=cg.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>h/2-.01)p.setY(i,h/2-Math.abs(Math.sin(i*3.7))*.45);cg.computeVertexNormals();mk(cg,stm,0,.3+h/2,0,g);
    mk(new THREE.TorusGeometry(.43,.04,8,24),F.gold,0,.7,0,g,{rx:PI/2});if(h>2)mk(new THREE.TorusGeometry(.42,.04,8,24),F.gold,0,h*.7,0,g,{rx:PI/2});});
  {const a=PILL[0],b=PILL[1];if(a&&b){const lt=mk(new THREE.BoxGeometry(Math.hypot(b[0]-a[0],b[1]-a[1])+.9,.42,.7),stm,(a[0]+b[0])/2,2.85,(a[1]+b[1])/2,sc);lt.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);lt.rotation.z=.06;}
    const lf=mk(new THREE.BoxGeometry(1.4,.4,.7),stm,-3.2,.2,-7.2,sc);lf.rotation.set(.1,.7,.25);}
  // 街灯
  LANT.forEach(([x,z])=>{const g=new THREE.Group();g.position.set(x,0,z);sc.add(g);mk(new THREE.CylinderGeometry(.14,.18,.16,8),F.iron,0,.08,0,g);mk(new THREE.CylinderGeometry(.04,.05,1.9,8),F.iron,0,1.05,0,g);mk(new THREE.ConeGeometry(.2,.16,6),F.gold,0,2.32,0,g);
    const gl=mk(new THREE.CylinderGeometry(.13,.1,.28,6),F.glow,0,2.12,0,g);gl.castShadow=false;mk(new THREE.CylinderGeometry(.12,.12,.04,6),F.gold,0,1.97,0,g);g.add(glowS('#ffcf80',1.8,.65,0,2.12,0));});
  // ゲート（おうちへ）
  {const g=new THREE.Group();g.position.set(PORTAL[0],0,PORTAL[1]);g.rotation.y=PI;sc.add(g);TR.portal=g;const cream=M({color:0xe6dcc8,roughness:.55,transparent:true}),gd=M({color:0xe2b660,metalness:.95,roughness:.25,transparent:true});TR.pMats=[cream,gd];
    mk(new THREE.CylinderGeometry(2.1,2.3,.2,32),M({color:0x5a5468,roughness:.8}),0,.1,0,g);mk(new THREE.CylinderGeometry(1.8,1.9,.12,32),gd,0,.26,0,g);
    for(const s of[-1,1]){mk(new THREE.BoxGeometry(.5,3.3,.5),cream,s*1.75,1.95,0,g);mk(new THREE.BoxGeometry(.66,.2,.66),gd,s*1.75,3.68,0,g);mk(new THREE.BoxGeometry(.66,.2,.66),gd,s*1.75,.42,0,g);const c=mk(new THREE.OctahedronGeometry(.22,0),F.cry,s*1.75,4.05,0,g);c.scale.y=1.6;g.add(glowS('#c89aff',1.4,.6,s*1.75,4.05,0));}
    mk(new THREE.TorusGeometry(1.5,.16,12,64),gd,0,2.0,0,g);mk(new THREE.TorusGeometry(1.75,.07,8,64,PI),gd,0,2.0,0,g);
    const sw=ctex(512,512,drawSwirl);sw.center.set(.5,.5);TR.sw=sw;const pm=new THREE.Mesh(new THREE.CircleGeometry(1.42,48),new THREE.MeshBasicMaterial({map:sw,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));pm.position.set(0,2.0,0);g.add(pm);TR.pm=pm;
    g.add(glowS('#b080ff',4.5,.5,0,2,0));const lb=label('おうちへ',.55);lb.position.set(0,4.5,0);g.add(lb);const pl=new THREE.PointLight(0xb070ff,1.3,10,2);pl.position.set(0,2,-1);g.add(pl);}
  // 家具交換所
  {const g=new THREE.Group();g.position.set(SHOP[0],0,SHOP[1]);g.rotation.y=PI/2;sc.add(g);
    mk(rbox(3.3,1.0,.9,.04),F.wood,0,.5,.55,g);mk(new THREE.BoxGeometry(3.45,.08,1.02),F.gold,0,1.03,.55,g);mk(new THREE.BoxGeometry(3.3,.06,.06),F.gold,0,.2,1.01,g);
    mk(new THREE.BoxGeometry(3.3,2.3,.36),F.wood,0,1.15,-.9,g);for(const y of[.9,1.6])mk(new THREE.BoxGeometry(3.2,.06,.5),F.woodL,0,y,-.75,g);
    for(const x of[-1.65,1.65])for(const z of[-1.05,1.0])mk(new THREE.CylinderGeometry(.07,.08,3.1,10),F.wood,x,1.55,z,g);
    const aw=new THREE.Mesh(new THREE.PlaneGeometry(3.8,1.6),M({map:ctex(512,160,drawAwning),transparent:true,alphaTest:.3,side:THREE.DoubleSide,roughness:.8}));aw.position.set(0,3.05,1.25);aw.rotation.x=-1.0;aw.castShadow=true;g.add(aw);
    const rf=mk(new THREE.BoxGeometry(3.6,.08,2.2),M({color:0x3a1a5a,roughness:.8}),0,3.15,-.05,g);rf.rotation.x=.12;
    const sg=label('家具交換所',.6);sg.position.set(0,4.0,.3);g.add(sg);
    // 展示品（交換できる家具を小さく飾る）
    [['globe',-1.05,1.1,-.75,.42],['crys',0,1.1,-.75,.45],['hour',1.05,1.1,-.75,.42],['chest',-1.1,1.7,-.78,.3],['flower',0,1.7,-.78,.38],['meteor',1.1,1.7,-.78,.3],['lamp',1.25,1.06,.55,.35]].forEach(([k,x,y,z,s])=>{const o=buildF(k);o.scale.setScalar(s);o.position.set(x,y,z);g.add(o);if(o.userData.tick)TR.ticks.push(o.userData.tick);});
    const ball=mk(new THREE.SphereGeometry(.2,24,16),F.orb,-.6,1.27,.5,g);mk(new THREE.CylinderGeometry(.12,.16,.08,16),F.gold,-.6,1.08,.5,g);g.add(glowS('#9ac0ff',.9,.5,-.6,1.27,.5));TR.ticks.push(t=>{ball.rotation.y=t*.5;});
    for(const x of[-1.65,1.65]){const L=new THREE.Group();L.position.set(x,2.75,1.15);g.add(L);mk(new THREE.CylinderGeometry(.13,.1,.26,6),F.glow,0,0,0,L).castShadow=false;mk(new THREE.ConeGeometry(.16,.12,6),F.gold,0,.18,0,L);L.add(glowS('#ffcf80',1.4,.7));}
    const pl=new THREE.PointLight(0xffb060,1.3,9,2);pl.position.set(0,2.6,2);g.add(pl);}
  // ホタル
  {const N=150,pg=new THREE.BufferGeometry(),pp=new Float32Array(N*3);TR.ff=[];for(let i=0;i<N;i++){const a=Math.random()*PI*2,r=Math.sqrt(Math.random())*16;TR.ff.push([Math.cos(a)*r,.3+Math.random()*3,Math.sin(a)*r,Math.random()*6]);}
    pg.setAttribute('position',new THREE.BufferAttribute(pp,3));TR.fp=new THREE.Points(pg,new THREE.PointsMaterial({map:gtex('rgba(255,230,150,1)'),size:.16,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));sc.add(TR.fp);}
  // ライト
  sc.add(new THREE.HemisphereLight(0x9a8ae8,0x1a1028,.6));const mo=new THREE.DirectionalLight(0xd0c8ff,.85);mo.position.set(-8,16,6);mo.castShadow=G.sh>0;
  if(G.sh){mo.shadow.mapSize.set(Math.max(512,G.map),Math.max(512,G.map));const s=mo.shadow.camera;s.left=s.bottom=-11;s.right=s.top=11;s.near=1;s.far=50;mo.shadow.bias=-.0015;}sc.add(mo);sc.add(mo.target);TR.moon=mo;
  // 粒（採取の演出用）
  TR.parts=[];}

/* ---------- 採取ポイント ---------- */
let PM=null;
function pMats(){if(PM)return PM;PM={dirt:M({color:0x5a4030,roughness:1}),x:new THREE.MeshBasicMaterial({map:ctex(256,256,drawX),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),
  ring:new THREE.MeshBasicMaterial({map:gtex('rgba(255,200,120,.9)'),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),crat:M({color:0x241c30,roughness:1,flatShading:true}),
  scorch:new THREE.MeshBasicMaterial({map:gtex('rgba(10,5,15,.85)'),transparent:true,depthWrite:false})};return PM;}
/* 表示用の情報はセーブに入らないように（列挙しない）プロパティで持つ */
function hid(o){for(const k of['g','hp','age','fall','fx','body','shake'])Object.defineProperty(o,k,{value:k==='g'||k==='fx'||k==='body'?null:0,writable:true,enumerable:false,configurable:true});}
function spawnVis(sl,fall){const c=CAND[sl.ty][sl.c];if(!c)return;hid(sl);const P=pMats(),F=FMat();const g=new THREE.Group();g.position.set(c[0],0,c[1]);TR.sc.add(g);sl.g=g;sl.hp=sl.ty==='m'?3:2;sl.age=0;sl.fall=fall?1:0;
  if(sl.ty==='x'){const md=mk(new THREE.SphereGeometry(.6,18,8),P.dirt,0,0,0,g);md.scale.set(1,.2,1);const xm=new THREE.Mesh(new THREE.PlaneGeometry(1.15,1.15),P.x);xm.rotation.x=-PI/2;xm.position.y=.13;g.add(xm);
    const rg=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2),P.ring.clone());rg.rotation.x=-PI/2;rg.position.y=.05;g.add(rg);sl.fx=rg;sl.body=md;}
  else if(sl.ty==='m'){const sc0=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),P.scorch);sc0.rotation.x=-PI/2;sc0.position.y=.02;g.add(sc0);const cr=mk(new THREE.TorusGeometry(1.0,.22,6,20),P.crat,0,.02,0,g,{rx:PI/2});cr.scale.z=.45;
    const rk=mk(rockGeo(.78,1,(sl.c*13)%17),F.met,0,.55,0,g);sl.body=rk;const gl=glowS('#ff9a4a',3.2,.55,0,.7,0);g.add(gl);sl.fx=gl;if(fall){rk.position.y=28;gl.visible=false;}}
}
function dropVis(sl){if(!sl.g)return;const g=sl.g;sl.g=null;g.traverse(m=>{if(m.geometry&&m.geometry.type!=='PlaneGeometry')m.geometry.dispose();});TR.sc.remove(g);}
function slots(){const t=sv();t.s=t.s.filter(s=>s&&SLOT[s.ty]&&CAND[s.ty][s.c]);for(const ty in SLOT){let L=t.s.filter(s=>s.ty===ty);if(L.length>SLOT[ty].n){const ex=L.slice(SLOT[ty].n);t.s=t.s.filter(s=>!ex.includes(s));}while(t.s.filter(s=>s.ty===ty).length<SLOT[ty].n)t.s.push({ty,c:freeC(ty,t.s,-1),at:0});}return t.s;}
function freeC(ty,list,not){const used=list.filter(s=>s.ty===ty).map(s=>s.c),o=[];for(let i=0;i<CAND[ty].length;i++)if(!used.includes(i)&&i!==not)o.push(i);return o.length?o[(Math.random()*o.length)|0]:0;}
function drops(ty){const o={},add=(k,n)=>{if(n>0)o[k]=(o[k]||0)+n;};
  if(ty==='x'){add('iron',ri(1,2));if(Math.random()<.45)add('gold',ri(1,2));if(Math.random()<.35)add('crys',1);if(Math.random()<.14)add('pearl',1);if(Math.random()<.03)add('rain',1);}
  else{add('star',ri(1,2));add('iron',ri(1,2));if(Math.random()<.4)add('crys',ri(1,2));if(Math.random()<.2)add('pearl',1);if(Math.random()<.12)add('rain',1);}return o;}

/* ---------- 演出 ---------- */
function burst(x,y,z,col,n,sp,up){for(let i=0;i<n;i++){let p=TR.parts.find(q=>!q.live);if(!p){if(TR.parts.length>90)return;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:gtex('rgba(255,255,255,1)'),blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));TR.sc.add(s);p={s};TR.parts.push(p);}
  p.live=1;p.t=0;p.life=.5+Math.random()*.5;p.s.visible=true;p.s.material.color.set(col);p.s.position.set(x,y,z);const a=Math.random()*PI*2,v=sp*(.4+Math.random()*.8);p.v=[Math.cos(a)*v,up*(.6+Math.random()*.8),Math.sin(a)*v];p.sz=.12+Math.random()*.18;}}
function msg(t,ic){let e=$q('#trMsg');if(!e){e=document.createElement('div');e.id='trMsg';document.body.appendChild(e);}const d=document.createElement('div');d.innerHTML=(ic?`<img src="${ic}" alt="">`:'')+t;e.appendChild(d);setTimeout(()=>d.remove(),2300);while(e.children.length>4)e.firstChild.remove();}

/* ---------- 画面（HUD） ---------- */
const CSS=`#trv{background:#07060b!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;z-index:41;touch-action:none;overflow:hidden;user-select:none;-webkit-user-select:none}
#trv canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.trTop{position:absolute;top:calc(2.2*var(--vh));left:calc(max(calc(3*var(--vw)),env(safe-area-inset-left)));display:flex;gap:calc(.9*var(--vh));flex-wrap:wrap;max-width:62%;pointer-events:none}
.trChip{display:flex;align-items:center;gap:.3em;padding:calc(.3*var(--vh)) calc(1.3*var(--vh)) calc(.3*var(--vh)) calc(.5*var(--vh));border-radius:99px;background:linear-gradient(180deg,rgba(50,30,72,.88),rgba(20,12,30,.88));border:1px solid rgba(226,182,96,.55);color:#f6e2a8;font:700 calc(2.3*var(--vh)) 'Zen Kaku Gothic New',sans-serif}
.trChip img{width:calc(3.6*var(--vh));height:calc(3.6*var(--vh))}.trChip.up{animation:trPop .5s}
@keyframes trPop{40%{transform:scale(1.25);box-shadow:0 0 14px #ffd27a}}
.trHome{position:absolute;top:calc(2.2*var(--vh));right:calc(max(calc(3*var(--vw)),env(safe-area-inset-right)))}
#trJoy{position:absolute;left:calc(max(calc(6*var(--vw)),env(safe-area-inset-left)) + calc(2*var(--vh)));bottom:calc(10*var(--vh));width:calc(26*var(--vh));height:calc(26*var(--vh));border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.08),rgba(255,255,255,.02) 70%);box-shadow:inset 0 0 0 1.5px rgba(232,200,122,.5);touch-action:none}
#trJoy i{position:absolute;left:50%;top:50%;width:42%;height:42%;margin:-21% 0 0 -21%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6dc,#c9a058 70%);box-shadow:0 4px 12px rgba(0,0,0,.5)}
.trAct{position:absolute;right:calc(max(calc(6*var(--vw)),env(safe-area-inset-right)));bottom:calc(9*var(--vh));width:calc(23*var(--vh));height:calc(23*var(--vh));border-radius:50%;border:2px solid #e2b660;background:radial-gradient(circle at 40% 35%,#7a44c0,#2a1240 75%);box-shadow:0 0 calc(3*var(--vh)) rgba(180,120,255,.6),inset 0 0 calc(2*var(--vh)) rgba(255,220,150,.25);color:#fff3cf;font:700 calc(2.7*var(--vh)) 'Zen Kaku Gothic New',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:calc(.2*var(--vh));padding:0;transition:filter .2s}
.trAct img{width:calc(10*var(--vh));height:calc(10*var(--vh));pointer-events:none}.trAct:active{transform:scale(.94)}
.trAct.off{filter:grayscale(.8) brightness(.6);box-shadow:none}.trAct.go{animation:trGlow 1.2s infinite}
@keyframes trGlow{50%{box-shadow:0 0 calc(5*var(--vh)) rgba(255,210,120,.9),inset 0 0 calc(2*var(--vh)) rgba(255,220,150,.4)}}
.trTool{position:absolute;right:calc(max(calc(6*var(--vw)),env(safe-area-inset-right)) + calc(25*var(--vh)));bottom:calc(9*var(--vh));width:calc(13*var(--vh));height:calc(13*var(--vh));border-radius:50%;border:1.5px solid #e2b660;background:radial-gradient(circle at 40% 35%,#4a2e6e,#1a0e28 75%);color:#f6e2a8;font:700 calc(1.8*var(--vh)) 'Zen Kaku Gothic New',sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0}
.trTool img{width:calc(6.6*var(--vh));height:calc(6.6*var(--vh));pointer-events:none}
.trNear{position:absolute;left:50%;bottom:calc(13*var(--vh));transform:translateX(-50%);display:none;align-items:center;gap:calc(1*var(--vh));padding:calc(1.4*var(--vh)) calc(3.6*var(--vh));border-radius:99px;border:1.5px solid #e2b660;background:linear-gradient(180deg,rgba(60,34,80,.94),rgba(24,14,34,.94));color:#f6e2a8;font:700 calc(2.9*var(--vh)) 'Shippori Mincho B1',serif;box-shadow:0 0 18px rgba(226,182,96,.45);white-space:nowrap}
.trNear.on{display:flex;animation:fade .25s}
.trHint{position:absolute;top:calc(11.5*var(--vh));left:50%;transform:translateX(-50%);padding:calc(.8*var(--vh)) calc(2.4*var(--vh));border-radius:99px;background:rgba(14,8,24,.72);border:1px solid rgba(226,182,96,.4);color:#f6e2a8;font:700 calc(2.3*var(--vh)) 'Zen Kaku Gothic New',sans-serif;white-space:nowrap;pointer-events:none;transition:opacity .4s}
#trMsg{position:fixed;left:50%;top:calc(19*var(--vh));transform:translateX(-50%);z-index:60;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:calc(.7*var(--vh))}
#trMsg>div{display:flex;align-items:center;gap:.4em;padding:calc(.7*var(--vh)) calc(2.2*var(--vh));border-radius:99px;background:linear-gradient(180deg,rgba(60,34,90,.95),rgba(24,14,34,.95));border:1px solid #e2b660;color:#fff3cf;font:700 calc(2.6*var(--vh)) 'Zen Kaku Gothic New',sans-serif;white-space:nowrap;animation:trUp 2.3s forwards;box-shadow:0 0 16px rgba(180,120,255,.5)}
#trMsg img{width:calc(3.8*var(--vh));height:calc(3.8*var(--vh))}
@keyframes trUp{0%{opacity:0;transform:translateY(12px) scale(.9)}12%{opacity:1;transform:none}80%{opacity:1}100%{opacity:0;transform:translateY(-16px)}}
.frL::-webkit-scrollbar{width:6px}.frL::-webkit-scrollbar-thumb{background:rgba(226,182,96,.6);border-radius:3px}.frL::-webkit-scrollbar-track{background:rgba(0,0,0,.2)}
.frL{scrollbar-color:rgba(226,182,96,.6) rgba(0,0,0,.2);scrollbar-width:thin;display:flex;flex-direction:column;gap:calc(1.1*var(--vh));max-height:calc(54*var(--vh));overflow-y:auto;padding:2px 4px 2px 2px;-webkit-overflow-scrolling:touch}
.frI{display:flex;gap:calc(1.6*var(--vh));align-items:center;padding:calc(.9*var(--vh)) calc(1.4*var(--vh));border-radius:calc(1.6*var(--vh));background:linear-gradient(180deg,rgba(60,36,86,.6),rgba(24,14,34,.6));border:1px solid rgba(226,182,96,.35);text-align:left}
.frI .th{width:calc(14*var(--vh));height:calc(14*var(--vh));border-radius:calc(1.2*var(--vh));background:radial-gradient(circle at 50% 42%,#56347e,#160c22);flex:none;display:block;object-fit:contain}
.frI .tx{flex:1;min-width:0}.frI b{color:#f6e2a8;font-size:calc(2.5*var(--vh))}.frI small{display:block;color:#cbb8e0;font-size:calc(1.8*var(--vh));margin-top:.2em}
.frC{display:flex;gap:.7em;flex-wrap:wrap;margin-top:calc(.6*var(--vh))}.frC span{display:flex;align-items:center;gap:.15em;font:700 calc(2*var(--vh)) 'Zen Kaku Gothic New',sans-serif;color:#f6e2a8}.frC span.ng{color:#ff8a8a}.frC img{width:calc(3.2*var(--vh));height:calc(3.2*var(--vh))}
.frB{display:flex;flex-direction:column;gap:calc(.8*var(--vh));flex:none;align-items:stretch}.frB button{min-width:calc(14*var(--vh))}.frB button[disabled]{opacity:.45;filter:grayscale(.6)}
.frOwn{color:#b8f0c8!important}.frMat{display:flex;gap:.8em;flex-wrap:wrap;justify-content:center;margin-bottom:calc(1.2*var(--vh))}
.tlS{display:flex;gap:calc(2*var(--vh));justify-content:center}.tlS button{display:flex;flex-direction:column;align-items:center;gap:calc(.6*var(--vh));width:calc(30*var(--vh));padding:calc(1.6*var(--vh));border-radius:calc(2*var(--vh));border:1.5px solid rgba(226,182,96,.45);background:linear-gradient(180deg,rgba(60,36,86,.7),rgba(24,14,34,.7));color:#f6e2a8;font:700 calc(2.5*var(--vh)) 'Zen Kaku Gothic New',sans-serif}
.tlS button.on{border-color:#ffe08a;box-shadow:0 0 16px rgba(255,210,120,.6)}.tlS img{width:calc(13*var(--vh));height:calc(13*var(--vh))}.tlS small{font-size:calc(1.7*var(--vh));color:#cbb8e0;font-weight:500}.tlS em{font-style:normal;font-size:calc(1.8*var(--vh));color:#b8f0c8}
#decoBar{position:absolute;left:50%;bottom:calc(4*var(--vh));transform:translateX(-50%);z-index:26;display:none;gap:calc(1.2*var(--vh));align-items:center;padding:calc(1*var(--vh)) calc(1.6*var(--vh));border-radius:99px;border:1.5px solid #e2b660;background:linear-gradient(180deg,rgba(50,30,72,.94),rgba(20,12,30,.94));box-shadow:0 0 20px rgba(0,0,0,.5)}
#decoBar.on{display:flex}#decoBar span{color:#f6e2a8;font:700 calc(2.2*var(--vh)) 'Zen Kaku Gothic New',sans-serif;white-space:nowrap;padding:0 .4em}#decoBar span.ng{color:#ff9a9a}
body.trOn #wkBan{display:none!important}`;
function css(){if($q('#trCss'))return;const s=document.createElement('style');s.id='trCss';s.textContent=CSS;document.head.appendChild(s);}
function hud(){let L=$q('#trv');if(L)return L;L=document.createElement('div');L.className='layer';L.id='trv';
  L.innerHTML=`<div class="trTop" id="trMats"></div><button class="obtn trHome" onclick="TRS.close()">おうちへ</button><div class="trHint" id="trHint"></div>
  <div id="trJoy"><i></i></div><button class="trTool" id="trTool" onclick="TRS.equip()"><img alt=""><span>装備</span></button><button class="trAct off" id="trAct"><img alt=""><span></span></button><button class="trNear" id="trNear"></button>`;
  document.body.appendChild(L);
  const A=L.querySelector('#trAct');A.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();act();});
  const J=L.querySelector('#trJoy'),K=J.querySelector('i');let id=null;
  const mv=e=>{const r=J.getBoundingClientRect(),c=gp({clientX:r.left+r.width/2,clientY:r.top+r.height/2}),p=gp(e),R0=r.width/2;let x=(p.x-c.x)/R0,y=(p.y-c.y)/R0;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}TR.joy={x,y};K.style.transform=`translate(${x*R0*.55}px,${y*R0*.55}px)`;};
  J.addEventListener('pointerdown',e=>{e.stopPropagation();id=e.pointerId;J.setPointerCapture(id);mv(e);});J.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});
  const up=e=>{if(e.pointerId!==id)return;id=null;TR.joy=null;K.style.transform='';};J.addEventListener('pointerup',up);J.addEventListener('pointercancel',up);
  L.querySelector('#trNear').addEventListener('click',()=>{if(TR.nearK==='shop')shop();else if(TR.nearK==='home')close();});
  return L;}
function matsHUD(up){const t=sv(),e=$q('#trMats');if(!e)return;e.innerHTML=MK.map(k=>`<span class="trChip${up&&up[k]?' up':''}" title="${MATS[k].n}"><img src="${icon(k)}" alt="">${t.m[k]}</span>`).join('');}
function toolHUD(){const t=sv(),b=$q('#trTool');if(b)b.querySelector('img').src=toolIcon(t.tool);attachTool();}
function hint(s,sec){const e=$q('#trHint');if(!e)return;e.textContent=s;e.style.opacity=s?1:0;clearTimeout(TR.hT);if(s&&sec)TR.hT=setTimeout(()=>{e.style.opacity=0;},sec*1000);}

/* ---------- 道具（アバターの右手に持たせる） ---------- */
function toolMesh(k){const F=FMat(),g=new THREE.Group();const wd=M({color:0x8a5430,roughness:.6});
  if(k==='sh'){mk(new THREE.CylinderGeometry(.022,.026,.82,8),wd,0,0,0,g);mk(new THREE.BoxGeometry(.14,.035,.035),F.gold,0,.42,0,g);const bl=mk(new THREE.CylinderGeometry(.12,.1,.24,12,1,false,-PI/2,PI),F.gold,0,-.5,0,g);bl.scale.z=.35;mk(new THREE.ConeGeometry(.12,.12,12,1,false,-PI/2,PI),F.gold,0,-.68,0,g,{rx:PI}).scale.z=.35;mk(new THREE.SphereGeometry(.025,8,6),F.cry,0,-.4,.03,g);}
  else{mk(new THREE.CylinderGeometry(.022,.026,.8,8),wd,0,0,0,g);const hd=new THREE.Group();hd.position.y=-.4;g.add(hd);for(const s of[-1,1]){const c=mk(new THREE.ConeGeometry(.04,.3,8),F.goldD,s*.16,-.02,0,hd,{rz:s*-1.75});c.scale.x=.8;}mk(new THREE.BoxGeometry(.12,.09,.08),F.gold,0,0,0,hd);mk(new THREE.SphereGeometry(.03,8,6),F.cry,0,0,.045,hd);}
  g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.renderOrder=1001;}});return g;}
function handBone(){let h=null;if(AV.obj)AV.obj.traverse(n=>{if(!h&&n.isBone&&/RightHand$/.test(n.name))h=n;});return h;}
function attachTool(){detachTool();if(!TR.on||!AV.obj)return;const h=handBone();if(!h)return;const t=sv();AV.obj.updateMatrixWorld(true);const s=new V3();h.getWorldScale(s);
  const piv=new THREE.Group();piv.scale.setScalar(1/(s.x||1));piv.position.set(0,.09/(s.y||1),.02/(s.z||1));const inner=new THREE.Group();piv.add(inner);inner.rotation.set(PI/2,0,0);inner.add(toolMesh(t.tool));h.add(piv);TR.tool={piv,inner,h};}
function detachTool(){if(TR.tool){TR.tool.h.remove(TR.tool.piv);TR.tool.piv.traverse(m=>{if(m.geometry)m.geometry.dispose();});TR.tool=null;}}

/* ---------- 宝探しを開く・閉じる ---------- */
function open(){if(TR.on)return;if(typeof R==='undefined'||!R.ready||!AV.obj){toast('準備中です。少し待ってからもう一度ためしてね');return;}
  try{closeMenu();}catch(e){}css();sv();slots();const L=hud();
  const c=document.createElement('canvas');L.insertBefore(c,L.firstChild);let rd;
  try{rd=new THREE.WebGLRenderer({canvas:c,antialias:true,powerPreference:'high-performance'});}catch(e){c.remove();toast('3D表示を開けませんでした');return;}
  const G=gfx();rd.setPixelRatio(gfxPR());rd.outputEncoding=THREE.sRGBEncoding;rd.toneMapping=THREE.ACESFilmicToneMapping;rd.toneMappingExposure=1.02;rd.shadowMap.enabled=G.sh>0;rd.shadowMap.type=THREE.PCFShadowMap;
  Object.assign(TR,{on:true,rd,cv:c,sc:new THREE.Scene(),cam:new THREE.PerspectiveCamera(50,1,.1,220),clock:new THREE.Clock(),x:SPAWN[0],z:SPAWN[1],ang:PI,yaw:0,tyaw:0,phi:1.08,dist:7.2,tdist:7.2,tg:new V3(SPAWN[0],1.3,SPAWN[1]),busy:0,swing:0,joy:null,near:null,nearK:'',chk:0,t0:now()});
  TR.prev={x:AV.x,z:AV.z,ang:AV.ang};
  try{buildArea();}catch(e){console.warn(e);toast('エリアの作成に失敗：'+e.message);}
  R.sc.remove(AV.obj);TR.sc.add(AV.obj);AV.obj.position.set(TR.x,0,TR.z);AV.obj.rotation.y=TR.ang;AV.joy=null;
  const t=sv(),n=now();for(const sl of t.s){hid(sl);if((sl.at||0)<=n)spawnVis(sl,false);}
  bindCam();R.paused=true;document.body.classList.add('trOn');L.classList.add('on');resize();matsHUD();toolHUD();sfx('open');
  addEventListener('resize',resize);addEventListener('gameresize',resize);loop();
  if(!t.seen){t.seen=1;persist();setTimeout(tutorial,500);}else hint('×印と隕石を探そう',5);}
function close(){if(!TR.on)return;TR.on=false;cancelAnimationFrame(TR.raf);detachTool();
  try{const o=AV.obj&&AV.obj.children[0];if(o)o.rotation.x=0;}catch(e){}
  if(AV.obj){TR.sc.remove(AV.obj);R.sc.add(AV.obj);AV.x=TR.prev.x;AV.z=TR.prev.z;AV.ang=TR.prev.ang;AV.obj.position.set(AV.x,0,AV.z);AV.obj.rotation.y=AV.ang;}
  const t=sv();t.s.forEach(s=>{delete s.g;delete s.fx;delete s.body;delete s.hp;delete s.age;delete s.fall;});persist();
  removeEventListener('resize',resize);removeEventListener('gameresize',resize);
  try{TR.rd.dispose();TR.rd.forceContextLoss();}catch(e){}TR.cv.remove();TR.sc=null;TR.rd=null;TR.parts=[];
  const L=$q('#trv');if(L)L.classList.remove('on');document.body.classList.remove('trOn');try{closeModal();}catch(e){}
  R.paused=false;try{R.clock.getDelta();R.rd.shadowMap.needsUpdate=true;}catch(e){}sfx('open');}
function resize(){if(!TR.on)return;const w=GW(),h=GH();TR.rd.setSize(w,h,false);TR.cam.aspect=w/h;TR.cam.fov=w/h<1.5?60:50;TR.cam.updateProjectionMatrix();}
function bindCam(){if(TR.cv._b)return;TR.cv._b=1;const c=TR.cv,ptr=new Map();
  c.addEventListener('pointerdown',e=>{try{c.setPointerCapture(e.pointerId);}catch(_){}const p=gp(e);ptr.set(e.pointerId,{x:p.x,y:p.y});});
  c.addEventListener('pointermove',e=>{if(!ptr.has(e.pointerId))return;const pr=ptr.get(e.pointerId),p=gp(e);
    if(ptr.size===2){const a=[...ptr.values()],d0=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);pr.x=p.x;pr.y=p.y;const b=[...ptr.values()],d1=Math.hypot(b[0].x-b[1].x,b[0].y-b[1].y);TR.tdist=Math.max(4.5,Math.min(11,TR.tdist-(d1-d0)*.02));return;}
    TR.tyaw-=(p.x-pr.x)*.006;TR.phi=Math.max(.75,Math.min(1.32,TR.phi-(p.y-pr.y)*.003));pr.x=p.x;pr.y=p.y;});
  const up=e=>ptr.delete(e.pointerId);c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('lostpointercapture',up);
  c.addEventListener('wheel',e=>{TR.tdist=Math.max(4.5,Math.min(11,TR.tdist+e.deltaY*.01));},{passive:true});}
function tutorial(){if(!TR.on)return;modal(pnl('宝探し','',`<div class="ms" style="text-align:left;line-height:1.9;font-size:calc(2.4*var(--vh))">
  <div class="frMat"><span class="trChip"><img src="${toolIcon('sh')}" alt="">スコップ</span><span class="trChip"><img src="${toolIcon('px')}" alt="">ツルハシ</span></div>
  ・<b class="gt">×印</b>の地面は <b>スコップ</b> で掘る<br>・空から落ちた<b class="gt">隕石</b>は <b>ツルハシ</b> でくだく<br>・とったあとは、しばらくするとまた別の場所に出てくる<br>・集めた素材は <b class="gt">家具交換所</b> で家具と交換できる<br>・家具はスマホの「もようがえ」から部屋に置ける</div>`,
  `<button class="gbtn" onclick="closeModal()">はじめる</button>`));}

/* ---------- 装備 ---------- */
function equip(){sfx('tap');const t=sv();modal(pnl('装備','使う道具をえらぼう',`<div class="tlS">${['sh','px'].map(k=>`<button class="${t.tool===k?'on':''}" onclick="TRS.setTool('${k}')"><img src="${toolIcon(k)}" alt=""><span>${TOOLS[k].n}</span><small>${TOOLS[k].d}</small>${t.tool===k?'<em>装備中</em>':''}</button>`).join('')}</div>`,`<button class="obtn" onclick="closeModal()">とじる</button>`));}
function setTool(k,quiet){const t=sv();if(t.tool!==k){t.tool=k;persist();toolHUD();}if(!quiet){sfx('swap');closeModal();msg(TOOLS[k].n+'を装備した',toolIcon(k));}}

/* ---------- 採取 ---------- */
const NEED={x:'sh',m:'px'},VERB={x:'掘る',m:'くだく'},REACH={x:1.75,m:2.25};
function act(){if(!TR.on||modalOn())return;if(performance.now()<(TR.bu||0))return;const p=TR.near;
  if(!p){if(TR.nearK==='shop')return shop();if(TR.nearK==='home')return close();hint('近くに採取ポイントがありません',2);sfx('miss');return;}
  const t=sv(),need=NEED[p.ty];if(t.tool!==need){setTool(need,true);msg(TOOLS[need].n+'に持ちかえた',toolIcon(need));sfx('swap');}
  TR.bu=performance.now()+600;TR.swing=.62;TR.ang=Math.atan2(p.g.position.x-TR.x,p.g.position.z-TR.z);
  setTimeout(()=>hitPoint(p),260);}
function hitPoint(p){if(!TR.on||!p.g)return;const x=p.g.position.x,z=p.g.position.z;p.hp--;
  if(p.ty==='x'){burst(x,.2,z,'#c89a6a',10,1.6,2.4);burst(x,.2,z,'#ffd27a',4,1,2);sfx('hit');p.body.scale.y=Math.max(.05,p.body.scale.y-.08);}
  else{burst(x,.8,z,'#ffb060',12,2.6,2.6);burst(x,.8,z,'#c89aff',6,2,2);sfx('slam');p.shake=.3;}
  try{if(navigator.vibrate)navigator.vibrate(18);}catch(e){}
  if(p.hp<=0)collect(p);}
function collect(p){const t=sv(),d=drops(p.ty),x=p.g.position.x,z=p.g.position.z;burst(x,.6,z,'#ffe9b0',16,2.4,3.2);
  for(const k in d){t.m[k]=Math.min(9999,(t.m[k]||0)+d[k]);}
  const cfg=SLOT[p.ty],old=p.c;dropVis(p);p.c=freeC(p.ty,t.s,old);p.at=now()+rnd(cfg.d[0],cfg.d[1])*1000;persist();
  sfx(d.rain?'win':'buff');let i=0;for(const k in d){setTimeout(()=>msg(`${MATS[k].n} ×${d[k]}`,icon(k)),i*260);i++;}matsHUD(d);}

/* ---------- 家具交換所 ---------- */
function shop(){if(!TR.on)return;sfx('open');thumbs(TR.rd);renderShop();}
function renderShop(){const t=sv();const own=k=>save.furn.filter(f=>f.k===k).length;
  const L=FK.map(k=>{const F=FURN[k],ok=Object.keys(F.cost).every(m=>t.m[m]>=F.cost[m]),n=own(k);
    return `<div class="frI">${thumbHTML(k)}<div class="tx"><b>${F.n}</b>${n?`<small class="frOwn">持っている：${n}</small>`:''}<small>${F.d}</small><div class="frC">${Object.keys(F.cost).map(m=>chip(m,t.m[m],F.cost[m])).join('')}</div></div><div class="frB"><button class="gbtn" ${ok?'':'disabled'} onclick="TRS.buy('${k}')">交換</button></div></div>`;}).join('');
  modal(pnl('家具交換所','集めた素材と、すてきな家具を交換できます',`<div class="frMat">${MK.map(k=>`<span class="trChip"><img src="${icon(k)}" alt="">${t.m[k]}</span>`).join('')}</div><div class="frL">${L}</div>`,`<button class="obtn" onclick="closeModal()">とじる</button>`));}
function buy(k){const t=sv(),F=FURN[k];if(!F)return;if(!Object.keys(F.cost).every(m=>t.m[m]>=F.cost[m])){sfx('miss');msg('素材が足りません');return;}
  for(const m in F.cost)t.m[m]-=F.cost[m];save.furn.push({k,on:0});persist();sfx('win');matsHUD();
  const sc=$q('#modal .frL')?$q('#modal .frL').scrollTop:0;renderShop();const l=$q('#modal .frL');if(l)l.scrollTop=sc;msg(`${F.n}を手に入れた！`,THUMB[k]);setTimeout(()=>msg('スマホの「もようがえ」で部屋に置けます'),700);}

/* ---------- 毎フレーム ---------- */
function collide(){const r=.3;let d=Math.hypot(TR.x,TR.z);if(d>AR){TR.x*=AR/d;TR.z*=AR/d;}
  const obs=OBST.slice();for(const s of sv().s)if(s.g&&s.ty==='m')obs.push([s.g.position.x,s.g.position.z,.95]);
  for(const[cx,cz,cr] of obs){const dx=TR.x-cx,dz2=TR.z-cz,dd=Math.hypot(dx,dz2),R2=cr+r;if(dd<R2&&dd>1e-4){TR.x=cx+dx/dd*R2;TR.z=cz+dz2/dd*R2;}}}
function groundY(x,z){return Math.hypot(x-ALT[0],z-ALT[1])<ALT_R+.6?.12:0;}
function step(dt){const K=AV.keys||{};let jx=0,jy=0;if(TR.joy){jx=TR.joy.x;jy=TR.joy.y;}if(K.a||K.arrowleft)jx-=1;if(K.d||K.arrowright)jx+=1;if(K.w||K.arrowup)jy-=1;if(K.s||K.arrowdown)jy+=1;
  if(performance.now()<(TR.bu||0)||modalOn()){jx=jy=0;}
  const m=Math.min(1,Math.hypot(jx,jy)),mv=m>.15;
  if(mv){const fx=-Math.sin(TR.yaw),fz=-Math.cos(TR.yaw),rx=Math.cos(TR.yaw),rzz=-Math.sin(TR.yaw);let dx=rx*jx-fx*jy,dz=rzz*jx-fz*jy;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const sp=AV_SP*1.15;TR.x+=dx*sp*m*dt;TR.z+=dz*sp*m*dt;let da=Math.atan2(dx,dz)-TR.ang;da=Math.atan2(Math.sin(da),Math.cos(da));TR.ang+=da*Math.min(1,dt*10);if(AV.walkA)AV.walkA.timeScale=.6+.6*m;}
  else if(TR.swing>0){let da=TR.ang-AV.obj.rotation.y;}
  collide();const y=groundY(TR.x,TR.z);
  AV.wW+=((mv?1:0)-AV.wW)*Math.min(1,dt*(mv?8:16));if(AV.wW<.01)AV.wW=0;if(AV.walkA)AV.walkA.setEffectiveWeight(AV.wW);
  if(AV.mix)AV.mix.update(dt);if(AV.sw){const c=Math.cos((AV.walkA.time/AV.dur-.22)*PI*2)*AV.wW*.3,tq=AV._tq||(AV._tq=new THREE.Quaternion());for(const w of AV.sw){tq.setFromAxisAngle(w.ax,c*w.sg);w.b.quaternion.copy(w.q0).premultiply(tq);}}
  AV.obj.position.set(TR.x,y,TR.z);let da=TR.ang-AV.obj.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));AV.obj.rotation.y+=da*Math.min(1,dt*14);
  // 道具をふる動き
  const o=AV.obj.children[0];if(TR.swing>0){TR.swing=Math.max(0,TR.swing-dt);const k=1-TR.swing/.62,s=Math.sin(Math.min(1,k*1.6)*PI);if(o)o.rotation.x=s*.32;if(TR.tool)TR.tool.inner.rotation.x=PI/2-s*1.3;}else{if(o)o.rotation.x*=.8;if(TR.tool)TR.tool.inner.rotation.x=PI/2;}}
function nearest(){const t=sv();let best=null,bd=1e9;for(const s of t.s){if(!s.g||s.fall)continue;const d=Math.hypot(s.g.position.x-TR.x,s.g.position.z-TR.z);if(d<REACH[s.ty]&&d<bd){bd=d;best=s;}}TR.near=best;
  const dS=Math.hypot(TR.x-(SHOP[0]+1.4),TR.z-SHOP[1]),dH=Math.hypot(TR.x-PORTAL[0],TR.z-(PORTAL[1]-1.0));TR.nearK=!best&&dS<3?'shop':!best&&dH<2.0?'home':'';
  const A=$q('#trAct'),N=$q('#trNear');const key=(best?best.ty+t.tool:'')+'|'+TR.nearK;if(A&&A._k!==key){A._k=key;
    if(best){const need=NEED[best.ty];A.classList.remove('off');A.classList.add('go');A.querySelector('img').src=toolIcon(need);A.querySelector('span').textContent=VERB[best.ty];if(t.tool!==need)hint(best.ty==='m'?'ボタンでツルハシに持ちかえて、隕石をくだこう':'ボタンでスコップに持ちかえて、×印を掘ろう',3);}
    else{A.classList.add('off');A.classList.remove('go');A.querySelector('img').src=toolIcon(t.tool);A.querySelector('span').textContent='さがす';}
    if(N){N.classList.toggle('on',!!TR.nearK);N.textContent=TR.nearK==='shop'?'家具交換所に入る':TR.nearK==='home'?'おうちへ帰る':'';}}}
function respawn(dt){TR.chk-=dt;if(TR.chk>0)return;TR.chk=.5;const n=now();for(const s of sv().s){if(!s.g&&(s.at||0)<=n){spawnVis(s,s.ty==='m');if(s.ty==='m'){hint('隕石が落ちてきた！',3);}}}}
function animPts(dt,t){for(const s of sv().s){if(!s.g)continue;s.age+=dt;
  if(s.ty==='x'){s.fx.material.opacity=.35+Math.sin(t*3+s.c)*.25;s.fx.scale.setScalar(.9+Math.sin(t*3+s.c)*.1);const k=Math.min(1,s.age*2);s.g.scale.setScalar(k);}
  else if(s.ty==='m'){if(s.fall){s.body.position.y-=dt*34;burst(s.g.position.x+(Math.random()-.5)*.3,s.body.position.y+.6,s.g.position.z,'#ffb060',1,.3,.4);if(s.body.position.y<=.55){s.body.position.y=.55;s.fall=0;s.fx.visible=true;burst(s.g.position.x,.5,s.g.position.z,'#ffd27a',20,4,3);burst(s.g.position.x,.3,s.g.position.z,'#c89aff',10,3,2);sfx('boom');TR.shake=.5;}}
    else{s.fx.material.opacity=.4+Math.sin(t*2+s.c)*.15;s.body.rotation.y+=dt*.15;if(s.shake>0){s.shake-=dt;s.body.position.x=(Math.random()-.5)*.08;}else s.body.position.x=0;}}
}}
function loop(){if(!TR.on)return;TR.raf=requestAnimationFrame(loop);const cov=modalOn(),fps=cov?20:gfx().fps,n=performance.now();if(fps<60&&n-(TR.lf||0)<1000/fps-3)return;TR.lf=n;
  const dt=Math.min(.05,TR.clock.getDelta()),t=TR.clock.elapsedTime;
  try{step(dt);respawn(dt);if(!cov)nearest();animPts(dt,t);}catch(e){if(!TR.err){TR.err=1;console.warn(e);}}
  if(TR.sw)TR.sw.rotation=-t*.8;
  for(const f of TR.anim)f(t);for(const f of TR.ticks)f(t);
  {const p=TR.fp.geometry.attributes.position;TR.ff.forEach((q,i)=>{p.setXYZ(i,q[0]+Math.sin(t*.4+q[3])*.8,q[1]+Math.sin(t*.9+q[3]*2)*.3,q[2]+Math.cos(t*.35+q[3])*.8);});p.needsUpdate=true;TR.fp.material.opacity=.6+Math.sin(t*2)*.2;}
  for(const p of TR.parts){if(!p.live)continue;p.t+=dt;if(p.t>=p.life){p.live=0;p.s.visible=false;continue;}p.v[1]-=6*dt;p.s.position.x+=p.v[0]*dt;p.s.position.y=Math.max(.03,p.s.position.y+p.v[1]*dt);p.s.position.z+=p.v[2]*dt;const k=1-p.t/p.life;p.s.material.opacity=k;p.s.scale.setScalar(p.sz*(.6+k*.6));}
  // カメラ
  TR.yaw+=(TR.tyaw-TR.yaw)*.1;TR.dist+=(TR.tdist-TR.dist)*.08;const ay=AV.obj.position.y;TR.tg.x+=(TR.x-TR.tg.x)*Math.min(1,dt*4);TR.tg.z+=(TR.z-TR.tg.z)*Math.min(1,dt*4);TR.tg.y+=((1.35+ay)-TR.tg.y)*Math.min(1,dt*4);
  const ph=TR.phi,dx=Math.sin(TR.yaw)*Math.sin(ph),dy=Math.cos(ph),dz=Math.cos(TR.yaw)*Math.sin(ph);let k=TR.dist;{const a=dx*dx+dz*dz,b=2*(TR.tg.x*dx+TR.tg.z*dz),c=TR.tg.x*TR.tg.x+TR.tg.z*TR.tg.z-17.2*17.2;if(a>1e-6){const kk=(-b+Math.sqrt(Math.max(0,b*b-4*a*c)))/(2*a);k=Math.max(1.2,Math.min(k,kk));}}
  let sx=0,sy=0;if(TR.shake>0){TR.shake-=dt;sx=(Math.random()-.5)*TR.shake*.4;sy=(Math.random()-.5)*TR.shake*.4;}
  TR.cam.position.set(TR.tg.x+dx*k+sx,TR.tg.y+dy*k+sy,TR.tg.z+dz*k);TR.cam.lookAt(TR.tg);
  {const cz=TR.cam.position.z,cx=TR.cam.position.x,beh=cz>PORTAL[1]-.6&&Math.abs(cx-PORTAL[0])<3.2;TR.portal.visible=!beh;}
  if(TR.moon.castShadow){TR.moon.position.set(TR.x-8,16,TR.z+6);TR.moon.target.position.set(TR.x,0,TR.z);}
  TR.rd.render(TR.sc,TR.cam);}
addEventListener('keydown',e=>{if(!TR.on||modalOn())return;const k=e.key.toLowerCase();if(k===' '||k==='e'||k==='enter'){e.preventDefault();if(!e.repeat)act();}});

/* ================= 部屋：置いた家具の表示・もようがえ ================= */
const RM={g:null,cir:[],objs:[],car:null};
function roomOK(){return typeof R!=='undefined'&&R.ready&&R.sc;}
function roomSync(){if(!roomOK())return;sv();if(!RM.g){RM.g=new THREE.Group();R.sc.add(RM.g);roomTick();}
  for(const o of RM.objs){RM.g.remove(o);o.traverse(m=>{if(m.geometry)m.geometry.dispose();});}RM.objs=[];
  for(const c of RM.cir){const i=FURN_CIR.indexOf(c);if(i>=0)FURN_CIR.splice(i,1);}RM.cir=[];
  for(const f of save.furn){if(!f.on||f===(RM.car&&RM.car.e))continue;const o=buildF(f.k);o.position.set(+f.x||0,0,+f.z||0);o.rotation.y=+f.r||0;o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});RM.g.add(o);RM.objs.push(o);
    const c=[+f.x||0,+f.z||0,FURN[f.k].r];FURN_CIR.push(c);RM.cir.push(c);}
  try{R.rd.shadowMap.needsUpdate=true;}catch(e){}}
function roomTick(){requestAnimationFrame(roomTick);if(!roomOK()||R.paused)return;const t=performance.now()/1000;for(const o of RM.objs)if(o.userData.tick)o.userData.tick(t);if(RM.car){carryStep(t);}}
function validAt(x,z,r,self){if(Math.abs(x)>9.55-r||Math.abs(z)>9.55-r)return false;if(Math.hypot(x,z)<1.75+r+.1)return false;if(x>-8.3&&x<-4.1&&z>7.4)return false;
  for(const[x0,x1,z0,z1] of FURN_COLS)if(x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r)return false;
  for(const c of FURN_CIR){if(c===self)continue;if(Math.hypot(x-c[0],z-c[1])<c[2]+r-.05)return false;}return true;}
function deco(){if(!roomOK()){toast('部屋の準備中です');return;}try{closeMenu();}catch(e){}css();sv();if(RM.car)return;sfx('open');thumbs(R.rd);renderDeco();}
function renderDeco(){const kinds=FK.filter(k=>save.furn.some(f=>f.k===k)),placed=save.furn.filter(f=>f.on).length;
  const body=kinds.length?`<div class="psub" style="margin-bottom:calc(1*var(--vh))">部屋に置いている家具：${placed}/${FMAX}</div><div class="frL">${kinds.map(k=>{const all=save.furn.filter(f=>f.k===k),on=all.filter(f=>f.on).length;
      return `<div class="frI">${thumbHTML(k)}<div class="tx"><b>${FURN[k].n}</b><small>${FURN[k].d}</small><small class="frOwn">部屋に ${on} ／ 持っている ${all.length}</small></div><div class="frB">${on<all.length?`<button class="gbtn" ${placed>=FMAX?'disabled':''} onclick="TRS.place('${k}')">置く</button>`:''}${on?`<button class="obtn" onclick="TRS.move('${k}')">動かす</button><button class="obtn" onclick="TRS.store('${k}')">しまう</button>`:''}</div></div>`;}).join('')}</div>`
    :`<div class="ms" style="line-height:1.9">まだ家具を持っていません。<br>ドアの「<b class="gt">宝探し</b>」で素材を集めて、<br><b class="gt">家具交換所</b>で家具と交換しよう！</div>`;
  modal(pnl('もようがえ','',body,`<button class="obtn" onclick="closeModal()">とじる</button>${kinds.length?'':'<button class="gbtn" onclick="closeModal();openTreasure()">宝探しへ</button>'}`));}
function nearestPlaced(k){let b=null,bd=1e9;for(const f of save.furn){if(f.k!==k||!f.on)continue;const d=Math.hypot((f.x||0)-AV.x,(f.z||0)-AV.z);if(d<bd){bd=d;b=f;}}return b;}
function place(k){if(save.furn.filter(f=>f.on).length>=FMAX){msg(`部屋に置けるのは${FMAX}個までです`);return;}const e=save.furn.find(f=>f.k===k&&!f.on);if(!e)return;closeModal();startCarry(e,null);}
function move(k){const e=nearestPlaced(k);if(!e)return;closeModal();startCarry(e,{x:e.x,z:e.z,r:e.r});}
function store(k){const e=nearestPlaced(k);if(!e)return;e.on=0;delete e.x;delete e.z;delete e.r;persist();roomSync();sfx('swap');renderDeco();msg(`${FURN[k].n}をしまった`);}
function startCarry(e,orig){const o=buildF(e.k);o.traverse(m=>{if(m.isMesh)m.castShadow=true;});R.sc.add(o);const rg=new THREE.Mesh(new THREE.RingGeometry(FURN[e.k].r,FURN[e.k].r+.08,48),new THREE.MeshBasicMaterial({color:0x7aff9a,transparent:true,opacity:.8,depthWrite:false}));rg.rotation.x=-PI/2;rg.position.y=.03;o.add(rg);
  RM.car={e,o,rg,orig,rot:orig?orig.r||0:Math.round(((AV.ang+PI)%(PI*2))/(PI/4))*(PI/4),ok:false};roomSync();bar();sfx('tap');}
function carryStep(t){const c=RM.car,r=FURN[c.e.k].r,d=1.0+r;const x=AV.x+Math.sin(AV.ang)*d,z=AV.z+Math.cos(AV.ang)*d;c.x=x;c.z=z;c.o.position.set(x,.04+Math.sin(t*4)*.03,z);c.o.rotation.y=c.rot;c.ok=validAt(x,z,r,null);c.rg.material.color.set(c.ok?0x7aff9a:0xff6a6a);c.rg.material.opacity=.55+Math.sin(t*6)*.25;
  const s=$q('#decoBar span');if(s){const tx=c.ok?'歩いて場所を決めよう':'ここには置けません';if(s.textContent!==tx){s.textContent=tx;s.classList.toggle('ng',!c.ok);}}if(c.o.userData.tick)c.o.userData.tick(t);}
function bar(){let b=$q('#decoBar');if(!b){b=document.createElement('div');b.id='decoBar';const g=$q('#game')||document.body;g.appendChild(b);}
  b.innerHTML=`<span>歩いて場所を決めよう</span><button class="obtn" onclick="TRS.rot()">回す</button><button class="gbtn" onclick="TRS.drop()">ここに置く</button><button class="obtn" onclick="TRS.cancel()">${RM.car&&RM.car.orig?'もどす':'やめる'}</button>`;b.classList.add('on');}
function rot(){if(!RM.car)return;RM.car.rot+=PI/4;sfx('tap');}
function drop(){const c=RM.car;if(!c)return;if(!c.ok){sfx('miss');msg('ここには置けません（壁・召喚台・ほかの家具から離してね）');return;}c.e.on=1;c.e.x=+c.x.toFixed(2);c.e.z=+c.z.toFixed(2);c.e.r=+(c.rot%(PI*2)).toFixed(3);endCarry();persist();sfx('buff');msg(FURN[c.e.k].n+'を置いた！',THUMB[c.e.k]);}
function cancel(){const c=RM.car;if(!c)return;if(c.orig){Object.assign(c.e,c.orig);c.e.on=1;}endCarry();sfx('tap');}
function endCarry(){const c=RM.car;RM.car=null;if(c){R.sc.remove(c.o);c.o.traverse(m=>{if(m.geometry)m.geometry.dispose();});}const b=$q('#decoBar');if(b)b.classList.remove('on');roomSync();}
addEventListener('keydown',e=>{if(!RM.car||modalOn())return;const k=e.key.toLowerCase();if(k==='r'){rot();}else if(k==='enter'){drop();}else if(k==='escape'){cancel();}});

window.TRS={open,close,equip,setTool,buy,shop,deco,place,move,store,rot,drop,cancel,roomSync,_:{TR,RM,CAND,FURN,sv,slots,thumbs,THUMB,attachTool}};
})();
