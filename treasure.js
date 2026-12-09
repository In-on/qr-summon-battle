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
const RAR=[{k:'銅',c:'#e09a62'},{k:'銀',c:'#dfe6f2'},{k:'金',c:'#ffd76a'},{k:'虹',c:'#ff9cf0'}];
const MATS={
  copper:{n:'赤銅鉱',r:0,c:'#ffa070',d:'#7a2e14',t:'×印',s:'赤くかがやく銅の鉱石。あたたかい色の金具になる。'},
  amber:{n:'琥珀',r:0,c:'#ffb040',d:'#8a4000',t:'×印',s:'大むかしの樹液が、長い時間をかけて石になったもの。'},
  agate:{n:'縞瑪瑙',r:0,c:'#e8a070',d:'#7a2a10',t:'×印',s:'赤と白のしま模様が、年輪のように重なる石。'},
  emer:{n:'翠緑石',r:1,c:'#50e090',d:'#0a5a30',t:'×印',s:'森の色をとじこめた、深い緑の結晶。'},
  lapis:{n:'青金石',r:1,c:'#6a8aff',d:'#1a2a8a',t:'×印',s:'夜空のような青に、金のつぶが散らばる石。'},
  gold:{n:'砂金',r:2,c:'#ffd24a',d:'#9a5a08',t:'×印',s:'地面の奥でキラキラ光る、金のつぶ。'},
  goldore:{n:'金鉱石',r:2,c:'#ffcf50',d:'#7a5010',t:'×印',s:'金がたっぷりふくまれた、ずっしり重い鉱石。'},
  quartz:{n:'水晶',r:2,c:'#e8f0ff',d:'#7a8ab0',t:'×印',s:'どこまでもすきとおった、純粋な結晶。'},
  pearl:{n:'月のしずく',r:3,c:'#c8f2ff',d:'#2a6aa8',t:'×印（とてもまれ）',s:'月の涙がかたまったといわれる、すきとおった宝石。'},
  rain:{n:'虹鉱石',r:3,c:'#ffb0e0',d:'#4a7ad8',t:'×印（とてもまれ）',s:'七色にかがやく伝説の鉱石。見つけた人には幸運がおとずれる。'},
  iron:{n:'黒鉄鉱',r:0,c:'#a8b2d4',d:'#2e3448',t:'隕石',s:'隕石の中にふくまれる、黒くてかたい鉄。'},
  lava:{n:'溶岩石',r:0,c:'#ff7a30',d:'#3a1a10',t:'隕石',s:'落ちてきた熱で、ひび割れがまだ赤く光っている。'},
  obsid:{n:'黒曜石',r:0,c:'#9a8ac0',d:'#0a0812',t:'隕石',s:'鏡のようにつややかな、黒いガラスの石。'},
  sulfur:{n:'硫黄石',r:0,c:'#ffe840',d:'#6a5a00',t:'隕石',s:'岩の上に、黄色い結晶がにょきにょき育っている。'},
  stard:{n:'星屑岩',r:0,c:'#8aa0ff',d:'#141a40',t:'隕石',s:'小さな星のつぶが、いくつもとじこめられた岩。'},
  silv:{n:'月銀鉱',r:1,c:'#eef4ff',d:'#6a7aa0',t:'隕石',s:'月の光をあびて育った銀。さわるとひんやり冷たい。'},
  celes:{n:'天青石',r:1,c:'#5ad0ff',d:'#0a5a80',t:'隕石',s:'空の色をうつした青い石。金色のすじが走る。'},
  star:{n:'星のかけら',r:2,c:'#a8c0ff',d:'#203080',t:'隕石',s:'空から落ちてきた星の一部。中で小さな光がまたたく。'},
  crys:{n:'紫水晶',r:3,c:'#d9adff',d:'#5a2aa0',t:'隕石（とてもまれ）',s:'魔力をためこむ紫の結晶。ほのかに光っている。'},
  ruby:{n:'紅晶石',r:3,c:'#ff5a6a',d:'#7a0a1a',t:'隕石（とてもまれ）',s:'燃えるような赤い結晶。中に小さな炎が宿っている。'}};
const rb=k=>{const q=RAR[MATS[k].r];return `<i class="trR" style="--c:${q.c}">${q.k}</i>`;};
const MK=Object.keys(MATS);
const TOOLS={sh:{n:'スコップ',d:'×印の地面を掘って、鉱石や砂金をさがす'},px:{n:'ツルハシ',d:'空から落ちてきた隕石をくだく'}};
const DIA_TOOL=10;// ダイヤの道具の値段（ダイヤ）
const isDT=k=>{const t=save.tr;return!!(t&&t.dk&&t.dk[k||t.tool]);};const tName=k=>(isDT(k)?'ダイヤの':'')+TOOLS[k].n;
const ICON={};
function cv(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function icon(k){if(window.ORE_IMG&&ORE_IMG[k])return ORE_IMG[k];if(ICON[k])return ICON[k];const c=cv(96,96),g=c.getContext('2d'),m=MATS[k];g.translate(48,50);g.shadowColor=m.c;g.shadowBlur=12;
  const grad=(a,b)=>{const q=g.createLinearGradient(-30,-34,30,34);q.addColorStop(0,'#fff');q.addColorStop(.28,a);q.addColorStop(1,b);return q;};
  const poly=(P,f)=>{g.beginPath();P.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=f;g.fill();};
  if(k==='iron'||k==='copper'){poly([[-30,8],[-20,-18],[2,-28],[26,-14],[32,10],[14,28],[-16,26]],grad(m.c,m.d));g.shadowBlur=0;poly([[-20,-18],[2,-28],[6,-6],[-12,0]],'rgba(255,255,255,.35)');poly([[6,-6],[26,-14],[32,10],[12,6]],'rgba(0,0,0,.28)');g.fillStyle='rgba(210,230,255,.95)';[[-6,10],[14,14],[-18,4]].forEach(p=>{g.beginPath();g.arc(p[0],p[1],3,0,7);g.fill();});}
  else if(k==='crys'||k==='silv'){[[-15,8,.68,-.38],[15,9,.68,.38],[0,0,1,0]].forEach(([x,y,s,r])=>{g.save();g.translate(x,y);g.rotate(r);g.scale(s,s);poly([[0,-40],[14,-18],[12,30],[-12,30],[-14,-18]],grad(m.c,m.d));g.shadowBlur=0;poly([[0,-40],[14,-18],[2,-12]],'rgba(255,255,255,.5)');poly([[2,-12],[14,-18],[12,30],[2,30]],'rgba(0,0,0,.2)');g.restore();});}
  else if(k==='star'){const P=[];for(let i=0;i<10;i++){const a=i/10*PI*2-PI/2,r=i%2?15:37;P.push([Math.cos(a)*r,Math.sin(a)*r]);}poly(P,grad(m.c,m.d));g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.65)';g.beginPath();g.arc(-6,-8,5,0,7);g.fill();}
  else if(k==='gold'){[[-14,12,16],[12,14,14],[0,-4,18],[20,-8,9],[-22,-6,8]].forEach(([x,y,r])=>{g.beginPath();g.ellipse(x,y,r,r*.8,.3,0,7);g.fillStyle=grad(m.c,m.d);g.fill();g.save();g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.arc(x-r*.35,y-r*.3,r*.25,0,7);g.fill();g.restore();});}
  else if(k==='pearl'){g.beginPath();g.moveTo(0,-38);g.bezierCurveTo(22,-8,28,10,0,32);g.bezierCurveTo(-28,10,-22,-8,0,-38);g.fillStyle=grad(m.c,m.d);g.fill();g.shadowBlur=0;g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-8,4,5,10,.3,0,7);g.fill();}
  else{const q=g.createLinearGradient(-30,-30,30,30);['#ff7ab0','#ffd36a','#7affc0','#6ac8ff','#c08aff'].forEach((c2,i)=>q.addColorStop(i/4,c2));poly([[0,-36],[30,-12],[22,28],[-22,28],[-30,-12]],q);g.shadowBlur=0;poly([[0,-36],[30,-12],[0,-4],[-30,-12]],'rgba(255,255,255,.45)');poly([[0,-4],[22,28],[-22,28]],'rgba(0,0,0,.14)');}
  return ICON[k]=c.toDataURL();}
function toolIcon(k,dia){if(dia===undefined)dia=isDT(k);const id='t_'+k+(dia?'d':'');if(ICON[id])return ICON[id];const c=cv(128,128),g=c.getContext('2d');g.translate(64,64);g.rotate(-PI/4);g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=6;
  const wood=g.createLinearGradient(-6,0,6,0);wood.addColorStop(0,'#5a3418');wood.addColorStop(.5,'#b9783e');wood.addColorStop(1,'#4a2810');
  const met=g.createLinearGradient(-30,0,30,0);if(dia){met.addColorStop(0,'#2a8ab8');met.addColorStop(.42,'#e8fcff');met.addColorStop(.6,'#7ae4ff');met.addColorStop(1,'#1a5a9a');}else{met.addColorStop(0,'#8a6a2a');met.addColorStop(.45,'#fff0b8');met.addColorStop(.6,'#e2b660');met.addColorStop(1,'#7a5418');}
  if(k==='sh'){g.fillStyle=wood;g.fillRect(-5,-54,10,74);g.fillStyle=met;g.fillRect(-15,-58,30,7);g.beginPath();g.moveTo(-19,16);g.lineTo(19,16);g.lineTo(17,40);g.quadraticCurveTo(0,62,-17,40);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.35)';g.fillRect(-12,20,5,22);g.fillStyle='#b48cff';g.beginPath();g.arc(0,22,4,0,7);g.fill();}
  else{g.fillStyle=wood;g.fillRect(-5,-30,10,86);g.fillStyle=met;g.beginPath();g.moveTo(-54,-18);g.quadraticCurveTo(0,-48,54,-18);g.lineTo(46,-12);g.quadraticCurveTo(0,-30,-46,-12);g.closePath();g.fill();g.fillRect(-10,-40,20,22);g.fillStyle='#b48cff';g.beginPath();g.arc(0,-29,5,0,7);g.fill();}
  return ICON[id]=c.toDataURL();}
const chip=(k,n,need)=>`<span class="${need!==undefined&&n<need?'ng':''}"><img src="${icon(k)}" alt="">${need!==undefined?`${n}/${need}`:n}</span>`;

/* ---------- セーブ ---------- */
const MMAX=99;// 鉱石はそれぞれ99個まで持てる（あふれた分は図鑑の「集めた数」にだけ数える）
const SLOT={x:{n:8,d:[90,240]},m:{n:3,d:[180,180]}};// 隕石は3分ごとに、こわした分がまとめて降ってくる（collect）
function sv(){if(!save.tr||typeof save.tr!=='object')save.tr={};const t=save.tr;if(!t.m||typeof t.m!=='object')t.m={};
  MK.forEach(k=>{const v=Math.floor(+t.m[k]||0);t.m[k]=isFinite(v)?Math.max(0,Math.min(MMAX,v)):0;});
  if(!t.got||typeof t.got!=='object')t.got={};MK.forEach(k=>{const v=Math.floor(+t.got[k]||0);t.got[k]=Math.max(isFinite(v)?v:0,t.m[k]);});
  t.tool=t.tool==='px'?'px':'sh';t.dt=t.dt?1:0;if(!t.dk||typeof t.dk!=='object')t.dk={};for(const k of['sh','px'])t.dk[k]=t.dk[k]||t.dt?1:0;if(!Array.isArray(t.s))t.s=[];
  if(!Array.isArray(save.furn))save.furn=[];save.furn=save.furn.filter(f=>f&&FURN[f.k]);save.furn.forEach(f=>{if(f.o!==undefined&&!MATS[f.o])delete f.o;});return t;}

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
let RBT=null;function rainbowTex(){if(RBT)return RBT;const c=cv(256,512),g=c.getContext('2d');const C=['#ff5a7a','#ffb84a','#ffe65a','#6aff9a','#5ad0ff','#6a7aff','#c07aff'];
  for(let i=0;i<60;i++){g.fillStyle=C[i%C.length];g.beginPath();const x=Math.random()*256,y=Math.random()*512;g.moveTo(x,y);for(let k=0;k<4;k++)g.lineTo(x+(Math.random()-.5)*150,y+(Math.random()-.5)*150);g.closePath();g.fill();}
  g.strokeStyle='#2a1a10';g.lineWidth=6;for(let i=0;i<22;i++){g.beginPath();g.moveTo(Math.random()*256,Math.random()*512);g.lineTo(Math.random()*256,Math.random()*512);g.stroke();}
  g.lineWidth=14;g.strokeRect(0,0,256,512);RBT=new THREE.CanvasTexture(c);RBT.encoding=THREE.sRGBEncoding;return RBT;}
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
  FMc.silver=M({color:0xdfe6f2,metalness:.95,roughness:.22});
  FMc.water=M({color:0x9ad8ff,emissive:0x3a8aff,emissiveIntensity:.55,roughness:.05,metalness:.1,transparent:true,opacity:.72});
  FMc.ruby=M({color:0xff5a6a,emissive:0xd01830,emissiveIntensity:.8,roughness:.12,metalness:.1,flatShading:true,transparent:true,opacity:.94});
  FMc.flame=M({color:0xfff0c0,emissive:0xffa040,emissiveIntensity:2.2,roughness:.6});
  FMc.wax=M({color:0xf4ead8,roughness:.6});
  FMc.lava=M({color:0x3a2a2a,roughness:.85,flatShading:true,emissive:0xffffff,emissiveMap:crackTex('#ff7a2a'),emissiveIntensity:1.4});
  FMc.rainG=M({map:rainbowTex(),emissive:0xffffff,emissiveMap:rainbowTex(),emissiveIntensity:.75,roughness:.1,metalness:.05,side:THREE.DoubleSide,transparent:true,opacity:.9});
  FMc.gem=['#ff6a8a','#ffd25a','#6affb0','#5ab8ff','#b07aff','#ff9a4a'].map(c=>M({color:new THREE.Color(c),emissive:new THREE.Color(c),emissiveIntensity:.7,roughness:.1,metalness:.1,flatShading:true}));
  FMc.met=M({color:0x4a3a5a,roughness:.85,flatShading:true,emissive:0xffffff,emissiveMap:crackTex('#ff9a3a'),emissiveIntensity:1.3});
  return FMc;}
const FURN={
  crys:{n:'紫水晶のクラスター',d:'夜になると淡く光る、大きな水晶のかたまり',rare:1,cost:{crys:2,quartz:3,obsid:3,lapis:5,amber:8},r:.75,b(F){const g=new THREE.Group();
    const base=mk(rockGeo(.62,1,3),F.rock,0,.16,0,g);base.scale.set(1,.42,1);
    [[0,0,1.25,0,0],[.3,.1,.82,.45,.2],[-.3,.12,.74,-.5,.1],[.08,-.3,.66,.2,-.5],[-.12,.32,.56,-.2,.55],[.36,-.22,.5,.6,-.3],[-.36,-.2,.46,-.6,-.4]].forEach(([x,z,h,rz,rx],i)=>{
      const c=mk(new THREE.OctahedronGeometry(.2,0),i%3===2?F.cryB:F.cry,x+Math.sin(rz)*h*.35,.2+h*.42,z-Math.sin(rx)*h*.35,g);c.scale.set(.78,h*2.3,.78);c.rotation.set(rx,i*.7,-rz);});
    g.add(glowS('#c89aff',2.4,.5,0,.9,0));return g;}},
  lamp:{n:'魔法のランタン台',d:'紫の炎がゆらめく、鉄と金のランタン',cost:{copper:8,amber:5,iron:3,sulfur:3,goldore:1},r:.4,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.28,.34,.08,24),F.iron,0,.04,0,g);mk(new THREE.CylinderGeometry(.18,.24,.1,24),F.gold,0,.13,0,g);
    mk(new THREE.CylinderGeometry(.035,.05,2.1,12),F.iron,0,1.15,0,g);[.45,1.2,1.95].forEach(y=>mk(new THREE.TorusGeometry(.055,.016,6,16),F.gold,0,y,0,g,{rx:PI/2}));
    rod([0,2.12,0],[.22,2.3,0],.022,F.iron,g);rod([.22,2.3,0],[.44,2.22,0],.022,F.iron,g);mk(new THREE.SphereGeometry(.05,12,8),F.gold,0,2.2,0,g);
    const L=new THREE.Group();L.position.set(.44,1.86,0);g.add(L);rod([0,.36,0],[0,.22,0],.008,F.gold,L);
    mk(new THREE.ConeGeometry(.15,.13,6),F.gold,0,.17,0,L);mk(new THREE.CylinderGeometry(.11,.09,.26,6,1,true),F.glass,0,-.02,0,L);
    for(let i=0;i<6;i++){const a=i/6*PI*2;rod([Math.cos(a)*.11,.11,Math.sin(a)*.11],[Math.cos(a)*.09,-.15,Math.sin(a)*.09],.008,F.gold,L);}
    mk(new THREE.CylinderGeometry(.1,.12,.04,6),F.gold,0,-.17,0,L);const fl=mk(new THREE.OctahedronGeometry(.07,0),F.glowP,0,-.02,0,L);fl.scale.y=1.6;
    L.add(glowS('#c08aff',1.3,.7,0,-.02,0));g.userData.tick=t=>{fl.rotation.y=t*2;fl.scale.y=1.5+Math.sin(t*9)*.15;};return g;}},
  chest:{n:'王家の宝箱',d:'金の飾りがついた、ずっしり重い宝箱',cost:{copper:10,agate:6,iron:4,gold:3,goldore:2},r:.8,b(F){const g=new THREE.Group();const W=1.3,H=.56,D=.82;
    mk(rbox(W,H,D,.03),F.wood,0,H/2+.08,0,g);mk(new THREE.CylinderGeometry(D/2,D/2,W,24,1,false,0,PI),F.wood,0,H+.08,0,g,{rz:PI/2});
    for(const x of[-.47,0,.47]){mk(new THREE.BoxGeometry(.08,H+.02,D+.03),F.gold,x,H/2+.08,0,g);const t=mk(new THREE.TorusGeometry(D/2+.012,.028,6,24,PI),F.gold,x,H+.08,0,g);t.rotation.y=PI/2;}
    for(const sx of[-1,1])for(const sz of[-1,1]){mk(new THREE.BoxGeometry(.12,.12,.12),F.gold,sx*(W/2-.03),.12,sz*(D/2-.03),g);mk(new THREE.SphereGeometry(.07,12,8),F.goldD,sx*(W/2-.08),.04,sz*(D/2-.08),g);}
    mk(new THREE.BoxGeometry(.26,.3,.05),F.gold,0,H+.02,D/2+.02,g);const gem=mk(new THREE.OctahedronGeometry(.07,0),F.cry,0,H+.04,D/2+.07,g);gem.scale.set(1,1.3,.6);
    g.add(glowS('#d8b0ff',.6,.6,0,H+.04,D/2+.1));return g;}},
  meteor:{n:'隕石のオブジェ',d:'星の力がこもった隕石を、金の台にのせて',rare:1,cost:{stard:4,iron:5,obsid:3,star:3,rain:1},r:.55,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.42,.5,.12,6),F.iron,0,.06,0,g);mk(new THREE.CylinderGeometry(.36,.42,.06,6),F.gold,0,.15,0,g);
    for(let i=0;i<3;i++){const a=i/3*PI*2;rod([Math.cos(a)*.3,.16,Math.sin(a)*.3],[Math.cos(a)*.15,1.05,Math.sin(a)*.15],.026,F.gold,g);}
    mk(new THREE.TorusGeometry(.18,.025,8,32),F.gold,0,1.05,0,g,{rx:PI/2});const rk=mk(rockGeo(.36,1,7),F.met,0,1.45,0,g);
    g.add(glowS('#ff9a4a',1.7,.45,0,1.45,0));g.userData.tick=t=>{rk.rotation.y=t*.4;rk.rotation.x=Math.sin(t*.3)*.2;rk.position.y=1.45+Math.sin(t*1.5)*.05;};return g;}},
  globe:{n:'星見の天球儀',d:'金の輪がゆっくり回る、星空の球',cost:{lapis:5,silv:3,celes:2,gold:3,star:2},r:.55,b(F){const g=new THREE.Group();
    const pts=[[.42,0],[.44,.06],[.3,.12],[.22,.3],[.12,.42],[.1,.78],[.16,.84],[.1,.92]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(pts,32),F.marble,0,0,0,g);
    mk(new THREE.TorusGeometry(.43,.02,8,48),F.gold,0,.06,0,g,{rx:PI/2});mk(new THREE.CylinderGeometry(.028,.028,.5,10),F.gold,0,1.12,0,g);
    const sp=new THREE.Group();sp.position.y=1.42;g.add(sp);const orb=mk(new THREE.SphereGeometry(.24,32,20),F.orb,0,0,0,sp);
    const rings=[];[[.5,0,0],[.5,PI/2,0],[.44,PI/2,PI/2.6],[.56,.42,.3]].forEach(([r,rx,ry],i)=>{const q=new THREE.Group();q.rotation.set(rx,ry,0);sp.add(q);mk(new THREE.TorusGeometry(r,.017,8,64),i===3?F.goldD:F.gold,0,0,0,q);mk(new THREE.SphereGeometry(.035,10,8),F.glow,r,0,0,q);rings.push(q);});
    mk(new THREE.TorusGeometry(.6,.03,8,64),F.gold,0,0,0,sp,{rx:PI/2});sp.add(glowS('#8ac0ff',1.3,.45));
    g.userData.tick=t=>{rings.forEach((q,i)=>{q.rotation.z=t*.25*(i+1)*(i%2?-1:1);});orb.rotation.y=t*.2;};return g;}},
  lect:{n:'魔導書の書見台',d:'開いたページから、光る文字がうかび上がる',cost:{copper:8,agate:5,emer:4,silv:2,star:1},r:.55,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.34,.4,.1,8),F.wood,0,.05,0,g);mk(new THREE.CylinderGeometry(.26,.3,.06,8),F.gold,0,.13,0,g);
    const pts=[[.1,0],[.07,.2],[.11,.4],[.06,.62],[.09,.8],[.13,.86]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(pts,16),F.wood,0,.15,0,g);
    const top=new THREE.Group();top.position.set(0,1.08,0);top.rotation.x=-.42;g.add(top);mk(rbox(.86,.06,.6,.02),F.wood,0,0,0,top);mk(new THREE.BoxGeometry(.86,.07,.04),F.gold,0,.03,.3,top);
    mk(new THREE.BoxGeometry(.74,.03,.5),F.velR,0,.05,0,top);
    for(const s of[-1,1]){const pg=new THREE.PlaneGeometry(.34,.46,8,1),p=pg.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin((x+.17)/.34*PI)*.04);}pg.computeVertexNormals();const pm=mk(pg,F.page,s*.18,.075,0,top,{rx:-PI/2});pm.castShadow=false;}
    const rn=glowS('#d8b8ff',.9,.75,0,.35,0);top.add(rn);g.userData.tick=t=>{rn.material.opacity=.5+Math.sin(t*2)*.25;rn.position.y=.32+Math.sin(t*1.2)*.04;};return g;}},
  flower:{n:'月花の鉢植え',d:'月の光をあびて、青白く光る花',cost:{amber:6,emer:6,lapis:4,celes:3,quartz:2},r:.45,b(F){const g=new THREE.Group();
    const pts=[[.2,0],[.24,.04],[.3,.2],[.36,.42],[.34,.5],[.38,.54],[.36,.58]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(pts,32),F.pot,0,0,0,g);
    mk(new THREE.TorusGeometry(.37,.025,8,40),F.gold,0,.56,0,g,{rx:PI/2});mk(new THREE.TorusGeometry(.31,.015,6,40),F.gold,0,.3,0,g,{rx:PI/2});mk(new THREE.CircleGeometry(.34,24),M({color:0x2a1a14,roughness:1}),0,.53,0,g,{rx:-PI/2});
    const lf=new THREE.Shape();lf.moveTo(0,0);lf.bezierCurveTo(.09,.08,.1,.24,0,.36);lf.bezierCurveTo(-.1,.24,-.09,.08,0,0);const lg=new THREE.ShapeGeometry(lf,6);
    for(let i=0;i<7;i++){const a=i/7*PI*2+.3,h=.55+(i%3)*.22,x=Math.cos(a)*.12,z=Math.sin(a)*.12,tx=Math.cos(a)*(.18+(i%2)*.1),tz=Math.sin(a)*(.18+(i%2)*.1);
      rod([x,.53,z],[tx,.53+h,tz],.012,F.leaf,g);const l=new THREE.Mesh(lg,F.leaf);l.position.set(x*1.5,.6+h*.3,z*1.5);l.rotation.set(.6,-a+PI/2,0);g.add(l);
      const fw=new THREE.Group();fw.position.set(tx,.55+h,tz);fw.rotation.set(-.4*Math.cos(a),0,.4*Math.sin(a));g.add(fw);
      for(let k=0;k<5;k++){const p=mk(new THREE.SphereGeometry(.07,10,6),F.petal,Math.cos(k/5*PI*2)*.06,.02,Math.sin(k/5*PI*2)*.06,fw);p.scale.set(1,.3,.6);p.rotation.y=-k/5*PI*2;p.castShadow=false;}
      mk(new THREE.SphereGeometry(.03,8,6),F.glow,0,.04,0,fw);if(i%2===0)fw.add(glowS('#9ad8ff',.55,.55,0,.05,0));}
    return g;}},
  hour:{n:'金の砂時計',d:'こぼれ落ちる砂金が、時をきざむ',cost:{amber:8,silv:2,gold:4,goldore:2,star:1},r:.45,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.4,.44,.09,6),F.gold,0,.045,0,g);mk(new THREE.CylinderGeometry(.4,.36,.09,6),F.gold,0,1.42,0,g);mk(new THREE.CylinderGeometry(.33,.33,.05,6),F.wood,0,.11,0,g);mk(new THREE.CylinderGeometry(.33,.33,.05,6),F.wood,0,1.35,0,g);
    for(let i=0;i<3;i++){const a=i/3*PI*2+PI/6;const x=Math.cos(a)*.32,z=Math.sin(a)*.32;mk(new THREE.CylinderGeometry(.028,.028,1.24,10),F.goldD,x,.74,z,g);for(const y of[.35,.74,1.13])mk(new THREE.SphereGeometry(.045,10,8),F.gold,x,y,z,g);}
    const pts=[];for(let i=0;i<=24;i++){const t=i/24,y=.14+t*1.18,u=Math.abs(t-.5)*2;pts.push(new THREE.Vector2(.035+.21*Math.pow(u,.7),y));}const gl=mk(new THREE.LatheGeometry(pts,28),F.glass,0,0,0,g);gl.castShadow=false;
    mk(new THREE.ConeGeometry(.19,.24,24),F.sand,0,.27,0,g);const top=mk(new THREE.ConeGeometry(.12,.16,24),F.sand,0,.86,0,g,{rx:PI});const st=mk(new THREE.CylinderGeometry(.008,.008,.5,6),F.sand,0,.48,0,g);
    mk(new THREE.SphereGeometry(.06,12,8),F.gold,0,1.5,0,g);const gm=mk(new THREE.OctahedronGeometry(.08,0),F.cry,0,1.62,0,g);gm.scale.y=1.5;g.add(glowS('#ffd27a',.9,.4,0,.5,0));
    g.userData.tick=t=>{st.material.emissiveIntensity=.5+Math.sin(t*6)*.1;gm.rotation.y=t;};return g;}},
  throne:{n:'ベルベットの玉座',d:'紫のベルベットと金で仕立てた、召喚士の椅子',rare:1,cost:{emer:6,silv:4,gold:5,goldore:3,pearl:1,rain:1},r:.85,seat:[[0,.1,.64]],b(F){const g=new THREE.Group();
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
  bench:{n:'星降るベンチ',d:'金の星をちりばめた、ふたりがけのベンチ',cost:{copper:8,amber:6,iron:3,stard:2},r:.75,seat:[[-.34,0,.48],[.34,0,.48]],b(F){const g=new THREE.Group();
    mk(rbox(1.4,.1,.5,.03),F.wood,0,.45,0,g);mk(rbox(1.4,.42,.07,.03),F.wood,0,.78,-.24,g,{rx:-.12});mk(new THREE.BoxGeometry(1.44,.04,.09),F.gold,0,1.0,-.27,g);
    for(const s of[-1,1]){for(const z of[-.18,.18])mk(new THREE.CylinderGeometry(.035,.03,.42,10),F.iron,s*.62,.21,z,g);rod([s*.66,.5,.2],[s*.66,.66,.2],.025,F.iron,g);rod([s*.66,.66,.2],[s*.66,.66,-.2],.025,F.iron,g);}
    for(let i=0;i<5;i++){const st=mk(new THREE.OctahedronGeometry(.035,0),F.gold,-.5+i*.25,.78,-.2,g);st.scale.set(1,1,.4);}return g;}},
  arm:{n:'ベルベットのひじかけ椅子',d:'深い赤のベルベットが、ふんわり体をつつむ',cost:{copper:6,agate:8,emer:3,iron:2},r:.6,seat:[[0,.06,.5]],b(F){const g=new THREE.Group();
    mk(rbox(.9,.3,.8,.06),F.wood,0,.3,0,g);mk(rbox(.76,.16,.7,.07),F.velR,0,.5,.05,g);mk(rbox(.86,.82,.18,.08),F.velR,0,.82,-.33,g,{rx:-.1});
    for(const s of[-1,1]){mk(rbox(.14,.34,.76,.06),F.velR,s*.42,.62,0,g);mk(new THREE.CylinderGeometry(.07,.07,.1,12),F.gold,s*.42,.8,.32,g,{rx:PI/2});}
    for(const[x,z] of[[-.38,-.32],[.38,-.32],[-.38,.32],[.38,.32]])mk(new THREE.CylinderGeometry(.04,.03,.16,10),F.goldD,x,.08,z,g);
    mk(new THREE.SphereGeometry(.05,10,8),F.gold,0,1.24,-.38,g);return g;}},
  candle:{n:'銀の燭台',d:'7本のろうそくがゆれる、背の高い銀の燭台',cost:{copper:6,amber:4,iron:3,sulfur:2,silv:3},r:.4,b(F){const g=new THREE.Group();
    const pts=[[.3,0],[.32,.05],[.16,.12],[.06,.3],[.05,1.2],[.09,1.26],[.05,1.32]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(pts,24),F.silver,0,0,0,g);
    const fl=[];[[0,0,1.62],[-.18,0,1.5],[.18,0,1.5],[-.34,0,1.4],[.34,0,1.4]].forEach(([x,z,y])=>{if(x)rod([0,1.32,0],[x,y-.14,z],.02,F.silver,g);mk(new THREE.CylinderGeometry(.05,.035,.06,12),F.silver,x,y-.14,z,g);
      mk(new THREE.CylinderGeometry(.028,.028,.18,10),F.wax,x,y-.02,z,g);const f=mk(new THREE.SphereGeometry(.03,8,6),F.flame,x,y+.1,z,g);f.scale.y=1.8;f.castShadow=false;fl.push(f);g.add(glowS('#ffb050',.45,.6,x,y+.1,z));});
    g.userData.tick=t=>{fl.forEach((f,i)=>{f.scale.y=1.6+Math.sin(t*9+i*1.7)*.25;});};return g;}},
  table:{n:'星図のテーブル',d:'天板に星座の地図をはめこんだ、丸いテーブル',cost:{copper:6,lapis:4,stard:3,iron:3,celes:1},r:.65,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.62,.62,.06,40),F.wood,0,.74,0,g);const top=mk(new THREE.CircleGeometry(.54,40),F.orb,0,.775,0,g,{rx:-PI/2});top.castShadow=false;
    mk(new THREE.TorusGeometry(.6,.02,8,48),F.gold,0,.77,0,g,{rx:PI/2});mk(new THREE.CylinderGeometry(.06,.09,.68,12),F.goldD,0,.38,0,g);
    for(let i=0;i<3;i++){const a=i/3*PI*2;rod([0,.12,0],[Math.cos(a)*.42,.02,Math.sin(a)*.42],.035,F.goldD,g);}return g;}},
  fire:{hide:1,n:'溶岩石の暖炉',d:'溶岩石を積み上げた、赤くかがやく暖炉',cost:{agate:6,lava:5,iron:4,obsid:3,sulfur:2},r:.8,b(F){const g=new THREE.Group();
    mk(new THREE.BoxGeometry(1.5,1.2,.55),F.lava,0,.6,-.1,g);mk(new THREE.BoxGeometry(1.7,.12,.7),F.iron,0,1.26,-.08,g);mk(new THREE.BoxGeometry(.9,.6,.1),M({color:0x120808,roughness:1}),0,.42,.18,g);
    const fl=[];for(let i=0;i<4;i++){const f=mk(new THREE.ConeGeometry(.09,.36,8),F.flame,-.24+i*.16,.32,.12,g);f.castShadow=false;fl.push(f);}g.add(glowS('#ff7a2a',1.6,.65,0,.42,.25));
    for(const s of[-1,1])mk(new THREE.OctahedronGeometry(.08,0),F.ruby,s*.62,1.42,-.08,g);
    g.userData.tick=t=>{fl.forEach((f,i)=>{f.scale.y=.85+Math.sin(t*8+i*2)*.2;f.scale.x=.9+Math.sin(t*11+i)*.1;});};return g;}},
  spring:{hide:1,n:'月のしずくの泉',d:'月のしずくから水がわき出る、白い大理石の泉',rare:1,cost:{emer:6,silv:4,celes:3,quartz:4,pearl:1},r:.85,b(F){const g=new THREE.Group();
    const bp=[[.8,0],[.84,.06],[.82,.36],[.86,.4],[.84,.44],[.72,.44],[.7,.2]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(bp,40),F.marble,0,0,0,g);
    const w=mk(new THREE.CircleGeometry(.71,40),F.water,0,.38,0,g,{rx:-PI/2});w.castShadow=false;mk(new THREE.CylinderGeometry(.1,.14,.8,16),F.marble,0,.6,0,g);
    const up=[[.04,0],[.36,.04],[.4,.1],[.3,.14],[.04,.12]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(up,32),F.marble,0,.98,0,g);
    const uw=mk(new THREE.CircleGeometry(.32,32),F.water,0,1.1,0,g,{rx:-PI/2});uw.castShadow=false;
    const gem=mk(new THREE.OctahedronGeometry(.13,1),F.cryB,0,1.34,0,g);gem.scale.y=1.3;g.add(glowS('#9ad8ff',1.4,.6,0,1.34,0));
    const drops=[];for(let i=0;i<8;i++){const d=mk(new THREE.SphereGeometry(.025,8,6),F.water,0,1,0,g);d.castShadow=false;drops.push(d);}
    g.userData.tick=t=>{gem.rotation.y=t*.8;gem.position.y=1.34+Math.sin(t*1.5)*.04;drops.forEach((d,i)=>{const a=i/8*PI*2,u=(t*.7+i*.125)%1;d.position.set(Math.cos(a)*(.3+u*.38),1.08-u*u*.68,Math.sin(a)*(.3+u*.38));});};return g;}},
  gtree:{hide:1,n:'虹の宝石樹',d:'虹色の宝石が実る、伝説の木',rare:1,cost:{emer:8,gold:4,goldore:3,crys:1,ruby:1,rain:2},r:.8,b(F){const g=new THREE.Group();
    mk(new THREE.CylinderGeometry(.5,.56,.14,8),F.gold,0,.07,0,g);mk(rockGeo(.42,1,9),F.rock,0,.22,0,g).scale.set(1,.45,1);
    const br=[];const grow=(a,b,r,d)=>{rod(a,b,r,F.goldD,g);if(d<=0){br.push(b);return;}for(let i=0;i<2;i++){const an=Math.random()*PI*2,L=.38*(d+1)*.45;grow(b,[b[0]+Math.cos(an)*L*.6,b[1]+L,b[2]+Math.sin(an)*L*.6],r*.7,d-1);}};
    grow([0,.2,0],[0,1.0,0],.07,2);const gems=[];br.forEach((p,i)=>{for(let k=0;k<3;k++){const m=mk(new THREE.OctahedronGeometry(.09,0),F.gem[(i*3+k)%6],p[0]+(Math.random()-.5)*.24,p[1]+(Math.random()-.3)*.2,p[2]+(Math.random()-.5)*.24,g);m.scale.y=1.4;gems.push(m);}});
    g.add(glowS('#ffb0f0',2.6,.45,0,1.5,0));g.userData.tick=t=>{gems.forEach((m,i)=>{m.rotation.y=t*.6+i;});};return g;}},
  stained:{hide:1,n:'虹のステンドグラス',d:'光をあびると七色にかがやく、ついたて',rare:1,cost:{agate:8,emer:6,lapis:6,quartz:3,pearl:1,rain:1},r:.7,b(F){const g=new THREE.Group();
    const sh=new THREE.Shape();sh.moveTo(-.5,0);sh.lineTo(.5,0);sh.lineTo(.5,1.3);sh.quadraticCurveTo(.5,1.8,0,1.9);sh.quadraticCurveTo(-.5,1.8,-.5,1.3);sh.lineTo(-.5,0);
    const gg=new THREE.ShapeGeometry(sh,16),p=gg.attributes.position,uv=gg.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+.5),p.getY(i)/1.9);const pane=mk(gg,F.rainG,0,.22,0,g);pane.castShadow=false;
    const fr=new THREE.Shape();fr.moveTo(-.58,0);fr.lineTo(.58,0);fr.lineTo(.58,1.32);fr.quadraticCurveTo(.58,1.9,0,2.0);fr.quadraticCurveTo(-.58,1.9,-.58,1.32);fr.lineTo(-.58,0);fr.holes.push(sh);
    mk(new THREE.ExtrudeGeometry(fr,{depth:.08,bevelEnabled:false,curveSegments:16}),F.gold,0,.22,-.04,g);
    for(const s of[-1,1]){mk(new THREE.BoxGeometry(.14,.2,.5),F.goldD,s*.5,.1,0,g);}mk(new THREE.OctahedronGeometry(.08,0),F.cry,0,2.3,0,g).scale.y=1.4;
    g.add(glowS('#ffd0f0',1.8,.35,0,1.2,.1));return g;}},
  crown:{hide:1,n:'紅晶石の王冠台',d:'紅晶石をはめた王冠が、台の上でゆっくり回る',rare:1,cost:{agate:6,silv:4,gold:4,goldore:3,ruby:2},r:.5,b(F){const g=new THREE.Group();
    const pts=[[.4,0],[.42,.06],[.28,.14],[.22,.9],[.32,.96],[.34,1.02]].map(p=>new THREE.Vector2(p[0],p[1]));mk(new THREE.LatheGeometry(pts,32),F.marble,0,0,0,g);
    mk(rbox(.5,.08,.5,.03),F.velR,0,1.06,0,g);const cr=new THREE.Group();cr.position.y=1.12;g.add(cr);
    mk(new THREE.CylinderGeometry(.2,.18,.14,24,1,true),F.gold,0,.07,0,cr);for(let i=0;i<8;i++){const a=i/8*PI*2;const sp=mk(new THREE.ConeGeometry(.04,.16,6),F.gold,Math.cos(a)*.19,.2,Math.sin(a)*.19,cr);
      mk(new THREE.SphereGeometry(.022,8,6),F.glow,Math.cos(a)*.19,.29,Math.sin(a)*.19,cr);if(i%2===0)mk(new THREE.OctahedronGeometry(.04,0),F.ruby,Math.cos(a)*.205,.07,Math.sin(a)*.205,cr);}
    const big=mk(new THREE.OctahedronGeometry(.08,0),F.ruby,0,.32,0,cr);big.scale.y=1.4;g.add(glowS('#ff6a7a',1.2,.55,0,1.4,0));
    g.userData.tick=t=>{cr.rotation.y=t*.5;};return g;}},
  case:{n:'鉱石の展示ケース',d:'お気に入りの鉱石を飾れる、ガラスのショーケース',cost:{copper:8,lapis:3,iron:4,goldore:2,quartz:2},r:.5,cr:.64,act:'case',b(F,e){const g=new THREE.Group();
    mk(rbox(.82,.62,.82,.05),F.wood,0,.31,0,g);mk(new THREE.BoxGeometry(.88,.05,.88),F.gold,0,.64,0,g);mk(new THREE.BoxGeometry(.88,.05,.88),F.gold,0,.03,0,g);
    for(const[x,z] of[[-.38,-.38],[.38,-.38],[-.38,.38],[.38,.38]])mk(new THREE.BoxGeometry(.045,.86,.045),F.gold,x,1.09,z,g);
    mk(new THREE.BoxGeometry(.86,.045,.86),F.gold,0,1.53,0,g);const cap=mk(new THREE.ConeGeometry(.12,.14,4),F.gold,0,1.62,0,g);cap.rotation.y=PI/4;mk(new THREE.SphereGeometry(.045,10,8),F.cry,0,1.72,0,g);
    const gl=new THREE.Mesh(new THREE.BoxGeometry(.76,.84,.76),new THREE.MeshPhysicalMaterial({color:0xdfefff,roughness:.02,metalness:0,transparent:true,opacity:.16,clearcoat:1,depthWrite:false,side:THREE.DoubleSide}));gl.position.y=1.09;gl.castShadow=false;g.add(gl);
    mk(new THREE.CylinderGeometry(.22,.26,.08,20),F.vel,0,.71,0,g);mk(new THREE.TorusGeometry(.24,.015,6,24),F.gold,0,.71,0,g,{rx:PI/2});
    const k=e&&MATS[e.o]?e.o:(e?null:'rain');
    let sp=null,gw=null;if(k){sp=new THREE.Sprite(new THREE.SpriteMaterial({map:oreTex(k),transparent:true,depthWrite:false}));sp.scale.set(.44,.44,1);sp.position.y=1.02;sp.renderOrder=2;g.add(sp);gw=glowS(MATS[k].c,.62,.4,0,1.0,0);g.add(gw);}
    g.userData.tick=t=>{if(sp){sp.position.y=1.02+Math.sin(t*1.6)*.025;gw.material.opacity=.3+Math.sin(t*2.2)*.1;}};return g;}},
};
// ---- 虹レアの豪華な家具（v11.83〜。オーナーが候補から選んだ6つ。見本は tools/rare_cand/） ----
Object.assign(FURN,(function(){
const V2=(x,y)=>new THREE.Vector2(x,y);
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
ptree:{n:'プリズムの大燭樹',d:'七つの枝の先で、虹の結晶が炎のように燃える金の燭台',rare:1,lux:1,cost:{emer:8,quartz:6,goldore:4,gold:4,crys:1,rain:1},r:.62,b(F){const x=X(),g=new THREE.Group();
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
canopy:{n:'星海の天蓋ベッド',d:'天蓋に星がまたたく、ベルベットと金のベッド',rare:1,lux:1,cost:{agate:10,lapis:8,silv:5,gold:4,pearl:1,rain:1},r:1.2,seat:[[-.3,.82,.62],[.3,.82,.62]],b(F){const x=X(),g=new THREE.Group();const W=1.5,D=2.1;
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
orrery:{n:'天空のオーレリー',d:'虹の惑星たちが、光る太陽のまわりをめぐる金の天球儀',rare:1,lux:1,cost:{stard:5,celes:4,star:4,gold:5,crys:1,rain:1},r:.9,b(F){const x=X(),g=new THREE.Group();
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
dragon:{n:'虹竜の玉座',d:'竜の翼をかたどった金の背もたれに、虹の結晶がかがやく玉座',rare:1,lux:1,cost:{agate:10,emer:8,goldore:5,gold:5,ruby:1,rain:2},r:.95,seat:[[0,.12,.72]],b(F){const x=X(),g=new THREE.Group();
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
aurora:{n:'オーロラの大噴水',d:'虹の結晶から、オーロラの光と水がわき上がる三段の噴水',rare:1,lux:1,cost:{emer:10,lapis:8,quartz:6,celes:4,pearl:2,rain:1},r:1.05,b(F){const x=X(),g=new THREE.Group();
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
organ:{n:'七色のパイプオルガン',d:'七色のガラスのパイプが、音に合わせて光るオルガン',rare:1,lux:1,cost:{amber:10,silv:5,quartz:5,goldore:4,crys:1,rain:1},r:.9,b(F){const x=X(),g=new THREE.Group();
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
return CAND_F;
})());

const FK=Object.keys(FURN);
const OTX={};function oreTex(k){if(OTX[k])return OTX[k];const t=new THREE.TextureLoader().load(icon(k));t.encoding=THREE.sRGBEncoding;return OTX[k]=t;}
const FMAX=10;
const FREE=false;// true にすると家具はすべて無料（cost の素材が要らない）
const costOf=F=>FREE?{}:F.cost;// 今はレアな家具も無料（FREE=false にすると cost の素材が必要になる）
// 動かない部品を、同じ素材ごとに1つにまとめる（描く回数を減らしてスマホを軽く）。動く部品は tick を2回動かして見つけ、そのまま残す
function bakeF(g){try{const tk=g.userData.tick,snap=()=>{const m=new Map();g.traverse(o=>m.set(o,o.position.toArray().concat(o.quaternion.toArray(),o.scale.toArray()).join()));return m;};
  const mv=new Set();if(tk){const a=snap();tk(1.3);const b=snap();tk(2.9);const c=snap();g.traverse(o=>{if(a.get(o)!==b.get(o)||b.get(o)!==c.get(o))mv.add(o);});}
  const keep=o=>{for(let q=o;q&&q!==g;q=q.parent)if(mv.has(q))return true;return false;};
  g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),G=new Map();
  g.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||keep(o)||o.renderOrder)return;const key=o.material.uuid+(o.castShadow?1:0),L=G.get(key)||[];L.push(o);G.set(key,L);});
  for(const L of G.values()){if(L.length<2)continue;const mt=L[0].material,cs=L[0].castShadow,parts=[];let n=0;
    for(const o of L){const gg=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();if(!gg.attributes.normal)gg.computeVertexNormals();if(!gg.attributes.uv)gg.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(gg.attributes.position.count*2),2));
      gg.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));parts.push(gg);n+=gg.attributes.position.count;}
    const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let i=0;for(const gg of parts){P.set(gg.attributes.position.array,i*3);N.set(gg.attributes.normal.array,i*3);U.set(gg.attributes.uv.array,i*2);i+=gg.attributes.position.count;gg.dispose();}
    for(const o of L){o.parent.remove(o);o.geometry.dispose();}
    const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(P,3));mg.setAttribute('normal',new THREE.BufferAttribute(N,3));mg.setAttribute('uv',new THREE.BufferAttribute(U,2));
    const m=new THREE.Mesh(mg,mt);m.castShadow=cs;m.receiveShadow=true;g.add(m);}}catch(e){console.warn('bakeF',e);}return g;}
function buildF(k,e){const o=bakeF(FURN[k].b(FMat(),e));o.userData.k=k;return o;}
// 部屋に置く家具は、交換所の見本の FS 倍の大きさ（部屋の本棚・ソファと釣り合う大きさ）
const FS=2;const FR=k=>(FURN[k].cr||FURN[k].r)*FS;
function roomF(k,e){const o=buildF(k,e);o.scale.setScalar(FS);o.traverse(m=>{if(m.isLight&&m.distance)m.distance*=FS;
  // 透明な物はキャラ（renderOrder 1000）より後に描く：キャラがケースの後ろにいる時、ガラスや鉱石の絵の上にキャラが描かれて「中に入って見える」のを防ぐ
  const mt=m.material;if(mt&&(Array.isArray(mt)?mt.some(x=>x.transparent):mt.transparent))m.renderOrder=1001+(m.renderOrder||0);});return o;}
const hasBase=()=>typeof BASEF!=='undefined';
const THUMB={};
function thumbs(rd){const need=FK.filter(k=>!THUMB[k]);if(hasBase())BASEF_K.forEach(k=>{if(!THUMB['b_'+k]&&BASEF[k].o)need.push('b_'+k);});if(!need.length||!rd)return;const S=160;
  try{const rt=new THREE.WebGLRenderTarget(S,S);rt.texture.encoding=THREE.sRGBEncoding;const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight(0xfff0e0,0x403050,.8));const dl=new THREE.DirectionalLight(0xffffff,1.0);dl.position.set(2,4,3);sc.add(dl);
    const cam=new THREE.PerspectiveCamera(30,1,.05,60),buf=new Uint8Array(S*S*4),c=cv(S,S),cx=c.getContext('2d'),id=cx.createImageData(S,S);
    const prev=rd.getRenderTarget(),pc=new THREE.Color();rd.getClearColor(pc);const pa=rd.getClearAlpha();rd.setClearColor(0x000000,0);
    for(const k of need){const base=k.startsWith('b_');const o=base?BASEF[k.slice(2)].o.clone():buildF(k);if(base){o.visible=true;o.position.set(0,0,0);o.rotation.set(0,0,0);o.traverse(m=>{if(m.isLight)m.visible=false;});}sc.add(o);o.updateMatrixWorld(true);const bb=new THREE.Box3();o.traverse(m=>{if(m.isMesh)bb.expandByObject(m);});const ce=bb.getCenter(new V3()),sz=bb.getSize(new V3());
      const r=Math.max(sz.x,sz.y,sz.z)*.5,d=r/Math.sin(THREE.MathUtils.degToRad(15));const dir=new V3(.55,.42,.8).normalize();cam.position.copy(ce).addScaledVector(dir,d);cam.lookAt(ce);
      if(o.userData.tick)o.userData.tick(1.3);rd.setRenderTarget(rt);rd.clear();rd.render(sc,cam);rd.readRenderTargetPixels(rt,0,0,S,S,buf);
      for(let y=0;y<S;y++){const sr=(S-1-y)*S*4;id.data.set(buf.subarray(sr,sr+S*4),y*S*4);}cx.putImageData(id,0,0);THUMB[k]=c.toDataURL();sc.remove(o);if(!base)o.traverse(m=>{if(m.geometry)m.geometry.dispose();});}
    rd.setRenderTarget(prev);rd.setClearColor(pc,pa);rt.dispose();}catch(e){console.warn('thumb',e);}}
const thumbHTML=k=>THUMB[k]?`<img class="th" src="${THUMB[k]}" alt="">`:`<i class="th"></i>`;

/* ---------- 宝探しエリアの地形（決まった配置） ----------
   中央：星の祭壇／南：ゲート・家具交換所／北：隕石のクレーター／西：古代遺跡／東：水晶の谷 */
const AR=27,ALT=[0,0],ALT_R=3.2;
const PORTAL=[0,26.2],SHOP=[-10.4,17],SPAWN=[0,22];
const RUIN=[-18,0],CRV=[18,0],CRATER=[0,-19];
const PATHS=[[0,25,0,3.8,2.4],[0,-3.8,0,-13.6,2.2],[-3.8,0,-12.8,0,2.2],[3.8,0,12.8,0,2.2],[0,17,-8.4,17,1.9]];
const ZONES=[[ALT[0],ALT[1],ALT_R+1.2],[CRATER[0],CRATER[1],6],[RUIN[0],RUIN[1],5.8],[CRV[0],CRV[1],5.8],[PORTAL[0],PORTAL[1],3.8],[SHOP[0],SHOP[1],3.4],[SPAWN[0],SPAWN[1],2]];
function segD(x,z,q){const dx=q[2]-q[0],dz=q[3]-q[1],L=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-q[0])*dx+(z-q[1])*dz)/L));return Math.hypot(x-(q[0]+dx*t),z-(q[1]+dz*t));}
const onPath=(x,z,m)=>PATHS.some(q=>segD(x,z,q)<q[4]/2+m);
const inZone=(x,z,m,skip)=>ZONES.some((q,i)=>i!==skip&&Math.hypot(x-q[0],z-q[1])<q[2]+m);
const SR=seed=>{let q=seed;return()=>((q=q*16807%2147483647)/2147483647);};
const PILL=[];{const r=SR(77);for(let i=0;i<8;i++){const a=i/8*PI*2+.2;PILL.push([RUIN[0]+Math.cos(a)*4.3,RUIN[1]+Math.sin(a)*4.3,i%3===2?1.2+r()*.8:2.7+r()*.7]);}}
const CRYS=[[CRV[0],CRV[1],1.7]];for(let i=0;i<7;i++){const a=i/7*PI*2+.4,R0=3.1+(i%2)*1.5;CRYS.push([CRV[0]+Math.cos(a)*R0,CRV[1]+Math.sin(a)*R0,.75+(i%3)*.2]);}
const LANT=[];PATHS.forEach(q=>{const L=Math.hypot(q[2]-q[0],q[3]-q[1]),n=Math.floor(L/5.2),nx=-(q[3]-q[1])/L,nz=(q[2]-q[0])/L;for(let i=1;i<=n;i++){const t=i/(n+.6),sd=i%2?1:-1,x=q[0]+(q[2]-q[0])*t+nx*sd*(q[4]/2+.7),z=q[1]+(q[3]-q[1])*t+nz*sd*(q[4]/2+.7);if(!inZone(x,z,.2))LANT.push([x,z]);}});
const OBST=[];PILL.forEach(q=>OBST.push([q[0],q[1],.62]));CRYS.forEach(c=>OBST.push([c[0],c[1],1.0*c[2]]));LANT.forEach(l=>OBST.push([l[0],l[1],.22]));
OBST.push([RUIN[0],RUIN[1],1.3],[ALT[0],ALT[1],1.25],[SHOP[0]-.4,SHOP[1]-1.1,1.05],[SHOP[0]-.4,SHOP[1]+1.1,1.05],[SHOP[0]-.9,SHOP[1],1.0],[PORTAL[0]-1.75,PORTAL[1],.5],[PORTAL[0]+1.75,PORTAL[1],.5]);
const TREES=[];{const r=SR(31);let k=0;while(TREES.length<30&&k<8000){k++;const x=(r()-.5)*52,z=(r()-.5)*52,sc=.95+r()*.5;if(Math.hypot(x,z)<AR-2.2&&!onPath(x,z,1.2)&&!inZone(x,z,1.4)&&OBST.every(o=>Math.hypot(x-o[0],z-o[1])>o[2]+1.4)&&TREES.every(t=>Math.hypot(t[0]-x,t[1]-z)>3.6))TREES.push([+x.toFixed(2),+z.toFixed(2),sc]);}}
TREES.forEach(t=>OBST.push([t[0],t[1],.6*t[2]]));
{const r=SR(53);let k=0,n=0;while(n<7&&k<5000){k++;const x=(r()-.5)*50,z=(r()-.5)*50;if(Math.hypot(x,z)<AR-2.5&&!onPath(x,z,1.2)&&!inZone(x,z,1.5)&&OBST.every(o=>Math.hypot(x-o[0],z-o[1])>o[2]+1.8)){const c=[+x.toFixed(2),+z.toFixed(2),.7+r()*.35];CRYS.push(c);OBST.push([c[0],c[1],c[2]]);n++;}}}
const CAND=(function(){const sr=SR(20261205);
  const base=(x,z,m)=>Math.hypot(x,z)<AR-1.6&&!onPath(x,z,.5)&&OBST.every(o=>Math.hypot(x-o[0],z-o[1])>o[2]+m);
  const gen=(n,sp,m,okz,pre)=>{const L=pre||[];let k=0;while(L.length<n&&k<12000){k++;const x=(sr()-.5)*54,z=(sr()-.5)*54;if(base(x,z,m)&&okz(x,z)&&L.every(q=>Math.hypot(q[0]-x,q[1]-z)>sp))L.push([+x.toFixed(2),+z.toFixed(2)]);}return L;};
  const X=gen(46,2.8,1.1,(x,z)=>!inZone(x,z,.8));
  const Mt=gen(20,4.4,1.5,(x,z)=>!inZone(x,z,.8,1),[[CRATER[0]-2.6,CRATER[1]+.8],[CRATER[0]+2.7,CRATER[1]-.6],[CRATER[0],CRATER[1]-3]]);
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
function drawX(c,w,h){c.translate(w/2,h/2);const star=(ro,ri,a0)=>{c.beginPath();for(let i=0;i<8;i++){const a=a0+i*PI/4,r=i%2?ri:ro;c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();};
  c.shadowColor='rgba(255,200,80,.9)';c.shadowBlur=w*.08;star(w*.44,w*.1,PI/4+.08);let g=c.createRadialGradient(0,0,0,0,0,w*.44);g.addColorStop(0,'#8a5208');g.addColorStop(.35,'#d8a030');g.addColorStop(1,'#ffe48a');c.fillStyle=g;c.fill();
  c.shadowBlur=0;c.strokeStyle='rgba(255,246,200,.9)';c.lineWidth=w*.012;c.stroke();
  star(w*.33,w*.055,PI/4+.08);g=c.createRadialGradient(0,0,0,0,0,w*.33);g.addColorStop(0,'#1e0e02');g.addColorStop(.6,'#4a2806');g.addColorStop(1,'rgba(90,50,8,.6)');c.fillStyle=g;c.fill();
  c.fillStyle='rgba(255,236,160,.9)';for(let i=0;i<4;i++){const a=PI/4+.08+i*PI/2;c.beginPath();c.arc(Math.cos(a)*w*.4,Math.sin(a)*w*.4,w*.012,0,7);c.fill();}}
function drawSwirl(c,w,h){c.translate(w/2,h/2);const R0=w/2;let g=c.createRadialGradient(0,0,0,0,0,R0);g.addColorStop(0,'rgba(255,240,255,1)');g.addColorStop(.25,'rgba(200,140,255,.9)');g.addColorStop(.7,'rgba(90,40,200,.75)');g.addColorStop(1,'rgba(40,10,90,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,R0,0,7);c.fill();
  c.lineCap='round';for(let k=0;k<7;k++){c.strokeStyle=`rgba(255,${200+k*7},255,${.35+k*.05})`;c.lineWidth=3+k%3*2;c.beginPath();for(let i=0;i<60;i++){const t=i/60,a=k/7*PI*2+t*PI*2.2,r=R0*(.08+t*.85);i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r);}c.stroke();}}
function drawAwning(c,w,h){for(let i=0;i<8;i++){c.fillStyle=i%2?'#e2b660':'#5a2a8a';c.fillRect(i*w/8,0,w/8,h*.8);}c.fillStyle='rgba(0,0,0,.18)';c.fillRect(0,h*.7,w,h*.1);
  c.clearRect(0,h*.8,w,h*.2);for(let i=0;i<8;i++){c.fillStyle=i%2?'#e2b660':'#5a2a8a';c.beginPath();c.moveTo(i*w/8,h*.8);c.quadraticCurveTo((i+.5)*w/8,h*1.02,(i+1)*w/8,h*.8);c.fill();}}

const TR={on:false};
function inst(geo,mat,arr,sh){const im=new THREE.InstancedMesh(geo,mat,Math.max(1,arr.length)),o=new THREE.Object3D();arr.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.rotation.set(a[3]||0,a[4]||0,a[5]||0);const s0=a[6]||1;o.scale.set(s0,a[7]||s0,a[8]||s0);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.count=arr.length;im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;im.castShadow=!!sh;im.receiveShadow=true;TR.sc.add(im);return im;}
function glowPts(list,col,size,op){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([].concat(...list)),3));const p=new THREE.Points(g,new THREE.PointsMaterial({map:gtex(col),size,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false}));p.frustumCulled=false;TR.sc.add(p);return p;}
const rotY=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];
function buildArea(){const sc=TR.sc,G=gfx(),F=FMat();sc.background=new THREE.Color(0x0b0818);sc.fog=new THREE.Fog(0x1c1236,34,100);
  TR.ticks=[];TR.anim=[];
  const sky=new THREE.Mesh(new THREE.SphereGeometry(150,40,20),new THREE.MeshBasicMaterial({map:ctex(2048,1024,drawSky),side:THREE.BackSide,fog:false,toneMapped:false}));sky.position.y=-20;sc.add(sky);
  const gr=new THREE.Mesh(new THREE.CircleGeometry(80,72),M({map:ctex(1024,1024,drawGrass,[16,16]),roughness:.95}));gr.rotation.x=-PI/2;gr.receiveShadow=true;sc.add(gr);
  // 石の道
  PATHS.forEach(q=>{const dx=q[2]-q[0],dz=q[3]-q[1],L=Math.hypot(dx,dz),w=q[4];const t=ctex(256,256,drawPath,[1,L/w]);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,L),M({map:t,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.rotation.set(-PI/2,0,Math.atan2(-dx,-dz));m.position.set((q[0]+q[2])/2,.012,(q[1]+q[3])/2);m.receiveShadow=true;sc.add(m);});
  const stm=M({map:ctex(256,128,drawStone,[2,1]),roughness:.82});
  // 外周の岩壁
  {const r=SR(6),A=[];for(let i=0;i<140;i++){const a=i/140*PI*2+r()*.04,s0=1.2+r()*1.6,sx=s0*(1+r()*.4),R0=AR+sx*.8+r()*1.5;A.push([Math.cos(a)*R0,s0*.35,Math.sin(a)*R0,r()*3,r()*3,r()*3,sx,s0*(.8+r()*1.1),sx]);}
    inst(rockGeo(1,1,2),M({color:0x3a3050,roughness:.92,flatShading:true}),A,false);}
  // 遠くの山・浮かぶ島
  {const r=SR(13),mm=M({color:0x1e1636,roughness:1,flatShading:true});for(let i=0;i<26;i++){const a=i/26*PI*2+r()*.15,R0=62+r()*14,h=16+r()*20;const m=new THREE.Mesh(new THREE.ConeGeometry(8+r()*8,h,6+(r()*3|0)),mm);m.position.set(Math.cos(a)*R0,h/2-1,Math.sin(a)*R0);m.rotation.y=r()*3;sc.add(m);}}
  for(const[x,y,z,s0] of[[-36,18,-34,2],[40,22,-20,1.7],[24,15,42,1.5],[-44,20,16,1.8],[6,26,-50,2.2]]){const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(s0);sc.add(g);
    const cn=new THREE.Mesh(new THREE.ConeGeometry(3,5,7),M({color:0x3a2c50,roughness:1,flatShading:true}));cn.rotation.x=PI;cn.position.y=-2.5;g.add(cn);g.add(new THREE.Mesh(new THREE.CylinderGeometry(3,3,.4,7),M({color:0x2a5a4a,roughness:1,flatShading:true})));
    for(let i=0;i<4;i++){const c=new THREE.Mesh(new THREE.OctahedronGeometry(.4,0),F.cry);c.scale.set(.8,2.6,.8);c.position.set(Math.cos(i*1.7)*1.4,.9,Math.sin(i*1.7)*1.4);c.rotation.z=(i-1.5)*.2;g.add(c);}g.add(glowS('#c89aff',6,.35,0,1,0));
    TR.anim.push(t=>{g.position.y=y+Math.sin(t*.4+x)*.7;g.rotation.y=t*.03;});}
  // 中央：星の祭壇
  {const g=new THREE.Group();g.position.set(ALT[0],0,ALT[1]);sc.add(g);
    mk(new THREE.CylinderGeometry(ALT_R+.6,ALT_R+.8,.12,48),stm,0,.06,0,g);mk(new THREE.TorusGeometry(ALT_R+.62,.05,8,64),F.gold,0,.12,0,g,{rx:PI/2});
    const mc=new THREE.Mesh(new THREE.CircleGeometry(ALT_R+.4,64),new THREE.MeshBasicMaterial({map:ctex(512,512,typeof drawMagic==='function'?drawMagic:drawSwirl),color:0xd8b8ff,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));mc.rotation.x=-PI/2;mc.position.y=.13;g.add(mc);
    mk(new THREE.CylinderGeometry(.9,1.1,.5,8),stm,0,.37,0,g);mk(new THREE.CylinderGeometry(.75,.9,.12,8),F.gold,0,.66,0,g);
    for(let i=0;i<4;i++){const a=i/4*PI*2+PI/4,x=Math.cos(a)*(ALT_R+.1),z=Math.sin(a)*(ALT_R+.1);mk(new THREE.BoxGeometry(.18,.9,.18),stm,x,.55,z,g);const c=mk(new THREE.OctahedronGeometry(.16,0),F.cryB,x,1.18,z,g);c.scale.y=1.5;g.add(glowS('#8ac8ff',1,.6,x,1.18,z));}
    const cr=mk(new THREE.OctahedronGeometry(.55,0),F.cry,0,2.0,0,g);cr.scale.y=1.7;const gl=glowS('#c89aff',4.5,.55,0,2,0);g.add(gl);
    const rg=[0,1].map(i=>mk(new THREE.TorusGeometry(.95+i*.25,.025,8,48),F.gold,0,2.0,0,g));
    TR.anim.push(t=>{cr.rotation.y=t*.5;cr.position.y=2.0+Math.sin(t*1.2)*.12;mc.rotation.z=t*.1;rg[0].rotation.set(t*.6,t*.3,0);rg[1].rotation.set(-t*.4,0,t*.5);gl.material.opacity=.45+Math.sin(t*2)*.12;});
    const pl=new THREE.PointLight(0xb08aff,1.0,12,2);pl.position.set(0,2.4,0);g.add(pl);
    const lb=label('星の祭壇',.5);lb.position.set(0,3.6,0);g.add(lb);}
  // 北：隕石のクレーター
  {const g=new THREE.Group();g.position.set(CRATER[0],0,CRATER[1]);sc.add(g);
    const sc0=new THREE.Mesh(new THREE.PlaneGeometry(13,13),new THREE.MeshBasicMaterial({map:gtex('rgba(8,4,14,.8)'),transparent:true,depthWrite:false}));sc0.rotation.x=-PI/2;sc0.position.y=.02;g.add(sc0);
    const glw=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:gtex('rgba(255,130,60,.35)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));glw.rotation.x=-PI/2;glw.position.y=.03;g.add(glw);TR.anim.push(t=>{glw.material.opacity=.6+Math.sin(t*1.3)*.25;});
    const rim=mk(new THREE.TorusGeometry(5.6,.7,8,48),M({color:0x2e2440,roughness:1,flatShading:true}),0,0,0,g,{rx:PI/2});rim.scale.z=.4;
    const r=SR(91),A=[];for(let i=0;i<26;i++){const a=r()*PI*2,R0=5+r()*1.6,s0=.25+r()*.5;A.push([CRATER[0]+Math.cos(a)*R0,s0*.3,CRATER[1]+Math.sin(a)*R0,r()*3,r()*3,r()*3,s0]);}inst(rockGeo(1,0,8),M({color:0x3a2e4a,roughness:.95,flatShading:true}),A,true);
    const E=[];for(let i=0;i<5;i++){const a=i/5*PI*2+.5,R0=4.2;const x=Math.cos(a)*R0,z=Math.sin(a)*R0;const f=mk(rockGeo(.35+(i%2)*.15,1,i+20),F.met,x,.25,z,g);f.rotation.set(i,i*2,0);E.push([CRATER[0]+x,.4,CRATER[1]+z]);}glowPts(E,'rgba(255,150,70,1)',1.4,.6);
    const lb=label('隕石のクレーター',.5);lb.position.set(0,4.2,-6.5);g.add(lb);}
  // 西：古代遺跡
  {const g=new THREE.Group();g.position.set(RUIN[0],0,RUIN[1]);sc.add(g);
    mk(new THREE.CylinderGeometry(5.6,5.8,.18,10),stm,0,.09,0,g);mk(new THREE.CylinderGeometry(4.0,4.1,.1,10),M({map:ctex(256,128,drawStone,[3,1]),color:0x8a80a0,roughness:.8}),0,.2,0,g);
    const sg=new THREE.CylinderGeometry(.42,.48,1,12,3);sg.translate(0,.5,0);{const q=sg.attributes.position;for(let i=0;i<q.count;i++)if(q.getY(i)>.99)q.setY(i,1-Math.abs(Math.sin(i*3.7))*.15);sg.computeVertexNormals();}
    inst(sg,stm,PILL.map(q=>[q[0],.25,q[1],0,0,0,1,q[2],1]),true);inst(new THREE.BoxGeometry(1.1,.3,1.1),stm,PILL.map(q=>[q[0],.3,q[1]]),true);
    inst(new THREE.TorusGeometry(.46,.045,8,24),F.gold,[].concat(...PILL.map(q=>[[q[0],.75,q[1],PI/2],[q[0],.25+q[2]*.78,q[1],PI/2]])),false);
    for(const[a,b] of[[0,1],[3,4]]){const A0=PILL[a],B0=PILL[b];const h=Math.min(A0[2],B0[2])+.25;const lt=mk(new THREE.BoxGeometry(Math.hypot(B0[0]-A0[0],B0[1]-A0[1])+1,.45,.75),stm,(A0[0]+B0[0])/2-RUIN[0],h+.2,(A0[1]+B0[1])/2-RUIN[1],g);lt.rotation.y=-Math.atan2(B0[1]-A0[1],B0[0]-A0[0]);}
    [[2.2,-3.2,.4],[-3.4,1.8,1.1],[1.5,4.6,2.3],[-4.6,-2.6,.2]].forEach(([x,z,r0])=>{const b=mk(new THREE.BoxGeometry(1.3,.42,.7),stm,x,.3,z,g);b.rotation.set(.12,r0,.2);});
    mk(new THREE.CylinderGeometry(1.0,1.2,.6,8),stm,0,.5,0,g);mk(new THREE.CylinderGeometry(.7,.9,.5,8),stm,0,1.05,0,g);mk(new THREE.CylinderGeometry(.62,.7,.08,8),F.gold,0,1.33,0,g);
    const cr=mk(new THREE.OctahedronGeometry(.45,0),F.cryB,0,2.4,0,g);cr.scale.y=1.8;g.add(glowS('#8ac8ff',4,.5,0,2.4,0));
    const rr=mk(new THREE.TorusGeometry(.85,.03,8,48),F.gold,0,2.4,0,g);TR.anim.push(t=>{cr.rotation.y=t*.4;cr.position.y=2.4+Math.sin(t)*.1;rr.rotation.set(PI/2+Math.sin(t*.5)*.4,t*.3,0);});
    const pl=new THREE.PointLight(0x8ab0ff,1.0,12,2);pl.position.set(0,2.6,0);g.add(pl);const lb=label('古代遺跡',.5);lb.position.set(0,4.4,0);g.add(lb);}
  // 東：水晶の谷・水晶の岩場
  {const A=[],B=[],Rk=[],Gl=[];CRYS.forEach(([cx,cz,s0],ci)=>{Rk.push([cx,.2*s0,cz,0,ci,0,1.2*s0*.9,.5*s0*.9,1.1*s0*.9]);
      for(let i=0;i<6;i++){const a=i/6*PI*2+ci,h=.9+((i*7+ci)%5)*.3;(((i+ci)%2)?B:A).push([cx+Math.cos(a)*.45*s0,(.35+h*.5)*s0,cz+Math.sin(a)*.45*s0,Math.sin(a)*.35,a,-Math.cos(a)*.35,.75*s0*.3/.3,h*1.9*s0,.75*s0]);}Gl.push([cx,1.2*s0,cz]);});
    const og=new THREE.OctahedronGeometry(.3,0);inst(og,F.cry,A,true);inst(og,F.cryB,B,true);inst(rockGeo(.9,1,4),M({color:0x2e2840,roughness:.9,flatShading:true}),Rk,true);glowPts(Gl,'rgba(190,150,255,1)',5,.45);
    const vg=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshBasicMaterial({map:gtex('rgba(120,170,255,.35)'),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));vg.rotation.x=-PI/2;vg.position.set(CRV[0],.03,CRV[1]);sc.add(vg);
    const pl=new THREE.PointLight(0x7ab8ff,1.1,14,2);pl.position.set(CRV[0],2.5,CRV[1]);sc.add(pl);const lb=label('水晶の谷',.5);lb.position.set(CRV[0],4.6,CRV[1]);sc.add(lb);}
  // 木（まとめて描画して軽くする）
  {const tg=new THREE.CylinderGeometry(.16,.34,2.7,8,5);tg.translate(0,1.35,0);{const q=tg.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i);q.setX(i,q.getX(i)+Math.sin(y*1.3)*.16);}tg.computeVertexNormals();}
    const bark=M({color:0x3a2638,roughness:.9,flatShading:true}),lv=[M({color:0x6a3aa8,emissive:0x1a0838,roughness:.8,flatShading:true}),M({color:0x8a4ac0,emissive:0x220a40,roughness:.8,flatShading:true}),M({color:0x2a7a7a,emissive:0x06201e,roughness:.8,flatShading:true})];
    const Tk=[],Rt=[],C=[[],[],[]],Fr=[],Gl=[];
    TREES.forEach(([x,z,s0],ti)=>{const ry=ti*1.3;Tk.push([x,0,z,0,ry,0,s0]);
      for(let i=0;i<3;i++){const a=i/3*PI*2;Rt.push([x+Math.cos(a)*.3*s0,.2*s0,z+Math.sin(a)*.3*s0,-Math.sin(a)*1.1,0,Math.cos(a)*1.1,s0]);}
      [[0,3.3,0,1.35],[.8,2.9,.3,.95],[-.7,3.0,-.3,1.0],[.1,3.9,-.2,.85]].forEach(([cx,cy,cz,cr],i)=>{const [rx,rz2]=rotY(cx,cz,ry);C[(i+ti)%3].push([x+rx*s0,cy*s0,z+rz2*s0,0,ti+i,0,cr*s0,cr*s0*.8,cr*s0]);});
      for(let i=0;i<3;i++){const a=i/3*PI*2+ti;const p=[x+Math.cos(a)*1.05*s0,2.55*s0,z+Math.sin(a)*1.05*s0];Fr.push(p);Gl.push(p);}});
    inst(tg,bark,Tk,true);inst(new THREE.ConeGeometry(.14,.9,5),bark,Rt,false);const ico=new THREE.IcosahedronGeometry(1,1);C.forEach((L,i)=>inst(ico,lv[i],L,true));
    inst(new THREE.SphereGeometry(.09,10,8),M({color:0xfff0b0,emissive:0xffc050,emissiveIntensity:1.5,roughness:.4}),Fr,false);glowPts(Gl,'rgba(255,210,120,1)',.9,.55);}
  // 街灯
  {const P=LANT.map(l=>[l[0],0,l[1]]);inst(new THREE.CylinderGeometry(.14,.18,.16,8),F.iron,P.map(p=>[p[0],.08,p[2]]),false);inst(new THREE.CylinderGeometry(.04,.05,1.9,8),F.iron,P.map(p=>[p[0],1.05,p[2]]),true);
    inst(new THREE.ConeGeometry(.2,.16,6),F.gold,P.map(p=>[p[0],2.32,p[2]]),false);inst(new THREE.CylinderGeometry(.13,.1,.28,6),F.glow,P.map(p=>[p[0],2.12,p[2]]),false);inst(new THREE.CylinderGeometry(.12,.12,.04,6),F.gold,P.map(p=>[p[0],1.97,p[2]]),false);
    glowPts(P.map(p=>[p[0],2.12,p[2]]),'rgba(255,207,128,1)',1.9,.6);}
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
  {const N=300,pg=new THREE.BufferGeometry(),pp=new Float32Array(N*3);TR.ff=[];for(let i=0;i<N;i++){const a=Math.random()*PI*2,r=Math.sqrt(Math.random())*26;TR.ff.push([Math.cos(a)*r,.3+Math.random()*3,Math.sin(a)*r,Math.random()*6]);}
    pg.setAttribute('position',new THREE.BufferAttribute(pp,3));pg.boundingSphere=new THREE.Sphere(new V3(),40);TR.fp=new THREE.Points(pg,new THREE.PointsMaterial({map:gtex('rgba(255,230,150,1)'),size:.16,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));sc.add(TR.fp);}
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
  if(sl.ty==='x'){const xm=new THREE.Mesh(new THREE.PlaneGeometry(1.25,1.25),P.x);xm.rotation.set(-PI/2,0,(sl.c*1.7)%PI);xm.position.y=.025;g.add(xm);const md=xm;
    const rg=new THREE.Mesh(new THREE.PlaneGeometry(2.2,2.2),P.ring.clone());rg.rotation.x=-PI/2;rg.position.y=.05;g.add(rg);sl.fx=rg;sl.body=md;}
  else if(sl.ty==='m'){const sc0=new THREE.Mesh(new THREE.PlaneGeometry(3.2,3.2),P.scorch);sc0.rotation.x=-PI/2;sc0.position.y=.02;g.add(sc0);const cr=mk(new THREE.TorusGeometry(1.0,.22,6,20),P.crat,0,.02,0,g,{rx:PI/2});cr.scale.z=.45;
    const rk=mk(rockGeo(.78,1,(sl.c*13)%17),F.met,0,.55,0,g);sl.body=rk;const gl=glowS('#ff9a4a',3.2,.55,0,.7,0);g.add(gl);sl.fx=gl;if(fall){rk.position.y=28;gl.visible=false;}}
}
function dropVis(sl){if(!sl.g)return;const g=sl.g;sl.g=null;g.traverse(m=>{if(m.geometry&&m.geometry.type!=='PlaneGeometry')m.geometry.dispose();});TR.sc.remove(g);}
function slots(){const t=sv();t.s=t.s.filter(s=>s&&SLOT[s.ty]&&CAND[s.ty][s.c]);for(const ty in SLOT){let L=t.s.filter(s=>s.ty===ty);if(L.length>SLOT[ty].n){const ex=L.slice(SLOT[ty].n);t.s=t.s.filter(s=>!ex.includes(s));}while(t.s.filter(s=>s.ty===ty).length<SLOT[ty].n)t.s.push({ty,c:freeC(ty,t.s,-1),at:0});}return t.s;}
function freeC(ty,list,not){const used=list.filter(s=>s.ty===ty).map(s=>s.c),o=[];for(let i=0;i<CAND[ty].length;i++)if(!used.includes(i)&&i!==not)o.push(i);return o.length?o[(Math.random()*o.length)|0]:0;}
// 1回でとれるのは1種類・1〜2個。×印（地面）と隕石で、とれる鉱石が違う
const TIER=[60,27,12.75,.25];// 銅・銀・金・虹（％）
const DROP={x:MK.filter(k=>MATS[k].t.startsWith('×')),m:MK.filter(k=>MATS[k].t.startsWith('隕'))};
const TIER_D=[47,27,25.5,.5];// ダイヤの道具：金・虹が2倍（その分、銅が減る）
function drops(ty){const T=isDT(ty==='m'?'px':'sh')?TIER_D:TIER;let r=Math.random()*100,tr=0;for(let i=0;i<4;i++){if(r<T[i]){tr=i;break;}r-=T[i];}
  const L=DROP[ty].filter(k=>MATS[k].r===tr),k=L[(Math.random()*L.length)|0];return{[k]:tr>=2?1:ri(1,2)};}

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
body.trOn #wkBan{display:none!important}
.frFree{color:#7af0b0!important;font-weight:800}
.trOre{position:absolute;top:calc(2.2*var(--vh));left:calc(max(calc(3*var(--vw)),env(safe-area-inset-left)));display:flex;align-items:center;gap:calc(1*var(--vh));padding:calc(.8*var(--vh)) calc(3.2*var(--vh)) calc(.8*var(--vh)) calc(1*var(--vh));border-radius:99px;border:1.5px solid #e2b660;background:linear-gradient(180deg,rgba(70,40,100,.94),rgba(24,14,34,.94));color:#f6e2a8;font:700 calc(3.4*var(--vh)) 'Shippori Mincho B1',serif;box-shadow:0 0 14px rgba(180,120,255,.45)}
.trOre img{width:calc(7.6*var(--vh));height:calc(7.6*var(--vh))}.trOre.up{animation:trPop .6s}
.trR{display:inline-flex;align-items:center;justify-content:center;font-style:normal;min-width:1.6em;height:1.6em;padding:0 .25em;border-radius:.4em;font:800 calc(2.5*var(--vh)) 'Zen Kaku Gothic New',sans-serif;color:#1a0e24;background:var(--c);box-shadow:0 0 6px var(--c);vertical-align:middle}
.frRare{border:1.5px solid #ff9cf0!important;box-shadow:0 0 14px rgba(255,156,240,.4)}.frI b .trR{margin-right:.45em;vertical-align:middle;font-size:calc(1.8*var(--vh))}
.tlD{margin-top:calc(1.6*var(--vh));display:flex;align-items:center;gap:calc(1.4*var(--vh));justify-content:center;flex-wrap:wrap}.tlD img{width:calc(7*var(--vh));height:calc(7*var(--vh))}.tlD .dia{color:#8ae8ff;font-weight:800}.tlDs .tlD{margin-top:calc(1*var(--vh));justify-content:flex-start;text-align:left;padding:calc(.8*var(--vh)) calc(1.4*var(--vh));border-radius:calc(1.4*var(--vh));background:rgba(138,232,255,.07);border:1px solid rgba(138,232,255,.25)}.tlDs .tlD span{flex:1;font-size:calc(2.2*var(--vh))}.tlDs .tlD img{width:calc(6*var(--vh));height:calc(6*var(--vh))}.tlHave{font-style:normal;color:#8ae8ff;font-weight:700;font-size:calc(2.1*var(--vh))}
.orT{display:flex;gap:calc(1*var(--vh));justify-content:center;margin-bottom:calc(1.2*var(--vh))}.orT button{padding:calc(.8*var(--vh)) calc(2.6*var(--vh));border-radius:99px;border:1.5px solid rgba(226,182,96,.45);background:rgba(24,14,34,.6);color:#cbb8e0;font:700 calc(2.2*var(--vh)) 'Zen Kaku Gothic New',sans-serif}.orT button.on{color:#1a0e24;background:linear-gradient(180deg,#fff0c0,#e2b660);border-color:#ffe08a}
.orG{display:grid;grid-template-columns:repeat(5,1fr);gap:calc(1*var(--vh));max-height:calc(40*var(--vh));overflow-y:auto;padding:2px}
.orC{position:relative;display:flex;flex-direction:column;align-items:center;gap:calc(.3*var(--vh));padding:calc(1*var(--vh)) calc(.6*var(--vh));border-radius:calc(1.4*var(--vh));border:1.5px solid color-mix(in srgb,var(--c,#888) 70%,transparent);background:radial-gradient(circle at 50% 35%,rgba(90,60,130,.6),rgba(20,12,30,.75));color:#f6e2a8;font:700 calc(2.5*var(--vh)) 'Zen Kaku Gothic New',sans-serif}
.orC img{width:calc(8.5*var(--vh));height:calc(8.5*var(--vh))}.orC .trR{position:absolute;top:calc(.6*var(--vh));right:calc(.6*var(--vh))}.orC em{font-style:normal;color:#fff;font-size:calc(2.2*var(--vh))}.orC .no{position:absolute;top:calc(.6*var(--vh));left:calc(.8*var(--vh));font-size:calc(2*var(--vh));color:#cbb8e0}
.orC.on{box-shadow:0 0 14px var(--c);border-color:var(--c)}.orC.un{border-color:rgba(255,255,255,.15);color:#6a5a7a}.orC .q{font-size:calc(6*var(--vh));line-height:calc(8.5*var(--vh));color:#4a3a5a}
.orD{display:flex;gap:calc(2*var(--vh));align-items:center;min-height:calc(14*var(--vh));margin-bottom:calc(1*var(--vh));padding:calc(1*var(--vh)) calc(1.6*var(--vh));border-radius:calc(1.4*var(--vh));background:rgba(20,12,30,.5);border:1px solid rgba(226,182,96,.3);text-align:left}
.orD img{width:calc(12*var(--vh));height:calc(12*var(--vh));flex:none}.orD b{color:#f6e2a8;font-size:calc(2.8*var(--vh));margin-right:.4em}.orD p{margin:.3em 0;color:#e8dcf4;font-size:calc(2.7*var(--vh))}.orD small{color:#cbb8e0;font-size:calc(2.3*var(--vh));line-height:1.6}.orH{width:100%;text-align:center;color:#9a8ab0;font-size:calc(2.6*var(--vh))}`;
function css(){if($q('#trCss'))return;const s=document.createElement('style');s.id='trCss';s.textContent=CSS;document.head.appendChild(s);}
function hud(){let L=$q('#trv');if(L)return L;L=document.createElement('div');L.className='layer';L.id='trv';
  L.innerHTML=`<button class="trOre" id="trOre" onclick="TRS.ores()"><img src="${icon('crys')}" alt=""><span>鉱石</span></button><button class="obtn trHome" onclick="TRS.close()">おうちへ</button><div class="trHint" id="trHint"></div>
  <div id="trJoy"><i></i></div><button class="trTool" id="trTool" onclick="TRS.equip()"><img alt=""><span>装備</span></button><button class="trAct off" id="trAct"><img alt=""><span></span></button><button class="trNear" id="trNear"></button>`;
  document.body.appendChild(L);
  const A=L.querySelector('#trAct');A.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();act();});
  const J=L.querySelector('#trJoy'),K=J.querySelector('i');let id=null;
  const mv=e=>{const r=J.getBoundingClientRect(),c=gp({clientX:r.left+r.width/2,clientY:r.top+r.height/2}),p=gp(e),R0=r.width/2;let x=(p.x-c.x)/R0,y=(p.y-c.y)/R0;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}TR.joy={x,y};K.style.transform=`translate(${x*R0*.55}px,${y*R0*.55}px)`;};
  J.addEventListener('pointerdown',e=>{e.stopPropagation();id=e.pointerId;J.setPointerCapture(id);mv(e);});J.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});
  const up=e=>{if(e.pointerId!==id)return;id=null;TR.joy=null;K.style.transform='';};J.addEventListener('pointerup',up);J.addEventListener('pointercancel',up);
  L.querySelector('#trNear').addEventListener('click',()=>{if(TR.nearK==='shop')shop();else if(TR.nearK==='home')close();});
  return L;}
function matsHUD(up){const b=$q('#trOre');if(!b||!up)return;b.classList.remove('up');void b.offsetWidth;b.classList.add('up');}
function toolHUD(){const t=sv(),b=$q('#trTool');if(b)b.querySelector('img').src=toolIcon(t.tool);setToolObj();}
function hint(s,sec){const e=$q('#trHint');if(!e)return;e.textContent=s;e.style.opacity=s?1:0;clearTimeout(TR.hT);if(s&&sec)TR.hT=setTimeout(()=>{e.style.opacity=0;},sec*1000);}

/* ---------- 道具と掘るモーション ----------
   道具は右手の位置に合わせて毎フレーム置く。採取中は、両腕を IK（2関節）で道具の柄に合わせ、背中も曲げる。 */
let TDM=null;function diaMat(){return TDM||(TDM=M({color:0xaef0ff,emissive:0x2a9ad8,emissiveIntensity:.45,roughness:.08,metalness:.35,flatShading:true}));}
// ダイヤの道具のきらきら：水色の小さな星が、刃のまわりで順番に光っては消える
let SPK=null;function sparkTex(){if(SPK)return SPK;const c=cv(64,64),x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(170,240,255,.8)');gr.addColorStop(1,'rgba(90,200,255,0)');
  x.fillStyle=gr;x.beginPath();for(let i=0;i<8;i++){const a=i*PI/4,r=i%2?7:32;x.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r);}x.closePath();x.fill();SPK=new THREE.CanvasTexture(c);SPK.encoding=THREE.sRGBEncoding;return SPK;}
function diaSparks(g,hy,rx){for(let i=0;i<7;i++){const m=new THREE.SpriteMaterial({map:sparkTex(),color:0xbff4ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}),sp=new THREE.Sprite(m),ph=i/7,sd=Math.random();
    sp.renderOrder=1002;g.add(sp);sp.onBeforeRender=()=>{const t=performance.now()/1000*.9+ph,f=t%1,c=Math.floor(t);
      if(sp.userData.c!==c){sp.userData.c=c;const r=Math.sin(c*12.9898+sd*78.2)*43758.5453,u=r-Math.floor(r),v=(r*7.13)%1;sp.position.set((u-.5)*2*rx,hy+(Math.abs(v)-.5)*rx*1.4,(u-.5)*.08+.03);}
      const e=Math.sin(Math.min(1,f*2.5)*PI);m.opacity=e*.95;sp.scale.setScalar(.04+e*.17);m.rotation=f*1.5;};}}
function pickGeo(){// ツルハシの頭：アイコンと同じ三日月形（真ん中が柄の先へふくらみ、両はしの先は手の方へ反る）
  const k=.0065,P=(x,y)=>[x*k,(y+29)*k],S=new THREE.Shape();S.moveTo(...P(-58,-12));S.quadraticCurveTo(...P(0,-50),...P(58,-12));S.quadraticCurveTo(...P(0,-30),...P(-58,-12));
  const g=new THREE.ExtrudeGeometry(S,{depth:.05,bevelEnabled:true,bevelThickness:.014,bevelSize:.01,bevelSegments:2,curveSegments:16});g.translate(0,0,-.025);return g;}
function spadeGeo(){// スコップの刃：上はまっすぐ、両わきから先に向かって丸くすぼまる。少し反らせる
  const W=.15,H=.3,s=new THREE.Shape();s.moveTo(-W,0);s.lineTo(W,0);s.lineTo(W*.98,-H*.55);s.quadraticCurveTo(W*.92,-H*.9,0,-H);s.quadraticCurveTo(-W*.92,-H*.9,-W*.98,-H*.55);s.lineTo(-W,0);
  const g=new THREE.ExtrudeGeometry(s,{depth:.014,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1,curveSegments:10}),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,p.getZ(i)-.007+x*x*1.6);}g.computeVertexNormals();return g;}
function toolMesh(k){const F=FMat(),g=new THREE.Group();g.userData.k=k;const wd=M({color:0x8a5430,roughness:.6}),dia=isDT(k),hm=dia?diaMat():F.gold;
  if(k==='sh'){mk(new THREE.CylinderGeometry(.022,.026,.95,8),wd,0,-.4,0,g);mk(new THREE.BoxGeometry(.15,.035,.035),F.gold,0,.075,0,g);mk(new THREE.CylinderGeometry(.03,.034,.1,8),F.goldD,0,-.86,0,g);
    mk(new THREE.CylinderGeometry(.036,.07,.08,10),hm,0,-.93,0,g);mk(spadeGeo(),hm,0,-.96,0,g);mk(new THREE.SphereGeometry(.025,8,6),F.cry,0,-.9,.04,g);}
  else{mk(new THREE.CylinderGeometry(.022,.028,.86,8),wd,0,-.37,0,g);const hd=new THREE.Group();hd.position.y=-.8;g.add(hd);mk(pickGeo(),dia?hm:F.goldD,0,0,0,hd);mk(new THREE.BoxGeometry(.13,.1,.09),F.gold,0,0,0,hd);mk(new THREE.SphereGeometry(.032,8,6),F.cry,0,0,.05,hd);}
  if(dia){const hy=k==='sh'?-1.08:-.8;g.add(glowS('#8ae8ff',.5,.35,0,hy,0));diaSparks(g,hy,k==='sh'?.17:.26);}
  g.traverse(m=>{if(m.isMesh){m.castShadow=true;m.renderOrder=1001;}});return g;}
const Q=THREE.Quaternion;let BN=null;
function bones(){if(BN&&BN.root===AV.obj)return BN.B;const B={};AV.obj.traverse(n=>{if(n.isBone)B[n.name.replace(/^mixamorig[:_]?/,'')]=n;});BN={root:AV.obj,B};return B;}
function aimW(b,c,dir,w){if(!b||!c||!b.parent||dir.lengthSq()<1e-8)return;const pb=b.getWorldPosition(new V3()),cur=c.getWorldPosition(new V3()).sub(pb);if(cur.lengthSq()<1e-8)return;
  const r=new Q().setFromUnitVectors(cur.normalize(),dir.clone().normalize()),bw=b.getWorldQuaternion(new Q()),pw=b.parent.getWorldQuaternion(new Q());b.quaternion.slerp(pw.invert().multiply(r.multiply(bw)),w);b.updateMatrixWorld(true);}
function ik(up,lo,hd,T,pole,w){if(!up||!lo||!hd)return;const A=up.getWorldPosition(new V3()),Bp=lo.getWorldPosition(new V3()),C=hd.getWorldPosition(new V3());const l1=A.distanceTo(Bp),l2=Bp.distanceTo(C);
  const D=T.clone().sub(A);const d=Math.max(Math.abs(l1-l2)+1e-3,Math.min(D.length(),(l1+l2)*.995)),n=D.normalize();const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
  const pl=pole.clone().sub(A);pl.sub(n.clone().multiplyScalar(pl.dot(n)));if(pl.lengthSq()<1e-6)pl.set(0,-1,0);pl.normalize();const E=A.clone().addScaledVector(n,a).addScaledVector(pl,h);
  aimW(up,lo,E.sub(A),w);const E2=lo.getWorldPosition(new V3());aimW(lo,hd,A.clone().addScaledVector(n,d).sub(E2),w);}
function bend(b,axis,ang){if(!b||!b.parent||!ang)return;const r=new Q().setFromAxisAngle(axis,ang),bw=b.getWorldQuaternion(new Q()),pw=b.parent.getWorldQuaternion(new Q());b.quaternion.copy(pw.invert().multiply(r.multiply(bw)));b.updateMatrixWorld(true);}
// [時間, 右手の位置(右,上,前), 道具の向き(右,上,前), 前かがみ]
// [時間, 右手の位置(右,上,前), 道具の向き(右,上,前), 前かがみ]　右手は柄の端、左手は柄の途中
const HOLD={sh:[[.2,.96,.14],[-.55,-.28,1]],px:[[.2,.96,.14],[-.5,-.12,1]]};// 両手で構えた形（動きの始まりと終わり）
const CARRY={sh:[[.3,.92,.12],[.06,-.78,.62]],px:[[.3,.92,.1],[.08,-.8,.56]]};// ふだん：右手だけで、先を前の地面に向けて持つ
const ANIM={sh:{T:1.5,hit:.45,toss:.8,len:.4,k:[[0,...HOLD.sh,0],[.22,[.3,1.25,.04],[.22,.72,-.68],-.12],[.45,[.14,1.0,.5],[-.05,-.85,.55],.45],[.62,[.14,.86,.42],[-.05,-.7,.72],.52],[.8,[.38,1.12,.2],[.78,-.05,.68],.12],[1,...HOLD.sh,0]]},
  px:{T:1.1,hit:.55,len:.22,k:[[0,...HOLD.px,0],[.36,[.1,2.1,-.05],[0,.62,-1],-.16],[.55,[.12,1.22,.62],[0,-.78,.8],.36],[.74,[.14,1.1,.5],[0,-.6,1],.24],[1,...HOLD.px,0]]}};
function keyAt(K,k){let i=0;while(i<K.length-2&&k>K[i+1][0])i++;const a=K[i],b=K[i+1];let u=Math.max(0,Math.min(1,(k-a[0])/(b[0]-a[0])));u=u*u*(3-2*u);const L=(p,q)=>p.map((v,j)=>v+(q[j]-v)*u);return{r:L(a[1],b[1]),a:L(a[2],b[2]),sp:a[3]+(b[3]-a[3])*u};}
function pose(){const o=AV.obj;if(!o)return;o.updateMatrixWorld(true);const B=bones(),ang=o.rotation.y,fw=new V3(Math.sin(ang),0,Math.cos(ang)),rt=new V3(-Math.cos(ang),0,Math.sin(ang)),up=new V3(0,1,0),P=o.position;
  const W=l=>P.clone().addScaledVector(rt,l[0]).addScaledVector(up,l[1]).addScaledVector(fw,l[2]),Wd=l=>new V3().addScaledVector(rt,l[0]).addScaledVector(up,l[1]).addScaledVector(fw,l[2]).normalize();
  const UB=['Spine','Spine1','RightArm','RightForeArm','RightHand','LeftArm','LeftForeArm','LeftHand'].map(n=>B[n]).filter(Boolean);
  UB.forEach(b=>{const u=b.userData;if(u._w&&b.quaternion.equals(u._w))b.quaternion.copy(u._b);else u._b=b.quaternion.clone();});o.updateMatrixWorld(true);
  const tk=TR.act?TR.act.tool:(TR.toolObj&&TR.toolObj.userData.k)||'sh',A=ANIM[tk],w=1;let k=1,f={r:CARRY[tk][0],a:CARRY[tk][1],sp:0},wl=0;
  if(TR.act){k=Math.min(1,(performance.now()-TR.act.t0)/1000/A.T);const g0=keyAt(A.k,k),e=Math.max(0,Math.min(1,k/.14,(1-k)/.14)),e2=e*e*(3-2*e),L=(p,q)=>p.map((v,j)=>v+(q[j]-v)*e2);
    f={r:L(CARRY[tk][0],g0.r),a:L(CARRY[tk][1],g0.a),sp:g0.sp*e2};wl=e2;}
  let axis;{
    bend(B.Spine,rt,-f.sp*.5*w);bend(B.Spine1,rt,-f.sp*.5*w);
    const Rt=W(f.r),ax=Wd(f.a),Lt=Rt.clone().addScaledVector(ax,A.len);
    const sR=B.RightArm?B.RightArm.getWorldPosition(new V3()):P,sL=B.LeftArm?B.LeftArm.getWorldPosition(new V3()):P;
    ik(B.RightArm,B.RightForeArm,B.RightHand,Rt,sR.clone().addScaledVector(rt,.7).addScaledVector(up,-.5).addScaledVector(fw,-.3),w);
    if(wl>.001)ik(B.LeftArm,B.LeftForeArm,B.LeftHand,Lt,sL.clone().addScaledVector(rt,-.7).addScaledVector(up,-.5).addScaledVector(fw,-.3),wl);
    axis=ax;if(TR.act&&k>=1)TR.act=null;}
  let grip;if(B.RightHand&&B.RightForeArm){const h=B.RightHand.getWorldPosition(new V3()),fa=B.RightForeArm.getWorldPosition(new V3());grip=h.clone().addScaledVector(h.clone().sub(fa).normalize(),.07);}else grip=P.clone().addScaledVector(up,1.1).addScaledVector(rt,.3);
  UB.forEach(b=>{b.userData._w=b.quaternion.clone();});placeTool(grip,axis,rt);}
function placeTool(grip,axis,rt){const tl=TR.toolObj;if(!tl)return;const y=axis.clone().negate(),s0=rt.clone().sub(y.clone().multiplyScalar(rt.dot(y)));if(s0.lengthSq()<1e-6)s0.set(1,0,0);s0.normalize();let x,z;
  if(tl.userData.k==='px'){z=s0;x=new V3().crossVectors(y,z);}else{x=s0;z=new V3().crossVectors(x,y);}tl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));tl.position.copy(grip);}
function tipPos(){return TR.toolObj?TR.toolObj.localToWorld(new V3(0,TR.toolObj.userData.k==='px'?-.8:-1.05,0)):new V3(TR.x,.2,TR.z);}
function setToolObj(){if(!TR.on)return;if(TR.toolObj){TR.sc.remove(TR.toolObj);TR.toolObj.traverse(m=>{if(m.geometry)m.geometry.dispose();});}TR.toolObj=toolMesh(sv().tool);TR.sc.add(TR.toolObj);}

/* ---------- 効果音（砂を掘る・岩をくだく） ---------- */
function dsfx(k){if(typeof audio!=='function'||!audio())return;const t=AC.currentTime,D=SFXG,r=Math.random;
  if(k==='dig'){nz(D,t,.2,{f:2800,f2:1500,q:.5,v:.5,a:.008});nz(D,t+.01,.28,{ft:'highpass',f:2200,v:.16,a:.02});nz(D,t,.12,{ft:'lowpass',f:700,f2:300,v:.12});for(let i=0;i<34;i++)nz(D,t+r()*.32,.006+r()*.014,{ft:'highpass',f:2500+r()*5000,v:.04+r()*.07});}
  else if(k==='toss'){nz(D,t,.16,{f:1600,f2:3200,q:.6,v:.14,a:.02});nz(D,t+.12,.7,{ft:'highpass',f:3500,f2:2500,v:.1,a:.12});nz(D,t+.1,.55,{f:2200,f2:1400,q:.5,v:.08,a:.1});for(let i=0;i<46;i++)nz(D,t+.12+r()*.7,.005+r()*.012,{ft:'highpass',f:3000+r()*5000,v:.03+r()*.06});}
  else if(k==='pick'){osc(D,t,2350,.42,{v:.11,rev:1});osc(D,t,3610,.3,{v:.06,rev:1});osc(D,t,1180,.22,{w:'triangle',v:.07});nz(D,t,.07,{ft:'highpass',f:3200,v:.32});osc(D,t,140,.2,{f2:50,v:.32});for(let i=0;i<9;i++)nz(D,t+.03+r()*.32,.03+r()*.04,{ft:'lowpass',f:1600,v:.1});}
  else if(k==='swish'){nz(D,t,.22,{f:400,f2:2200,q:2,v:.1});}
  else if(k==='crumble'){osc(D,t,80,.6,{f2:30,v:.42});nz(D,t,.7,{ft:'lowpass',f:1200,f2:120,v:.42,rev:1});for(let i=0;i<16;i++)nz(D,t+r()*.55,.04,{ft:'lowpass',f:2000,v:.12});}}

/* ---------- BGM：フルートの旋律の壮大なオーケストラ風（ニ長調） ---------- */
const TB={D:[50,[62,66,69]],Bm:[47,[62,66,71]],G:[43,[59,62,67]],A:[45,[61,64,69]],Fm:[42,[61,66,69]]};
const TPROG=['D','Bm','G','A','D','Fm','G','A','Bm','G','D','A','G','A','D','D'],TINTRO=['D','G','D','A'];
const TMEL=[[[69,1],[74,1],[78,1.5],[76,.5]],[[74,1.5],[73,.5],[71,2]],[[71,1],[74,1],[79,1.5],[78,.5]],[[76,3],[0,1]],
  [[78,1],[81,1],[83,1.5],[81,.5]],[[78,1.5],[76,.5],[73,2]],[[74,1],[76,1],[78,1],[79,1]],[[81,3],[0,1]],
  [[83,1.5],[81,.5],[78,1],[74,1]],[[79,1.5],[78,.5],[76,2]],[[78,1],[74,1],[69,1],[74,1]],[[76,2],[73,1],[76,1]],
  [[79,1],[78,1],[76,1],[74,1]],[[76,1.5],[78,.5],[79,1],[81,1]],[[86,3],[85,.5],[83,.5]],[[86,4]]];
function flute(bus,t,m,d,v){const f=mf(m),O=AC.createOscillator(),O2=AC.createOscillator(),L=AC.createOscillator(),LG=AC.createGain(),G2=AC.createGain(),F=AC.createBiquadFilter(),A=AC.createGain();
  O.type='sine';O.frequency.value=f;O2.type='triangle';O2.frequency.value=f*2;G2.gain.value=.1;L.frequency.value=5.3;
  LG.gain.setValueAtTime(0,t);LG.gain.linearRampToValueAtTime(f*.007,t+Math.min(.4,d*.6));L.connect(LG);LG.connect(O.frequency);
  F.type='lowpass';F.frequency.value=Math.min(6000,f*5);O.connect(F);O2.connect(G2);G2.connect(F);F.connect(A);A.connect(bus);A.connect(REVIN);
  const e=t+Math.max(.22,d);A.gain.setValueAtTime(.0001,t);A.gain.linearRampToValueAtTime(v,t+.06);A.gain.linearRampToValueAtTime(v*.8,t+.2);A.gain.setValueAtTime(v*.8,e);A.gain.exponentialRampToValueAtTime(.0001,e+.35);
  [O,O2,L].forEach(x=>{x.start(t);x.stop(e+.4);});nz(bus,t,.1,{f:f*2.2,q:1.4,v:v*.22,a:.02});}
function horn(bus,t,m,d,v){for(const dt of[-5,5])osc(bus,t,mf(m),d,{w:'sawtooth',det:dt,v:v/2,a:Math.min(.5,d*.4),cut:700,cut2:1500,rev:1});}
function timp(bus,t,v){osc(bus,t,mf(38),1.1,{f2:mf(38)*.96,v});osc(bus,t,mf(38)*1.5,.6,{v:v*.3});nz(bus,t,.4,{ft:'lowpass',f:400,f2:80,v:v*.5,rev:1});}
function trStep(s,t,bus){const sp=60/72/2,bar=Math.floor(s/8),i=s%8,intro=bar<4,tb=intro?-1:(bar-4)%16,pass=intro?0:Math.floor((bar-4)/16),[bs,ch]=TB[intro?TINTRO[bar]:TPROG[tb]];
  const tones=[bs+12,ch[0],ch[1],ch[2],ch[0]+12,ch[1]+12],pat=[0,1,2,3,4,5,4,2];piano(bus,t,tones[pat[i]],intro?.03:.026,1.8);
  if(i===0){ch.forEach(m=>strings(bus,t,m,sp*8.4,intro?.035:.045));osc(bus,t,mf(bs-12),sp*8,{w:'sawtooth',v:.05,a:.5,cut:380,rev:1});osc(bus,t,mf(bs),sp*8,{w:'triangle',v:.04,a:.5});
    if(!intro){let b=0;for(const[m,du] of TMEL[tb]){if(m){flute(bus,t+b*2*sp,m,du*2*sp*.96,.085);if(pass%2===1&&tb>=8)horn(bus,t+b*2*sp,m-12,du*2*sp*.95,.03);}b+=du;}
      if(tb>=12||(pass>0&&tb>=4&&tb<8)){horn(bus,t,ch[0]-12,sp*8,.03);horn(bus,t,ch[2]-12,sp*8,.025);}
      if(tb===0||tb===8)timp(bus,t,.32);if(tb===14)timp(bus,t,.4);}}
  if(!intro&&tb%4===3&&i>=6){timp(bus,t,.16);timp(bus,t+sp/2,.18);}
  if(!intro&&tb===13&&i===4)nz(bus,t,sp*4.2,{ft:'highpass',f:5000,v:.09,a:sp*3.8,rev:1});
  return sp;}
window.BGM_X=window.BGM_X||{};window.BGM_X.treasure=trStep;

/* ---------- 鉱石（持っている一覧・図鑑） ---------- */
function ores(tab,sel){sfx('tap');const t=sv();tab=tab||'own';const disc=MK.filter(k=>t.got[k]>0).length;
  const card=(k,i,own,on)=>`<button class="orC${on?' on':''}" style="--c:${RAR[MATS[k].r].c}" onclick="TRS.ores('dex','${k}')">${i!==undefined?`<b class="no">No.${i+1}</b>`:''}${rb(k)}<img src="${icon(k)}" alt=""><span>${MATS[k].n}</span>${own?`<em>×${t.m[k]}</em>`:''}</button>`;
  const tabs=`<div class="orT"><button class="${tab==='own'?'on':''}" onclick="TRS.ores('own')">持っている鉱石</button><button class="${tab==='dex'?'on':''}" onclick="TRS.ores('dex')">鉱石図鑑　${disc}/${MK.length}</button></div>`;
  let body;
  if(tab==='own'){const L=MK.filter(k=>t.m[k]>0);body=L.length?`<div class="orG">${L.map(k=>card(k,undefined,true)).join('')}</div>`:`<div class="ms">まだ鉱石を持っていません。<br>×印や隕石を探そう！</div>`;}
  else{const k=sel&&MATS[sel]&&t.got[sel]>0?sel:null;
    body=`<div class="orD">${k?`<img src="${icon(k)}" alt=""><div><b>${MATS[k].n}</b>${rb(k)}<p>${MATS[k].s}</p><small>とれる場所：${MATS[k].t}<br>これまでに集めた数：${t.got[k]}　／　持っている数：${t.m[k]}</small></div>`:`<div class="orH">見つけた鉱石をタップすると、くわしく見られます<br>レアリティ：${RAR.map((q,i)=>`<i class="trR" style="--c:${q.c}">${q.k}</i>`).join(' ')}</div>`}</div>
      <div class="orG">${MK.map((k2,i)=>t.got[k2]>0?card(k2,i,false,k2===k):`<div class="orC un"><b class="no">No.${i+1}</b><span class="q">？</span><span>？？？</span></div>`).join('')}</div>`;}
  modal(pnl('鉱石','',tabs+body,`<button class="obtn" onclick="closeModal()">とじる</button>`));}

/* ---------- 宝探しを開く・閉じる ---------- */
function open(){if(TR.on)return;if(typeof R==='undefined'||!R.ready||!AV.obj){toast('準備中です。少し待ってからもう一度ためしてね');return;}
  try{closeMenu();}catch(e){}css();sv();slots();const L=hud();
  // 描画の道具（renderer）は2回目から使い回す：シェーダーを作り直さないので、入る時のかくつきが減る
  let c,rd;const K=TR.keep;TR.keep=null;if(K){try{if(!K.rd.getContext().isContextLost()){c=K.cv;rd=K.rd;}else{K.rd.dispose();}}catch(e){}}
  if(!rd){c=document.createElement('canvas');try{rd=new THREE.WebGLRenderer({canvas:c,antialias:true,powerPreference:'high-performance'});}catch(e){toast('3D表示を開けませんでした');return;}}
  L.insertBefore(c,L.firstChild);
  const G=gfx();rd.setPixelRatio(gfxPR());rd.outputEncoding=THREE.sRGBEncoding;rd.toneMapping=THREE.ACESFilmicToneMapping;rd.toneMappingExposure=1.02;rd.shadowMap.enabled=G.sh>0;rd.shadowMap.type=THREE.PCFShadowMap;
  Object.assign(TR,{on:true,rd,cv:c,sc:new THREE.Scene(),cam:new THREE.PerspectiveCamera(50,1,.1,320),clock:new THREE.Clock(),x:SPAWN[0],z:SPAWN[1],ang:PI,yaw:0,tyaw:0,phi:1.08,dist:7.2,tdist:7.2,tg:new V3(SPAWN[0],1.3,SPAWN[1]),busy:0,swing:0,joy:null,near:null,nearK:'',chk:0,t0:now()});
  TR.prev={x:AV.x,z:AV.z,ang:AV.ang};
  try{buildArea();}catch(e){console.warn(e);toast('エリアの作成に失敗：'+e.message);}
  R.sc.remove(AV.obj);TR.sc.add(AV.obj);AV.obj.position.set(TR.x,0,TR.z);AV.obj.rotation.y=TR.ang;AV.joy=null;
  const t=sv(),n=now();for(const sl of t.s){hid(sl);if((sl.at||0)<=n)spawnVis(sl,false);}
  bindCam();R.paused=true;document.body.classList.add('trOn');L.classList.add('on');resize();toolHUD();sfx('open');try{if(!SY_MUTE)bgmPlay('treasure');}catch(e){}
  addEventListener('resize',resize);addEventListener('gameresize',resize);loop();
  if(!t.seen){t.seen=1;persist();setTimeout(tutorial,500);}else hint('×印と隕石を探そう。東西南北にいろんな場所があるよ',5);}
function unpose(){try{const B=bones();['Spine','Spine1','RightArm','RightForeArm','RightHand','LeftArm','LeftForeArm','LeftHand'].forEach(n=>{const b=B[n];if(!b)return;const u=b.userData;if(u._w&&b.quaternion.equals(u._w))b.quaternion.copy(u._b);delete u._w;delete u._b;});}catch(e){}}
function close(){if(!TR.on)return;TR.on=false;cancelAnimationFrame(TR.raf);TR.act=null;unpose();if(TR.toolObj){TR.sc.remove(TR.toolObj);TR.toolObj=null;}
  if(AV.obj){TR.sc.remove(AV.obj);R.sc.add(AV.obj);AV.x=TR.prev.x;AV.z=TR.prev.z;AV.ang=TR.prev.ang;AV.obj.position.set(AV.x,0,AV.z);AV.obj.rotation.y=AV.ang;}
  const t=sv();t.s.forEach(s=>{delete s.g;delete s.fx;delete s.body;delete s.hp;delete s.age;delete s.fall;});persist();
  removeEventListener('resize',resize);removeEventListener('gameresize',resize);
  // 形と画像はすてる（メモリ）。シェーダーは残して次に入る時に使い回す
  try{TR.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];for(const m of ms)for(const k in m){const v=m[k];if(v&&v.isTexture)v.dispose();}});TR.rd.renderLists.dispose();}catch(e){}
  TR.cv.remove();TR.keep={rd:TR.rd,cv:TR.cv};TR.sc=null;TR.rd=null;TR.parts=[];
  const L=$q('#trv');if(L)L.classList.remove('on');document.body.classList.remove('trOn');try{closeModal();}catch(e){}
  R.paused=false;try{R.clock.getDelta();R.rd.shadowMap.needsUpdate=true;}catch(e){}sfx('open');try{if(!SY_MUTE)bgmPlay('room');}catch(e){}}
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
function equip(){sfx('tap');const t=sv();
  const dz=`<div class="tlDs">${['sh','px'].map(k=>`<div class="tlD"><img src="${toolIcon(k,1)}" alt=""><span><b class="dia">ダイヤの${TOOLS[k].n}</b><br><small>${k==='sh'?'掘った時':'隕石をくだいた時'}、金・虹の鉱石が2倍出やすい</small></span>${t.dk[k]?'<em class="tlHave">持っている</em>':`<button class="gbtn" onclick="TRS.diaAsk('${k}')">ダイヤ${DIA_TOOL}で交換</button>`}</div>`).join('')}</div>`;
  modal(pnl('装備','使う道具をえらぼう',`<div class="tlS">${['sh','px'].map(k=>`<button class="${t.tool===k?'on':''}" onclick="TRS.setTool('${k}')"><img src="${toolIcon(k)}" alt=""><span>${tName(k)}</span><small>${TOOLS[k].d}</small>${t.tool===k?'<em>装備中</em>':''}</button>`).join('')}</div>${dz}`,`<button class="obtn" onclick="closeModal()">とじる</button>`));}
function setTool(k,quiet){const t=sv();if(t.tool!==k){t.tool=k;persist();toolHUD();}if(!quiet){sfx('swap');closeModal();msg(tName(k)+'を装備した',toolIcon(k));}}
function diaHave(){try{return dias();}catch(e){return +save.dia||0;}}
// 交換は2回たしかめる：diaAsk（内容）→ diaAsk2（本当に？）→ diaBuy
function diaAsk(k){k=k==='px'?'px':'sh';sfx('tap');const n=diaHave();modal(pnl('ダイヤの'+TOOLS[k].n,'',`<div class="ms" style="line-height:1.9"><div class="tlD"><img src="${toolIcon(k,1)}" alt=""></div>ダイヤ <b style="color:#8ae8ff">${DIA_TOOL}個</b> で、${TOOLS[k].n}を<br>ダイヤの${TOOLS[k].n}にかえますか？<br><small>${k==='sh'?'掘った時':'隕石をくだいた時'}、金・虹の鉱石が出る確率が2倍になります（ずっと使えます）<br>持っているダイヤ：${n}個</small></div>`,
  `<button class="obtn" onclick="TRS.equip()">やめる</button><button class="gbtn" onclick="TRS.diaAsk2('${k}')">交換する</button>`));}
function diaAsk2(k){k=k==='px'?'px':'sh';sfx('tap');const n=diaHave();if(n<DIA_TOOL){diaBuy(k);return;}modal(pnl('最後の確認','',`<div class="ms" style="line-height:1.9">本当に交換しますか？<br>ダイヤが <b style="color:#8ae8ff">${n}個 → ${n-DIA_TOOL}個</b> になります。<br><small>交換したあとは、元にもどせません</small></div>`,
  `<button class="obtn" onclick="TRS.equip()">やめる</button><button class="gbtn" onclick="TRS.diaBuy('${k}')">はい、交換する</button>`));}
function diaBuy(k){k=k==='px'?'px':'sh';const t=sv();if(t.dk[k]){equip();return;}if(diaHave()<DIA_TOOL){sfx('miss');msg('ダイヤが足りません');try{closeModal();setTimeout(openDiaShop,400);}catch(e){}return;}
  save.dia=diaHave()-DIA_TOOL;t.dk[k]=1;persist();try{xfNow();}catch(e){}try{hudAvatar();}catch(e){}if(TR.on){setToolObj();toolHUD();}sfx('win');closeModal();msg('ダイヤの'+TOOLS[k].n+'を手に入れた！金・虹の鉱石が出やすくなった',toolIcon(k,1));}

/* ---------- 採取 ---------- */
const NEED={x:'sh',m:'px'},VERB={x:'掘る',m:'くだく'},REACH={x:1.75,m:2.25};
function act(){if(!TR.on||modalOn())return;if(TR.act||performance.now()<(TR.bu||0))return;const p=TR.near;
  if(!p){if(TR.nearK==='shop')return shop();if(TR.nearK==='home')return close();hint('近くに採取ポイントがありません',2);sfx('miss');return;}
  const t=sv(),need=NEED[p.ty];if(t.tool!==need){setTool(need,true);msg(tName(need)+'に持ちかえた',toolIcon(need));sfx('swap');}
  const A=ANIM[need],ms=A.T*1000;TR.bu=performance.now()+ms;TR.act={tool:need,t0:performance.now()};TR.ang=Math.atan2(p.g.position.x-TR.x,p.g.position.z-TR.z);
  if(need==='px')setTimeout(()=>TR.on&&dsfx('swish'),ms*.42);
  setTimeout(()=>hitPoint(p),ms*A.hit);
  if(need==='sh')setTimeout(()=>{if(!TR.on)return;const q=tipPos();burst(q.x,q.y+.1,q.z,'#c89a6a',12,1.4,3.4);burst(q.x,q.y+.1,q.z,'#8a6a4a',6,1,3);dsfx('toss');},ms*A.toss);}
function hitPoint(p){if(!TR.on||!p.g)return;const x=p.g.position.x,z=p.g.position.z,q=tipPos();p.hp--;
  if(p.ty==='x'){burst(q.x,.15,q.z,'#c89a6a',14,1.6,2.6);burst(q.x,.15,q.z,'#ffd27a',3,1,2);dsfx('dig');p.body.scale.setScalar(Math.max(.7,p.body.scale.x-.12));}
  else{burst(q.x,Math.max(.6,q.y),q.z,'#ffb060',14,2.6,2.6);burst(q.x,Math.max(.6,q.y),q.z,'#fff0c0',6,3,2);dsfx('pick');p.shake=.3;TR.shake=.15;}
  try{if(navigator.vibrate)navigator.vibrate(18);}catch(e){}
  if(p.hp<=0)collect(p);}
function collect(p){const t=sv(),d=drops(p.ty),x=p.g.position.x,z=p.g.position.z;burst(x,.6,z,'#ffe9b0',16,2.4,3.2);if(p.ty==='m')dsfx('crumble');const nw=[],full=[];
  for(const k in d){if(!(t.got[k]>0))nw.push(k);if((t.m[k]||0)+d[k]>MMAX)full.push(k);t.m[k]=Math.min(MMAX,(t.m[k]||0)+d[k]);t.got[k]=Math.min(999999,(t.got[k]||0)+d[k]);}
  const cfg=SLOT[p.ty],old=p.c;dropVis(p);p.c=freeC(p.ty,t.s,old);const wv=p.ty==='m'?t.s.filter(s=>s.ty==='m'&&s!==p&&!s.g&&(s.at||0)>now()).map(s=>s.at):[];p.at=wv.length?Math.min(...wv):now()+rnd(cfg.d[0],cfg.d[1])*1000;persist();
  const best=Math.max(...Object.keys(d).map(k=>MATS[k].r));sfx(best>=3?'win':'buff');let i=0;for(const k in d){setTimeout(()=>msg(`${rb(k)} ${MATS[k].n} ×${d[k]}`,icon(k)),i*260);i++;}full.forEach((k,j)=>setTimeout(()=>msg(`${MATS[k].n}は${MMAX}個までしか持てません`,icon(k)),i*260+j*300));
  nw.forEach((k,j)=>setTimeout(()=>{msg(`新しい鉱石「${MATS[k].n}」を図鑑に登録！`,icon(k));sfx('summon');},900+j*500));matsHUD(d);}

/* ---------- 家具交換所 ---------- */
function shop(){if(!TR.on)return;sfx('open');thumbs(TR.rd);renderShop();}
function renderShop(){const t=sv();const own=k=>save.furn.filter(f=>f.k===k).length;
  const L=FK.filter(k=>!FURN[k].hide).map(k=>{const F=FURN[k],C=costOf(F),ok=Object.keys(C).every(m=>t.m[m]>=C[m]),n=own(k);
    return `<div class="frI${F.rare?' frRare':''}">${thumbHTML(k)}<div class="tx"><b>${F.rare?'<i class="trR" style="--c:#ff9cf0">レア</i>':''}${F.n}</b>${n?`<small class="frOwn">持っている：${n}</small>`:''}<small>${F.d}</small><div class="frC">${Object.keys(C).length?Object.keys(C).map(m=>chip(m,t.m[m],C[m])).join(''):'<span class="frFree">無料</span>'}</div></div><div class="frB"><button class="gbtn" ${ok?'':'disabled'} onclick="TRS.buy('${k}')">交換</button></div></div>`;}).join('');
  modal(pnl('家具交換所',FREE?'家具はレアな家具もふくめて、すべて無料で交換できます':'集めた素材と、すてきな家具を交換できます',`${FREE?'':`<div class="frMat">${MK.map(k=>`<span class="trChip"><img src="${icon(k)}" alt="">${t.m[k]}</span>`).join('')}</div>`}<div class="frL">${L}</div>`,`<button class="obtn" onclick="closeModal()">とじる</button>`));}
function buy(k){const t=sv(),F=FURN[k];if(!F)return;const C=costOf(F);if(!Object.keys(C).every(m=>t.m[m]>=C[m])){sfx('miss');msg('素材が足りません');return;}
  for(const m in C)t.m[m]-=C[m];save.furn.push({k,on:0});persist();sfx('win');matsHUD();
  const sc=$q('#modal .frL')?$q('#modal .frL').scrollTop:0;renderShop();const l=$q('#modal .frL');if(l)l.scrollTop=sc;msg(`${F.n}を手に入れた！`,THUMB[k]);matsHUD();setTimeout(()=>msg('スマホの「もようがえ」で部屋に置けます'),700);}

/* ---------- 毎フレーム ---------- */
function collide(){const r=.3;let d=Math.hypot(TR.x,TR.z);if(d>AR){TR.x*=AR/d;TR.z*=AR/d;}
  const obs=OBST.slice();for(const s of sv().s)if(s.g&&s.ty==='m')obs.push([s.g.position.x,s.g.position.z,.95]);
  for(const[cx,cz,cr] of obs){const dx=TR.x-cx,dz2=TR.z-cz,dd=Math.hypot(dx,dz2),R2=cr+r;if(dd<R2&&dd>1e-4){TR.x=cx+dx/dd*R2;TR.z=cz+dz2/dd*R2;}}}
function groundY(x,z){return Math.hypot(x-ALT[0],z-ALT[1])<ALT_R+.6?.12:Math.hypot(x-RUIN[0],z-RUIN[1])<4.0?.25:Math.hypot(x-RUIN[0],z-RUIN[1])<5.6?.18:0;}
function step(dt){const K=AV.keys||{};let jx=0,jy=0;if(TR.joy){jx=TR.joy.x;jy=TR.joy.y;}if(K.a||K.arrowleft)jx-=1;if(K.d||K.arrowright)jx+=1;if(K.w||K.arrowup)jy-=1;if(K.s||K.arrowdown)jy+=1;
  if(performance.now()<(TR.bu||0)||modalOn()){jx=jy=0;}
  const m=Math.min(1,Math.hypot(jx,jy)),mv=m>.15;
  if(mv){const fx=-Math.sin(TR.yaw),fz=-Math.cos(TR.yaw),rx=Math.cos(TR.yaw),rzz=-Math.sin(TR.yaw);let dx=rx*jx-fx*jy,dz=rzz*jx-fz*jy;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
    const sp=AV_SP*1.15;TR.x+=dx*sp*m*dt;TR.z+=dz*sp*m*dt;let da=Math.atan2(dx,dz)-TR.ang;da=Math.atan2(Math.sin(da),Math.cos(da));TR.ang+=da*Math.min(1,dt*10);if(AV.walkA)AV.walkA.timeScale=.6+.6*m;}
  collide();const y=groundY(TR.x,TR.z);
  AV.wW+=((mv?1:0)-AV.wW)*Math.min(1,dt*(mv?8:16));if(AV.wW<.01)AV.wW=0;if(AV.walkA)AV.walkA.setEffectiveWeight(AV.wW);
  if(AV.mix)AV.mix.update(dt);if(AV.sw){const c=Math.cos((AV.walkA.time/AV.dur-.22)*PI*2)*AV.wW*.3,tq=AV._tq||(AV._tq=new THREE.Quaternion());for(const w of AV.sw){tq.setFromAxisAngle(w.ax,c*w.sg);w.b.quaternion.copy(w.q0).premultiply(tq);}}
  AV.obj.position.set(TR.x,y,TR.z);let da=TR.ang-AV.obj.rotation.y;da=Math.atan2(Math.sin(da),Math.cos(da));AV.obj.rotation.y+=da*Math.min(1,dt*14);
  pose();}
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
  const ph=TR.phi,dx=Math.sin(TR.yaw)*Math.sin(ph),dy=Math.cos(ph),dz=Math.cos(TR.yaw)*Math.sin(ph);let k=TR.dist;{const a=dx*dx+dz*dz,b=2*(TR.tg.x*dx+TR.tg.z*dz),c=TR.tg.x*TR.tg.x+TR.tg.z*TR.tg.z-(AR-1)*(AR-1);if(a>1e-6){const kk=(-b+Math.sqrt(Math.max(0,b*b-4*a*c)))/(2*a);k=Math.max(1.2,Math.min(k,kk));}}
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
  for(const f of save.furn){if(!f.on||f===(RM.car&&RM.car.e))continue;const o=roomF(f.k,f);o.position.set(+f.x||0,0,+f.z||0);o.rotation.y=+f.r||0;o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});RM.g.add(o);RM.objs.push(o);
    const c=[+f.x||0,+f.z||0,FR(f.k)];FURN_CIR.push(c);RM.cir.push(c);o.userData.cr=FR(f.k);o.userData.top=(FURN[f.k].h||2.6)*FS;}
  roomActsT();try{R.rd.shadowMap.needsUpdate=true;}catch(e){}}
// 近づくとボタン：椅子は「座る」、展示ケースは「飾る」
function roomActsT(){if(typeof ROOM_ACTS==='undefined')return;try{if(AV.sit&&AV.sit.g==='t')avStand();}catch(e){}const A=[];let ci=0;
  for(const f of save.furn){if(!f.on||f===(RM.car&&RM.car.e))continue;const F=FURN[f.k],x0=+f.x||0,z0=+f.z||0,r=+f.r||0,cs=Math.cos(r),sn=Math.sin(r),W=(lx,lz)=>[x0+cs*lx+sn*lz,z0-sn*lx+cs*lz];
    if(F.seat)for(const[lx,lz,ly] of F.seat){const[x,z]=W(lx*FS,lz*FS),[sx,sz]=W(lx*FS,FR(f.k)+.36);A.push({g:'t',x,z,y:ly*FS,ang:r,sx,sz,d:FR(f.k)+.75,lab:'座る'});}
    if(F.act==='case'){const j=ci++;A.push({g:'t',x:x0,z:z0,d:FR(f.k)+.8,lab:'飾る',fn:()=>showcase(j)});}}
  ROOM_ACTS.t=A;}
function camIn(o,cp){const u=o.userData;return Math.hypot(cp.x-o.position.x,cp.z-o.position.z)<(u.cr||1)+.25&&cp.y<(u.top||5)+.2;}
function roomTick(){requestAnimationFrame(roomTick);if(!roomOK()||R.paused)return;const t=performance.now()/1000,cp=R.cam&&R.cam.position;for(const o of RM.objs){if(o.userData.tick)o.userData.tick(t);if(cp){const v=!camIn(o,cp);if(o.visible!==v)o.visible=v;}}if(RM.car){carryStep(t);}}
function validAt(x,z,r,self){if(Math.abs(x)>9.55-r||Math.abs(z)>9.55-r)return false;if(Math.hypot(x,z)<1.75+r+.1)return false;if(x>-8.3&&x<-4.1&&z>7.4)return false;
  for(const[x0,x1,z0,z1] of FURN_COLS)if(x>x0-r&&x<x1+r&&z>z0-r&&z<z1+r)return false;
  for(const c of FURN_CIR){if(c===self)continue;if(Math.hypot(x-c[0],z-c[1])<c[2]+r-.05)return false;}return true;}
function deco(){if(!roomOK()){toast('部屋の準備中です');return;}try{closeMenu();}catch(e){}css();sv();if(RM.car)return;sfx('open');thumbs(R.rd);renderDeco();}
function renderDeco(){const kinds=FK.filter(k=>save.furn.some(f=>f.k===k)),placed=save.furn.filter(f=>f.on).length;
  const own=kinds.length?`<div class="psub" style="margin-bottom:calc(1*var(--vh))">部屋に置いている家具：${placed}/${FMAX}</div><div class="frL">${kinds.map(k=>{const all=save.furn.filter(f=>f.k===k),on=all.filter(f=>f.on).length;
      return `<div class="frI">${thumbHTML(k)}<div class="tx"><b>${FURN[k].n}</b><small>${FURN[k].d}</small><small class="frOwn">部屋に ${on} ／ 持っている ${all.length}</small></div><div class="frB">${on<all.length?`<button class="gbtn" ${placed>=FMAX?'disabled':''} onclick="TRS.place('${k}')">置く</button>`:''}${on?`<button class="obtn" onclick="TRS.move('${k}')">動かす</button><button class="obtn" onclick="TRS.store('${k}')">しまう</button>`:''}${k==='case'&&on?`<button class="gbtn" onclick="TRS.showcase()">飾る</button>`:''}</div></div>`;}).join('')}</div>`
    :`<div class="psub" style="line-height:1.7">交換した家具はまだありません。ドアの「<b class="gt">宝探し</b>」で素材を集めて、<b class="gt">家具交換所</b>で交換しよう！</div>`;
  const base=hasBase()?`<div class="psub" style="margin:calc(1.6*var(--vh)) 0 calc(1*var(--vh))">最初からある家具</div><div class="frL">${BASEF_K.map(k=>{const B=BASEF[k],st=baseFurnState(k);
      return `<div class="frI">${THUMB['b_'+k]?`<img class="th" src="${THUMB['b_'+k]}" alt="">`:''}<div class="tx"><b>${B.n}</b><small>${B.d}</small><small class="frOwn">${st.on?'部屋に置いています':'しまっています'}</small></div><div class="frB">${st.on?`<button class="obtn" onclick="TRS.bmove('${k}')">動かす</button><button class="obtn" onclick="TRS.bstore('${k}')">しまう</button>`:`<button class="gbtn" onclick="TRS.bmove('${k}')">置く</button>`}${(st.on&&(st.x!==B.home[0]||st.z!==B.home[1]||st.r!==B.home[2]))||!st.on?`<button class="obtn" onclick="TRS.bhome('${k}')">元の場所</button>`:''}</div></div>`;}).join('')}</div>`:'';
  modal(pnl('もようがえ','',own+base,`<button class="obtn" onclick="closeModal()">とじる</button>${kinds.length?'':'<button class="gbtn" onclick="closeModal();openTreasure()">宝探しへ</button>'}`));}
function showcase(i){const cs=save.furn.filter(f=>f.k==='case'&&f.on);if(!cs.length)return;sfx('tap');const t=sv();
  if(i===undefined&&cs.length===1)i=0;
  if(i===undefined){modal(pnl('どのケースに飾る？','',`<div class="frL">${cs.map((f,j)=>`<div class="frI"><img class="th" src="${f.o?icon(f.o):THUMB.case||''}" alt=""><div class="tx"><b>展示ケース ${j+1}</b><small>${f.o?MATS[f.o].n+'を飾っています':'まだ何も飾っていません'}</small></div><div class="frB"><button class="gbtn" onclick="TRS.showcase(${j})">選ぶ</button></div></div>`).join('')}</div>`,`<button class="obtn" onclick="TRS.deco()">もどる</button>`));return;}
  const f=cs[i];if(!f)return;const L=MK.filter(k=>t.got[k]>0);
  modal(pnl('飾る鉱石を選ぶ',cs.length>1?`展示ケース ${i+1}`:'見つけたことのある鉱石を飾れます（鉱石はへりません）',L.length?`<div class="orG">${L.map(k=>`<button class="orC${f.o===k?' on':''}" style="--c:${RAR[MATS[k].r].c}" onclick="TRS.setCase(${i},'${k}')">${rb(k)}<img src="${icon(k)}" alt=""><span>${MATS[k].n}</span></button>`).join('')}</div>`:'<div class="ms">まだ鉱石を見つけていません。<br>宝探しで鉱石を集めよう！</div>',
    `${f.o?`<button class="obtn" onclick="TRS.setCase(${i},'')">外す</button>`:''}<button class="obtn" onclick="TRS.deco()">もどる</button>`));}
function setCase(i,k){const f=save.furn.filter(f=>f.k==='case'&&f.on)[i];if(!f)return;if(k&&MATS[k])f.o=k;else delete f.o;persist();roomSync();closeModal();sfx(k?'buff':'tap');msg(k?`${MATS[k].n}を飾った！`:'展示ケースを空にした',k?icon(k):undefined);}
function nearestPlaced(k){let b=null,bd=1e9;for(const f of save.furn){if(f.k!==k||!f.on)continue;const d=Math.hypot((f.x||0)-AV.x,(f.z||0)-AV.z);if(d<bd){bd=d;b=f;}}return b;}
function place(k){if(save.furn.filter(f=>f.on).length>=FMAX){msg(`部屋に置けるのは${FMAX}個までです`);return;}const e=save.furn.find(f=>f.k===k&&!f.on);if(!e)return;closeModal();startCarry(e,null);}
function move(k){const e=nearestPlaced(k);if(!e)return;closeModal();startCarry(e,{x:e.x,z:e.z,r:e.r});}
function store(k){const e=nearestPlaced(k);if(!e)return;e.on=0;delete e.x;delete e.z;delete e.r;persist();roomSync();sfx('swap');renderDeco();msg(`${FURN[k].n}をしまった`);}
function startCarry(e,orig){const o=roomF(e.k,e);o.traverse(m=>{if(m.isMesh)m.castShadow=true;});R.sc.add(o);const rg=new THREE.Mesh(new THREE.RingGeometry(FURN[e.k].r,FURN[e.k].r+.04,48),new THREE.MeshBasicMaterial({color:0x7aff9a,transparent:true,opacity:.8,depthWrite:false}));rg.rotation.x=-PI/2;rg.position.y=.03/FS;o.add(rg);
  RM.car={e,o,rg,orig,rot:orig?orig.r||0:Math.round(((AV.ang+PI)%(PI*2))/(PI/4))*(PI/4),ok:false};roomSync();bar();sfx('tap');}
function carryStep(t){const c=RM.car,B=c.b&&BASEF[c.b],r=B?Math.max(B.w,B.dp)/2:FR(c.e.k),d=1.0+r;const x=AV.x+Math.sin(AV.ang)*d,z=AV.z+Math.cos(AV.ang)*d;c.x=x;c.z=z;c.o.position.set(x,B&&B.flat?.01:.04+Math.sin(t*4)*.03,z);c.o.rotation.y=c.rot;c.ok=B?validBase(c.b,x,z,c.rot):validAt(x,z,r,null);c.rg.material.color.set(c.ok?0x7aff9a:0xff6a6a);c.rg.material.opacity=.55+Math.sin(t*6)*.25;
  const s=$q('#decoBar span');if(s){const tx=c.ok?'歩いて場所を決めよう':'ここには置けません';if(s.textContent!==tx){s.textContent=tx;s.classList.toggle('ng',!c.ok);}}if(c.o.userData.tick)c.o.userData.tick(t);}
function bar(){let b=$q('#decoBar');if(!b){b=document.createElement('div');b.id='decoBar';const g=$q('#game')||document.body;g.appendChild(b);}
  b.innerHTML=`<span>歩いて場所を決めよう</span><button class="obtn" onclick="TRS.rot()">回す</button><button class="gbtn" onclick="TRS.drop()">ここに置く</button><button class="obtn" onclick="TRS.cancel()">${RM.car&&RM.car.orig?'もどす':'やめる'}</button>`;b.classList.add('on');}
function rot(){if(!RM.car)return;RM.car.rot+=PI/4;sfx('tap');}
function drop(){const c=RM.car;if(!c)return;if(!c.ok){sfx('miss');msg('ここには置けません（壁・召喚台・ほかの家具から離してね）');return;}
  if(c.b){save.furnB=save.furnB&&typeof save.furnB==='object'?save.furnB:{};save.furnB[c.b]={on:1,x:+c.x.toFixed(2),z:+c.z.toFixed(2),r:+(c.rot%(PI*2)).toFixed(3)};endCarry();persist();sfx('buff');msg(BASEF[c.b].n+'を置いた！',THUMB['b_'+c.b]);return;}
  c.e.on=1;c.e.x=+c.x.toFixed(2);c.e.z=+c.z.toFixed(2);c.e.r=+(c.rot%(PI*2)).toFixed(3);endCarry();persist();sfx('buff');msg(FURN[c.e.k].n+'を置いた！',THUMB[c.e.k]);}
function cancel(){const c=RM.car;if(!c)return;if(c.orig&&c.e){Object.assign(c.e,c.orig);c.e.on=1;}endCarry();sfx('tap');}
function endCarry(){const c=RM.car;RM.car=null;if(c){if(c.b){c.o.remove(c.rg);c.rg.geometry.dispose();c.o.position.y=0;}else{R.sc.remove(c.o);c.o.traverse(m=>{if(m.geometry)m.geometry.dispose();});}}const b=$q('#decoBar');if(b)b.classList.remove('on');if(hasBase())baseFurnApply();roomSync();}
/* ---- 最初からある家具（本棚・ソファなど。index.html の BASEF）を動かす・しまう ---- */
function validBase(k,x,z,r){const B=BASEF[k],hw=B.w/2,hd=B.dp/2,cs=Math.cos(r),sn=Math.sin(r);
  for(const[a,b] of[[-hw,-hd],[hw,-hd],[-hw,hd],[hw,hd]]){const wx=x+cs*a+sn*b,wz=z-sn*a+cs*b;if(Math.abs(wx)>9.9||Math.abs(wz)>9.9)return false;}
  if(B.flat){const lx=cs*(-x)-sn*(-z),lz=sn*(-x)+cs*(-z);const qx=Math.max(-hw,Math.min(hw,lx)),qz=Math.max(-hd,Math.min(hd,lz));return Math.hypot(lx-qx,lz-qz)>1.9;}
  for(const c of baseFurnCircles(k,x,z,r)){const[cx,cz,cr]=c;if(Math.hypot(cx,cz)<1.75+cr+.1)return false;if(cx>-8.3-cr&&cx<-4.1+cr&&cz>7.4-cr)return false;
    for(const o of FURN_CIR)if(Math.hypot(cx-o[0],cz-o[1])<o[2]+cr-.05)return false;}return true;}
function bmove(k){if(!hasBase()||RM.car)return;const B=BASEF[k];if(!B||!B.o)return;closeModal();const st=baseFurnState(k);baseFurnApply(k);baseShow(B.o,true);
  const rg=new THREE.Mesh(new THREE.PlaneGeometry(B.w+.12,B.dp+.12),new THREE.MeshBasicMaterial({color:0x7aff9a,transparent:true,opacity:.35,depthWrite:false}));rg.rotation.x=-PI/2;rg.position.y=.03;B.o.add(rg);
  RM.car={b:k,o:B.o,rg,orig:st.on?st:null,rot:st.on?st.r:Math.round(((AV.ang+PI)%(PI*2))/(PI/4))*(PI/4),ok:false};roomSync();bar();sfx('tap');}
function bstore(k){if(!hasBase()||RM.car)return;const st=baseFurnState(k);save.furnB=save.furnB&&typeof save.furnB==='object'?save.furnB:{};save.furnB[k]={on:0,x:st.x,z:st.z,r:st.r};persist();baseFurnApply();sfx('swap');renderDeco();msg(`${BASEF[k].n}をしまった`);}
function bhome(k){if(!hasBase()||RM.car)return;const B=BASEF[k],h=B.home;
  baseFurnApply(k);const ok=validBase(k,h[0],h[1],h[2]);baseFurnApply();if(!ok){sfx('miss');msg('元の場所にほかの家具があります。先に動かしてね');return;}
  if(save.furnB)delete save.furnB[k];persist();baseFurnApply();sfx('buff');renderDeco();msg(`${B.n}を元の場所にもどした`);}
addEventListener('keydown',e=>{if(!RM.car||modalOn())return;const k=e.key.toLowerCase();if(k==='r'){rot();}else if(k==='enter'){drop();}else if(k==='escape'){cancel();}});

window.TRS={open,close,equip,setTool,diaAsk,diaAsk2,diaBuy,buy,shop,ores,deco,showcase,setCase,place,move,store,rot,drop,cancel,roomSync,bmove,bstore,bhome,_:{TR,RM,CAND,FURN,sv,slots,thumbs,THUMB,OBST,TREES,H:{M,mk,rod,rbox,rockGeo,glowS,FMat,rainbowTex,cv,FS}}};
})();
