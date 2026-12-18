(function(){

/* ══ RENDERER PBR ══ */
const canvas=document.getElementById('c');
const LOWQ=/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)||('ontouchstart' in window);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
// Claritate: rezoluție nativă (până la 2×) pe orice ecran; scade singură doar dacă jocul se încetinește (vezi bucla)
const PR_MAX=Math.min(window.devicePixelRatio||1,2),PR_MIN=LOWQ?1.25:1.5;
let curPR=PR_MAX;
renderer.setPixelRatio(curPR);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.15;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.setClearColor(0x4a7fc0);
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(0x4a7fc0,0.0095); // ceață mai rară = priveliște clară
const camera=new THREE.PerspectiveCamera(75,1,0.05,120);
camera.position.set(16,5,16);

/* ══ LUMINI PBR ══ */
const ambLight=new THREE.AmbientLight(0xc8d8f8,.55); scene.add(ambLight);
const sunLight=new THREE.DirectionalLight(0xfff4dd,2.2);
sunLight.position.set(30,50,20);
sunLight.castShadow=true;
sunLight.shadow.mapSize.width=2048;
sunLight.shadow.mapSize.height=2048;
sunLight.shadow.camera.near=0.5;
sunLight.shadow.camera.far=120;
sunLight.shadow.camera.left=-40;
sunLight.shadow.camera.right=40;
sunLight.shadow.camera.top=40;
sunLight.shadow.camera.bottom=-40;
sunLight.shadow.bias=-0.001;
sunLight.shadow.normalBias=0.02;
scene.add(sunLight);
const moonLight=new THREE.DirectionalLight(0x2040c8,.35); moonLight.position.set(-30,40,-20); scene.add(moonLight);
const hemiLight=new THREE.HemisphereLight(0x88bbff,0x4a3010,.6); scene.add(hemiLight);

/* ══ SKYBOX PROCEDURAL ══ */
const SKY_VERTS=`
varying vec3 vWorldPos;
void main(){vec4 wp=modelMatrix*vec4(position,1.);vWorldPos=wp.xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SKY_FRAGS=`
uniform vec3 topColor;uniform vec3 botColor;uniform float offset;uniform float exponent;
varying vec3 vWorldPos;
void main(){float h=normalize(vWorldPos+vec3(0.,offset,0.)).y;gl_FragColor=vec4(mix(botColor,topColor,max(pow(max(h,0.),exponent),0.)),1.);}`;
const skyGeo=new THREE.SphereGeometry(110,16,8);
const skyMat=new THREE.ShaderMaterial({uniforms:{topColor:{value:new THREE.Color(0x1a6ad4)},botColor:{value:new THREE.Color(0x8abcf8)},offset:{value:18},exponent:{value:.55}},vertexShader:SKY_VERTS,fragmentShader:SKY_FRAGS,side:THREE.BackSide,depthWrite:false});
const skySphere=new THREE.Mesh(skyGeo,skyMat);
scene.add(skySphere);

/* ══ SOARE / LUNA ══ */
const sunGeo=new THREE.SphereGeometry(1.8,12,8);
const sunMatM=new THREE.MeshBasicMaterial({color:0xfff8c0});
const sunMesh=new THREE.Mesh(sunGeo,sunMatM);scene.add(sunMesh);
const moonGeo=new THREE.SphereGeometry(1.2,10,6);
const moonMatM=new THREE.MeshBasicMaterial({color:0xdde8ff});
const moonMesh=new THREE.Mesh(moonGeo,moonMatM);scene.add(moonMesh);

/* ══ TEXTURI HD 128px ══ */
function mkCv(w=128,h=128){const c=document.createElement('canvas');c.width=w*2;c.height=h*2;c.getContext('2d').scale(2,2);return c} // 2× mai fin
function rnd(a,b){return a+Math.random()*(b-a)}
function noiseRect(x,ctx,n,s,a=.5){for(let i=0;i<n;i++){const v=rnd(-s,s)|0;ctx.fillStyle=`rgba(${128+v},${128+v},${128+v},${a})`;ctx.fillRect(rnd(0,128),rnd(0,128),rnd(1,5),rnd(1,5));}}

function tGrass(){
  const c=mkCv(),x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,128,128);
  g.addColorStop(0,'#3d7a28');g.addColorStop(1,'#2d6018');
  x.fillStyle=g;x.fillRect(0,0,128,128);
  for(let i=0;i<200;i++){
    const hue=100+rnd(-15,15),sat=50+rnd(-10,10),lit=35+rnd(-8,8);
    x.fillStyle=`hsla(${hue},${sat}%,${lit}%,.6)`;
    x.fillRect(rnd(0,128),rnd(0,128),rnd(1,4),rnd(3,10));
  }
  // blade highlights
  for(let i=0;i<60;i++){
    x.strokeStyle=`rgba(${100+rnd(0,60)|0},${180+rnd(0,40)|0},${50+rnd(0,30)|0},.35)`;
    x.lineWidth=.8;x.beginPath();
    const px=rnd(0,128),py=rnd(0,128);
    x.moveTo(px,py+6);x.lineTo(px+rnd(-2,2),py);x.stroke();
  }
  return new THREE.CanvasTexture(c)}

function tGrassTop(){
  const c=mkCv(),x=c.getContext('2d');
  x.fillStyle='#4a8f2e';x.fillRect(0,0,128,128);
  // checkerboard subtle
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    if((i+j)%2===0){x.fillStyle='rgba(80,160,40,.15)';x.fillRect(i*16,j*16,16,16);}
  }
  for(let i=0;i<180;i++){
    x.fillStyle=`hsla(${100+rnd(-20,20)},${55+rnd(-10,10)}%,${38+rnd(-8,8)}%,.5)`;
    x.fillRect(rnd(0,128),rnd(0,128),rnd(1,5),rnd(1,5));
  }
  return new THREE.CanvasTexture(c)}

function tDirt(){
  const c=mkCv(),x=c.getContext('2d');
  x.fillStyle='#7a5030';x.fillRect(0,0,128,128);
  for(let i=0;i<250;i++){
    const v=rnd(-18,18)|0;
    x.fillStyle=`rgba(${120+v},${80+v},${45+v},.55)`;
    x.fillRect(rnd(0,128),rnd(0,128),rnd(1,6),rnd(1,6));
  }
  // pebbles
  for(let i=0;i<18;i++){
    x.beginPath();x.arc(rnd(4,124),rnd(4,124),rnd(1.5,4),0,Math.PI*2);
    x.fillStyle=`rgba(${100+rnd(-15,15)|0},${65+rnd(-10,10)|0},${35+rnd(-10,10)|0},.7)`;x.fill();
  }
  return new THREE.CanvasTexture(c)}

function tStone(){
  const c=mkCv(),x=c.getContext('2d');
  x.fillStyle='#808070';x.fillRect(0,0,128,128);
  // ashlar pattern
  const rows=[[0,0],[16,0],[0,16],[16,16]];
  for(let r=0;r<8;r++){const off=(r%2)*16;
    for(let col=-1;col<5;col++){
      const v=rnd(-12,12)|0;
      x.fillStyle=`rgb(${118+v},${108+v},${92+v})`;
      x.fillRect(col*32+off+2,r*16+2,27,12);
      // edge shadow
      x.fillStyle='rgba(0,0,0,.08)';
      x.fillRect(col*32+off+2,r*16+13,27,1);
      x.fillRect(col*32+off+28,r*16+2,1,12);
    }
  }
  noiseRect(0,x,60,15,.2);
  return new THREE.CanvasTexture(c)}

function tWood(){
  const c=mkCv(),x=c.getContext('2d');
  x.fillStyle='#8a5530';x.fillRect(0,0,128,128);
  // grain lines
  for(let i=0;i<20;i++){
    x.strokeStyle=`rgba(${rnd(40,80)|0},${rnd(20,50)|0},${rnd(5,20)|0},.35)`;
    x.lineWidth=rnd(.5,2.5);
    x.beginPath();x.moveTo(0,i*6.4+rnd(-2,2));x.lineTo(128,i*6.4+rnd(-2,2));x.stroke();
  }
  // knot
  x.beginPath();x.arc(64,64,10,0,Math.PI*2);
  x.strokeStyle='rgba(50,25,10,.4)';x.lineWidth=2;x.stroke();
  x.beginPath();x.arc(64,64,5,0,Math.PI*2);
  x.strokeStyle='rgba(40,20,8,.5)';x.lineWidth=1.5;x.stroke();
  noiseRect(0,x,40,10,.15);
  return new THREE.CanvasTexture(c)}

function tHoly(){
  const c=mkCv(),x=c.getContext('2d');
  // cream marble base
  x.fillStyle='#ece4d2';x.fillRect(0,0,128,128);
  for(let i=0;i<12;i++){
    x.beginPath();x.moveTo(rnd(0,128),rnd(0,128));
    x.bezierCurveTo(rnd(0,128),rnd(0,128),rnd(0,128),rnd(0,128),rnd(0,128),rnd(0,128));
    x.strokeStyle=`rgba(180,155,120,${.1+rnd(0,.2)})`;x.lineWidth=rnd(.5,2);x.stroke();
  }
  // engraved gold cross
  const cx=64,cy=64;
  // glow halo
  const grd=x.createRadialGradient(cx,cy,8,cx,cy,40);
  grd.addColorStop(0,'rgba(255,220,80,.25)');grd.addColorStop(1,'rgba(255,220,80,0)');
  x.fillStyle=grd;x.fillRect(0,0,128,128);
  // cross body
  x.fillStyle='rgba(180,120,20,.9)';
  x.fillRect(cx-5,16,10,96); // vertical
  x.fillRect(24,cy-22,80,10); // horizontal
  x.fillRect(32,cy-5,64,4);   // lower horizontal
  // highlight
  x.fillStyle='rgba(255,210,80,.5)';
  x.fillRect(cx-3,18,4,92);
  x.fillRect(26,cy-20,76,4);
  return new THREE.CanvasTexture(c)}

function tBrick(){
  const c=mkCv(),x=c.getContext('2d');
  x.fillStyle='#6a5040';x.fillRect(0,0,128,128);
  for(let r=0;r<8;r++){const off=(r%2)*16;
    for(let col=-1;col<5;col++){
      const rv=rnd(-20,20)|0,gv=rnd(-10,10)|0;
      x.fillStyle=`rgb(${160+rv},${85+gv},${58+gv})`;
      x.fillRect(col*32+off+2,r*16+2,27,12);
      // mortar shadow
      x.fillStyle='rgba(0,0,0,.12)';x.fillRect(col*32+off+2,r*16+13,27,1);
    }
  }
  noiseRect(0,x,80,18,.2);
  return new THREE.CanvasTexture(c)}

function tMarble(){
  const c=mkCv(),x=c.getContext('2d');
  x.fillStyle='#ede8de';x.fillRect(0,0,128,128);
  for(let i=0;i<14;i++){
    x.beginPath();
    let px=rnd(0,128),py=rnd(0,128);
    x.moveTo(px,py);
    for(let j=0;j<3;j++){x.bezierCurveTo(rnd(0,128),rnd(0,128),rnd(0,128),rnd(0,128),rnd(0,128),rnd(0,128));}
    x.strokeStyle=`rgba(${170+rnd(-20,20)|0},${150+rnd(-20,20)|0},${130+rnd(-20,20)|0},${.15+rnd(0,.2)})`;
    x.lineWidth=rnd(.5,2.5);x.stroke();
  }
  // subtle grid lines (travertine)
  x.strokeStyle='rgba(200,185,165,.12)';x.lineWidth=1;
  for(let i=0;i<4;i++){x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32,128);x.stroke();x.beginPath();x.moveTo(0,i*32);x.lineTo(128,i*32);x.stroke();}
  return new THREE.CanvasTexture(c)}

function tSand(){
  const c=mkCv(),x=c.getContext('2d');
  x.fillStyle='#d4aa60';x.fillRect(0,0,128,128);
  for(let i=0;i<300;i++){const v=rnd(-15,15)|0;
    x.fillStyle=`rgba(${210+v},${175+v},${95+v},.4)`;
    x.fillRect(rnd(0,128),rnd(0,128),rnd(1,3),rnd(1,3));
  }
  // ripple lines
  for(let i=0;i<8;i++){
    x.beginPath();x.moveTo(0,i*16+rnd(-3,3));
    x.quadraticCurveTo(64,i*16+rnd(-6,6),128,i*16+rnd(-3,3));
    x.strokeStyle='rgba(180,145,70,.18)';x.lineWidth=.8;x.stroke();
  }
  return new THREE.CanvasTexture(c)}

function tGold(){
  const c=mkCv(),x=c.getContext('2d');
  x.fillStyle='#c89020';x.fillRect(0,0,128,128);
  // checker shine
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    if((i+j)%2===0){const v=rnd(-8,8)|0;x.fillStyle=`rgba(${240+v},${185+v},${40+v},.3)`;x.fillRect(i*16,j*16,16,16);}
  }
  // gold veins
  for(let i=0;i<10;i++){x.beginPath();x.moveTo(rnd(0,128),rnd(0,128));x.lineTo(rnd(0,128),rnd(0,128));
    x.strokeStyle=`rgba(255,230,80,${.2+rnd(0,.3)})`;x.lineWidth=rnd(.5,2);x.stroke();}
  // specular dots
  for(let i=0;i<20;i++){x.beginPath();x.arc(rnd(0,128),rnd(0,128),rnd(.5,2.5),0,Math.PI*2);x.fillStyle='rgba(255,240,120,.5)';x.fill();}
  return new THREE.CanvasTexture(c)}

function tClay(){
  const c=mkCv(),x=c.getContext('2d');
  x.fillStyle='#b07060';x.fillRect(0,0,128,128);
  for(let i=0;i<180;i++){const v=rnd(-15,15)|0;x.fillStyle=`rgba(${175+v},${110+v},${90+v},.45)`;x.fillRect(rnd(0,128),rnd(0,128),rnd(1,5),rnd(1,5));}
  return new THREE.CanvasTexture(c)}

function tGlass(r,g,b){
  const c=mkCv(),x=c.getContext('2d');
  // stained glass with leading lines
  x.fillStyle=`rgba(${r},${g},${b},.15)`;x.fillRect(0,0,128,128);
  // facets
  const pts=[[64,8],[120,40],[120,88],[64,120],[8,88],[8,40]];
  x.beginPath();pts.forEach((p,i)=>{i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])});x.closePath();
  x.fillStyle=`rgba(${r},${g},${b},.25)`;x.fill();
  x.strokeStyle=`rgba(${Math.min(r+40,255)},${Math.min(g+40,255)},${Math.min(b+40,255)},.8)`;x.lineWidth=3;x.stroke();
  // inner cross (church window)
  x.strokeStyle=`rgba(${r},${g},${b},.9)`;x.lineWidth=2.5;
  x.beginPath();x.moveTo(64,12);x.lineTo(64,116);x.moveTo(12,64);x.lineTo(116,64);x.stroke();
  // highlight arc
  x.beginPath();x.arc(40,38,18,0,Math.PI*.8);
  x.strokeStyle=`rgba(255,255,255,.25)`;x.lineWidth=4;x.stroke();
  return new THREE.CanvasTexture(c)}

/* ══ TEXTURI PROCEDURALE 256px (zgomot continuu care se repetă fără cusături) ══ */
const TS=256;
function mkNoise(seed,Px,Py){
  Py=Py||Px;const g=new Float32Array(Px*Py);let s=(seed*2654435761)|0;
  for(let i=0;i<g.length;i++){s=(Math.imul(s,1664525)+1013904223)|0;g[i]=((s>>>8)&0xffff)/65535}
  return (u,v)=>{const x=u*Px,y=v*Py,xi=Math.floor(x),yi=Math.floor(y);
    let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
    const x0=((xi%Px)+Px)%Px,y0=((yi%Py)+Py)%Py,x1=(x0+1)%Px,y1=(y0+1)%Py;
    const a=g[y0*Px+x0],b=g[y0*Px+x1],c=g[y1*Px+x0],d=g[y1*Px+x1];
    return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy}
}
function mkFbm(seed){const n=[mkNoise(seed,4),mkNoise(seed+1,8),mkNoise(seed+2,16),mkNoise(seed+3,32)];
  return (u,v)=>n[0](u,v)*.5+n[1](u,v)*.27+n[2](u,v)*.15+n[3](u,v)*.08}
function hh(a,b,c){let h=Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul((c|0)+7,2246822519);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295}
const cl8=v=>v<0?0:v>255?255:v|0;
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function paintTex(fn){const c=document.createElement('canvas');c.width=c.height=TS;const x=c.getContext('2d'),im=x.createImageData(TS,TS),d=im.data;
  for(let j=0;j<TS;j++)for(let i=0;i<TS;i++){const o=(j*TS+i)*4,r=fn(i/TS,j/TS,i,j);d[o]=cl8(r[0]);d[o+1]=cl8(r[1]);d[o+2]=cl8(r[2]);d[o+3]=255}
  x.putImageData(im,0,0);return c}
function wrapDraw(px,py,m,fn){for(const ox of[-TS,0,TS])for(const oy of[-TS,0,TS]){const X=px+ox,Y=py+oy;if(X<-m||X>TS+m||Y<-m||Y>TS+m)continue;fn(X,Y)}}

function nGrassTop(){const F=mkFbm(11),F2=mkNoise(15,64);
  const c=paintTex((u,v,i,j)=>{const a=F(u,v),b=F2(u,v),s=hh(i,j,1);
    let col=mixc([44,98,30],[104,168,52],Math.min(1,a*1.5));
    col=mixc(col,[150,176,60],Math.max(0,b-.55)*.9);
    const k=.86+s*.28;return[col[0]*k,col[1]*k,col[2]*k]});
  const x=c.getContext('2d');
  for(let n=0;n<460;n++){const px=hh(n,3,5)*TS,py=hh(n,4,6)*TS,len=6+hh(n,5,7)*10,lean=(hh(n,6,8)-.5)*6,lt=hh(n,7,9);
    x.strokeStyle=lt>.5?`rgba(${150+lt*60|0},${200+lt*40|0},${70+lt*30|0},.55)`:`rgba(20,${60+lt*60|0},16,.5)`;x.lineWidth=1.4;
    wrapDraw(px,py,14,(X,Y)=>{x.beginPath();x.moveTo(X,Y+len*.5);x.quadraticCurveTo(X+lean*.3,Y,X+lean,Y-len*.5);x.stroke()})}
  return c}
function nGrassSide(){const F=mkFbm(21),FD=mkFbm(23),E=mkNoise(25,16,1);
  return paintTex((u,v,i,j)=>{const a=F(u,v),s=hh(i,j,2),fr=26+E(u,0)*28+hh(i,0,9)*5;
    if(j<fr){const col=mixc([40,90,28],[100,160,50],Math.min(1,a*1.6)),sh=1-Math.max(0,(j-(fr-7))/7)*.38,k=(.86+s*.26)*sh;return[col[0]*k,col[1]*k,col[2]*k]}
    const d=FD(u,v),col=mixc([96,62,36],[142,98,60],Math.min(1,d*1.5)),k=.82+s*.3,sh=j<fr+9?(.62+.38*(j-fr)/9):1;
    return[col[0]*k*sh,col[1]*k*sh,col[2]*k*sh]})}
function nDirt(){const F=mkFbm(31),G=mkNoise(33,32);
  const c=paintTex((u,v,i,j)=>{const a=F(u,v),b=G(u,v),s=hh(i,j,3);
    let col=mixc([92,60,34],[140,96,58],Math.min(1,a*1.5));col=mixc(col,[70,46,28],Math.max(0,b-.6)*1.4);
    const k=.84+s*.3;return[col[0]*k,col[1]*k,col[2]*k]});
  const x=c.getContext('2d');
  for(let n=0;n<34;n++){const px=hh(n,1,31)*TS,py=hh(n,2,31)*TS,r=2+hh(n,3,31)*5,t=hh(n,4,31),rot=hh(n,5,31)*3;
    wrapDraw(px,py,9,(X,Y)=>{x.beginPath();x.ellipse(X,Y,r,r*.75,rot,0,Math.PI*2);x.fillStyle=`rgba(${120+t*50|0},${100+t*40|0},${80+t*30|0},.85)`;x.fill();
      x.beginPath();x.ellipse(X-.8,Y-.8,r*.6,r*.45,0,0,Math.PI*2);x.fillStyle='rgba(255,255,255,.12)';x.fill()})}
  return c}
function nStone(){const F=mkFbm(41),G=mkNoise(43,64);
  return paintTex((u,v,i,j)=>{const r=(j/32)|0,off=(r&1)*32,ii=(i+off)%TS,cx=(ii/64)|0,lx=ii%64,ly=j%32;
    const tone=.8+hh(r,cx,41)*.4,a=F(u,v),s=hh(i,j,4);
    let col=mixc([98,96,92],[150,146,138],Math.min(1,a*1.5));if(G(u,v)>.72)col=mixc(col,[70,68,64],.3);
    let k=tone*(.88+s*.2);
    if(lx<2||ly<2)return[58*tone,56*tone,52*tone];
    if(lx<5||ly<5)k*=1.12;else if(lx>60||ly>28)k*=.8;
    return[col[0]*k,col[1]*k,col[2]*k]})}
function nBrick(){const F=mkFbm(51);
  return paintTex((u,v,i,j)=>{const r=(j/16)|0,off=(r&1)*32,ii=(i+off)%TS,cx=(ii/64)|0,lx=ii%64,ly=j%16;
    const a=F(u,v),s=hh(i,j,5),t=hh(r,cx,51);
    if(lx<3||ly<2){const m=.82+s*.25;return[196*m,186*m,170*m]}
    let col=mixc([150,66,44],[188,92,58],t);col=mixc(col,[120,56,40],Math.min(1,a*1.2)*.5);
    let k=.86+s*.26;if(lx<6||ly<4)k*=1.1;else if(lx>60||ly>13)k*=.82;
    return[col[0]*k,col[1]*k,col[2]*k]})}
function nWood(){const G=mkNoise(61,24,3),F=mkFbm(63),K=mkNoise(65,6,6);
  return paintTex((u,v,i,j)=>{const p=(i/64)|0,lx=i%64,s=hh(i,j,6),tone=.85+hh(p,0,61)*.3,warp=F(u,v)*.6,g=G(u,v+warp*.2)+.4*K(u,v);
    const ring=.5+.5*Math.sin((u*26+warp*4+g*3+p*1.7)*Math.PI);
    const col=mixc([112,70,36],[168,112,62],Math.min(1,ring*.7+g*.3));
    let k=tone*(.9+s*.14);
    if(lx<2)return[40*tone,24*tone,12*tone];
    if(lx<5)k*=1.1;else if(lx>60)k*=.82;
    return[col[0]*k,col[1]*k,col[2]*k]})}
function nMarble(){const F=mkFbm(71),F2=mkFbm(73);
  return paintTex((u,v,i,j)=>{const a=F(u,v),b=F2(u,v),s=hh(i,j,7);
    let col=mixc([232,226,214],[246,242,234],Math.min(1,a*1.4));
    const v1=Math.abs(Math.sin((u*3+a*2.4)*Math.PI)),v2=Math.abs(Math.sin((v*4+b*2.8+u)*Math.PI));
    col=mixc(col,[120,112,104],Math.min(1,Math.pow(1-v1,14)*.9+Math.pow(1-v2,22)*.55));
    let k=.97+s*.05;const gx=i%128,gy=j%128;if(gx<1||gy<1)k*=.78;else if(gx<3||gy<3)k*=1.05;
    return[col[0]*k,col[1]*k,col[2]*k]})}
function nSand(){const F=mkFbm(81);
  return paintTex((u,v,i,j)=>{const a=F(u,v),s=hh(i,j,8);
    let col=mixc([208,172,104],[232,200,134],Math.min(1,a*1.4));
    const rip=Math.sin((v*10+a*2.2)*Math.PI*2)*.5+.5;col=mixc(col,[188,150,86],rip*.35);
    const k=.9+s*.2;return[col[0]*k,col[1]*k,col[2]*k]})}
function nGold(){const F=mkFbm(91);
  return paintTex((u,v,i,j)=>{const a=F(u,v),s=hh(i,j,9),bx=Math.min(i%128,127-i%128),by=Math.min(j%128,127-j%128),e=Math.min(bx,by);
    const col=mixc([176,120,22],[255,214,92],Math.min(1,a*1.4));
    let k=.9+s*.12;const st=.5+.5*Math.sin((u*40+v*9+a*3)*Math.PI*2);k*=.92+st*.16;
    if(e<3)k*=.55;else if(e<8)k*=1.22;else if(e>14&&e<20)k*=.9;
    return[col[0]*k,col[1]*k,col[2]*k]})}
function bumpOf(c){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;
  const b=document.createElement('canvas');b.width=w;b.height=h;const bx=b.getContext('2d'),im=bx.createImageData(w,h),o=im.data;
  for(let p=0;p<d.length;p+=4){const l=d[p]*.3+d[p+1]*.59+d[p+2]*.11;o[p]=o[p+1]=o[p+2]=l;o[p+3]=255}
  bx.putImageData(im,0,0);return b}
const TC={grassTop:nGrassTop(),grass:nGrassSide(),dirt:nDirt(),stone:nStone(),wood:nWood(),brick:nBrick(),marble:nMarble(),sand:nSand(),gold:nGold()};
const TEX={};for(const k in TC)TEX[k]=new THREE.CanvasTexture(TC[k]);
Object.assign(TEX,{holy:tHoly(),clay:tClay(),glass_b:tGlass(60,90,240),glass_r:tGlass(240,55,55),glass_g:tGlass(55,200,80)});
const BUMP={};['grassTop','grass','dirt','stone','wood','brick','marble','sand'].forEach(k=>{BUMP[k]=new THREE.CanvasTexture(bumpOf(TC[k]))});
// Filtrare: netedă de aproape, anizotropă de departe (fără sclipiri)
const _aniso=renderer.capabilities.getMaxAnisotropy();
[TEX,BUMP].forEach(S=>Object.values(S).forEach(t=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=_aniso;t.generateMipmaps=true;t.needsUpdate=true}));
Object.values(TEX).forEach(t=>{t.encoding=THREE.sRGBEncoding});


/* ══ MATERIALE PBR (MeshStandardMaterial) ══ */
function mkStd(map,opts={}){return new THREE.MeshStandardMaterial({map,...opts})}
const MS={
  dirt:   mkStd(TEX.dirt,   {roughness:.95,metalness:0}),
  stone:  mkStd(TEX.stone,  {roughness:.85,metalness:.05}),
  wood:   mkStd(TEX.wood,   {roughness:.88,metalness:0}),
  holy:   mkStd(TEX.holy,   {roughness:.4,metalness:.25,envMapIntensity:1.2}),
  brick:  mkStd(TEX.brick,  {roughness:.9,metalness:0}),
  marble: mkStd(TEX.marble, {roughness:.25,metalness:.08}),
  sand:   mkStd(TEX.sand,   {roughness:.98,metalness:0}),
  gold:   mkStd(TEX.gold,   {roughness:.2,metalness:.85,envMapIntensity:1.5}),
  clay:   mkStd(TEX.clay,   {roughness:.92,metalness:0}),
  glass_b:mkStd(TEX.glass_b,{roughness:.05,metalness:.1,transparent:true,opacity:.55,envMapIntensity:1.8}),
  glass_r:mkStd(TEX.glass_r,{roughness:.05,metalness:.1,transparent:true,opacity:.55,envMapIntensity:1.8}),
  glass_g:mkStd(TEX.glass_g,{roughness:.05,metalness:.1,transparent:true,opacity:.55,envMapIntensity:1.8}),
};
const gTop=mkStd(TEX.grassTop,{roughness:.9,metalness:0});
const gSide=mkStd(TEX.grass,{roughness:.92,metalness:0});
MS.grassTop=gTop;MS.grassSide=gSide;
// Relief fin (bump) pe materialele naturale și de construcție
[['dirt','dirt',.55],['stone','stone',.9],['wood','wood',.6],['brick','brick',.95],['marble','marble',.3],['sand','sand',.35],['grassTop','grassTop',.45],['grassSide','grass',.5]].forEach(a=>{const m=MS[a[0]];m.bumpMap=BUMP[a[1]];m.bumpScale=a[2]});
function getMat(t){
  if(t==='grass')return[gSide,gSide,gTop,MS.dirt,gSide,gSide];
  return MS[t]||MS.stone
}
/* ══ MEDIU DE REFLEXIE (cer procedural): aurul, marmura și sticla reflectă cerul ══ */
let ENV=null;const ENV_MATS=[];
try{
  const mk=fn=>{const c=document.createElement('canvas');c.width=c.height=128;fn(c.getContext('2d'));return c};
  const side=sun=>mk(x=>{const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#2f78e0');g.addColorStop(.46,'#cfe4ff');g.addColorStop(.5,'#a9bda0');g.addColorStop(1,'#5d7a45');x.fillStyle=g;x.fillRect(0,0,128,128);
    if(sun){const r=x.createRadialGradient(80,34,0,80,34,36);r.addColorStop(0,'rgba(255,255,245,1)');r.addColorStop(.3,'rgba(255,240,200,.75)');r.addColorStop(1,'rgba(255,240,200,0)');x.fillStyle=r;x.fillRect(0,0,128,128)}});
  const top=mk(x=>{const g=x.createRadialGradient(64,64,0,64,64,90);g.addColorStop(0,'#2a6fd8');g.addColorStop(1,'#8fbcf5');x.fillStyle=g;x.fillRect(0,0,128,128)});
  const bot=mk(x=>{x.fillStyle='#5a7544';x.fillRect(0,0,128,128)});
  ENV=new THREE.CubeTexture([side(1),side(0),top,bot,side(0),side(0)]);
  ENV.encoding=THREE.sRGBEncoding;ENV.generateMipmaps=true;ENV.minFilter=THREE.LinearMipmapLinearFilter;ENV.needsUpdate=true;
}catch(e){ENV=null}
function envOn(m,k){if(!ENV)return;m.envMap=ENV;m.userData.env0=k;m.envMapIntensity=k;m.needsUpdate=true;ENV_MATS.push(m)}
envOn(MS.gold,1.5);envOn(MS.holy,.8);envOn(MS.marble,.5);envOn(MS.glass_b,1.3);envOn(MS.glass_r,1.3);envOn(MS.glass_g,1.3);

/* ══ LUME ══ */
const CHUNK=384;                      // lume mare: etapa 4 = 384×384 (înainte 256, 160, 128, 96, 64, 40)
const WSC=(CHUNK-7)/33;               // factor de depărtare între construcții
const SCL=v=>Math.round(v*WSC);
const CULL_R=LOWQ?40:54; // cât de departe se desenează blocurile
const mkLight=(...a)=>LOWQ?new THREE.Object3D():new THREE.PointLight(...a);
const geo=new THREE.BoxGeometry(1,1,1);
const worldMap={};
const worldObjects=[];
let placeTarget=null,ghostGrp=null,ghostBox=null,ghostEdges=null,ghostType=null; // țintă aleasă prin atingere + fantoma de previzualizare
const placeUndo=[]; // ultimele blocuri plasate (pentru ↶)
const colTop=new Int16Array(CHUNK*CHUNK).fill(-1);
function colAdd(x,y,z){if(x>=0&&z>=0&&x<CHUNK&&z<CHUNK&&y>colTop[x*CHUNK+z])colTop[x*CHUNK+z]=y}
function colRemove(x,y,z){
  if(x<0||z<0||x>=CHUNK||z>=CHUNK)return;
  const i=x*CHUNK+z;
  if(colTop[i]===y){let t=y-1;while(t>=0&&!worldMap[wk(x,t,z)])t--;colTop[i]=t}
}
const SAVE_KEY='lumea-credintei-v11'; // v11: harta 384×384 (salvările vechi nu se potrivesc)
const NAME_KEY='lumea-credintei-name';
let worldName='Lumea Credinței';
try{const n=localStorage.getItem(NAME_KEY);if(n)worldName=n;document.getElementById('world-name-input').value=worldName==='Lumea Credinței'?'':worldName}catch(e){}
function wk(x,y,z){return`${x},${y},${z}`}

/* ══ PARTICULE SFINTE ══ */
const PART_COUNT=280;
const partGeo=new THREE.BufferGeometry();
const partPos=new Float32Array(PART_COUNT*3);
const partVel=new Float32Array(PART_COUNT*3);
for(let i=0;i<PART_COUNT;i++){
  partPos[i*3]=Math.random()*CHUNK;
  partPos[i*3+1]=Math.random()*12+1;
  partPos[i*3+2]=Math.random()*CHUNK;
  partVel[i*3]=(Math.random()-.5)*.008;
  partVel[i*3+1]=.012+Math.random()*.018;
  partVel[i*3+2]=(Math.random()-.5)*.008;
}
partGeo.setAttribute('position',new THREE.BufferAttribute(partPos,3));
const partMat=new THREE.PointsMaterial({size:.12,color:0xffd060,transparent:true,opacity:.7,sizeAttenuation:true,depthWrite:false});
const particles=new THREE.Points(partGeo,partMat);
scene.add(particles);
function updateParticles(dt){
  for(let i=0;i<PART_COUNT;i++){
    partPos[i*3]+=partVel[i*3];
    partPos[i*3+1]+=partVel[i*3+1];
    partPos[i*3+2]+=partVel[i*3+2];
    if(partPos[i*3+1]>14){partPos[i*3]=Math.random()*CHUNK;partPos[i*3+1]=.5;partPos[i*3+2]=Math.random()*CHUNK;}
    // sway
    partPos[i*3]+=Math.sin(Date.now()*.001+i)*.002;
  }
  partGeo.attributes.position.needsUpdate=true;
  // Vizibil doar la senin/ploaie ușoară; intensitate după zi
  const dayVis=Math.max(0,Math.sin((dayTime-.1)*Math.PI));
  partMat.opacity=weatherActive==='furtuna'?0:.5*dayVis;
}

/* ══ APĂ / OCEAN: val animat, reflexia cerului, strălucirea soarelui, ceață ══ */
const WATER_VERTS=`
varying vec3 vW;
#include <fog_pars_vertex>
void main(){
  vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;
  vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
const WATER_FRAGS=`
uniform float uTime;uniform vec3 uSun;uniform vec3 uSky;uniform float uDay;
varying vec3 vW;
#include <fog_pars_fragment>
float wv(vec2 p){
  return sin(p.x*.9+uTime*1.1)*.5+sin(p.y*1.3-uTime*.9)*.5+sin((p.x+p.y)*2.1+uTime*1.7)*.25+sin((p.x-p.y)*3.3-uTime*2.1)*.15+sin(p.x*5.1+p.y*4.3+uTime*2.6)*.06;
}
void main(){
  vec2 p=vW.xz;float e=.1,hc=wv(p);
  vec3 n=normalize(vec3(-(wv(p+vec2(e,0.))-hc)/e*.2,1.,-(wv(p+vec2(0.,e))-hc)/e*.2));
  vec3 V=normalize(cameraPosition-vW);
  float fr=pow(1.-max(dot(n,V),0.),3.);
  vec3 deep=vec3(.015,.11,.24),shallow=vec3(.04,.30,.40);
  vec3 col=mix(deep,shallow,clamp(.45+.3*hc,0.,1.));
  col=mix(col,uSky,fr*.75);
  vec3 R=reflect(-uSun,n);
  col+=vec3(1.,.93,.78)*pow(max(dot(R,V),0.),110.)*2.2*uDay;
  col*=.22+.78*uDay;
  gl_FragColor=vec4(col,.86);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
  #include <fog_fragment>
}`;
const waterGeo=new THREE.PlaneGeometry(CHUNK+700,CHUNK+700,1,1);
const waterMat=new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{uTime:{value:0},uSun:{value:new THREE.Vector3(0,1,0)},uSky:{value:new THREE.Color(.25,.5,.8)},uDay:{value:1}}]),vertexShader:WATER_VERTS,fragmentShader:WATER_FRAGS,transparent:true,depthWrite:false,fog:true});
const waterMesh=new THREE.Mesh(waterGeo,waterMat);
waterMesh.rotation.x=-Math.PI/2;
waterMesh.position.set(CHUNK/2,1.3,CHUNK/2);
scene.add(waterMesh);

// Teren cu doua dealuri si o vale
function tH(x,z){
  const dx=x-CHUNK/2,dz=z-CHUNK/2;
  const wave=Math.sin(dx*.11)*1.7+Math.cos(dz*.1)*1.7+Math.sin(dx*.19+dz*.16)*.6;
  return Math.max(0,Math.round(4+wave));
}

// animTweens: [{mesh,t,mode}] mode='place'|'break' (plase temporare doar pentru animație)
const animTweens=[];
function mkMesh(x,y,z,type){ // cub temporar pentru animația de plasare/spargere
  const m=new THREE.Mesh(geo,getMat(type));
  m.position.set(x+.5,y+.5,z+.5);
  scene.add(m);return m;
}

/* ══ LUME VOXEL: bucăți de 16×16 unite într-o singură plasă, cu ocluzie ambientală ══ */
const VH=64,CS=16,NCX=Math.ceil(CHUNK/CS);
const vox=new Uint8Array(CHUNK*CHUNK*VH);
const vtop=new Int16Array(CHUNK*CHUNK).fill(-1);
let voxReady=false;
const TYPE_ID={grass:1,dirt:2,stone:3,wood:4,holy:5,brick:6,marble:7,sand:8,gold:9,clay:10,glass_b:11,glass_r:12,glass_g:13};
const ID_MAT=[-1,-1,0,1,2,3,4,5,6,7,8,9,10,11];
const CM_SRC=['dirt','stone','wood','holy','brick','marble','sand','gold','clay','glass_b','glass_r','glass_g'];
const CMAT=CM_SRC.map(k=>{const m=MS[k].clone();m.vertexColors=true;return m});
[gTop,gSide].forEach(s=>{const m=s.clone();m.vertexColors=true;CMAT.push(m)}); // 12 = iarbă sus, 13 = iarbă lateral
CMAT.forEach(m=>{if(m.envMap)ENV_MATS.push(m)});
function voxSet(x,y,z,type){
  mmDirty=true;
  if(x<0||z<0||x>=CHUNK||z>=CHUNK||y<0||y>=VH)return;
  const id=type?(TYPE_ID[type]||3):0,ci=x*CHUNK+z;
  vox[ci*VH+y]=id;
  if(id){if(y>vtop[ci])vtop[ci]=y}
  else if(y===vtop[ci]){let t=y-1;while(t>=0&&!vox[ci*VH+t])t--;vtop[ci]=t}
}
function voxGet(x,y,z){
  if(y<0)return 2;
  if(y>=VH||x<0||z<0||x>=CHUNK||z>=CHUNK)return 0;
  return vox[(x*CHUNK+z)*VH+y];
}
const occ=(x,y,z)=>{const t=voxGet(x,y,z);return(t&&t<11)?1:0};
const FACE=[
  {n:[1,0,0],v:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]]},
  {n:[-1,0,0],v:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]},
  {n:[0,1,0],v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]]},
  {n:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]},
  {n:[0,0,1],v:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]},
  {n:[0,0,-1],v:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]]}
];
const AOT=[.45,.65,.83,1];
const chunkMesh=new Array(NCX*NCX).fill(null);
const dirtyC=new Set();
function dropChunk(i){const m=chunkMesh[i];if(m){scene.remove(m);m.geometry.dispose();chunkMesh[i]=null}}
function buildChunk(cx,cz){
  const x0=cx*CS,z0=cz*CS,x1=Math.min(x0+CS,CHUNK),z1=Math.min(z0+CS,CHUNK),NM=CMAT.length;
  const G=[];for(let i=0;i<NM;i++)G.push({p:[],n:[],u:[],c:[],i:[]});
  for(let x=x0;x<x1;x++)for(let z=z0;z<z1;z++){
    const ci=x*CHUNK+z,top=vtop[ci];if(top<0)continue;
    for(let y=0;y<=top;y++){
      const id=vox[ci*VH+y];if(!id)continue;
      const glass=id>=11,h1=hh(x,y,z),h2=hh(z,x,y+13);
      let tr,tg,tb;
      if(id===1){tr=.9+h2*.16;tg=.9+h1*.2;tb=.88+h2*.12}
      else if(id<=3||id===8){tr=tg=tb=.92+h1*.14}
      else{tr=tg=tb=.97+h1*.06}
      for(let f=0;f<6;f++){
        const F=FACE[f],nx=F.n[0],ny=F.n[1],nz=F.n[2],nb=voxGet(x+nx,y+ny,z+nz);
        if(glass){if(nb===id||(nb&&nb<11))continue}else if(nb&&nb<11)continue;
        const mi=id===1?(f===2?12:(f===3?0:13)):ID_MAT[id];
        const g=G[mi],vi=g.p.length/3,ax=f<2?0:f<4?1:2,t1=ax===0?1:0,t2=ax===2?1:2;
        const e1x=t1===0?1:0,e1y=t1===1?1:0,e1z=t1===2?1:0,e2x=t2===0?1:0,e2y=t2===1?1:0,e2z=t2===2?1:0;
        const bx=x+nx,by=y+ny,bz=z+nz,ao=[3,3,3,3];
        for(let k=0;k<4;k++){
          const vv=F.v[k];
          if(!glass){
            const s1=vv[t1]?1:-1,s2=vv[t2]?1:-1;
            const a1x=bx+e1x*s1,a1y=by+e1y*s1,a1z=bz+e1z*s1,a2x=bx+e2x*s2,a2y=by+e2y*s2,a2z=bz+e2z*s2;
            const sa=occ(a1x,a1y,a1z),sb=occ(a2x,a2y,a2z),sc=occ(a1x+e2x*s2,a1y+e2y*s2,a1z+e2z*s2);
            ao[k]=(sa&&sb)?0:3-(sa+sb+sc);
          }
          const b=AOT[ao[k]];
          g.p.push(x+vv[0],y+vv[1],z+vv[2]);g.n.push(nx,ny,nz);
          if(ax===1)g.u.push(vv[0],vv[2]);else if(ax===0)g.u.push(vv[2],vv[1]);else g.u.push(vv[0],vv[1]);
          g.c.push(tr*b,tg*b,tb*b);
        }
        if(ao[1]+ao[3]>ao[0]+ao[2])g.i.push(vi+1,vi+2,vi+3,vi+1,vi+3,vi);
        else g.i.push(vi,vi+1,vi+2,vi,vi+2,vi+3);
      }
    }
  }
  let ti=0,tv=0;for(let m=0;m<NM;m++){ti+=G[m].i.length;tv+=G[m].p.length/3}
  const idx=cx*NCX+cz;dropChunk(idx);
  if(!ti)return;
  const P=new Float32Array(tv*3),N=new Float32Array(tv*3),U=new Float32Array(tv*2),C=new Float32Array(tv*3),I=tv>65535?new Uint32Array(ti):new Uint16Array(ti);
  let po=0,io=0;const groups=[];
  for(let m=0;m<NM;m++){
    const g=G[m];if(!g.i.length)continue;const n=g.p.length/3;
    P.set(g.p,po*3);N.set(g.n,po*3);U.set(g.u,po*2);C.set(g.c,po*3);
    for(let q=0;q<g.i.length;q++)I[io+q]=g.i[q]+po;
    groups.push([io,g.i.length,m]);po+=n;io+=g.i.length;
  }
  const bg=new THREE.BufferGeometry();
  bg.setAttribute('position',new THREE.BufferAttribute(P,3));bg.setAttribute('normal',new THREE.BufferAttribute(N,3));
  bg.setAttribute('uv',new THREE.BufferAttribute(U,2));bg.setAttribute('color',new THREE.BufferAttribute(C,3));
  bg.setIndex(new THREE.BufferAttribute(I,1));groups.forEach(g=>bg.addGroup(g[0],g[1],g[2]));
  bg.computeBoundingSphere();
  const mesh=new THREE.Mesh(bg,CMAT);
  mesh.castShadow=true;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
  scene.add(mesh);chunkMesh[idx]=mesh;
}
function markDirty(x,z){
  const cx=Math.floor(x/CS),cz=Math.floor(z/CS),lx=x-cx*CS,lz=z-cz*CS;
  for(let dx=(lx===0?-1:0);dx<=(lx===CS-1?1:0);dx++)for(let dz=(lz===0?-1:0);dz<=(lz===CS-1?1:0);dz++){
    const a=cx+dx,b=cz+dz;if(a>=0&&b>=0&&a<NCX&&b<NCX)dirtyC.add(a*NCX+b);
  }
}
function flushDirty(max){
  if(!voxReady||!dirtyC.size)return;
  let n=0;for(const id of dirtyC){buildChunk(Math.floor(id/NCX),id%NCX);dirtyC.delete(id);if(++n>=(max||4))break}
}
function refreshMeshes(){
  colTop.fill(-1);vox.fill(0);vtop.fill(-1);
  for(const k in worldMap){const c=k.split(',');const x=+c[0],y=+c[1],z=+c[2];colAdd(x,y,z);voxSet(x,y,z,worldMap[k])}
  voxReady=true;
  for(let a=0;a<NCX;a++)for(let b=0;b<NCX;b++)buildChunk(a,b);
  dirtyC.clear();
}
function clearWorld(){
  for(let i=0;i<chunkMesh.length;i++)dropChunk(i);
  dirtyC.clear();vox.fill(0);vtop.fill(-1);voxReady=false;
  clearNature();
  for(const k in worldMap)delete worldMap[k];
  animTweens.forEach(t=>scene.remove(t.mesh));animTweens.length=0;
  worldObjects.forEach(o=>scene.remove(o));worldObjects.length=0;
  colTop.fill(-1);
  placeTarget=null;placeUndo.length=0;if(ghostGrp)ghostGrp.visible=false;
  if(hoverOutline)hoverOutline.visible=false;
}
function cullFar(){
  const px=camera.position.x,pz=camera.position.z;
  for(let i=0;i<chunkMesh.length;i++){const m=chunkMesh[i];if(!m)continue;
    const cx=((i/NCX)|0)*CS+CS/2-px,cz=(i%NCX)*CS+CS/2-pz;m.visible=cx*cx+cz*cz<150*150}
}
function addBlock(x,y,z,type,skipMap=false,byPlayer=false){
  if(byPlayer&&cloud.world&&!cloud.canBuild){showHint('👁 Ești vizitator aici: poți privi, nu construi');return}
  if(byPlayer&&blockIntersectsPlayer(x,y,z)){showHint('Nu poți plasa blocul în tine');return;}
  if(!skipMap){worldMap[wk(x,y,z)]=type;colAdd(x,y,z);noteEdit(x,y,z,type);}
  voxSet(x,y,z,type);markDirty(x,z);
  if(natureCells.size)natureAt(x,y,z);
  if(!skipMap)netBlock(x,y,z,type);
  if(byPlayer){
    totalBlocksPlaced++;checkMissions('place',{block:type,x,y,z});
    // XP: 1 per bloc normal, 3 pentru blocuri sfinte/aur/marmură
    const xpGain=(type==='holy'||type==='gold'||type==='marble')?3:1;
    addXP(xpGain);
    // Sparkle la blocuri sfinte/aur
    if(type==='holy'||type==='gold'){
      const color=type==='gold'?'#ffd700':'#c8a8ff';
      spawnSparkle(window.innerWidth/2,window.innerHeight/2,color);
    }
    const m=mkMesh(x,y,z,type);m.scale.setScalar(0.05);m.updateMatrix();
    animTweens.push({mesh:m,t:0,mode:'place'});
  }
}
function removeBlock(x,y,z,byPlayer=false){
  if(byPlayer&&cloud.world&&!cloud.canBuild){showHint('👁 Ești vizitator aici: poți privi, nu construi');return}
  const type=worldMap[wk(x,y,z)];
  if(byPlayer&&type){invAdd(type);showHint('+1 '+((BT.find(b=>b.type===type)||{}).label||type));}
  delete worldMap[wk(x,y,z)];
  if(type){colRemove(x,y,z);netBlock(x,y,z,null);noteEdit(x,y,z,null);}
  voxSet(x,y,z,null);markDirty(x,z);
  if(natureCells.size)natureAt(x,y,z);
  if(byPlayer&&type){
    const m=mkMesh(x,y,z,type);
    m.material=Array.isArray(m.material)?m.material.map(q=>q.clone()):m.material.clone();
    animTweens.push({mesh:m,t:0,mode:'break'});
  }
}

/* ══ NATURĂ: copaci, flori și iarbă ondulată (instanțiere = foarte puține apeluri de desenare) ══ */
let natureList=[];const natureCells=new Map();const grassTime={value:0};
const treeCol=new Map(); // coliziuni copaci: x*4096+z -> piese (trunchi, coroană)
const fruitTrees=new Map(); // pomi fructiferi: x*4096+z -> {sp,idxs,ripeAt,hidden,x,z}
let fruitMesh=null,fruitMats=[];
function treeBlocked(px,py,pz){
  if(!treeCol.size)return false;
  const R=.3,top=py+1.8,x0=Math.floor(px),z0=Math.floor(pz);
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
    const t=treeCol.get((x0+a)*4096+(z0+b));if(!t)continue;
    for(let i=0;i<t.length;i++){
      const q=t[i],dx=px-q.x,dz=pz-q.z;
      if(q.k===1){ // sferă (coroană rotundă)
        const cy=q.y,dy=cy-Math.max(py,Math.min(top,cy)),rr=q.r+R;
        if(dx*dx+dz*dz+dy*dy<rr*rr)return true;
      }else if(q.k===0){ // trunchi (cilindru)
        if(top>q.y&&py<q.y+q.h){const rr=q.r+R;if(dx*dx+dz*dz<rr*rr)return true}
      }else{ // con (brad)
        if(top>q.y&&py<q.y+q.h){const lo=Math.max(py,q.y),rr=q.r*(1-(lo-q.y)/q.h)*.88+R;if(dx*dx+dz*dz<rr*rr)return true}
      }
    }
  }
  return false;
}
const ZERO_M=new THREE.Matrix4().makeScale(0,0,0);
function clearNature(){
  natureList.forEach(m=>{scene.remove(m);m.geometry.dispose();if(m.material.map)m.material.map.dispose();m.material.dispose()});
  natureList=[];natureCells.clear();treeCol.clear();fruitTrees.clear();fruitMesh=null;fruitMats=[];
}
function natureReg(x,z,mesh,idx){const k=x+','+z;let a=natureCells.get(k);if(!a){a=[];natureCells.set(k,a)}a.push([mesh,idx])}
function natureAt(x,y,z){ // un bloc a fost pus/spart lângă teren: scoate iarba/florile/copacii din acea celulă
  const k=x+','+z,a=natureCells.get(k);if(!a)return;
  const h=tH(x,z);if(y<h||y>h+3)return;
  a.forEach(p=>{p[0].setMatrixAt(p[1],ZERO_M);p[0].instanceMatrix.needsUpdate=true});
  natureCells.delete(k);treeCol.delete(x*4096+z);
  goneNature.add(k);if(trackEdits){saveDirty=true;scheduleSave()}
}
function mergeGeos(list){
  const P=[],N=[],U=[],I=[];let off=0;
  list.forEach(g=>{const p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv.array,ix=g.index.array;
    for(let i=0;i<p.length;i++){P.push(p[i]);N.push(n[i])}for(let i=0;i<u.length;i++)U.push(u[i]);
    for(let i=0;i<ix.length;i++)I.push(ix[i]+off);off+=p.length/3});
  const r=new THREE.BufferGeometry();
  r.setAttribute('position',new THREE.Float32BufferAttribute(P,3));r.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));
  r.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));r.setIndex(I);return r;
}
function tuftTexture(){
  const c=document.createElement('canvas');c.width=64;c.height=64;const x=c.getContext('2d');
  for(let n=0;n<11;n++){
    const bx=6+hh(n,1,201)*52,hgt=26+hh(n,2,201)*34,lean=(hh(n,3,201)-.5)*22,w=2.2+hh(n,4,201)*2.2,t=hh(n,5,201);
    const g=x.createLinearGradient(0,64,0,64-hgt);g.addColorStop(0,`rgb(${34+t*20|0},${84+t*30|0},${24})`);g.addColorStop(1,`rgb(${120+t*60|0},${176+t*40|0},${52})`);
    x.fillStyle=g;x.beginPath();x.moveTo(bx-w,64);x.quadraticCurveTo(bx+lean*.2,64-hgt*.55,bx+lean,64-hgt);x.quadraticCurveTo(bx+lean*.2+w*.6,64-hgt*.5,bx+w,64);x.closePath();x.fill();
  }
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=_aniso;return t;
}
const TUFT_P=Math.min(.30,26000/(CHUNK*CHUNK));
function buildNature(){
  clearNature();
  try{
    const dN=mkFbm(101),trees=[],tufts=[],flowers=[],used=new Set(),stumps=[],fruits=[];
    const spawnX=SCL(16),spawnZ=SCL(16);
    const natural=(x,z)=>{const h=tH(x,z);return h>=1&&vtop[x*CHUNK+z]===h&&voxGet(x,h,z)===1};
    const freeR=(x,z,r)=>{for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){const a=x+dx,b=z+dz;if(a<1||b<1||a>=CHUNK-1||b>=CHUNK-1||!natural(a,b))return false}return true};
    const nearPlace=(x,z,r)=>PLACES.some(p=>Math.abs(p.x-x)<r&&Math.abs(p.z-z)<r);
    for(let x=3;x<CHUNK-3;x++)for(let z=3;z<CHUNK-3;z++){
      if(!natural(x,z))continue;
      const gone=goneNature.size>0&&goneNature.has(x+','+z);
      const h=tH(x,z),d=dN(x/CHUNK,z/CHUNK),forest=d>.56;
      if(Math.abs(x-spawnX)<6&&Math.abs(z-spawnZ)<6)continue;
      // copaci
      if(hh(x,z,77)<(forest?.085:.010)&&!nearPlace(x,z,9)&&freeR(x,z,1)){
        let ok=true;for(let dx=-2;dx<=2&&ok;dx++)for(let dz=-2;dz<=2;dz++)if(used.has((x+dx)+','+(z+dz))){ok=false;break}
        if(ok){used.add(x+','+z);if(gone)stumps.push([x+.5,h+1,z+.5,x,z]);else trees.push([x,h+1,z,hh(x,z,78)])}
      }
      // flori
      if(!gone&&hh(x,z,88)<(forest?.012:.03)&&freeR(x,z,1)&&!nearPlace(x,z,4))flowers.push([x+.15+hh(x,z,89)*.7,h+1,z+.15+hh(x,z,90)*.7,hh(x,z,91),x,z]);
      // fire de iarbă
      if(!gone&&!nearPlace(x,z,3)&&freeR(x,z,1)){
        const n=hh(x,z,99)<TUFT_P?(hh(x,z,98)<.4?2:1):0;
        for(let q=0;q<n;q++)tufts.push([x+.12+hh(x,z,100+q)*.76,h+1,z+.12+hh(x,z,110+q)*.76,hh(x,z,120+q),x,z]);
      }
    }
    const dummy=new THREE.Object3D(),col=new THREE.Color();
    const add=m=>{natureList.push(m);scene.add(m);worldObjects.push(m)};
    // ── iarbă ──
    if(tufts.length){
      const a=new THREE.PlaneGeometry(.95,.75);a.translate(0,.375,0);const b=a.clone();b.rotateY(Math.PI/2);
      const tg=mergeGeos([a,b]);
      const tm=new THREE.MeshStandardMaterial({map:tuftTexture(),alphaTest:.45,side:THREE.DoubleSide,roughness:1,metalness:0});
      tm.onBeforeCompile=sh=>{sh.uniforms.uTime=grassTime;
        sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;')
          .replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat sw=sin(uTime*1.7+instanceMatrix[3].x*.8+instanceMatrix[3].z*.6)*.09*uv.y;\ntransformed.x+=sw;transformed.z+=sw*.7;\n#endif')};
      const im=new THREE.InstancedMesh(tg,tm,tufts.length);im.frustumCulled=false;
      tufts.forEach((t,i)=>{dummy.position.set(t[0],t[1],t[2]);dummy.rotation.set(0,t[3]*6.28,0);const s=.7+hh(i,1,130)*.7;dummy.scale.set(s,.7+hh(i,2,130)*.8,s);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);
        col.setHSL(.24+hh(i,3,130)*.06,.55+hh(i,4,130)*.2,.55+hh(i,5,130)*.2);im.setColorAt(i,col);natureReg(t[4],t[5],im,i)});
      im.instanceMatrix.needsUpdate=true;im.instanceColor.needsUpdate=true;add(im);
    }
    // ── flori ──
    if(flowers.length){
      const sg=new THREE.CylinderGeometry(.012,.016,.34,4);sg.translate(0,.17,0);
      const hg=new THREE.IcosahedronGeometry(.075,0);hg.translate(0,.36,0);
      const sm=new THREE.InstancedMesh(sg,new THREE.MeshStandardMaterial({color:0x4a8a2a,roughness:1}),flowers.length);
      const hm=new THREE.InstancedMesh(hg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,emissive:0x221100,flatShading:true}),flowers.length);
      const pal=[0xffffff,0xffd84a,0xff6a6a,0xb58cff,0xff9ad0,0xffa84a];
      flowers.forEach((f,i)=>{dummy.position.set(f[0],f[1],f[2]);dummy.rotation.set(0,f[3]*6.28,0);dummy.scale.setScalar(.8+f[3]*.6);dummy.updateMatrix();
        sm.setMatrixAt(i,dummy.matrix);hm.setMatrixAt(i,dummy.matrix);col.setHex(pal[Math.floor(f[3]*97)%pal.length]);hm.setColorAt(i,col);
        natureReg(f[4],f[5],sm,i);natureReg(f[4],f[5],hm,i)});
      sm.instanceMatrix.needsUpdate=true;hm.instanceMatrix.needsUpdate=true;hm.instanceColor.needsUpdate=true;
      sm.frustumCulled=false;hm.frustumCulled=false;add(sm);add(hm);
    }
    // ── copaci ──
    if(trees.length){
      const trg=new THREE.CylinderGeometry(.14,.24,1,6);trg.translate(0,.5,0);
      const lg=new THREE.IcosahedronGeometry(1,1);const lp=lg.attributes.position;
      for(let i=0;i<lp.count;i++){const s=.82+hh(i,5,140)*.36;lp.setXYZ(i,lp.getX(i)*s,lp.getY(i)*s*.9,lp.getZ(i)*s)}lg.computeVertexNormals();
      const cg=new THREE.ConeGeometry(1,1.5,7);cg.translate(0,.75,0);
      const tr=new THREE.InstancedMesh(trg,new THREE.MeshStandardMaterial({color:0x6b4a2b,roughness:1}),trees.length);
      const nRound=trees.filter(t=>t[3]<.6).length,nCone=trees.length-nRound;
      const lm=new THREE.InstancedMesh(lg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,flatShading:true}),Math.max(1,nRound*3));
      const cm=new THREE.InstancedMesh(cg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85,flatShading:true}),Math.max(1,nCone*3));
      tr.castShadow=lm.castShadow=cm.castShadow=true;tr.receiveShadow=lm.receiveShadow=cm.receiveShadow=true;
      let li=0,ci=0;
      trees.forEach((t,i)=>{
        const x=t[0]+.5,y=t[1],z=t[2]+.5,r=t[3],sc=.85+hh(i,1,150)*.5,round=r<.6,th=(round?1.7:1.3)*sc;
        dummy.position.set(x,y,z);dummy.rotation.set(0,hh(i,2,150)*6.28,0);dummy.scale.set(sc,th,sc);dummy.updateMatrix();tr.setMatrixAt(i,dummy.matrix);natureReg(t[0],t[2],tr,i);
        const parts=[{k:0,x:x,z:z,y:y,h:th,r:.26*sc}];
        if(round){
          [[0,th+.8*sc,0,1.45],[.7,th+.2*sc,.3,1.0],[-.6,th+.3*sc,-.4,1.1]].forEach(o=>parts.push({k:1,x:x+o[0]*sc,z:z+o[2]*sc,y:y+o[1],r:o[3]*sc*.85}));
        }else{
          [[th*.55,1.35],[th*.55+1.0*sc,1.0],[th*.55+1.8*sc,.68]].forEach(o=>parts.push({k:2,x:x,z:z,y:y+o[0],h:1.5*sc,r:o[1]*sc}));
        }
        treeCol.set(t[0]*4096+t[2],parts);
        if(round&&hh(t[0],t[2],79)<.34){ // pom fructifer
          const sp=Math.floor(hh(t[0],t[2],80)*FKEYS.length)%FKEYS.length,key=t[0]*4096+t[2],idxs=[];
          for(let j=1;j<parts.length;j++){const q=parts[j];for(let f=0;f<2;f++){
            const a=hh(t[0]+j*17,t[2]+f*31,81)*6.283,e=-.15+hh(t[0]+j*13,t[2]+f*7,82)*.75,ce=Math.cos(e),R=q.r*1.22;
            fruits.push([q.x+Math.cos(a)*ce*R,q.y+Math.sin(e)*R,q.z+Math.sin(a)*ce*R,sp,key]);idxs.push(fruits.length-1)}}
          fruitTrees.set(key,{sp,idxs,ripeAt:0,hidden:false,x:t[0],z:t[2]});
        }
        if(round){
          col.setHSL(.27+hh(i,3,150)*.07,.55+hh(i,4,150)*.2,.17+hh(i,5,150)*.08);
          [[0,th+.8*sc,0,1.45],[.7,th+.2*sc,.3,1.0],[-.6,th+.3*sc,-.4,1.1]].forEach(o=>{
            dummy.position.set(x+o[0]*sc,y+o[1],z+o[2]*sc);dummy.rotation.set(0,hh(li,6,150)*6.28,0);dummy.scale.setScalar(o[3]*sc);dummy.updateMatrix();
            lm.setMatrixAt(li,dummy.matrix);lm.setColorAt(li,col);natureReg(t[0],t[2],lm,li);li++});
        }else{
          col.setHSL(.34+hh(i,3,150)*.05,.5+hh(i,4,150)*.15,.12+hh(i,5,150)*.06);
          [[th*.55,1.35],[th*.55+1.0*sc,1.0],[th*.55+1.8*sc,.68]].forEach(o=>{
            dummy.position.set(x,y+o[0],z);dummy.rotation.set(0,hh(ci,6,150)*6.28,0);dummy.scale.set(o[1]*sc,sc,o[1]*sc);dummy.updateMatrix();
            cm.setMatrixAt(ci,dummy.matrix);cm.setColorAt(ci,col);natureReg(t[0],t[2],cm,ci);ci++});
        }
      });
      for(let q=li;q<lm.count;q++)lm.setMatrixAt(q,ZERO_M);for(let q=ci;q<cm.count;q++)cm.setMatrixAt(q,ZERO_M);
      [tr,lm,cm].forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.frustumCulled=false;add(m)});
    }
    // ── fructe în pomi ──
    if(fruits.length){
      fruitMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(.11,7,6),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.45,emissive:0x140800}),fruits.length);
      const stored=fruitStateLoad(),now=Date.now();
      fruits.forEach((f,i)=>{
        dummy.position.set(f[0],f[1],f[2]);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);dummy.updateMatrix();fruitMats[i]=dummy.matrix.clone();
        col.setHex(FRUITS[FKEYS[f[3]]].c);fruitMesh.setColorAt(i,col);
        const ft=fruitTrees.get(f[4]);
        if(ft&&stored[f[4]]>now){ft.ripeAt=stored[f[4]];ft.hidden=true}
        fruitMesh.setMatrixAt(i,(ft&&ft.hidden)?ZERO_M:fruitMats[i]);
        natureReg(ft.x,ft.z,fruitMesh,i);
      });
      fruitMesh.instanceMatrix.needsUpdate=true;fruitMesh.instanceColor.needsUpdate=true;fruitMesh.frustumCulled=false;add(fruitMesh);
    }
    // ── buturugi (copaci tăiați) ──
    if(stumps.length)makeStumps(stumps);
  }catch(e){console.warn('natura',e)}
}

// genTerrain e integrat în startGame cu progress bar

/* ── STRUCTURI ── */

// Troiță ortodoxă (lemn)
function buildTroita(bx,by,bz){
  for(let y=0;y<4;y++)addBlock(bx,by+y,bz,'wood');
  for(let dx=-2;dx<=2;dx++)if(dx!==0)addBlock(bx+dx,by+3,bz,'wood');
  addBlock(bx-1,by+4,bz,'wood');addBlock(bx+1,by+4,bz,'wood');
  addBlock(bx-1,by+1,bz,'wood');addBlock(bx+1,by+2,bz,'wood');
  for(let dx=-1;dx<=1;dx++)addBlock(bx+dx,by+5,bz,'holy');
}

// Capelă romano-catolică
function buildChapel(bx,by,bz){
  for(let x=0;x<5;x++)for(let z2=0;z2<7;z2++)for(let y=0;y<5;y++){
    if(x===0||x===4||z2===0||z2===6)addBlock(bx+x,by+y,bz+z2,'brick');
    else if(y===0)addBlock(bx+x,by,bz+z2,'marble');
  }
  removeBlock(bx+2,by,bz+6);removeBlock(bx+2,by+1,bz+6);removeBlock(bx+2,by+2,bz+6);
  removeBlock(bx,by+2,bz+2);removeBlock(bx,by+3,bz+2);
  removeBlock(bx+4,by+2,bz+2);removeBlock(bx+4,by+3,bz+2);
  for(let z2=0;z2<7;z2++){
    addBlock(bx,by+5,bz+z2,'stone');addBlock(bx+4,by+5,bz+z2,'stone');
    addBlock(bx+1,by+6,bz+z2,'stone');addBlock(bx+3,by+6,bz+z2,'stone');
    addBlock(bx+2,by+7,bz+z2,'holy');
  }
  for(let y=5;y<11;y++){addBlock(bx,by+y,bz+6,'brick');addBlock(bx+1,by+y,bz+6,'brick')}
  removeBlock(bx,by+8,bz+6);removeBlock(bx+1,by+8,bz+6);
  addBlock(bx,by+11,bz+6,'holy');addBlock(bx+1,by+11,bz+6,'holy');
  addBlock(bx,by+12,bz+6,'holy');addBlock(bx+1,by+12,bz+6,'holy');
  addBlock(bx-1,by+12,bz+6,'holy');addBlock(bx+2,by+12,bz+6,'holy');
  for(let x=1;x<4;x++)addBlock(bx+x,by+1,bz+1,'marble');
  addBlock(bx+2,by+2,bz+0,'holy');
}

// Cruce mare ortodoxă de piatră sfântă
function buildCross(bx,by,bz){
  for(let y=0;y<6;y++)addBlock(bx,by+y,bz,'holy');
  for(let dx=-2;dx<=2;dx++)if(dx!==0)addBlock(bx+dx,by+4,bz,'holy');
  addBlock(bx-1,by+5,bz,'holy');addBlock(bx+1,by+5,bz,'holy');
  addBlock(bx-1,by+2,bz,'holy');addBlock(bx+1,by+3,bz,'holy');
}

// Fântână de piatră (element comun ortodox/catolic)
function buildWell(bx,by,bz){
  // Inel de piatra
  const offsets=[[-1,0],[-1,1],[0,-1],[0,2],[1,0],[1,1],[2,0],[2,1],[-1,0]];
  // Patrat 3x3 cu interiorul gol
  for(let dx=0;dx<=2;dx++)for(let dz=0;dz<=2;dz++){
    if(dx===1&&dz===1)continue; // interior gol
    for(let dy=0;dy<2;dy++)addBlock(bx+dx,by+dy,bz+dz,'stone');
  }
  // Gura fantanii: marmura
  addBlock(bx+1,by+1,bz,'marble');
  // Stalpii si acoperisul
  addBlock(bx,by+2,bz,'wood');addBlock(bx+2,by+2,bz,'wood');
  addBlock(bx,by+2,bz+2,'wood');addBlock(bx+2,by+2,bz+2,'wood');
  addBlock(bx,by+3,bz,'wood');addBlock(bx+2,by+3,bz,'wood');
  addBlock(bx,by+3,bz+2,'wood');addBlock(bx+2,by+3,bz+2,'wood');
  for(let dx=0;dx<=2;dx++)addBlock(bx+dx,by+4,bz,'holy');
  for(let dx=0;dx<=2;dx++)addBlock(bx+dx,by+4,bz+2,'holy');
}

// Zid de mănăstire (segment lung)
function buildMonasteryWall(bx,by,bz,len,dir='z'){
  for(let i=0;i<len;i++){
    const x=dir==='z'?bx:bx+i;
    const z=dir==='z'?bz+i:bz;
    for(let y=0;y<3;y++)addBlock(x,by+y,z,'brick');
    // Merloane la fiecare 3 blocuri
    if(i%3===0||i%3===1)addBlock(x,by+3,z,'brick');
  }
}

// Mic altar în aer liber (greco-catolic / ortodox)
function buildAltar(bx,by,bz){
  // Platforma marmura
  for(let dx=0;dx<3;dx++)for(let dz=0;dz<3;dz++)addBlock(bx+dx,by,bz+dz,'marble');
  // Masa altarului
  for(let dx=0;dx<3;dx++)addBlock(bx+dx,by+1,bz+1,'marble');
  // Cruce mica pe altar
  addBlock(bx+1,by+2,bz+1,'holy');
  addBlock(bx+1,by+3,bz+1,'holy');
  addBlock(bx,by+3,bz+1,'holy');
  addBlock(bx+2,by+3,bz+1,'holy');
}

// Biserică ortodoxă mare cu turlă și vitralii
function buildChurch(bx,by,bz){
  // Nave — corp principal 9x13
  for(let x=0;x<9;x++)for(let z=0;z<13;z++)for(let y=0;y<7;y++){
    const wall=x===0||x===8||z===0||z===12;
    if(wall)addBlock(bx+x,by+y,bz+z,'brick');
    else if(y===0)addBlock(bx+x,by,bz+z,'marble');
  }
  // Ușa de intrare
  removeBlock(bx+4,by,bz+12);removeBlock(bx+4,by+1,bz+12);removeBlock(bx+4,by+2,bz+12);
  removeBlock(bx+3,by,bz+12);removeBlock(bx+3,by+1,bz+12);removeBlock(bx+5,by,bz+12);removeBlock(bx+5,by+1,bz+12);
  // Arcadă deasupra ușii
  addBlock(bx+3,by+2,bz+12,'holy');addBlock(bx+4,by+3,bz+12,'holy');addBlock(bx+5,by+2,bz+12,'holy');
  // Vitralii pe laturi
  removeBlock(bx+0,by+3,bz+3);addBlock(bx+0,by+3,bz+3,'glass_b');
  removeBlock(bx+0,by+3,bz+6);addBlock(bx+0,by+3,bz+6,'glass_r');
  removeBlock(bx+0,by+3,bz+9);addBlock(bx+0,by+3,bz+9,'glass_g');
  removeBlock(bx+8,by+3,bz+3);addBlock(bx+8,by+3,bz+3,'glass_g');
  removeBlock(bx+8,by+3,bz+6);addBlock(bx+8,by+3,bz+6,'glass_b');
  removeBlock(bx+8,by+3,bz+9);addBlock(bx+8,by+3,bz+9,'glass_r');
  // Acoperiș în trepte
  for(let x=0;x<9;x++)for(let z=0;z<13;z++){
    addBlock(bx+x,by+7,bz+z,'stone');
  }
  for(let x=1;x<8;x++)for(let z=1;z<12;z++){
    addBlock(bx+x,by+8,bz+z,'stone');
  }
  for(let x=2;x<7;x++)for(let z=2;z<11;z++){
    addBlock(bx+x,by+9,bz+z,'brick');
  }
  // Turlă centrală octogonală
  const cx=bx+4,cz=bz+5;
  for(let y=7;y<16;y++){
    addBlock(cx-1,by+y,cz-1,'brick');addBlock(cx,by+y,cz-1,'brick');addBlock(cx+1,by+y,cz-1,'brick');
    addBlock(cx-1,by+y,cz+1,'brick');addBlock(cx,by+y,cz+1,'brick');addBlock(cx+1,by+y,cz+1,'brick');
    addBlock(cx-1,by+y,cz,'brick');addBlock(cx+1,by+y,cz,'brick');
  }
  // Ferestre turlă
  addBlock(cx,by+11,cz-1,'glass_b');addBlock(cx,by+11,cz+1,'glass_b');
  addBlock(cx-1,by+11,cz,'glass_r');addBlock(cx+1,by+11,cz,'glass_r');
  // Capac turlă — aur
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)addBlock(cx+dx,by+16,cz+dz,'gold');
  addBlock(cx,by+17,cz,'gold');addBlock(cx,by+18,cz,'gold');
  // Cruce pe turlă
  addBlock(cx-1,by+19,cz,'holy');addBlock(cx,by+19,cz,'holy');addBlock(cx+1,by+19,cz,'holy');
  addBlock(cx,by+20,cz,'holy');addBlock(cx,by+21,cz,'holy');
  // Pridvor (pronaos)
  for(let x=2;x<7;x++)for(let y=0;y<5;y++){
    if(x===2||x===6)addBlock(bx+x,by+y,bz+13,'brick');
  }
  addBlock(bx+2,by+5,bz+13,'stone');addBlock(bx+3,by+5,bz+13,'stone');
  addBlock(bx+4,by+5,bz+13,'holy');
  addBlock(bx+5,by+5,bz+13,'stone');addBlock(bx+6,by+5,bz+13,'stone');
  // Altar interior (sfanta sfintelor)
  for(let x=2;x<7;x++)addBlock(bx+x,by+1,bz+1,'gold');
  addBlock(bx+4,by+2,bz+1,'holy');addBlock(bx+4,by+3,bz+1,'holy');
  addBlock(bx+3,by+3,bz+1,'holy');addBlock(bx+5,by+3,bz+1,'holy');
}

/* ── Rozetă gotică romano-catolică ── */
function buildRosette(bx,by,bz){
  // Perete frontal cu rozetă — tradiție gotică franco-catolică
  for(let x=0;x<9;x++)for(let y=0;y<10;y++){
    if(x===0||x===8||y===0)addBlock(bx+x,by+y,bz,'marble');
    else if(y<8)addBlock(bx+x,by+y,bz,'brick');
  }
  // Rozetă circulară — 8 petale de vitraliu
  const cx=bx+4,cy=by+6;
  removeBlock(cx,cy,bz);addBlock(cx,cy,bz,'glass_b');            // centru
  removeBlock(cx,cy+2,bz);addBlock(cx,cy+2,bz,'glass_r');        // sus
  removeBlock(cx,cy-2,bz);addBlock(cx,cy-2,bz,'glass_r');        // jos
  removeBlock(cx+2,cy,bz);addBlock(cx+2,cy,bz,'glass_g');        // dr
  removeBlock(cx-2,cy,bz);addBlock(cx-2,cy,bz,'glass_g');        // st
  removeBlock(cx+1,cy+1,bz);addBlock(cx+1,cy+1,bz,'glass_b');   // NE
  removeBlock(cx-1,cy+1,bz);addBlock(cx-1,cy+1,bz,'glass_b');   // NV
  removeBlock(cx+1,cy-1,bz);addBlock(cx+1,cy-1,bz,'glass_r');   // SE
  removeBlock(cx-1,cy-1,bz);addBlock(cx-1,cy-1,bz,'glass_r');   // SV
  // Flèche (pinion gotic) deasupra
  for(let y=10;y<16;y++){
    const w=Math.max(0,3-Math.floor((y-10)/2));
    for(let dx=-w;dx<=w;dx++)addBlock(cx+dx,by+y,bz,'marble');
  }
  addBlock(cx,by+16,bz,'holy');
}

/* ── Cupolă bizantină ── */
function buildDome(bx,by,bz){
  // Bază pătrată 7x7
  for(let x=0;x<7;x++)for(let z=0;z<7;z++)for(let y=0;y<5;y++){
    const wall=x===0||x===6||z===0||z===6;
    if(wall)addBlock(bx+x,by+y,bz+z,'brick');
    else if(y===0)addBlock(bx+x,by,bz+z,'marble');
  }
  // Ferestre în arcadă
  removeBlock(bx+3,by+2,bz);addBlock(bx+3,by+2,bz,'glass_b');
  removeBlock(bx+3,by+2,bz+6);addBlock(bx+3,by+2,bz+6,'glass_b');
  removeBlock(bx,by+2,bz+3);addBlock(bx,by+2,bz+3,'glass_r');
  removeBlock(bx+6,by+2,bz+3);addBlock(bx+6,by+2,bz+3,'glass_r');
  // Cupolă semisferică în trepte
  const cx=bx+3,cz=bz+3;
  for(let dx=-3;dx<=3;dx++)for(let dz=-3;dz<=3;dz++)if(dx*dx+dz*dz<=9)addBlock(cx+dx,by+5,cz+dz,'brick');
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)if(dx*dx+dz*dz<=4)addBlock(cx+dx,by+6,cz+dz,'brick');
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)addBlock(cx+dx,by+7,cz+dz,'gold');
  addBlock(cx,by+8,cz,'gold');
  // Cruce ortodoxă pe cupolă
  addBlock(cx,by+9,cz,'holy');addBlock(cx,by+10,cz,'holy');
  addBlock(cx-1,by+10,cz,'holy');addBlock(cx+1,by+10,cz,'holy');
  addBlock(cx-1,by+9,cz,'holy');addBlock(cx+1,by+9,cz,'holy');
}

function buildStructures(){
  const S=SCL, Y=(x,z)=>tH(x,z)+1;
  buildChurch(S(11),Y(S(11),S(2)),S(2));
  buildTroita(S(4),Y(S(4),S(26)),S(26));
  buildChapel(S(22),Y(S(22),S(3)),S(3));
  buildCross(S(14),Y(S(14),S(14)),S(14));
  buildWell(S(24),Y(S(24),S(16)),S(16));
  buildAltar(S(5),Y(S(5),S(5)),S(5));
  buildMonasteryWall(S(6),Y(S(6),S(28)),S(28),18,'x');
  buildTroita(S(26),Y(S(26),S(26)),S(26));
  buildRosette(S(1),Y(S(1),S(14)),S(14));
  buildDome(S(13),Y(S(13),S(22)),S(22));
  buildCloisterGarden(0,0);
  buildMosaicGarden(0,S(8));
  buildSaintGarden(S(27),S(1));
  buildGardenOfFaith(S(20),S(10));
  buildIconGallery(S(27),S(9));
  buildPilgrimRoad();
  buildFaithGardenGate(S(26),S(14));
  buildChapel(S(33),Y(S(33),S(8)),S(8));
  buildWell(S(34),Y(S(34),S(4)),S(4));
  buildEastGate(S(34),S(16));
  buildPilgrimHospice(S(33),S(20));
  buildPilgrimBellTower(S(20),S(20));
  buildPilgrimGarden(S(33),S(25));
  buildPilgrimSquare(S(22),S(32));
  buildPilgrimMarket(0,S(18));
  buildPilgrimWayfinder(0,S(18));
  buildBuildersWorkshop(S(10),S(18));
  buildPilgrimScriptorium(0,S(26));
  buildOliveGrove(0,S(32));
  buildLookoutTerrace(S(7),S(31));
  buildPilgrimHermitage(S(14),S(32));
  buildPeaceSanctuary(S(33),S(33));
  buildVersePlaque(S(6),S(2),Math.PI,'Matei 5, 9','Beati pacifici: quoniam filii Dei vocabuntur.','Lucrătorii păcii sunt chemați fii ai lui Dumnezeu.');
  buildVersePlaque(S(3),S(25),0,'Marcu 6, 31','Venite seorsum in desertum locum, et requiescite pusillum.','Isus îi cheamă pe ucenici să se retragă și să se odihnească puțin.');
  buildVersePlaque(S(31),S(31),Math.PI/2,'Ioan 14, 27','Pacem relinquo vobis, pacem meam do vobis.','Isus lasă pacea Sa și îi îndeamnă pe ucenici să nu se teamă.');
  buildTeachingBoard(S(30),S(8),0,'MAGISTERIU','ÎNVĂȚĂTURA BISERICII',[
    ['LUMEN GENTIUM 40','Conciliul Vatican II: toți credincioșii sunt chemați la sfințenie.'],
    ['RERUM NOVARUM 20','Leon al XIII-lea: demnitatea muncii și dreptatea socială.'],
    ['LAUDATO SI\' 10','Papa Francisc: grija față de creație și casa comună.'],
  ]);
  buildTeachingBoard(S(10),S(5),-Math.PI/2,'VIRTUȚILE','CATEHISMUL BISERICII CATOLICE',[
    ['TEOLOGALE · 1812–1829','Credința, speranța și caritatea orientează viața spre Dumnezeu.'],
    ['CARDINALE · 1805–1809','Prudența, dreptatea, tăria și cumpătarea susțin binele concret.'],
  ]);
  buildTeachingBoard(S(10),S(27),Math.PI,'SFINȚI','MARTORI AI TRADIȚIEI',[
    ['BENEDICT DE NURSIA','Rugăciunea, viața comunitară și munca așezată.'],
    ['FRANCISC DE ASSISI','Pacea, simplitatea și grija față de creație.'],
    ['CLARA DE ASSISI','Contemplația unită cu slujirea aproapelui.'],
    ['TERESA DE LISIEUX','Încrederea și iubirea trăite în lucrurile mici.'],
  ]);
}

function buildCloisterGarden(bx,bz){
  let baseY=0;
  for(let dx=0;dx<9;dx++)for(let dz=0;dz<5;dz++){
    baseY=Math.max(baseY,tH(bx+dx,bz+dz));
  }
  for(let dx=0;dx<9;dx++)for(let dz=0;dz<5;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground;y<baseY;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    const edge=dx===0||dx===8||dz===0||dz===4;
    const walk=dx===4||dz===2;
    addBlock(x,baseY,z,edge?'stone':walk?'marble':'grass');
  }
  const beds=[
    [1,1,'glass_r'],[2,1,'grass'],[6,1,'grass'],[7,1,'glass_b'],
    [1,3,'grass'],[2,3,'glass_g'],[6,3,'glass_r'],[7,3,'grass'],
  ];
  beds.forEach(([dx,dz,type])=>addBlock(bx+dx,baseY+1,bz+dz,type));
  for(const dx of [3,5]){
    for(let dy=0;dy<3;dy++)addBlock(bx+dx,baseY+1+dy,bz,'stone');
    addBlock(bx+dx,baseY+4,bz,'gold');
  }
  addBlock(bx+4,baseY+4,bz,'holy');
  addBlock(bx+4,baseY+5,bz,'holy');
  for(let z=bz+5;z<=5;z++){
    const x=bx+5,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
}

function buildMosaicGarden(bx,bz){
  let baseY=0;
  for(let dx=0;dx<8;dx++)for(let dz=0;dz<6;dz++){
    baseY=Math.max(baseY,tH(bx+dx,bz+dz)+1);
  }
  for(let dx=0;dx<8;dx++)for(let dz=0;dz<6;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground+1;y<baseY;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    const edge=dx===0||dx===7||dz===0||dz===5;
    const mosaic=dx===3||dx===4||dz===2||dz===3;
    addBlock(x,baseY,z,edge?'stone':mosaic?'marble':((dx+dz)%2===0?'holy':'marble'));
  }
  for(const [dx,dz,type] of [[1,1,'glass_b'],[6,1,'glass_r'],[1,4,'glass_g'],[6,4,'glass_b']]){
    const x=bx+dx,z=bz+dz;
    for(let dy=0;dy<3;dy++)addBlock(x,baseY+1+dy,z,'marble');
    addBlock(x,baseY+4,z,'gold');
    addBlock(x,baseY+5,z,type);
  }
  addBlock(bx+3,baseY+1,bz+2,'gold');
  addBlock(bx+3,baseY+2,bz+2,'holy');
  for(let z=bz+6;z<=bz+7;z++){
    const x=bx+6,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
}

function buildSaintGarden(bx,bz){
  for(let dx=0;dx<6;dx++)for(let dz=0;dz<7;dz++){
    const x=bx+dx,z=bz+dz,y=tH(x,z);
    if(dx===0||dx===5||dz===0||dz===6||dx===2||dz===3){
      removeBlock(x,y,z);
      addBlock(x,y,z,dx===0||dx===5||dz===0||dz===6?'stone':'marble');
    }
  }
  for(const [dx,dz] of [[1,1],[4,1],[1,5],[4,5]]){
    const x=bx+dx,z=bz+dz,baseY=tH(x,z)+1;
    for(let dy=0;dy<3;dy++)addBlock(x,baseY+dy,z,'wood');
    for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
      if(ox*ox+oz*oz<=2)addBlock(x+ox,baseY+3,z+oz,'grass');
    }
    addBlock(x,baseY+4,z,'grass');
  }
  buildCross(bx+2,tH(bx+2,bz+3)+1,bz+3);
}

function buildIconGallery(bx,bz){
  let topGround=0;
  for(let dx=0;dx<6;dx++)for(let dz=0;dz<6;dz++){
    topGround=Math.max(topGround,tH(bx+dx,bz+dz));
  }
  for(let dx=0;dx<6;dx++)for(let dz=0;dz<6;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground;y<topGround;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    addBlock(x,topGround,z,'marble');
  }
  const baseY=topGround+1;
  const columns=[[0,0],[5,0],[0,5],[5,5],[0,2],[0,3],[5,2],[5,3]];
  for(const [dx,dz] of columns){
    for(let dy=0;dy<4;dy++)addBlock(bx+dx,baseY+dy,bz+dz,'brick');
    addBlock(bx+dx,baseY+4,bz+dz,'gold');
  }
  for(let dx=1;dx<5;dx++)for(const dz of [0,5])addBlock(bx+dx,baseY+4,bz+dz,'stone');
  for(let dz=1;dz<5;dz++)for(const dx of [0,5])addBlock(bx+dx,baseY+4,bz+dz,'stone');
  for(const [dx,type] of [[1,'glass_b'],[2,'glass_r'],[3,'glass_g']]){
    addBlock(bx+dx,baseY+1,bz,'marble');
    addBlock(bx+dx,baseY+2,bz,type);
  }
  for(const [dx,type] of [[1,'glass_b'],[2,'glass_r'],[3,'glass_g']]){
    addBlock(bx+dx,baseY+1,bz+2,'marble');
    addBlock(bx+dx,baseY+2,bz+2,type);
  }
  for(let z=bz-3;z<bz;z++){
    const x=bx+2,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
}

function buildGardenOfFaith(bx,bz){
  let baseY=0;
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<6;dz++){
    baseY=Math.max(baseY,tH(bx+dx,bz+dz));
  }
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<6;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground;y<baseY;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    const edge=dx===0||dx===6||dz===0||dz===5;
    addBlock(x,baseY,z,edge?'stone':(dx===3||dz===2?'marble':'grass'));
  }
  const flowers=[
    [1,1,'glass_b'],[2,1,'glass_r'],[4,1,'glass_g'],[5,1,'holy'],
    [1,4,'holy'],[2,4,'glass_g'],[4,4,'glass_r'],[5,4,'glass_b'],
  ];
  flowers.forEach(([dx,dz,type])=>addBlock(bx+dx,baseY+1,bz+dz,type));
  buildWell(bx+2,baseY+1,bz+2);
  for(let z=bz+4;z<=SCL(14)+2;z++){
    const x=bx+6,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
}

function buildPilgrimHermitage(bx,bz){
  let groundTop=0;
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){
    groundTop=Math.max(groundTop,tH(bx+dx,bz+dz));
  }
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground;y<groundTop;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    addBlock(x,groundTop,z,'marble');
  }
  const baseY=groundTop+1;
  for(let dy=0;dy<5;dy++)for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){
    if(dx!==0&&dx!==6&&dz!==0&&dz!==6)continue;
    if(dz===6&&dx>=2&&dx<=4&&dy<3)continue;
    if(dy===2&&((dx===0||dx===6)&&dz===3)){
      addBlock(bx+dx,baseY+dy,bz+dz,'glass_g');
    } else {
      addBlock(bx+dx,baseY+dy,bz+dz,'brick');
    }
  }
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){
    if(dx===0||dx===6||dz===0||dz===6)addBlock(bx+dx,baseY+5,bz+dz,'stone');
  }
  for(let dx=1;dx<6;dx++)for(let dz=1;dz<6;dz++){
    if(dx===1||dx===5||dz===1||dz===5)addBlock(bx+dx,baseY+6,bz+dz,'brick');
  }
  addBlock(bx+3,baseY+7,bz+3,'gold');
  addBlock(bx+2,baseY+8,bz+3,'holy');
  addBlock(bx+3,baseY+8,bz+3,'holy');
  addBlock(bx+4,baseY+8,bz+3,'holy');
  addBlock(bx+3,baseY+9,bz+3,'holy');
  addBlock(bx+3,baseY+1,bz+1,'gold');
  addBlock(bx+3,baseY+2,bz+1,'holy');
  for(let x=bx+7;x<=bx+7;x++){
    const z=bz+3,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
}

function buildPilgrimRoad(){
  const zc=SCL(15)+1;
  for(let x=SCL(26)+1;x<CHUNK;x++)for(let z=zc-1;z<=zc+1;z++){
    const y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,z===zc?'marble':'stone');
  }
  let side=-2;
  for(let x=SCL(26)+4;x<CHUNK-1;x+=6){buildRoadLantern(x,zc+side);side=-side}
  buildRoadStation(SCL(30),zc+3);
  buildRoadStation(SCL(36),zc+4);
}

function buildRoadLantern(x,z){
  const baseY=tH(x,z)+1;
  addBlock(x,baseY,z,'wood');
  addBlock(x,baseY+1,z,'wood');
  addBlock(x,baseY+2,z,'gold');
  addBlock(x,baseY+3,z,'glass_g');
  const light=mkLight(0xffd27a,.55,9,2);
  light.position.set(x+.5,baseY+3.5,z+.5);
  scene.add(light);worldObjects.push(light);
}

function buildRoadStation(x,z){
  const baseY=tH(x,z)+1;
  for(let dy=0;dy<3;dy++)addBlock(x,baseY+dy,z,'stone');
  for(let dx=-1;dx<=1;dx++)addBlock(x+dx,baseY+2,z,'holy');
  addBlock(x,baseY+3,z,'gold');
}

function buildFaithGardenGate(x,z){
  const baseY=tH(x,z)+1;
  for(const dz of [0,2]){
    for(let dy=0;dy<4;dy++)addBlock(x,baseY+dy,z+dz,'stone');
    addBlock(x,baseY+4,z+dz,'gold');
  }
  for(let dz=0;dz<=2;dz++)addBlock(x,baseY+4,z+dz,'marble');
  addBlock(x,baseY+5,z+1,'holy');
}

function buildEastGate(x,z){
  const by=tH(x,z)+1;
  for(const dz of [-2,2]){
    for(let y=0;y<4;y++)addBlock(x,by+y,z+dz,'stone');
    addBlock(x,by+4,z+dz,'gold');
  }
  for(let dz=-2;dz<=2;dz++)addBlock(x,by+4,z+dz,'brick');
  addBlock(x,by+5,z,'holy');
}

function buildPilgrimBellTower(bx,bz){
  let topGround=0;
  for(let dx=0;dx<5;dx++)for(let dz=0;dz<5;dz++){
    topGround=Math.max(topGround,tH(bx+dx,bz+dz));
  }
  for(let dx=0;dx<5;dx++)for(let dz=0;dz<5;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground;y<topGround;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    addBlock(x,topGround,z,'marble');
  }
  const baseY=topGround+1;
  for(let y=0;y<8;y++)for(let dx=0;dx<5;dx++)for(let dz=0;dz<5;dz++){
    const wall=dx===0||dx===4||dz===0||dz===4;
    if(!wall)continue;
    if(dz===4&&dx===2&&y<3)continue;
    if(y===4&&((dx===0||dx===4)&&dz===2)){
      addBlock(bx+dx,baseY+y,bz+dz,'glass_b');
    } else {
      addBlock(bx+dx,baseY+y,bz+dz,'brick');
    }
  }
  addBlock(bx+2,baseY+5,bz+2,'wood');
  addBlock(bx+2,baseY+4,bz+2,'gold');
  for(let dx=0;dx<5;dx++)for(let dz=0;dz<5;dz++){
    if(dx===0||dx===4||dz===0||dz===4)addBlock(bx+dx,baseY+8,bz+dz,'stone');
  }
  for(let dx=1;dx<4;dx++)for(let dz=1;dz<4;dz++)addBlock(bx+dx,baseY+9,bz+dz,'brick');
  addBlock(bx+2,baseY+10,bz+2,'gold');
  addBlock(bx+1,baseY+11,bz+2,'holy');
  addBlock(bx+2,baseY+11,bz+2,'holy');
  addBlock(bx+3,baseY+11,bz+2,'holy');
  addBlock(bx+2,baseY+12,bz+2,'holy');

  for(let z=bz+5;z<=SCL(32);z++){
    const x=bx+2,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
}

function buildPilgrimGarden(bx,bz){
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){
    const x=bx+dx,z=bz+dz,y=tH(x,z)+1;
    if(dx===0||dx===6||dz===0||dz===6)addBlock(x,y,z,'marble');
  }
  for(const [dx,dz] of [[1,1],[1,5],[5,1],[5,5]]){
    const x=bx+dx,z=bz+dz,base=tH(x,z)+1;
    for(let y=0;y<3;y++)addBlock(x,base+y,z,'wood');
    for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
      addBlock(x+ox,base+3,z+oz,'grass');
    }
  }
  buildAltar(bx+2,tH(bx+3,bz+3)+1,bz+2);
}

function buildPilgrimSquare(bx,bz){
  for(let dx=0;dx<10;dx++)for(let dz=0;dz<8;dz++){
    const x=bx+dx,z=bz+dz,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,dx===5||dz===4?'marble':'stone');
  }
  buildWell(bx+1,tH(bx+2,bz+3)+1,bz+2);

  const pavilionX=bx+6,pavilionZ=bz+1;
  const pavilionY=tH(pavilionX+1,pavilionZ+1)+1;
  for(const dx of [0,3])for(const dz of [0,3]){
    for(let dy=0;dy<3;dy++)addBlock(pavilionX+dx,pavilionY+dy,pavilionZ+dz,'wood');
  }
  for(let dx=0;dx<=3;dx++)for(let dz=0;dz<=3;dz++){
    addBlock(pavilionX+dx,pavilionY+3,pavilionZ+dz,'marble');
  }

  buildCross(bx+5,tH(bx+6,bz+6)+1,bz+6);
  for(let dx=7;dx<=9;dx++){
    const x=bx+dx,z=bz+6,y=tH(x,z)+1;
    addBlock(x,y,z,'wood');
    addBlock(x,y+1,z,'wood');
  }
}

function buildMarketStall(bx,bz,roofType,displayType){
  const baseY=tH(bx+1,bz+1)+1;
  for(const dx of [0,2])for(const dz of [0,2]){
    for(let dy=0;dy<3;dy++)addBlock(bx+dx,baseY+dy,bz+dz,'wood');
  }
  for(let dx=0;dx<3;dx++)for(let dz=0;dz<3;dz++){
    addBlock(bx+dx,baseY+3,bz+dz,roofType);
  }
  addBlock(bx+1,baseY,bz+2,'wood');
  addBlock(bx+1,baseY+1,bz+2,displayType);
}

function buildPilgrimMarket(bx,bz){
  for(let dx=0;dx<10;dx++)for(let dz=0;dz<7;dz++){
    if(dx===4||dz===3){
      const x=bx+dx,z=bz+dz;
      addBlock(x,tH(x,z)+1,z,'stone');
    }
  }
  buildMarketStall(bx,bz,'brick','gold');
  buildMarketStall(bx+6,bz,'holy','glass_g');
  buildWell(bx+3,tH(bx+4,bz+4)+1,bz+4);
  for(const benchX of [bx,bx+7]){
    const benchZ=bz+6,baseY=tH(benchX+1,benchZ)+1;
    for(let dx=0;dx<3;dx++)addBlock(benchX+dx,baseY,benchZ,'wood');
    for(const dx of [0,2])addBlock(benchX+dx,baseY+1,benchZ,'wood');
  }
}

function buildBuildersWorkshop(bx,bz){
  let baseY=0;
  for(let dx=0;dx<8;dx++)for(let dz=0;dz<7;dz++){
    baseY=Math.max(baseY,tH(bx+dx,bz+dz));
  }
  for(let dx=0;dx<8;dx++)for(let dz=0;dz<7;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground;y<baseY;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    addBlock(x,baseY,z,(dx+dz)%2===0?'stone':'marble');
  }
  const floorY=baseY+1;
  for(let dy=0;dy<4;dy++)for(let dx=0;dx<8;dx++)for(let dz=0;dz<7;dz++){
    if(dx!==0&&dx!==7&&dz!==0&&dz!==6)continue;
    if(dx===0&&dz>=2&&dz<=4&&dy<3)continue;
    if((dx===7&&(dz===2||dz===4)||dz===0&&dx===3||dz===6&&dx===3)&&dy===2){
      addBlock(bx+dx,floorY+dy,bz+dz,'glass_g');
    } else {
      addBlock(bx+dx,floorY+dy,bz+dz,'brick');
    }
  }
  for(let dx=0;dx<8;dx++)for(let dz=0;dz<7;dz++){
    addBlock(bx+dx,floorY+4,bz+dz,(dx===3||dx===4)?'wood':'stone');
  }
  addBlock(bx+3,floorY+1,bz+2,'stone');
  addBlock(bx+4,floorY+1,bz+2,'gold');
  addBlock(bx+5,floorY+1,bz+2,'wood');
  for(let dy=0;dy<3;dy++)addBlock(bx+6,floorY+5+dy,bz+1,'brick');
  addBlock(bx+6,floorY+8,bz+1,'gold');
  for(let x=bx-3;x<bx;x++){
    const z=bz+3,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
}

function buildPilgrimHospice(bx,bz){
  let baseY=0;
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<5;dz++){
    baseY=Math.max(baseY,tH(bx+dx,bz+dz));
  }
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<5;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground;y<baseY;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    addBlock(x,baseY,z,(dx+dz)%2===0?'marble':'stone');
  }
  const floorY=baseY+1;
  for(let dy=0;dy<4;dy++)for(let dx=0;dx<7;dx++)for(let dz=0;dz<5;dz++){
    if(dx!==0&&dx!==6&&dz!==0&&dz!==4)continue;
    if(dz===0&&dx>=2&&dx<=4&&dy<3)continue;
    if(dy===2&&((dx===0||dx===6)&&(dz===1||dz===3))){
      addBlock(bx+dx,floorY+dy,bz+dz,'glass_g');
    } else {
      addBlock(bx+dx,floorY+dy,bz+dz,'brick');
    }
  }
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<5;dz++){
    addBlock(bx+dx,floorY+4,bz+dz,'wood');
  }
  for(let dx=1;dx<=2;dx++){
    addBlock(bx+dx,floorY+1,bz+2,'marble');
    addBlock(bx+dx+3,floorY+1,bz+2,'marble');
  }
  for(let z=bz-2;z<bz;z++){
    const x=bx+3,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
  addBlock(bx+3,floorY+5,bz+2,'gold');
}

function buildPilgrimWayfinder(bx,bz){
  const x=bx+9,z=bz+3,baseY=tH(x,z)+1;
  for(let dy=0;dy<3;dy++)addBlock(x,baseY+dy,z,'wood');
  addBlock(x,baseY+3,z,'gold');

  const boardCanvas=document.createElement('canvas');
  boardCanvas.width=512;boardCanvas.height=360;
  const ctx=boardCanvas.getContext('2d');
  ctx.fillStyle='#15130d';ctx.fillRect(0,0,512,360);
  ctx.strokeStyle='#c9933a';ctx.lineWidth=8;ctx.strokeRect(12,12,488,336);
  ctx.strokeStyle='rgba(232,185,90,.5)';ctx.lineWidth=2;ctx.strokeRect(24,24,464,312);
  ctx.textAlign='center';ctx.fillStyle='#f0d48a';
  ctx.font='600 28px Cinzel, serif';ctx.fillText('DRUMUL PELERINULUI',256,62);
  ctx.strokeStyle='#b89b6a';ctx.lineWidth=4;ctx.beginPath();
  ctx.moveTo(76,258);ctx.lineTo(190,220);ctx.lineTo(292,154);ctx.lineTo(422,110);ctx.stroke();
  const stops=[
    {x:76,y:258,label:'GRADINA',color:'#a8d775'},
    {x:190,y:220,label:'PIATA',color:'#70d6b3'},
    {x:292,y:154,label:'CLOPOTNITA',color:'#f0c65c'},
    {x:422,y:110,label:'SANCTUAR',color:'#ffe8a0'},
  ];
  stops.forEach(stop=>{
    ctx.beginPath();ctx.arc(stop.x,stop.y,12,0,Math.PI*2);
    ctx.fillStyle=stop.color;ctx.fill();
    ctx.font='600 16px Cinzel, serif';ctx.fillStyle='#f5e8c8';
    ctx.fillText(stop.label,stop.x,stop.y+32);
  });
  const texture=new THREE.CanvasTexture(boardCanvas);
  texture.encoding=THREE.sRGBEncoding;
  const panel=new THREE.Mesh(
    new THREE.PlaneGeometry(2.6,1.8),
    new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide})
  );
  panel.position.set(x+.5,baseY+2.3,z+.5);
  panel.rotation.y=-Math.PI/2;
  scene.add(panel);worldObjects.push(panel);
}

function buildPilgrimScriptorium(bx,bz){
  let baseY=0;
  for(let dx=0;dx<6;dx++)for(let dz=0;dz<5;dz++){
    baseY=Math.max(baseY,tH(bx+dx,bz+dz));
  }
  for(let z=bz-1;z<=bz+5;z++){
    const x=bx+3,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
  for(let dx=0;dx<6;dx++)for(let dz=0;dz<5;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground;y<baseY;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    addBlock(x,baseY,z,'marble');
  }
  const base=baseY+1;
  for(let dy=0;dy<4;dy++)for(let dx=0;dx<6;dx++)for(let dz=0;dz<5;dz++){
    if(dx!==0&&dx!==5&&dz!==0&&dz!==4)continue;
    if((dz===0||dz===4)&&dx===3&&dy<3)continue;
    if(dy===2&&((dx===0||dx===5)&&(dz===1||dz===3))){
      addBlock(bx+dx,base+dy,bz+dz,'glass_g');
    } else {
      addBlock(bx+dx,base+dy,bz+dz,'brick');
    }
  }
  for(let dx=0;dx<6;dx++)for(let dz=0;dz<5;dz++){
    addBlock(bx+dx,base+4,bz+dz,'wood');
  }
  for(const [dx,dz] of [[1,1],[4,1],[1,3],[4,3]]){
    addBlock(bx+dx,base+1,bz+dz,'wood');
    addBlock(bx+dx,base+2,bz+dz,['brick','gold','glass_b','glass_r'][(dx+dz)%4]);
  }
  for(let dx=2;dx<=3;dx++)addBlock(bx+dx,base+1,bz+2,'wood');
  addBlock(bx+2,base+2,bz+2,'holy');
  addBlock(bx+3,base+5,bz+2,'gold');
  for(let dx=2;dx<=4;dx++)addBlock(bx+dx,base+5,bz+2,'holy');
}

function buildOliveGrove(bx,bz){
  for(let z=bz-5;z<bz;z++){
    const x=bx+3,y=tH(x,z);
    removeBlock(x,y,z);
    addBlock(x,y,z,'marble');
  }
  for(let dx=0;dx<6;dx++)for(let dz=0;dz<7;dz++){
    const x=bx+dx,z=bz+dz,y=tH(x,z);
    if(dx===3||dz===3||dx===0||dx===5||dz===0||dz===6){
      removeBlock(x,y,z);
      addBlock(x,y,z,'marble');
    }
  }
  for(const [dx,dz] of [[1,1],[4,1],[1,5],[4,5]]){
    const x=bx+dx,z=bz+dz,baseY=tH(x,z)+1;
    for(let dy=0;dy<3;dy++)addBlock(x,baseY+dy,z,'wood');
    for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){
      if(ox*ox+oz*oz<=2)addBlock(x+ox,baseY+3,z+oz,'grass');
    }
    addBlock(x,baseY+4,z,'grass');
  }
  const benchY=tH(bx+2,bz+5)+1;
  for(let dx=2;dx<=3;dx++){
    addBlock(bx+dx,benchY,bz+5,'wood');
    addBlock(bx+dx,benchY+1,bz+5,'wood');
  }
}

function buildLookoutTerrace(bx,bz){
  let baseY=0;
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){
    baseY=Math.max(baseY,tH(bx+dx,bz+dz)+1);
  }
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground+1;y<baseY;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,'stone');
    }
    addBlock(x,baseY,z,(dx+dz)%2===0?'marble':'stone');
    const railing=dx===0||dx===6||dz===0||dz===6;
    const entrance=dx===0&&(dz===3||dz===4);
    if(railing&&!entrance)addBlock(x,baseY+1,z,'stone');
  }
  for(let dx=2;dx<=4;dx++)addBlock(bx+dx,baseY+1,bz+5,'wood');
  buildCross(bx+6,baseY+1,bz+3);
  for(let x=5;x<=7;x++){
    const y=tH(x,bz+3);
    removeBlock(x,y,bz+3);
    addBlock(x,y,bz+3,'marble');
  }
}

function buildPeaceSanctuary(bx,bz){
  let baseY=0;
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){
    baseY=Math.max(baseY,tH(bx+dx,bz+dz));
  }
  for(let dx=0;dx<7;dx++)for(let dz=0;dz<7;dz++){
    const x=bx+dx,z=bz+dz,ground=tH(x,z);
    for(let y=ground;y<baseY;y++){
      removeBlock(x,y,z);
      addBlock(x,y,z,y===baseY-1?'dirt':'stone');
    }
    addBlock(x,baseY,z,dx===0||dx===6||dz===0||dz===6?'marble':(dx===3||dz===3?'holy':'stone'));
  }
  for(let z=bz-3;z<=bz-1;z++){
    const ground=tH(bx+3,z);
    for(let y=ground;y<baseY;y++){
      removeBlock(bx+3,y,z);
      addBlock(bx+3,y,z,'stone');
    }
    addBlock(bx+3,baseY,z,'marble');
  }
  buildDome(bx,baseY+1,bz);
  for(let y=baseY+1;y<=baseY+3;y++)removeBlock(bx+3,y,bz);
  for(let dx=2;dx<=4;dx++)addBlock(bx+dx,baseY+4,bz,'holy');
  buildAltar(bx+2,baseY+2,bz+2);
}

function buildVersePlaque(x,z,rotationY,reference,latinText,romanianParaphrase){
  const baseY=tH(x,z)+1;
  for(const dx of [-1,1]){
    for(let dy=0;dy<3;dy++)addBlock(x+dx,baseY+dy,z,'wood');
    addBlock(x+dx,baseY+3,z,'gold');
  }
  const plaque=document.createElement('canvas');
  plaque.width=512;plaque.height=320;
  const ctx=plaque.getContext('2d');
  ctx.fillStyle='#eee2c9';ctx.fillRect(0,0,512,320);
  ctx.strokeStyle='#a77732';ctx.lineWidth=8;ctx.strokeRect(10,10,492,300);
  ctx.strokeStyle='rgba(120,82,35,.45)';ctx.lineWidth=2;ctx.strokeRect(22,22,468,276);
  ctx.textAlign='center';ctx.fillStyle='#6b4d2a';
  ctx.font='600 17px Cinzel, Georgia, serif';ctx.fillText('VULGATA · '+reference,256,58);
  ctx.font='italic 25px "EB Garamond", Georgia, serif';ctx.fillStyle='#211b12';
  const drawWrapped=(text,startY,lineHeight,font,color)=>{
    ctx.font=font;ctx.fillStyle=color;
    const words=text.split(' ');let line='',y=startY;
    words.forEach((word,index)=>{
      const next=line?`${line} ${word}`:word;
      if(ctx.measureText(next).width>444&&line){ctx.fillText(line,256,y);line=word;y+=lineHeight;}
      else line=next;
      if(index===words.length-1)ctx.fillText(line,256,y);
    });
  };
  drawWrapped(latinText,126,31,'italic 25px "EB Garamond", Georgia, serif','#211b12');
  ctx.strokeStyle='rgba(120,82,35,.35)';ctx.beginPath();ctx.moveTo(64,184);ctx.lineTo(448,184);ctx.stroke();
  drawWrapped('Înțeles: '+romanianParaphrase,226,28,'20px "EB Garamond", Georgia, serif','#59452b');
  const texture=new THREE.CanvasTexture(plaque);
  texture.encoding=THREE.sRGBEncoding;
  const panel=new THREE.Mesh(
    new THREE.PlaneGeometry(2.7,1.7),
    new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide})
  );
  panel.position.set(x+.5,baseY+2,z+.5);
  panel.rotation.y=rotationY;
  scene.add(panel);worldObjects.push(panel);
}

function buildTeachingBoard(x,z,rotationY,title,subtitle,entries){
  const baseY=tH(x,z)+1;
  for(const dx of [-2,2]){
    for(let dy=0;dy<3;dy++)addBlock(x+dx,baseY+dy,z,'wood');
    addBlock(x+dx,baseY+3,z,'gold');
  }
  const board=document.createElement('canvas');
  board.width=768;board.height=520;
  const ctx=board.getContext('2d');
  ctx.fillStyle='#eee2c9';ctx.fillRect(0,0,768,520);
  ctx.strokeStyle='#a77732';ctx.lineWidth=10;ctx.strokeRect(12,12,744,496);
  ctx.strokeStyle='rgba(120,82,35,.45)';ctx.lineWidth=2;ctx.strokeRect(28,28,712,464);
  ctx.textAlign='center';ctx.fillStyle='#6b4d2a';
  ctx.font='600 28px Cinzel, Georgia, serif';ctx.fillText(title,384,72);
  ctx.font='600 17px Cinzel, Georgia, serif';ctx.fillStyle='#8a6c3e';ctx.fillText(subtitle,384,105);
  const wrapText=(text,x0,y0,maxWidth,lineHeight,font,color)=>{
    ctx.font=font;ctx.fillStyle=color;ctx.textAlign='left';
    let line='',y=y0;
    text.split(' ').forEach((word,index,words)=>{
      const next=line?`${line} ${word}`:word;
      if(ctx.measureText(next).width>maxWidth&&line){ctx.fillText(line,x0,y);line=word;y+=lineHeight;}
      else line=next;
      if(index===words.length-1)ctx.fillText(line,x0,y);
    });
    return y+lineHeight;
  };
  let cursorY=150;
  entries.forEach((entry,index)=>{
    ctx.textAlign='left';ctx.fillStyle='#4b3822';
    ctx.font='600 19px "EB Garamond", Georgia, serif';
    ctx.fillText(entry[0],56,cursorY);
    cursorY=wrapText(entry[1],56,cursorY+25,656,21,'18px "EB Garamond", Georgia, serif','#30291e')+8;
    if(index<entries.length-1){
      ctx.strokeStyle='rgba(120,82,35,.25)';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(56,cursorY-2);ctx.lineTo(712,cursorY-2);ctx.stroke();
    }
  });
  const texture=new THREE.CanvasTexture(board);
  texture.encoding=THREE.sRGBEncoding;
  const panel=new THREE.Mesh(
    new THREE.PlaneGeometry(4,2.7),
    new THREE.MeshBasicMaterial({map:texture,side:THREE.DoubleSide})
  );
  panel.position.set(x+.5,baseY+2.2,z+.5);
  panel.rotation.y=rotationY;
  scene.add(panel);worldObjects.push(panel);
}

/* ── SALVARE / INCARCARE ── */
let hasSave=false;
try{const s=localStorage.getItem(SAVE_KEY);if(s)hasSave=true}catch(e){}

function defType(x,y,z){
  const h=tH(x,z);
  if(y===h)return'grass';
  if(y===h-1||y===h-2)return'dirt';
  if(y<h-2)return'stone';
  return null;
}

const POS_KEY='lumea-credintei-pos';
let userEdits={},goneNature=new Set(),trackEdits=false,saveDirty=false,saveTimer=0;
function noteEdit(x,y,z,type){
  if(!trackEdits||cloud.world)return;
  userEdits[wk(x,y,z)]=type||0;saveDirty=true;scheduleSave();
}
function scheduleSave(){
  if(saveTimer||cloud.world||netRole==='guest')return;
  saveTimer=setTimeout(()=>{saveTimer=0;persistWorld(false)},1500);
}
function posKey(){return POS_KEY+(cloud.world?':'+cloud.world.id:'')}
function savePos(){
  if(!gameRunning||netRole==='guest')return;
  try{localStorage.setItem(posKey(),JSON.stringify({x:+camera.position.x.toFixed(2),y:+camera.position.y.toFixed(2),z:+camera.position.z.toFixed(2),yaw:+yaw.toFixed(3),pitch:+pitch.toFixed(3),fly:flyMode?1:0}))}catch(e){}
}
function restorePos(){
  try{
    const d=JSON.parse(localStorage.getItem(posKey())||'null');
    if(!d||![d.x,d.y,d.z,d.yaw,d.pitch].every(Number.isFinite))return false;
    if(d.x<.6||d.z<.6||d.x>CHUNK-.6||d.z>CHUNK-.6||d.y<-5||d.y>120)return false;
    camera.position.set(d.x,d.y,d.z);yaw=d.yaw;pitch=d.pitch;velY=0;
    camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
    return true;
  }catch(e){return false}
}
function persistWorld(manual){
  if(cloud.world){
    if(manual){cloudFlush();showHint(cloud.canBuild?'✓ Lumea se salvează singură în cloud ☩':'Ești vizitator: nu e nimic de salvat')}
    savePos();return;
  }
  if(netRole==='guest'){if(manual)showHint('Doar gazda salvează lumea');return}
  if(!trackEdits)return; // jocul nu e încărcat încă: nu suprascriem salvarea existentă
  try{
    localStorage.setItem(SAVE_KEY,JSON.stringify({version:3,edits:userEdits,gone:Array.from(goneNature)}));
    localStorage.setItem(NAME_KEY,worldName);
    saveDirty=false;
    hasSave=true;const bc=document.getElementById('btn-continue');if(bc)bc.style.display='block';
    savePos();
    if(manual)showHint('✓ Construcție salvată');
  }catch(e){if(manual)showHint('Eroare la salvare (memorie plină?)')}
}
function saveWorld(){persistWorld(true)}
function saveNow(){ // la ieșire / pauză / ascundere: salvează imediat ce a rămas nesalvat
  if(saveTimer){clearTimeout(saveTimer);saveTimer=0}
  if(saveDirty)persistWorld(false);else savePos();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveNow()});
window.addEventListener('pagehide',saveNow);
window.addEventListener('beforeunload',saveNow);
setInterval(()=>{if(gameRunning&&!gamePaused)savePos()},5000);

function loadSaved(){
  try{
    const s=localStorage.getItem(SAVE_KEY);if(!s)return;
    const data=JSON.parse(s);
    if(data&&data.version===3){
      const ed=data.edits||{};
      for(const k in ed){
        const v=ed[k];
        if(v&&typeof v==='string'){worldMap[k]=v;userEdits[k]=v}
        else{delete worldMap[k];userEdits[k]=0}
      }
      for(const k of data.gone||[])goneNature.add(k);
      return;
    }
    // format vechi (v2): se aplică și se convertește în formatul nou
    const isCurrent=data&&data.version===2;
    if(isCurrent){for(const k of data.removed||[]){delete worldMap[k];userEdits[k]=0}}
    const blocks=isCurrent?(data.extra||{}):data;
    for(const k in blocks){
      if(typeof blocks[k]!=='string')continue;
      worldMap[k]=blocks[k];userEdits[k]=blocks[k];
    }
  }catch(e){}
}

/* ══ CER ══ */
const skyG=new THREE.SphereGeometry(65,20,10);skyG.scale(-1,1,1);
// skyMat e definit mai sus cu ShaderMaterial
const skyDome2=new THREE.Mesh(skyG,skyMat);scene.add(skyDome2);

const sunM=new THREE.Mesh(new THREE.CircleGeometry(2.4,20),new THREE.MeshBasicMaterial({color:0xfff0a0,side:THREE.DoubleSide,fog:false}));
scene.add(sunM);
const haloTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,240,190,1)');g.addColorStop(.25,'rgba(255,214,120,.55)');g.addColorStop(1,'rgba(255,190,90,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const haloM=new THREE.Mesh(new THREE.PlaneGeometry(30,30),new THREE.MeshBasicMaterial({map:haloTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide}));
scene.add(haloM);
const moonM=new THREE.Mesh(new THREE.CircleGeometry(1.5,20),new THREE.MeshBasicMaterial({color:0xdde8ff,side:THREE.DoubleSide}));
scene.add(moonM);

const cloudTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d');
  for(let n=0;n<26;n++){const px=30+hh(n,1,300)*196,py=34+hh(n,2,300)*60,r=18+hh(n,3,300)*30;
    const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.6,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,128)}
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t})();
const clouds=[];
for(let i=0;i<34;i++){
  const w=14+Math.random()*20;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*.5),new THREE.MeshBasicMaterial({map:cloudTex,transparent:true,opacity:.8,side:THREE.DoubleSide,depthWrite:false,fog:false}));
  m.rotation.set(-Math.PI/2,0,Math.random()*6.28);m.position.set(Math.random()*(CHUNK+180)-90,24+Math.random()*8,Math.random()*(CHUNK+180)-90);
  m.userData.sp=.003+Math.random()*.005;scene.add(m);clouds.push(m);
}

const sv2=[];
for(let i=0;i<900;i++){const th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1),r=60;sv2.push(r*Math.sin(ph)*Math.cos(th),Math.abs(r*Math.cos(ph))+5,r*Math.sin(ph)*Math.sin(th))}
const stG=new THREE.BufferGeometry();stG.setAttribute('position',new THREE.Float32BufferAttribute(sv2,3));
const stM=new THREE.PointsMaterial({color:0xffffff,size:.2,transparent:true,opacity:0});
const starsPts=new THREE.Points(stG,stM);scene.add(starsPts);scene.add(sunLight.target);

/* ══ ZI / NOAPTE ══ */
let dayTime=.3;
const DAY_SPEED=.00007;
function lerp3(a,b,t){return new THREE.Color().lerpColors(a,b,Math.max(0,Math.min(1,t)))}
const SKC={night:new THREE.Color(0x060a14),dawn:new THREE.Color(0xff7040),day:new THREE.Color(0x4a7fc0),dusk:new THREE.Color(0xff5030)};
const AMC={night:new THREE.Color(0x0a0a20),dawn:new THREE.Color(0xff9060),day:new THREE.Color(0xd8e8ff),dusk:new THREE.Color(0xff8050)};
function skC(dt){
  if(dt<.2)return lerp3(SKC.night,SKC.dawn,dt/.2);
  if(dt<.3)return lerp3(SKC.dawn,SKC.day,(dt-.2)/.1);
  if(dt<.7)return SKC.day.clone();
  if(dt<.8)return lerp3(SKC.day,SKC.dusk,(dt-.7)/.1);
  if(dt<.9)return lerp3(SKC.dusk,SKC.night,(dt-.8)/.1);
  return SKC.night.clone();
}
function amC(dt){
  if(dt<.2)return lerp3(AMC.night,AMC.dawn,dt/.2);
  if(dt<.3)return lerp3(AMC.dawn,AMC.day,(dt-.2)/.1);
  if(dt<.7)return AMC.day.clone();
  if(dt<.8)return lerp3(AMC.day,AMC.dusk,(dt-.7)/.1);
  if(dt<.9)return lerp3(AMC.dusk,AMC.night,(dt-.8)/.1);
  return AMC.night.clone();
}

/* ══ LOADING SCREEN ══ */
const loadBar=document.getElementById('loading-bar');
const loadPct=document.getElementById('loading-pct');
const loadMsg=document.getElementById('loading-msg');
const loadScreen=document.getElementById('screen-loading');
let loadProgress=0;
const LOAD_MSGS=['Se pregătește pământul...','Se construiesc structurile...','Se pictează vitraliile...','Se binecuvântează locul...','Lumea este gata ☩'];
function setLoad(pct,msg){
  loadProgress=pct;
  loadBar.style.width=pct+'%';
  loadPct.textContent=Math.round(pct)+'%';
  if(msg)loadMsg.textContent=msg;
}
function hideLoading(){
  loadScreen.style.opacity='0';
  loadScreen.style.transition='opacity .6s ease';
  setTimeout(()=>{loadScreen.style.display='none'},650);
}

/* ══ AUDIO ══ */
let audioCtx=null;
function initAudio(){if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)()}
function playBell(){
  initAudio();
  if(audioCtx.state==='suspended')audioCtx.resume();
  const now=audioCtx.currentTime;
  [220,440,550,660,880,1100].forEach((f,i)=>{
    const o=audioCtx.createOscillator(),g=audioCtx.createGain(),fl=audioCtx.createBiquadFilter();
    fl.type='bandpass';fl.frequency.value=f;fl.Q.value=8;
    o.type='sine';o.frequency.value=f;
    g.gain.setValueAtTime([.5,.3,.2,.15,.08,.05][i],now);
    g.gain.exponentialRampToValueAtTime(.001,now+3.5-i*.2);
    o.connect(fl);fl.connect(g);g.connect(audioCtx.destination);o.start(now);o.stop(now+3.6);
  });
  setTimeout(()=>{
    if(!audioCtx)return;const n=audioCtx.currentTime;
    [220,440,550].forEach((f,i)=>{
      const o=audioCtx.createOscillator(),g=audioCtx.createGain();
      o.type='sine';o.frequency.value=f;
      g.gain.setValueAtTime([.4,.2,.1][i],n);g.gain.exponentialRampToValueAtTime(.001,n+2.5);
      o.connect(g);g.connect(audioCtx.destination);o.start(n);o.stop(n+2.6);
    });
  },1800);
  showHint('☩ Domine, non sum dignus ☩');
}

// ══ MUZICĂ AMBIENTALĂ (drone psalmotic) ══
let musicOn=false,musicNodes=[];
function startMusic(){
  try{
    initAudio();if(audioCtx.state==='suspended')audioCtx.resume();
    stopMusic();
    // Drone de bază — cvintă perfectă (Do + Sol)
    const freqs=[65.4,98,130.8,196,261.6];
    const masterG=audioCtx.createGain();masterG.gain.value=0;
    masterG.connect(audioCtx.destination);
    // Fade in lent
    masterG.gain.setValueAtTime(0,audioCtx.currentTime);
    masterG.gain.linearRampToValueAtTime(.12,audioCtx.currentTime+4);
    freqs.forEach((f,i)=>{
      const o=audioCtx.createOscillator();
      o.type=i<2?'sine':'triangle';
      o.frequency.value=f;
      // Vibrație ușoară — shimmer liturgic
      const lfo=audioCtx.createOscillator();lfo.frequency.value=.08+i*.03;
      const lfoG=audioCtx.createGain();lfoG.gain.value=f*.004;
      lfo.connect(lfoG);lfoG.connect(o.frequency);
      const g=audioCtx.createGain();g.gain.value=[.5,.35,.2,.15,.08][i];
      const filt=audioCtx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=400+i*80;
      o.connect(filt);filt.connect(g);g.connect(masterG);
      o.start();lfo.start();
      musicNodes.push(o,lfo,masterG);
    });
    // Reverb simplu (delay)
    const delay=audioCtx.createDelay(.8);delay.delayTime.value=.6;
    const fbG=audioCtx.createGain();fbG.gain.value=.25;
    delay.connect(fbG);fbG.connect(delay);
    const revG=audioCtx.createGain();revG.gain.value=.08;
    masterG.connect(delay);delay.connect(revG);revG.connect(audioCtx.destination);
    musicNodes.push(delay,fbG,revG);
    musicOn=true;
  }catch(e){}
}
function stopMusic(){
  musicNodes.forEach(n=>{try{n.stop&&n.stop();n.disconnect&&n.disconnect()}catch(e){}});
  musicNodes=[];musicOn=false;
}
function toggleMusic(){
  if(musicOn){stopMusic();showHint('♪ Muzică oprită');document.getElementById('music-btn').textContent='♪';}
  else{startMusic();showHint('♪ Cânt psalmodic pornit');document.getElementById('music-btn').textContent='♬';}
}

// ══ SISTEM VREME ══
const WEATHER_STATES=['senin','ploaie','furtuna'];
let weatherIdx=0,weatherActive='senin';
let rainCtx=null,rainParticles=[];
const rainCv=document.getElementById('rain-canvas');
const lightningEl=document.getElementById('lightning-flash');
let thunderTimer=0,lightningTimer=0;
let rainNoiseNode=null,rainGainNode=null;

function initRainCanvas(){
  rainCv.width=window.innerWidth;rainCv.height=window.innerHeight;
  rainCtx=rainCv.getContext('2d');
}
function spawnRain(n){
  for(let i=0;i<n;i++){
    rainParticles.push({x:Math.random()*window.innerWidth,y:Math.random()*window.innerHeight,
      speed:8+Math.random()*6,len:12+Math.random()*10,
      op:.3+Math.random()*.4,angle:.12+Math.random()*.06});
  }
}
function drawRain(){
  if(!rainCtx)return;
  rainCtx.clearRect(0,0,rainCv.width,rainCv.height);
  rainCtx.strokeStyle='rgba(180,210,255,';
  rainCtx.lineWidth=.8;
  for(const p of rainParticles){
    rainCtx.beginPath();
    rainCtx.globalAlpha=p.op;
    const ex=p.x+Math.sin(p.angle)*p.len,ey=p.y+p.len;
    rainCtx.moveTo(p.x,p.y);rainCtx.lineTo(ex,ey);rainCtx.stroke();
    p.x+=Math.sin(p.angle)*p.speed*.5;p.y+=p.speed;
    if(p.y>rainCv.height){p.y=-10;p.x=Math.random()*rainCv.width;}
  }
  rainCtx.globalAlpha=1;
}
function startRainSound(){
  try{
    initAudio();if(audioCtx.state==='suspended')audioCtx.resume();
    if(rainNoiseNode)return;
    const bufLen=audioCtx.sampleRate*2|0;
    const buf=audioCtx.createBuffer(1,bufLen,audioCtx.sampleRate);
    const d=buf.getChannelData(0);for(let i=0;i<bufLen;i++)d[i]=(Math.random()*2-1);
    rainNoiseNode=audioCtx.createBufferSource();rainNoiseNode.buffer=buf;rainNoiseNode.loop=true;
    const filt=audioCtx.createBiquadFilter();filt.type='bandpass';filt.frequency.value=1200;filt.Q.value=.8;
    rainGainNode=audioCtx.createGain();rainGainNode.gain.value=0;
    rainNoiseNode.connect(filt);filt.connect(rainGainNode);rainGainNode.connect(audioCtx.destination);
    rainNoiseNode.start();
    rainGainNode.gain.linearRampToValueAtTime(.07,audioCtx.currentTime+2);
  }catch(e){}
}
function stopRainSound(){
  try{if(rainGainNode)rainGainNode.gain.linearRampToValueAtTime(0,audioCtx.currentTime+1.5);
  setTimeout(()=>{try{rainNoiseNode&&rainNoiseNode.stop();rainNoiseNode=null;rainGainNode=null}catch(e){}},1600);}catch(e){}
}
function playThunder(){
  try{
    initAudio();if(audioCtx.state==='suspended')audioCtx.resume();
    const n=audioCtx.currentTime;
    const buf=audioCtx.createBuffer(1,audioCtx.sampleRate*2|0,audioCtx.sampleRate);
    const d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/audioCtx.sampleRate*2);
    const src=audioCtx.createBufferSource();src.buffer=buf;
    const filt=audioCtx.createBiquadFilter();filt.type='lowpass';filt.frequency.value=120;
    const g=audioCtx.createGain();g.gain.setValueAtTime(.7,n);g.gain.exponentialRampToValueAtTime(.001,n+2.5);
    src.connect(filt);filt.connect(g);g.connect(audioCtx.destination);src.start(n);
  }catch(e){}
}
function flashLightning(){
  lightningEl.style.display='block';
  lightningEl.style.background='rgba(200,220,255,.7)';
  setTimeout(()=>{lightningEl.style.background='rgba(200,220,255,0)';
  setTimeout(()=>{lightningEl.style.display='none'},200)},80);
}
function setWeather(w){
  weatherActive=w;
  const wo=document.getElementById('weather-orb');
  if(w==='senin'){
    rainCv.style.opacity='0';setTimeout(()=>{rainCv.style.display='none';rainParticles=[]},1600);
    stopRainSound();wo.textContent='☀';
    // Cerul revine albastru treptat (gestionat în loop prin fog/sky)
  } else if(w==='ploaie'){
    initRainCanvas();spawnRain(220);rainCv.style.display='block';
    setTimeout(()=>rainCv.style.opacity='1',50);
    startRainSound();wo.textContent='🌧';
  } else if(w==='furtuna'){
    initRainCanvas();spawnRain(400);rainCv.style.display='block';
    setTimeout(()=>rainCv.style.opacity='1',50);
    startRainSound();
    if(rainGainNode)rainGainNode.gain.linearRampToValueAtTime(.15,audioCtx.currentTime+2);
    wo.textContent='⛈';
  }
  showHint(w==='senin'?'☀ Senin':w==='ploaie'?'🌧 Ploaie':'⛈ Furtună');
}
function cycleWeather(){
  weatherIdx=(weatherIdx+1)%3;setWeather(WEATHER_STATES[weatherIdx]);
}

/* Vremea se schimbă singură, din când în când: mai mult senin, ploaie rar, furtună și mai rar */
(function autoWeather(){
  function next(){
    const calm=weatherActive==='senin';
    // senin: așteaptă 2–5 min; ploaie/furtună: ține 40–100 s
    const wait=calm?(120+Math.random()*180)*1000:(40+Math.random()*60)*1000;
    setTimeout(()=>{
      if(gameRunning&&!gamePaused){
        if(calm){const r=Math.random();if(r<.45){weatherIdx=r<.12?2:1;setWeather(WEATHER_STATES[weatherIdx]);}}
        else{weatherIdx=0;setWeather('senin');}
      }
      next();
    },wait);
  }
  next();
})();

// Sunet procedural de pași
let stepTimer=0;
const STEP_INTERVAL=0.38; // secunde între pași
function playStep(type){
  try{
    initAudio();
    if(audioCtx.state==='suspended')audioCtx.resume();
    const n=audioCtx.currentTime;
    // Buffer de zgomot scurt
    const bufLen=audioCtx.sampleRate*.06|0;
    const buf=audioCtx.createBuffer(1,bufLen,audioCtx.sampleRate);
    const d=buf.getChannelData(0);
    for(let i=0;i<bufLen;i++)d[i]=(Math.random()*2-1);
    const src=audioCtx.createBufferSource();src.buffer=buf;
    // Filtru în funcție de material
    const filt=audioCtx.createBiquadFilter();
    const typeFreqs={grass:350,dirt:280,stone:800,brick:750,marble:1100,wood:500,holy:900,gold:1400,clay:320,sand:250,glass_b:1600,glass_r:1600,glass_g:1600};
    filt.type='bandpass';filt.frequency.value=typeFreqs[type]||600;filt.Q.value=3+Math.random()*2;
    const gain=audioCtx.createGain();
    gain.gain.setValueAtTime(.08+Math.random()*.04,n);
    gain.gain.exponentialRampToValueAtTime(.001,n+.08);
    src.connect(filt);filt.connect(gain);gain.connect(audioCtx.destination);
    src.start(n);src.stop(n+.1);
  }catch(e){}
}

function playBlockAction(frequency,duration,type='sine'){
  try{
    initAudio();
    if(audioCtx.state==='suspended')audioCtx.resume();
    const now=audioCtx.currentTime;
    const oscillator=audioCtx.createOscillator();
    const gain=audioCtx.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(frequency,now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(40,frequency*.55),now+duration);
    gain.gain.setValueAtTime(.12,now);
    gain.gain.exponentialRampToValueAtTime(.001,now+duration);
    oscillator.connect(gain);gain.connect(audioCtx.destination);
    oscillator.start(now);oscillator.stop(now+duration);
  }catch(e){}
}
function playBreak(){playBlockAction(180,.12,'triangle')}
function playPlace(){playBlockAction(620,.1)}

/* ══ HOTBAR CU CATEGORII ══ */
const CATS=[
  {id:'zidarie',label:'🧱 Zidărie',blocks:[
    {type:'stone',label:'Piatră'},{type:'brick',label:'Cărămidă'},
    {type:'marble',label:'Marmură'},{type:'clay',label:'Lut'},
    {type:'dirt',label:'Pământ'},{type:'sand',label:'Nisip'},
  ]},
  {id:'sacru',label:'☩ Sacru',blocks:[
    {type:'holy',label:'Sfânt'},{type:'gold',label:'Aur'},
    {type:'glass_b',label:'Vitraliu A'},{type:'glass_r',label:'Vitraliu R'},
    {type:'glass_g',label:'Vitraliu V'},
  ]},
  {id:'natura',label:'🌿 Natură',blocks:[
    {type:'wood',label:'Lemn'},{type:'grass',label:'Iarbă'},
    {type:'dirt',label:'Pământ'},{type:'sand',label:'Nisip'},
    {type:'clay',label:'Lut'},
  ]},
];
const BT=[].concat(...CATS.map(c=>c.blocks)).filter((b,i,a)=>a.findIndex(x=>x.type===b.type)===i);

let selB=0;
let selCat=0;
const hbTabs=document.getElementById('hb-tabs');
const hbSlots=document.getElementById('hb-slots');
let slotEls=[];

function buildHotbar(){
  hbTabs.innerHTML='';
  CATS.forEach((c,ci)=>{
    const t=document.createElement('div');
    t.className='hb-tab'+(ci===selCat?' active':'');
    t.textContent=c.label;
    t.addEventListener('click',()=>switchCat(ci));
    t.addEventListener('touchend',e=>{e.preventDefault();switchCat(ci)});
    hbTabs.appendChild(t);
  });
  hbSlots.innerHTML='';slotEls=[];
  CATS[selCat].blocks.forEach(b=>{
    const gi=BT.findIndex(x=>x.type===b.type);
    const sl=document.createElement('div');
    sl.className='hb-slot'+(gi===selB?' active':'');
    sl.dataset.gi=gi;
    const mc=document.createElement('canvas');mc.width=24;mc.height=24;
    if(TEX[b.type])mc.getContext('2d').drawImage(TEX[b.type].image,0,0,24,24);
    const lb=document.createElement('span');lb.textContent=b.label;
    sl.appendChild(mc);sl.appendChild(lb);
    sl.addEventListener('click',()=>selSlot(gi));
    sl.addEventListener('touchend',e=>{e.preventDefault();selSlot(gi)});
    hbSlots.appendChild(sl);slotEls.push(sl);
  });
}
function switchCat(ci){selCat=ci;buildHotbar()}
function selSlot(i){
  selB=i;
  slotEls.forEach(s=>s.classList.toggle('active',parseInt(s.dataset.gi)===i));
}
function selectGlobalSlot(i){
  if(!BT[i])return;
  const catIndex=CATS.findIndex(c=>c.blocks.some(b=>b.type===BT[i].type));
  if(catIndex>=0)switchCat(catIndex);
  selSlot(i);
}
buildHotbar();

/* ══ INVENTAR ══ */
// Numără câte blocuri din fiecare tip a plasat jucătorul
// (simplificat: numărul de blocuri NON-default din worldMap)
const INV_KEY='lumea-credintei-inv';
let inventory={};
try{const s=localStorage.getItem(INV_KEY);if(s)inventory=JSON.parse(s)}catch(e){}

function invAdd(type,n=1){inventory[type]=(inventory[type]||0)+n;saveInv()}
function invSub(type,n=1){inventory[type]=Math.max(0,(inventory[type]||0)-n);saveInv()}
function invHas(type,n=1){return(inventory[type]||0)>=n}
function saveInv(){try{localStorage.setItem(INV_KEY,JSON.stringify(inventory))}catch(e){}}

// Rețete de crafting
const RECIPES=[
  /* ── Rețete simple ── */
  {id:'wood_to_planks',name:'Scânduri din Lemn',icon:'🪵',desc:'4 lemne → 8 scânduri (plank)',
   req:{wood:4},result:'give_items',give:{plank:8}},
  {id:'stone_to_brick',name:'Cărămidă din Piatră',icon:'🧱',desc:'6 pietre + 2 lut → 4 cărămizi arse',
   req:{stone:6,clay:2},result:'give_items',give:{brick:4}},
  {id:'clay_to_marble',name:'Marmură Lucrată',icon:'⬜',desc:'8 lut + 2 piatră → 3 marmură',
   req:{clay:8,stone:2},result:'give_items',give:{marble:3}},
  {id:'gold_to_holy',name:'Sfințire Aur',icon:'✨',desc:'3 aur + 5 marmură → 2 blocuri sfinte',
   req:{gold:3,marble:5},result:'give_items',give:{holy:2}},
  /* ── Structuri ── */
  {id:'holy_cross',name:'Cruce Sfântă Mare',icon:'✝',desc:'Plasează automat o cruce ortodoxă',
   req:{holy:5,marble:4},result:'cross_structure'},
  {id:'golden_altar',name:'Altar Aurit',icon:'⛪',desc:'Altar mic cu candelă aurită',
   req:{gold:6,marble:3,holy:2},result:'altar_structure'},
  {id:'bell_tower',name:'Clopotniță Mică',icon:'🔔',desc:'Turn cu clopot funcțional',
   req:{brick:12,wood:4,holy:2},result:'bell_tower_structure'},
  {id:'vitraliu_set',name:'Set Vitralii',icon:'🪟',desc:'3 vitralii (B+R+V) deodată',
   req:{glass_b:1,glass_r:1,glass_g:1},result:'vitraliu_set'},
];

function openCraft(){
  if(!gameRunning||gamePaused)return;
  setPause(true);
  document.getElementById('screen-pause').style.display='none';
  const panel=document.getElementById('craft-panel');
  panel.style.display='flex';
  renderCraftPanel();
}
function closeCraft(){
  document.getElementById('craft-panel').style.display='none';
  setPause(false);
}
function renderCraftPanel(){
  // Inventar vizual
  const invEl=document.getElementById('craft-inv');
  invEl.innerHTML='';
  const types=Object.keys(inventory).filter(k=>inventory[k]>0);
  if(!types.length){
    invEl.innerHTML='<div style="font-family:var(--fb);font-style:italic;color:var(--fg2);font-size:.72rem">Inventarul tău este gol.<br>Sparge blocuri pentru a colecta materiale.</div>';
  } else {
    types.forEach(t=>{
      const d=document.createElement('div');d.className='inv-item';
      const mc=document.createElement('canvas');mc.width=28;mc.height=28;
      if(TEX[t])mc.getContext('2d').drawImage(TEX[t].image,0,0,28,28);
      const sp=document.createElement('span');sp.textContent=inventory[t];
      const lb=document.createElement('div');lb.textContent=BT.find(b=>b.type===t)?.label||t;
      d.appendChild(mc);d.appendChild(sp);d.appendChild(lb);
      invEl.appendChild(d);
    });
  }
  // Rețete
  const recEl=document.getElementById('craft-recipes');
  recEl.innerHTML='';
  RECIPES.forEach(r=>{
    const canCraft=Object.entries(r.req).every(([t,n])=>invHas(t,n));
    const div=document.createElement('div');
    div.className='craft-recipe '+(canCraft?'can-craft':'cannot-craft');
    const reqTxt=Object.entries(r.req).map(([t,n])=>`${n}× ${BT.find(b=>b.type===t)?.label||t}`).join(', ');
    div.innerHTML=`<div class="craft-recipe-icon">${r.icon}</div>
      <div class="craft-recipe-info">
        <div class="craft-recipe-name">${r.name}</div>
        <div class="craft-recipe-req">${reqTxt}</div>
        <div style="font-family:var(--fb);font-style:italic;font-size:.6rem;color:var(--fg2);margin-top:2px">${r.desc}</div>
      </div>
      <div class="craft-recipe-count">${canCraft?'CRAFT ✓':'Lipsă'}</div>`;
    if(canCraft)div.addEventListener('click',()=>doCraft(r));
    if(canCraft)div.addEventListener('touchend',e=>{e.preventDefault();doCraft(r)});
    recEl.appendChild(div);
  });
}
function doCraft(recipe){
  if(!Object.entries(recipe.req).every(([t,n])=>invHas(t,n))){showHint('Materiale insuficiente');return}
  Object.entries(recipe.req).forEach(([t,n])=>invSub(t,n));
  // Rețete simple — dau direct materiale
  if(recipe.result==='give_items'&&recipe.give){
    Object.entries(recipe.give).forEach(([t,n])=>invAdd(t,n));
    const giveText=Object.entries(recipe.give).map(([t,n])=>`${n}× ${BT.find(b=>b.type===t)?.label||t}`).join(', ');
    addXP(10);
    spawnSparkle(window.innerWidth/2,window.innerHeight/2,'#c8a030');
    closeCraft();
    showToast(`⚒ Craftat: ${recipe.name} → ${giveText}`,3500);
    return;
  }
  closeCraft();
  // Execută structura craftată lângă jucător
  const bx=Math.floor(camera.position.x)+2,bz=Math.floor(camera.position.z)+2;
  const by=tH(bx,bz)+1;
  if(recipe.result==='cross_structure'){
    for(let y=0;y<5;y++)addBlock(bx,by+y,bz,'holy');
    addBlock(bx-1,by+3,bz,'holy');addBlock(bx+1,by+3,bz,'holy');
    addBlock(bx-1,by+4,bz,'holy');addBlock(bx+1,by+4,bz,'holy');
    addBlock(bx,by+2,bz,'marble');
    showHint('✝ Cruce Sfântă construită!');
  } else if(recipe.result==='altar_structure'){
    for(let dx=0;dx<3;dx++)for(let dz=0;dz<3;dz++)addBlock(bx+dx,by,bz+dz,'marble');
    for(let dx=0;dx<3;dx++)addBlock(bx+dx,by+1,bz+1,'gold');
    addBlock(bx+1,by+2,bz+1,'holy');addBlock(bx+1,by+3,bz+1,'holy');
    addBlock(bx,by+3,bz+1,'gold');addBlock(bx+2,by+3,bz+1,'gold');
    showHint('⛪ Altar Aurit construit!');
  } else if(recipe.result==='bell_tower_structure'){
    for(let y=0;y<8;y++)for(let dx=0;dx<3;dx++)for(let dz=0;dz<3;dz++){
      if(dx===0||dx===2||dz===0||dz===2)addBlock(bx+dx,by+y,bz+dz,'brick');
    }
    addBlock(bx+1,by+5,bz,'wood');addBlock(bx+1,by+5,bz+2,'wood');
    for(let dx=0;dx<3;dx++)addBlock(bx+dx,by+8,bz+1,'holy');
    addBlock(bx+1,by+9,bz+1,'holy');
    showHint('🔔 Clopotniță construită! Apasă B să suni clopotul');
  } else if(recipe.result==='vitraliu_set'){
    addBlock(bx,by+2,bz,'glass_b');
    addBlock(bx+2,by+2,bz,'glass_r');
    addBlock(bx+1,by+3,bz,'glass_g');
    showHint('🪟 Set vitralii plasat!');
  }
}
document.getElementById('btn-craft-close').addEventListener('click',closeCraft);

/* ══ RAYCASTER + HINT ══ */
const REACH=7;
function getHit(){
  const cp=Math.cos(pitch);
  return getHitDir(-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp);
}
// Raycast prin punctul atins pe ecran (pentru tap = plasează, ținut = sparge)
const _rcV=new THREE.Vector3();
function getHitFromScreen(cx,cy){
  camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
  camera.updateMatrixWorld(true);
  _rcV.set(cx/window.innerWidth*2-1,-(cy/window.innerHeight)*2+1,.5).unproject(camera).sub(camera.position).normalize();
  return getHitDir(_rcV.x,_rcV.y,_rcV.z);
}
function getHitDir(dx,dy,dz){
  const o=camera.position;
  let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);
  const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1;
  const tdx=dx!==0?Math.abs(1/dx):Infinity,tdy=dy!==0?Math.abs(1/dy):Infinity,tdz=dz!==0?Math.abs(1/dz):Infinity;
  let tmx=dx!==0?(dx>0?x+1-o.x:o.x-x)*tdx:Infinity;
  let tmy=dy!==0?(dy>0?y+1-o.y:o.y-y)*tdy:Infinity;
  let tmz=dz!==0?(dz>0?z+1-o.z:o.z-z)*tdz:Infinity;
  let t=0,nx=0,ny=0,nz=0;
  for(let i=0;i<64;i++){
    if(tmx<=tmy&&tmx<=tmz){t=tmx;tmx+=tdx;x+=sx;nx=-sx;ny=0;nz=0;}
    else if(tmy<=tmz){t=tmy;tmy+=tdy;y+=sy;nx=0;ny=-sy;nz=0;}
    else{t=tmz;tmz+=tdz;z+=sz;nx=0;ny=0;nz=-sz;}
    if(t>REACH)return null;
    if(worldMap[wk(x,y,z)])return{object:{position:new THREE.Vector3(x+.5,y+.5,z+.5)},face:{normal:new THREE.Vector3(nx,ny,nz)},distance:t};
  }
  return null;
}

/* ── Wireframe hover pe bloc țintit ── */
let hoverOutline=null,hoverFill=null,hoverEdges=null,hoverFace=null;
const hoverGeo=new THREE.BoxGeometry(1.02,1.02,1.02);
const hoverMat=new THREE.MeshBasicMaterial({color:0xffe14a,wireframe:true,opacity:.95,transparent:true,depthTest:false});
let aimHit=null;
function updateHoverOutline(){
  aimHit=(gameRunning&&!gamePaused)?getHit():null;
  if(!gameRunning||gamePaused){if(hoverOutline)hoverOutline.visible=false;return;}
  if(placeTarget&&!breakTarget){if(hoverOutline)hoverOutline.visible=false;return;}
  let px,py,pz,n=null;
  if(breakTarget){px=breakTarget.x+.5;py=breakTarget.y+.5;pz=breakTarget.z+.5;}
  else{
    if(!aimHit){if(hoverOutline)hoverOutline.visible=false;return;}
    const p=aimHit.object.position;px=p.x;py=p.y;pz=p.z;n=aimHit.face.normal;
  }
  if(!hoverOutline){
    hoverOutline=new THREE.Group();hoverOutline.renderOrder=998;
    hoverFill=new THREE.Mesh(new THREE.BoxGeometry(1.012,1.012,1.012),new THREE.MeshBasicMaterial({color:0xffe14a,transparent:true,opacity:.16,depthWrite:false}));
    hoverEdges=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.014,1.014,1.014)),new THREE.LineBasicMaterial({color:0xffe14a}));
    hoverFace=new THREE.Mesh(new THREE.PlaneGeometry(.94,.94),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide}));
    hoverOutline.add(hoverFill);hoverOutline.add(hoverEdges);hoverOutline.add(hoverFace);scene.add(hoverOutline);
  }
  hoverOutline.position.set(px,py,pz);
  const col=breakTarget?0xffffff:0x000000;
  hoverFill.material.color.setHex(col);hoverEdges.material.color.setHex(col);
  if(false){
    hoverFace.visible=true;
    hoverFace.position.set(n.x*.508,n.y*.508,n.z*.508);
    hoverFace.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(n.x,n.y,n.z));
  }else hoverFace.visible=false;
  hoverOutline.visible=true;
}

/* ── PREVIZUALIZARE PLASARE (fantomă) + țintă precisă ── */
const ghostMatCache={};
function ghostMats(type){
  if(!ghostMatCache[type]){
    const m=getMat(type),arr=Array.isArray(m)?m:[m];
    const cl=arr.map(q=>{const c=q.clone();c.transparent=true;c.opacity=.5;c.depthWrite=false;return c});
    ghostMatCache[type]=Array.isArray(m)?cl:cl[0];
  }
  return ghostMatCache[type];
}
function ensureGhost(){
  if(ghostGrp)return;
  ghostGrp=new THREE.Group();
  ghostBox=new THREE.Mesh(new THREE.BoxGeometry(.97,.97,.97),MS.stone);
  ghostBox.renderOrder=997;
  ghostEdges=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02,1.02,1.02)),new THREE.LineBasicMaterial({color:0x44ff88,depthTest:false,transparent:true}));
  ghostEdges.renderOrder=999;
  ghostGrp.add(ghostBox);ghostGrp.add(ghostEdges);scene.add(ghostGrp);
}
// celula liberă lipită de fața lovită
function cellFromHit(h){
  const n=h.face.normal.clone().round(),p=h.object.position;
  return {x:Math.floor(p.x)+n.x,y:Math.floor(p.y)+n.y,z:Math.floor(p.z)+n.z};
}
function cellInWorld(c){return c.y>=0&&c.y<64&&c.x>=0&&c.z>=0&&c.x<CHUNK&&c.z<CHUNK}
function cellOk(c){
  return !!c&&cellInWorld(c)&&!worldMap[wk(c.x,c.y,c.z)]&&!blockIntersectsPlayer(c.x,c.y,c.z);
}
function updateGhost(){
  if(ghostGrp)ghostGrp.visible=false;return;
  if(!gameRunning||gamePaused||breakTarget){if(ghostGrp)ghostGrp.visible=false;return;}
  if(placeTarget){
    // ținta se anulează dacă ai plecat prea departe sau a fost ocupată între timp
    const dx=placeTarget.x+.5-camera.position.x,dy=placeTarget.y+.5-camera.position.y,dz=placeTarget.z+.5-camera.position.z;
    if(dx*dx+dy*dy+dz*dz>(REACH+3)*(REACH+3)||worldMap[wk(placeTarget.x,placeTarget.y,placeTarget.z)])placeTarget=null;
  }
  const c=placeTarget||(aimHit?cellFromHit(aimHit):null);
  if(!c){if(ghostGrp)ghostGrp.visible=false;return;}
  ensureGhost();
  const type=getCurBlock();
  if(type!==ghostType){ghostBox.material=ghostMats(type);ghostType=type;}
  ghostGrp.position.set(c.x+.5,c.y+.5,c.z+.5);
  // verde = crucea de țintire, albastru = loc ales prin atingere, roșu = nu se poate
  ghostEdges.material.color.setHex(cellOk(c)?(placeTarget?0x7ad7ff:0x44ff88):0xff4040);
  ghostGrp.visible=true;
}
function placeAtCell(c){
  if(!c)return false;
  if(!cellInWorld(c)){showHint('Aici e marginea hărții — nu se poate construi');return false;}
  if(worldMap[wk(c.x,c.y,c.z)])return false;
  if(blockIntersectsPlayer(c.x,c.y,c.z)){showHint('Nu poți plasa blocul în tine — fă un pas înapoi');return false;}
  addBlock(c.x,c.y,c.z,getCurBlock(),false,true);
  placeUndo.push({x:c.x,y:c.y,z:c.z});if(placeUndo.length>80)placeUndo.shift();
  playPlace();
  return true;
}
function undoPlace(){
  if(!gameRunning||gamePaused)return;
  let c=null;
  while(placeUndo.length){c=placeUndo.pop();if(worldMap[wk(c.x,c.y,c.z)])break;c=null}
  if(!c){showHint('Nu mai e nimic de anulat');return}
  removeBlock(c.x,c.y,c.z,false);
  playBreak();
  showHint('↶ Ultimul bloc a fost anulat');
}

/* ── Text XP flotant ── */
function spawnXPText(amount,x,y){
  const el=document.createElement('div');
  el.textContent='+'+amount+' XP';
  el.style.cssText=`position:fixed;left:${x}px;top:${y}px;font-family:var(--fd);font-size:.65rem;color:#ffd700;text-shadow:0 0 6px rgba(255,215,0,.8);pointer-events:none;z-index:310;transform:translateX(-50%);animation:xpFloat 1.2s ease-out forwards`;
  document.body.appendChild(el);
  setTimeout(()=>el.remove(),1300);
}
// CSS pentru animația xpFloat
const xpStyle=document.createElement('style');
xpStyle.textContent='@keyframes xpFloat{0%{opacity:1;transform:translateX(-50%) translateY(0)}100%{opacity:0;transform:translateX(-50%) translateY(-40px)}}';
document.head.appendChild(xpStyle);
const ah=document.getElementById('action-hint');
let hintT=null;
function showHint(msg){ah.textContent=msg;ah.classList.add('show');clearTimeout(hintT);hintT=setTimeout(()=>ah.classList.remove('show'),2400)}

/* ══ MINIMAP ══ */
const mmCanvas=document.getElementById('mm');
const mmCtx=mmCanvas.getContext('2d');
mmCanvas.width=96;mmCanvas.height=96;
const MM_SCALE=96/CHUNK; // pixeli per bloc

const MINIMAP_COLORS={
  grass:'#3a7a2a',dirt:'#6b4c2a',stone:'#7a6e60',
  wood:'#7a4e28',holy:'#d8ccb8',brick:'#a05535',
  marble:'#d8d0c0',sand:'#c8a86a',
  gold:'#c89020',clay:'#a06858',
  glass_b:'#4060d0',glass_r:'#d04040',glass_g:'#40a050',
};
const SANCTUARY_X=CHUNK-3.5;
const SANCTUARY_Z=CHUNK-3.5;
/* ══ LOCURI (construcții principale) ══ */
const PLACES=[
 {id:'biserica',i:'⛪',n:'Biserica Ortodoxă',x:SCL(13),z:SCL(4),d:'Biserică mare cu turlă și cupolă, stil bizantin. Model pentru turlă și vitralii.'},
 {id:'capela',i:'✝',n:'Capela Catolică',x:SCL(23),z:SCL(4),d:'Capelă romano-catolică. Model pentru arcade și piatră.'},
 {id:'altar',i:'🕯',n:'Altarul din aer liber',x:SCL(5),z:SCL(5),d:'Altar mic, cu candelă.'},
 {id:'cruce',i:'✝',n:'Crucea Mare',x:SCL(14),z:SCL(14),d:'Crucea din centrul lumii — punct bun de orientare.'},
 {id:'fantana',i:'⛲',n:'Fântâna',x:SCL(24),z:SCL(16),d:'Fântână de piatră, în est.'},
 {id:'rozeta',i:'🌹',n:'Rozeta Gotică',x:SCL(2),z:SCL(14),d:'Fereastră rotundă din vitralii, ca la catedralele gotice.'},
 {id:'cupola',i:'🕌',n:'Cupola Bizantină',x:SCL(14),z:SCL(23),d:'Cupolă rotundă din aur și blocuri sfinte.'},
 {id:'clopotnita',i:'🔔',n:'Clopotnița',x:SCL(21),z:SCL(21),d:'Turn cu clopot. Atinge 🔔 ca să-l auzi.'},
 {id:'atelier',i:'⚒',n:'Atelierul Constructorilor',x:SCL(11),z:SCL(19),d:'Aici te apuci de construit. Atelierul de rețete se deschide cu ⚒ de oriunde.'},
 {id:'zid',i:'🧱',n:'Zidul Mănăstirii',x:SCL(13),z:SCL(28),d:'Zid lung de piatră. Model pentru mănăstire.'},
 {id:'scriptorium',i:'📜',n:'Scriptoriul',x:SCL(2),z:SCL(27),d:'Locul în care se scriau cărțile.'},
 {id:'piata',i:'🏛',n:'Piața Pelerinilor',x:SCL(23),z:SCL(33),d:'Piață cu tarabe, în sud.'},
 {id:'schit',i:'🛖',n:'Schitul Pelerinului',x:SCL(15),z:SCL(33),d:'Locuință retrasă, pentru liniște.'},
 {id:'belvedere',i:'🔭',n:'Terasa Belvedere',x:SCL(8),z:SCL(32),d:'Terasă cu priveliște asupra lumii.'},
 {id:'maslini',i:'🌳',n:'Livada de Măslini',x:SCL(2),z:SCL(33),d:'Livadă în colțul de sud-vest.'},
 {id:'icoane',i:'🖼',n:'Galeria de Icoane',x:SCL(28),z:SCL(10),d:'Galerie cu icoane, în nord-est.'},
 {id:'ospiciu',i:'🛏',n:'Ospiciul Pelerinilor',x:SCL(34),z:SCL(21),d:'Casă de odihnă pentru pelerini.'},
 {id:'sanctuar',i:'☩',n:'Sanctuarul Păcii',x:SANCTUARY_X,z:SANCTUARY_Z,d:'Destinația finală, în colțul de sud-est. Aici se termină pelerinajul.'},
];
const PL=id=>PLACES.find(p=>p.id===id);

/* ══ PAȘI EXACȚI PENTRU FIECARE MISIUNE ══ */
const MISSION_HOW={
 m01:'Jos alegi 🧱 Zidărie → Piatră. Atinge pământul unde vrei blocul (apare o previzualizare), apoi atinge-l din nou sau apasă 🧱 (PC: clic dreapta).',
 m02:'Alege orice bloc și plasează 20, unul lângă altul (de exemplu un pătrat 5×4).',
 m03:'Jos alegi ☩ Sacru → Sfânt. Plasează 5 blocuri. Uită-te la Biserica Ortodoxă ca model.',
 m04:'Pune blocuri unul peste altul într-o coloană de 8. Ca să urci, folosește butonul ✈ (zbor) sau sari.',
 m05:'Alege ☩ Sacru → Vitraliu A, R și V. Plasează câte 2 din fiecare culoare (6 în total).',
 m06:'Alege ☩ Sacru → Aur. Plasează 8 blocuri, de exemplu o linie lungă (iconostas).',
 m07:'Alege 🧱 Zidărie → Marmură. Plasează 15 blocuri, de exemplu un rând de coloane.',
 m08:'Alege 🧱 Zidărie → Cărămidă. Fă un zid plin: 5 blocuri lățime și 6 înălțime (30 de blocuri).',
 m09:'Alege 🌿 Natură → Lemn. Plasează 10 blocuri de lemn.',
 m10:'Plasează 30 de Piatră (🧱 Zidărie) și 10 de Lemn (🌿 Natură), în orice ordine.',
 m11:'Plasează 20 de Cărămidă și 5 de Marmură (ambele în 🧱 Zidărie).',
 m12:'Continuă să construiești liber până ajungi la 100 de blocuri în total.',
 m13:'Plasează 9 vitralii (orice culoare) într-un pătrat 3×3, ca la Rozeta Gotică.',
 m14:'Plasează 10 de Aur și 10 de Sfânt (☩ Sacru). Fă-le în formă rotundă, ca la Cupola Bizantină.',
 m15:'Continuă să construiești până la 200 de blocuri în total.',
 m16:'Mergi la Sanctuarul Păcii (săgeata te duce acolo). În zona lui plasează 20 de Marmură și 20 de Sfânt.'
};
const MISSION_WHERE={m03:'biserica',m04:'biserica',m05:'biserica',m06:'biserica',m07:'capela',m08:'capela',m09:'capela',m10:'zid',m11:'capela',m13:'rozeta',m14:'cupola',m16:'sanctuar'};
let guideManual=null;
function missProg(m){
  const st=missState[m.id];let v=0,mx=1;
  if(m.type==='place'){v=Math.min(st.progress.count||0,m.target);mx=m.target}
  else if(m.type==='multi_place'){const ks=Object.keys(m.blocks);v=ks.reduce((s,b)=>s+Math.min(st.progress[b]||0,m.blocks[b]),0);mx=ks.reduce((s,b)=>s+m.blocks[b],0)}
  else{v=st.progress.done?1:0;mx=1}
  return [v,mx];
}
function curMission(){return MISSIONS.find(m=>!missState[m.id].done)||null}
function getGuideTarget(){
  if(guideManual)return PL(guideManual);
  const m=curMission();
  if(!m)return PL('sanctuar');
  return PL(MISSION_WHERE[m.id]||'atelier');
}
let lastSanctuaryReadout='';

let lastGuideHtml='';
function arrowTo(x,z){
  const dx=x-camera.position.x,dz=z-camera.position.z;
  const angle=yaw+Math.PI-Math.atan2(dx,dz);
  const oct=Math.round(((angle+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8;
  return {a:['↑','↗','→','↘','↓','↙','←','↖'][oct],d:Math.hypot(dx,dz)};
}
function updateSanctuaryTracker(){
  const m=curMission(),t=getGuideTarget();if(!t)return;
  const r=arrowTo(t.x,t.z);
  let title,how;
  if(m){const [v,mx]=missProg(m);title=`${m.icon} Pasul ${MISSIONS.indexOf(m)+1}/${MISSIONS.length}: ${m.name} · ${v}/${mx}`;how=MISSION_HOW[m.id]||m.desc}
  else{title='🕊 Toate misiunile sunt gata';how='Pelerinajul s-a încheiat. Construiește liber.'}
  const dist=r.d<10?r.d.toFixed(1):Math.round(r.d);
  const html=title+'|'+how+'|'+r.a+t.n+dist;
  if(html===lastGuideHtml)return;lastGuideHtml=html;
  document.getElementById('ot-title').textContent=title;
  document.getElementById('ot-how').textContent=how;
  document.getElementById('objective-direction').textContent=r.a;
  document.getElementById('ot-name').textContent=(guideManual?'📍 ':'👁 Model: ')+t.n;
  document.getElementById('objective-distance').textContent=dist+' m';
}

/* ══ ETICHETE 3D (doar cele mai apropiate 3 locuri) ══ */
const placeSprites=[];
function makePlaceSprite(p){
  const c=document.createElement('canvas');c.width=512;c.height=96;
  const g=c.getContext('2d');
  g.fillStyle='rgba(10,6,0,.78)';g.fillRect(0,0,512,96);
  g.strokeStyle='#e8b95a';g.lineWidth=4;g.strokeRect(2,2,508,92);
  g.fillStyle='#ffe8a0';g.font='bold 40px sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillText(p.i+' '+p.n,256,50);
  const tex=new THREE.CanvasTexture(c);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false,fog:false}));
  sp.scale.set(6.4,1.2,1);sp.renderOrder=999;sp.visible=false;
  sp.position.set(p.x,tH(Math.round(p.x),Math.round(p.z))+11,p.z);
  scene.add(sp);return sp;
}
function updatePlaceLabels(){
  if(!placeSprites.length)PLACES.forEach(p=>placeSprites.push(makePlaceSprite(p)));
  const ds=PLACES.map((p,i)=>({i,d:Math.hypot(p.x-camera.position.x,p.z-camera.position.z)})).sort((a,b)=>a.d-b.d);
  placeSprites.forEach(s=>s.visible=false);
  ds.slice(0,3).forEach(o=>{if(o.d<24)placeSprites[o.i].visible=true});
}

/* ══ PANOU LOCURI ══ */
function renderPlaces(){
  const list=document.getElementById('places-list');list.innerHTML='';
  const items=PLACES.map(p=>({p,r:arrowTo(p.x,p.z)})).sort((a,b)=>a.r.d-b.r.d);
  const tg=getGuideTarget();
  items.forEach(({p,r})=>{
    const c=document.createElement('div');c.className='place-card'+(tg&&tg.id===p.id?' sel':'');
    c.innerHTML=`<div class="place-ic">${p.i}</div><div><div class="place-nm">${p.n}</div><div class="place-ds">${p.d}</div></div><div class="place-dist">${r.a}<br>${Math.round(r.d)} m</div>`;
    c.addEventListener('click',()=>{guideManual=p.id;lastGuideHtml='';closePlaces();updateSanctuaryTracker();drawMinimap();showHint('📍 Săgeata arată spre: '+p.n)});
    list.appendChild(c);
  });
}
function openPlaces(){
  if(!gameRunning)return;
  renderPlaces();document.getElementById('places-panel').style.display='flex';setPause(true);
}
function closePlaces(){document.getElementById('places-panel').style.display='none';setPause(false)}
setTimeout(()=>{
  document.getElementById('objective-tracker').addEventListener('click',openPlaces);
  document.getElementById('places-close').addEventListener('click',closePlaces);
  document.getElementById('places-auto').addEventListener('click',()=>{guideManual=null;lastGuideHtml='';closePlaces();updateSanctuaryTracker();drawMinimap();showHint('Săgeata urmează din nou misiunea')});
  document.getElementById('btn-places-p').addEventListener('click',()=>{setPause(false);openPlaces()});
  document.getElementById('btn-howto-p').addEventListener('click',()=>{setPause(false);showTutorial()});
  document.addEventListener('keydown',e=>{if(e.code==='KeyG'&&gameRunning){if(document.getElementById('places-panel').style.display==='flex')closePlaces();else if(!gamePaused)openPlaces()}});
},0);

const mmBase=document.createElement('canvas');mmBase.width=mmBase.height=96;
let mmDirty=true,mmLast=0,mmRGB=null;
function mmBuild(){
  if(!mmRGB){mmRGB={};const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');
    for(const k in MINIMAP_COLORS){x.clearRect(0,0,1,1);x.fillStyle=MINIMAP_COLORS[k];x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;mmRGB[k]=[d[0],d[1],d[2]]}}
  const bx=mmBase.getContext('2d'),im=bx.createImageData(96,96),d=im.data;
  for(let j=0;j<96;j++)for(let i=0;i<96;i++){
    const X=Math.min(CHUNK-1,Math.floor((i+.5)/MM_SCALE)),Z=Math.min(CHUNK-1,Math.floor((j+.5)/MM_SCALE)),ty=colTop[X*CHUNK+Z],o=(j*96+i)*4;
    if(ty<0){d[o]=10;d[o+1]=6;d[o+2]=0;d[o+3]=255;continue}
    const c=mmRGB[worldMap[wk(X,ty,Z)]||'stone']||[136,136,136];d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255;
  }
  bx.putImageData(im,0,0);mmDirty=false;mmLast=performance.now();
}
function drawMinimap(){
  mmCtx.clearRect(0,0,96,96);
  // Fond
  mmCtx.fillStyle='#0a0600';
  mmCtx.fillRect(0,0,96,96);
  // Terenul se desenează dintr-o imagine păstrată în memorie (se reface cel mult la ~0,7 s după o modificare)
  if(mmDirty&&performance.now()-mmLast>700)mmBuild();
  mmCtx.drawImage(mmBase,0,0);
  // Jucator — punct alb
  const px=camera.position.x,pz=camera.position.z;
  mmCtx.fillStyle='#ffffff';
  mmCtx.beginPath();
  mmCtx.arc(px*MM_SCALE,pz*MM_SCALE,2.5,0,Math.PI*2);
  mmCtx.fill();
  // Directia privirii
  const dx=-Math.sin(yaw)*6,dz=-Math.cos(yaw)*6;
  mmCtx.strokeStyle='rgba(255,255,255,.7)';
  mmCtx.lineWidth=1.5;
  mmCtx.beginPath();
  mmCtx.moveTo(px*MM_SCALE,pz*MM_SCALE);
  mmCtx.lineTo((px+dx)*MM_SCALE,(pz+dz)*MM_SCALE);
  mmCtx.stroke();
  // Locuri: puncte mici, discrete
  PLACES.forEach((p,i)=>{
    mmCtx.beginPath();mmCtx.arc(p.x*MM_SCALE,p.z*MM_SCALE,1.6,0,Math.PI*2);
    mmCtx.fillStyle='rgba(255,236,170,.75)';mmCtx.fill();
  });
  // Țintă curentă: inel mare auriu
  const tg=getGuideTarget();
  if(tg){
    const tx=tg.x*MM_SCALE,tz=tg.z*MM_SCALE;
    mmCtx.beginPath();mmCtx.arc(tx,tz,5,0,Math.PI*2);
    mmCtx.fillStyle='rgba(10,6,0,.8)';mmCtx.fill();
    mmCtx.strokeStyle='#ffd24a';mmCtx.lineWidth=2;mmCtx.stroke();
    mmCtx.fillStyle='#ffe8a0';mmCtx.fillRect(tx-1,tz-1,2,2);
  }
}

/* ══ MENIU PAUZA ══ */
let gameRunning=false,gamePaused=false;
let gameStartTime=0,totalPlaySeconds=0;

function updatePauseStats(){
  const ld=getLevelData(playerLevel);
  document.getElementById('pst-level').textContent=`${playerLevel} · ${ld.name}`;
  document.getElementById('pst-xp').textContent=playerXP;
  document.getElementById('pst-placed').textContent=totalBlocksPlaced;
  const doneMiss=Object.values(missState).filter(s=>s.done).length;
  document.getElementById('pst-missions').textContent=`${doneMiss}/${MISSIONS.length}`;
  const secs=totalPlaySeconds+Math.floor((Date.now()-gameStartTime)/1000);
  const mins=Math.floor(secs/60),hrs=Math.floor(mins/60);
  document.getElementById('pst-time').textContent=hrs>0?`${hrs}h ${mins%60}m`:`${mins} min`;
  document.getElementById('pst-fly').textContent=flyMode?'✈ Activ':'Off';
  document.getElementById('pause-coords').textContent=
    `Poziție: ${Math.floor(camera.position.x)}, ${Math.floor(camera.position.y)}, ${Math.floor(camera.position.z)}`;
}

function setPause(p){
  gamePaused=p;
  const sp=document.getElementById('screen-pause');
  sp.style.display=p?'flex':'none';
  if(p){
    document.exitPointerLock&&document.exitPointerLock();
    updatePauseStats();
  }
}

document.getElementById('btn-resume').addEventListener('click',()=>setPause(false));
document.getElementById('btn-save-p').addEventListener('click',()=>{saveWorld();setPause(false)});
document.getElementById('btn-screenshot').addEventListener('click',takeScreenshot);
document.getElementById('btn-share-screenshot').addEventListener('click',shareScreenshot);

function captureWorldImage(){
  // Randează un frame fără UI, returnează dataUrl și blob
  setPause(false);
  const hideIds=['hud','xhair','hotbar','hb-tabs','hb-slots','bell-btn','music-btn',
    'weather-orb','save-orb','time-orb','craft-btn','minimap','objective-tracker','dpad','joy-wrap','sprint-btn','sneak-btn','look-zone','jump-btn','keys-hint','action-hint'];
  hideIds.forEach(id=>{const e=document.getElementById(id);if(e)e.style.visibility='hidden'});
  renderer.render(scene,camera);
  const dataUrl=canvas.toDataURL('image/png');
  hideIds.forEach(id=>{const e=document.getElementById(id);if(e)e.style.visibility=''});
  setPause(true);
  return dataUrl;
}

function takeScreenshot(){
  const dataUrl=captureWorldImage();
  const a=document.createElement('a');
  const ts=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
  a.download='lumea-credintei-'+ts+'.png';
  a.href=dataUrl;a.click();
  showHint('📷 Planșa salvată!');
}

async function shareScreenshot(){
  const dataUrl=captureWorldImage();
  // Convertește dataUrl în Blob
  const res=await fetch(dataUrl);
  const blob=await res.blob();
  const ts=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
  const file=new File([blob],'lumea-credintei-'+ts+'.png',{type:'image/png'});
  if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
    try{
      await navigator.share({
        title:'Lumea Credinței',
        text:'Privește planșa mea din jocul Lumea Credinței! ☩',
        files:[file]
      });
      showHint('📤 Planșa distribuită!');
    }catch(err){
      if(err.name!=='AbortError') shareAsFallback(dataUrl,ts);
    }
  } else {
    shareAsFallback(dataUrl,ts);
  }
}

function shareAsFallback(dataUrl,ts){
  // Fallback: deschide imaginea într-un tab nou pentru copiere/salvare manuală
  const w=window.open('','_blank');
  if(w){
    w.document.write('<html><body style="margin:0;background:#1a1a2e;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif;color:#fff;"><p style="margin:16px 0 8px;font-size:1.1em">☩ Planșa ta din <b>Lumea Credinței</b> ☩</p><img src="'+dataUrl+'" style="max-width:96vw;max-height:80vh;border-radius:8px;box-shadow:0 4px 24px #0007"><p style="margin:12px 0 4px;font-size:.9em;opacity:.7">Apasă lung pe imagine (mobil) sau clic-dreapta → Salvează (PC) pentru a o descărca.</p></body></html>');
    w.document.close();
  } else {
    // Ultimul fallback: descarcă direct
    const a=document.createElement('a');
    a.download='lumea-credintei-'+(ts||'plansa')+'.png';
    a.href=dataUrl;a.click();
  }
  showHint('📷 Planșa deschisă - distribuie din browser!');
}
document.getElementById('btn-bell-p').addEventListener('click',()=>{playBell();setPause(false)});
document.getElementById('btn-menu').addEventListener('click',()=>{
  setPause(false);
  saveNow();
  gameRunning=false;
  hideGameUI();
  netDisconnect();setNetBusy(false);netStatus('');
  document.getElementById('screen-start').style.display='flex';
});

function showGameUI(){
  const els=['hud','xhair','action-hint','time-orb','save-orb','hotbar','bell-btn','minimap','objective-tracker','keys-hint','weather-orb','craft-btn'];
  els.forEach(id=>{
    const el=document.getElementById(id);if(!el)return;
    if(['joy-wrap','bell-btn','time-orb','save-orb','weather-orb','craft-btn'].includes(id))el.style.display='flex';
    else if(id==='hotbar'||id==='minimap')el.style.display='flex';
    else el.style.display='block';
  });
  // butoane pentru telefon: poză a planșei și rotire ecran
  const touchDev=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
  ['shot-btn','rot-btn'].forEach(id=>{const el=document.getElementById(id);if(el)el.style.display=touchDev?'flex':'none'});
  // XP Bar + Inventory button
  const xpW=document.getElementById('xp-wrap');if(xpW)xpW.style.display='flex';
  updateXPBar();
  drawMinimap();
  updateSanctuaryTracker();
  const invB=document.getElementById('inv-btn');if(invB)invB.style.display='flex';
  // HUD arată numele lumii
  updateNetHud();
  const isMob='ontouchstart' in window;
  if(isMob){
    document.getElementById('keys-hint').style.display='none';
    document.getElementById('look-zone').style.display='block';
    document.getElementById('jump-btn').style.display='flex';
    document.getElementById('music-btn').style.display='flex';
    document.getElementById('joy-wrap').style.display='block';
    document.getElementById('sprint-btn').style.display='flex';
    document.getElementById('sneak-btn').style.display='flex';
    document.getElementById('fly-btn').style.display='flex';
    document.getElementById('dpad').style.display='none';
    document.body.classList.add('clean');
  }
  spawnPlayer();gameRunning=true;gameStartTime=Date.now();showMissionsBtn();showAmbientOrb();initDoves();if(isMobile)showGameButtons();gamePaused=false;
}

function hideGameUI(){
  document.body.classList.remove('clean','show-all');
  ['hud','xhair','action-hint','time-orb','save-orb','hotbar','joy-wrap','bell-btn','minimap','objective-tracker','keys-hint','look-zone','jump-btn','music-btn','weather-orb','dpad','craft-btn','xp-wrap','undo-btn','place-btn','place-label','inv-btn','sprint-btn','sneak-btn','fly-btn','shot-btn','rot-btn'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.style.display='none';
  });
}

/* ══ MULTIPLAYER (WebRTC prin PeerJS, cu cod de cameră) ══ */
const PLAYER_KEY='lumea-credintei-player';
const PEER_PREFIX='lumea-credintei-';
const PEER_OPTS=window.LUMEA_PEER_OPTS||{};
const CODE_ALPHABET='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const VALID_BLOCKS=new Set(['grass','dirt','stone','wood','holy','brick','marble','sand','gold','clay','glass_b','glass_r','glass_g']);
let playerName='Pelerin';
try{const n=localStorage.getItem(PLAYER_KEY);if(n){playerName=n;document.getElementById('player-name-input').value=n}}catch(e){}
let netRole=null,netPeer=null,netHostConn=null,netMyId='',roomCode='';
let netWorldReady=false,netQueue=[],netPosTimer=0,netClosing=false,baseWorld={};
const netConns=new Map();
const netPlayers=new Map();

function readPlayerName(){
  const v=document.getElementById('player-name-input').value.trim().slice(0,16);
  playerName=v||'Pelerin';
  try{localStorage.setItem(PLAYER_KEY,playerName)}catch(e){}
}
function netStatus(msg,err){const el=document.getElementById('net-status');if(!el)return;el.textContent=msg||'';el.classList.toggle('err',!!err)}
function setNetBusy(b){['btn-host','btn-join'].forEach(id=>{const e=document.getElementById(id);if(e)e.disabled=b})}
function makeRoomCode(){let c='';for(let i=0;i<5;i++)c+=CODE_ALPHABET[Math.floor(Math.random()*CODE_ALPHABET.length)];return c}
function netErrText(err){
  const t=err&&err.type;
  if(t==='peer-unavailable')return 'Camera nu a fost găsită. Verifică codul.';
  if(t==='timeout')return 'Conectarea a expirat. Verifică internetul.';
  if(t==='unavailable-id')return 'Cod ocupat, încearcă din nou.';
  if(t==='browser-incompatible')return 'Browserul nu suportă conexiunea directă.';
  return 'Nu m-am putut conecta ('+(t||'eroare')+').';
}
function netDefer(fn){if(netWorldReady)fn();else netQueue.push(fn)}
function netBroadcast(msg,exceptId){
  netConns.forEach((c,id)=>{if(id!==exceptId&&c.conn.open){try{c.conn.send(msg)}catch(e){}}});
}
function netBlock(x,y,z,type){
  if(cloud.world&&gameRunning&&!netApplying){cloudEdit(x,y,z,type);return}
  if(!netRole||!gameRunning||netApplying)return;
  const msg={t:'blk',x,y,z,b:type||null};
  if(netRole==='host')netBroadcast(msg,null);
  else if(netHostConn&&netHostConn.open){try{netHostConn.send(msg)}catch(e){}}
}
let netApplying=false;
function validBlk(m){
  return Number.isInteger(m.x)&&Number.isInteger(m.y)&&Number.isInteger(m.z)&&
    m.x>=0&&m.x<CHUNK&&m.z>=0&&m.z<CHUNK&&m.y>=0&&m.y<64&&(m.b===null||VALID_BLOCKS.has(m.b));
}
function netApplyBlock(m){
  if(!validBlk(m))return;
  netApplying=true;
  try{
    if(m.b)addBlock(m.x,m.y,m.z,m.b,false,false);
    else removeBlock(m.x,m.y,m.z,false);
  }finally{netApplying=false}
}
function makeSnapshot(){
  const extra={},removed=[];
  for(const k in worldMap)if(worldMap[k]!==baseWorld[k])extra[k]=worldMap[k];
  for(const k in baseWorld)if(!worldMap[k])removed.push(k);
  return {t:'snap',extra,removed,gone:Array.from(goneNature).slice(0,6000),world:worldName};
}
function applySnapshot(m){
  for(const k of m.removed||[]){
    delete worldMap[k];
  }
  const ex=m.extra||{};
  for(const k in ex){
    if(!VALID_BLOCKS.has(ex[k]))continue;
    worldMap[k]=ex[k];
  }
  if(m.world){worldName=String(m.world).slice(0,32)}
  if(Array.isArray(m.gone))for(const k of m.gone.slice(0,6000)){const q=String(k).split(',');const a=+q[0],b=+q[1];if(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<CHUNK&&b<CHUNK&&natureCells.size)natureAt(a,tH(a,b)+1,b)}
  refreshMeshes();
  updateNetHud();
}

/* avatare jucători la distanță */
function hashColor(str){let h=0;for(let i=0;i<str.length;i++)h=(h*31+str.charCodeAt(i))>>>0;return new THREE.Color().setHSL((h%360)/360,.55,.5)}
function makeNameSprite(name){
  const c=document.createElement('canvas');c.width=256;c.height=64;
  const x=c.getContext('2d');
  x.fillStyle='rgba(10,6,0,.6)';x.fillRect(0,8,256,48);
  x.font='600 26px Cinzel, Georgia, serif';x.textAlign='center';x.textBaseline='middle';
  x.fillStyle='#f0d48a';x.fillText(name,128,33,236);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
  sp.scale.set(1.6,.4,1);sp.position.set(0,2.2,0);sp.renderOrder=20;
  return sp;
}
function createAvatar(name){
  const g=new THREE.Group();
  const cloth=new THREE.MeshStandardMaterial({color:hashColor(name),roughness:.85});
  const skin=new THREE.MeshStandardMaterial({color:0xe8c9a0,roughness:.9});
  const dark=new THREE.MeshStandardMaterial({color:0x2a2018,roughness:.9});
  const legs=new THREE.Mesh(new THREE.BoxGeometry(.4,.7,.25),dark);legs.position.y=.35;
  const torso=new THREE.Mesh(new THREE.BoxGeometry(.52,.7,.28),cloth);torso.position.y=1.05;
  const head=new THREE.Mesh(new THREE.BoxGeometry(.4,.4,.4),skin);head.position.y=1.6;
  const visor=new THREE.Mesh(new THREE.BoxGeometry(.3,.1,.05),dark);visor.position.set(0,1.62,.21);
  [legs,torso,head,visor].forEach(m=>{m.castShadow=true;g.add(m)});
  g.add(makeNameSprite(name));
  scene.add(g);
  return g;
}
function updateRemote(m){
  if(typeof m.x!=='number'||typeof m.y!=='number'||typeof m.z!=='number')return;
  let p=netPlayers.get(m.id);
  if(!p){
    const nm=String(m.n||'Pelerin').slice(0,16);
    p={name:nm,mesh:createAvatar(nm),tx:m.x,ty:m.y-1.65,tz:m.z,tyaw:(m.yw||0)+Math.PI,last:0};
    p.mesh.position.set(p.tx,p.ty,p.tz);p.mesh.rotation.y=p.tyaw;
    netPlayers.set(m.id,p);
    updateNetHud();
  }
  p.tx=m.x;p.ty=m.y-1.65;p.tz=m.z;p.tyaw=(m.yw||0)+Math.PI;p.last=performance.now();
}
function removeRemote(id,silent){
  const p=netPlayers.get(id);if(!p)return;
  scene.remove(p.mesh);netPlayers.delete(id);
  if(!silent)showToast('☩ '+p.name+' a plecat');
  updateNetHud();
}
function updateAvatars(dt){
  if(!netPlayers.size)return;
  const k=Math.min(1,dt*12),now=performance.now();
  netPlayers.forEach((p,id)=>{
    if(now-p.last>15000){removeRemote(id,true);return;}
    const mp=p.mesh.position;
    mp.x+=(p.tx-mp.x)*k;mp.y+=(p.ty-mp.y)*k;mp.z+=(p.tz-mp.z)*k;
    const d=(((p.tyaw-p.mesh.rotation.y+Math.PI)%(Math.PI*2))+Math.PI*2)%(Math.PI*2)-Math.PI;
    p.mesh.rotation.y+=d*k;
  });
}
function netSendPos(){
  if(!netRole||!gameRunning)return;
  const msg={t:'pos',id:netRole==='host'?'host':netMyId,n:playerName,
    x:+camera.position.x.toFixed(2),y:+camera.position.y.toFixed(2),z:+camera.position.z.toFixed(2),yw:+yaw.toFixed(2)};
  if(netRole==='host')netBroadcast(msg,null);
  else if(netHostConn&&netHostConn.open){try{netHostConn.send(msg)}catch(e){}}
}
function netTick(dt){
  if(cloud.world)cloudTick();
  if(!netRole)return;
  netPosTimer+=dt;
  if(netPosTimer>=.08){netPosTimer=0;netSendPos();}
}
function updateNetHud(){
  const h=document.getElementById('hud');
  let t='☩ '+worldName+' ☩';
  if(cloud.world)t='☩ '+worldName+(cloud.world.kind==='personal'&&cloud.world.owner!==cloud.uid?' · de '+(cloud.world.owner_name||'un membru'):'')+' ☩ · '+(netPlayers.size+1)+' online'+(cloud.canBuild?'':' · 👁 vizită');
  else if(netRole)t+=' · Cameră '+roomCode+' · '+(netPlayers.size+1)+' jucători';
  if(h)h.textContent=t;
  const cb=document.getElementById('btn-copy-room');
  if(cb){cb.style.display=netRole&&roomCode?'block':'none';cb.textContent='📋 Cod cameră: '+roomCode;}
}

/* gazdă */
function netHostStart(code){
  return new Promise((resolve,reject)=>{
    const peer=new Peer(PEER_PREFIX+code,PEER_OPTS);
    let opened=false;
    const timer=setTimeout(()=>{if(!opened){try{peer.destroy()}catch(e){}reject({type:'timeout'})}},15000);
    peer.on('open',()=>{opened=true;clearTimeout(timer);netPeer=peer;netRole='host';roomCode=code;resolve()});
    peer.on('error',err=>{
      if(!opened){clearTimeout(timer);try{peer.destroy()}catch(e){}reject(err)}
      else if(!netClosing)showToast('Eroare rețea: '+(err&&err.type||'necunoscută'),3500);
    });
    peer.on('connection',conn=>netHostAccept(conn));
    peer.on('disconnected',()=>{try{if(!netClosing)peer.reconnect()}catch(e){}});
  });
}
function netHostAccept(conn){
  let name='Pelerin',joined=false;
  conn.on('data',m=>netDefer(()=>{
    if(!netRole||!m||typeof m!=='object')return;
    if(m.t==='hello'){
      if(joined||!conn.open)return;
      joined=true;name=String(m.n||'Pelerin').slice(0,16);
      netConns.set(conn.peer,{conn,name});
      try{conn.send(makeSnapshot())}catch(e){}
      netBroadcast({t:'join',id:conn.peer,n:name},conn.peer);
      showToast('☩ '+name+' s-a alăturat');
      updateNetHud();netSendPos();
      return;
    }
    if(!joined)return;
    if(m.t==='blk'&&validBlk(m)){
      netApplyBlock(m);
      netBroadcast({t:'blk',x:m.x,y:m.y,z:m.z,b:m.b},conn.peer);
    } else if(m.t==='chat'&&typeof m.m==='string'){
      const tx=m.m.slice(0,160);chatReceive(conn.peer,name,tx);netBroadcast({t:'chat',id:conn.peer,n:name,m:tx},conn.peer);
    } else if(m.t==='pos'){
      const pm={t:'pos',id:conn.peer,n:name,x:m.x,y:m.y,z:m.z,yw:+m.yw||0};
      updateRemote(pm);netBroadcast(pm,conn.peer);
    }
  }));
  const gone=()=>{
    if(!netRole||!netConns.has(conn.peer))return;
    const nm=netConns.get(conn.peer).name;
    netConns.delete(conn.peer);removeRemote(conn.peer,true);
    netBroadcast({t:'leave',id:conn.peer},null);
    showToast('☩ '+nm+' a plecat');updateNetHud();
  };
  conn.on('close',gone);conn.on('error',gone);
}

/* oaspete */
function netJoin(code){
  return new Promise((resolve,reject)=>{
    const peer=new Peer(undefined,PEER_OPTS);
    let done=false;
    const fail=err=>{if(done)return;done=true;clearTimeout(timer);try{peer.destroy()}catch(e){}reject(err)};
    const timer=setTimeout(()=>fail({type:'timeout'}),15000);
    peer.on('error',err=>{if(!done)fail(err);else if(!netClosing)showToast('Eroare rețea: '+(err&&err.type||'necunoscută'),3500)});
    peer.on('open',id=>{
      netMyId=id;
      const conn=peer.connect(PEER_PREFIX+code,{reliable:true});
      conn.on('data',m=>netDefer(()=>netGuestHandle(m)));
      conn.on('open',()=>{
        if(done)return;
        done=true;clearTimeout(timer);
        netPeer=peer;netHostConn=conn;netRole='guest';roomCode=code;
        conn.send({t:'hello',n:playerName});
        resolve();
      });
      conn.on('close',()=>{
        if(netClosing||netRole!=='guest')return;
        showToast('Gazda a închis camera. Continui singur ☩',5000);
        netRole=null;netHostConn=null;
        [...netPlayers.keys()].forEach(i=>removeRemote(i,true));
        try{peer.destroy()}catch(e){}
        netPeer=null;updateNetHud();
      });
      conn.on('error',fail);
    });
  });
}
function netGuestHandle(m){
  if(!m||typeof m!=='object')return;
  if(m.t==='snap')applySnapshot(m);
  else if(m.t==='blk')netApplyBlock(m);
  else if(m.t==='pos'){if(m.id!==netMyId)updateRemote(m)}
  else if(m.t==='chat'&&typeof m.m==='string'){if(m.id!==netMyId)chatReceive(m.id,m.n,m.m)}
  else if(m.t==='join')showToast('☩ '+String(m.n||'Pelerin').slice(0,16)+' s-a alăturat');
  else if(m.t==='leave')removeRemote(m.id,false);
}
function netDisconnect(){
  netClosing=true;
  const had=netRole;netRole=null;
  try{netConns.forEach(c=>{try{c.conn.close()}catch(e){}})}catch(e){}
  netConns.clear();
  try{if(netHostConn)netHostConn.close()}catch(e){}
  try{if(netPeer)netPeer.destroy()}catch(e){}
  netPeer=null;netHostConn=null;roomCode='';netWorldReady=false;netQueue=[];
  [...netPlayers.keys()].forEach(i=>removeRemote(i,true));
  netClosing=false;
  updateNetHud();
}

document.getElementById('btn-host').addEventListener('click',async()=>{
  if(typeof Peer==='undefined'){netStatus('Modulul online nu s-a încărcat. Verifică internetul și reîncarcă pagina.',true);return}
  readPlayerName();setNetBusy(true);netStatus('Se creează camera...');
  try{
    let ok=false;
    for(let i=0;i<4&&!ok;i++){
      try{await netHostStart(makeRoomCode());ok=true}
      catch(e){if(!e||e.type!=='unavailable-id')throw e}
    }
    if(!ok)throw {type:'unavailable-id'};
    let cont=false;
    if(hasSave)cont=window.confirm('Folosești construcția salvată în cameră?\nOK = salvată · Anulează = lume nouă');
    netStatus('Camera '+roomCode+' este gata.');
    startGame(cont);
  }catch(e){netStatus(netErrText(e),true);netDisconnect();setNetBusy(false)}
});
document.getElementById('btn-join').addEventListener('click',async()=>{
  if(typeof Peer==='undefined'){netStatus('Modulul online nu s-a încărcat. Verifică internetul și reîncarcă pagina.',true);return}
  const code=document.getElementById('room-code-input').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(code.length<5){netStatus('Introdu codul camerei (5 caractere).',true);return}
  readPlayerName();setNetBusy(true);netStatus('Se conectează...');
  try{
    await netJoin(code);
    netStatus('Conectat! Se încarcă lumea...');
    startGame(false);
  }catch(e){netStatus(netErrText(e),true);netDisconnect();setNetBusy(false)}
});
document.getElementById('btn-copy-room').addEventListener('click',()=>{
  if(!roomCode)return;
  const txt=roomCode;
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(()=>showToast('Cod copiat: '+txt,2500),()=>showToast('Codul camerei: '+txt,6000));
  else showToast('Codul camerei: '+txt,6000);
});
try{const hm=location.hash.match(/cam=([A-Za-z0-9]{5})/);if(hm)document.getElementById('room-code-input').value=hm[1].toUpperCase()}catch(e){}

/* ══ LUMI ONLINE CU CONTUL NIKA (Supabase): lumea comună, lumile membrilor, vizite ══
   Folosește sesiunea contului NIKA (aceeași origine). Construcțiile se salvează în tabelul lumea_blocks,
   iar jucătorii și blocurile noi circulă în timp real pe canalul „lumea:<id>”. Vezi lumea-online.sql. */
const cloud={
  ok:false,sb:null,uid:null,tok:null,name:'',approved:false,
  world:null,canBuild:false,live:false,ch:null,
  sid:Math.random().toString(36).slice(2,10),
  pending:new Map(),bq:[],flushing:false,pulling:false,failN:0,lastSync:null,
  tPos:0,tBq:0,tFlush:0,tPull:0,tab:'common',warnedDeny:false
};
const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $c=id=>document.getElementById(id);
function cloudStored(){
  try{
    const cfg=window.IMPREUNA_CONFIG;if(!cfg||!cfg.url)return null;
    const ref=new URL(cfg.url).hostname.split('.')[0];
    const j=JSON.parse(localStorage.getItem('sb-'+ref+'-auth-token')||'null');
    if(!j||!j.access_token)return null;
    if(j.expires_at&&j.expires_at*1000<Date.now()-1000)return null;
    return j;
  }catch(e){return null}
}
function cloudJwtSub(t){try{return JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub||null}catch(e){return null}}
function cloudMsg(t,err){const e=$c('cp-msg');if(!e)return;e.textContent=t||'';e.className=err?'err':''}
function cloudValid(x,y,z,t){
  return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(z)&&x>=0&&x<CHUNK&&z>=0&&z<CHUNK&&y>=0&&y<64&&(t===''||VALID_BLOCKS.has(t));
}
function cloudHint(t){const h=$c('cloud-hint');if(h)h.textContent=t||''}

/* ── inițializare ── */
async function cloudInit(){
  const wrap=$c('cloud-wrap');
  try{
    const cfg=window.IMPREUNA_CONFIG;
    if(!cfg||!cfg.url||!cfg.key||!window.supabase||!window.supabase.createClient)return;
    wrap.style.display='flex';
    const s=cloudStored();
    if(!s){cloudHint('Intră în contul tău NIKA (din aplicație) ca să joci online în lumea comună.');return}
    cloud.uid=(s.user&&s.user.id)||cloudJwtSub(s.access_token);cloud.tok=s.access_token;
    if(!cloud.uid){cloudHint('Nu am putut citi contul NIKA. Reintră în aplicație.');return}
    cloud.sb=window.supabase.createClient(cfg.url,cfg.key,{
      accessToken:async()=>{const t=cloudStored();if(t)cloud.tok=t.access_token;return cloud.tok},
      realtime:{params:{eventsPerSecond:20}}
    });
    const r=await cloud.sb.from('profiles').select('name,status').eq('id',cloud.uid).maybeSingle();
    if(r.error||!r.data){cloudHint('Nu am putut citi profilul. Încearcă din nou.');return}
    cloud.name=String(r.data.name||'').trim().replace(/\s+/g,' ').slice(0,16)||'Pelerin';
    cloud.approved=r.data.status==='approved';
    cloud.ok=true;
    if(!cloud.approved){cloudHint('Contul tău NIKA nu e încă activ. Confirmă adresa de e-mail, apoi intră din nou ca să poți intra în lumea comună.');return}
    cloudHint('Conectat ca '+cloud.name+' ☩');$c('btn-cloud-p').style.display='';
    setInterval(()=>{try{const t=cloudStored();if(t){cloud.tok=t.access_token;cloud.sb.realtime.setAuth(t.access_token)}}catch(e){}},240000);
    // intrare directă: din „Schimbă lumea” sau dintr-un link #w=<id>
    let want=null;
    try{want=sessionStorage.getItem('lumea-next');sessionStorage.removeItem('lumea-next')}catch(e){}
    if(!want){const m=location.hash.match(/[#&]w=([0-9a-f-]{36})/i);if(m)want=m[1]}
    if(want){const w=await cloudWorldById(want);if(w)cloudEnter(w)}
  }catch(e){console.warn('cloud',e);cloudHint('Lumile online nu sunt disponibile acum.')}
}
async function cloudWorldById(id){
  const r=await cloud.sb.from('lumea_worlds').select(CLOUD_COLS).eq('id',id).maybeSingle();
  return r&&r.data||null;
}
const CLOUD_COLS='id,kind,name,owner,owner_name,open_build,updated_at';

/* ── intrare în lume ── */
function cloudEnter(row){
  if(!cloud.ok||!cloud.approved){cloudMsg('Ai nevoie de un cont NIKA activ.',true);return}
  if(gameRunning){try{sessionStorage.setItem('lumea-next',row.id)}catch(e){}location.reload();return}
  cloud.world=row;
  cloud.canBuild=row.kind==='shared'||row.owner===cloud.uid||!!row.open_build;
  playerName=cloud.name;$c('btn-menu-p').style.display='';
  $c('cloud-panel').style.display='none';
  startGame(false);
}
async function cloudLoadBlocks(){
  let from=0,last=null;
  for(;;){
    const r=await cloud.sb.from('lumea_blocks').select('x,y,z,t,updated_at').eq('world_id',cloud.world.id).order('x').order('z').order('y').range(from,from+999);
    if(r.error)throw r.error;
    const data=r.data||[];
    for(const b of data){
      if(cloudValid(b.x,b.y,b.z,b.t)){const k=wk(b.x,b.y,b.z);if(b.t)worldMap[k]=b.t;else{delete worldMap[k];if(b.y===tH(b.x,b.z)+1)goneNature.add(b.x+','+b.z)}}
      if(!last||b.updated_at>last)last=b.updated_at;
    }
    if(data.length<1000)break;
    from+=1000;setLoad(Math.min(86,80+from/2000),'Se încarcă construcțiile...');
    await new Promise(r=>setTimeout(r,0));
  }
  cloud.lastSync=last||new Date(0).toISOString();
}
function cloudApply(x,y,z,t){
  if(!cloudValid(x,y,z,t))return;
  if((worldMap[wk(x,y,z)]||'')===(t||'')){
    if(!t&&natureCells.size){ // alt jucător a tăiat un copac: dispare și la noi
      const k=x+','+z,had=treeCol.get(x*4096+z);
      if(had&&y===tH(x,z)+1){const cp=had.slice();natureAt(x,y,z);treeFall(x,z,cp)}
      else natureAt(x,y,z);
    }
    return;
  }
  netApplying=true;
  try{if(t)addBlock(x,y,z,t,false,false);else removeBlock(x,y,z,false)}finally{netApplying=false}
}
async function cloudPull(){
  if(!cloud.world||cloud.pulling||!cloud.lastSync)return;
  cloud.pulling=true;
  try{
    const r=await cloud.sb.from('lumea_blocks').select('x,y,z,t,updated_at').eq('world_id',cloud.world.id).gte('updated_at',cloud.lastSync).order('updated_at').limit(1000);
    if(!r.error&&r.data)for(const b of r.data){
      if(b.updated_at>cloud.lastSync)cloud.lastSync=b.updated_at;
      if(cloud.pending.has(wk(b.x,b.y,b.z)))continue;
      cloudApply(b.x,b.y,b.z,b.t);
    }
  }catch(e){}
  cloud.pulling=false;
}

/* ── salvare + difuzare modificări ── */
function cloudEdit(x,y,z,type){
  const t=type||'';
  cloud.pending.set(wk(x,y,z),{x,y,z,t});
  cloud.bq.push([x,y,z,t]);
  if(!cloud.tFlush)cloud.tFlush=1.2;
}
async function cloudFlush(){
  if(!cloud.world||!cloud.pending.size||cloud.flushing)return;
  cloud.flushing=true;
  const batch=[...cloud.pending.entries()].slice(0,300);
  const rows=batch.map(e=>({world_id:cloud.world.id,x:e[1].x,y:e[1].y,z:e[1].z,t:e[1].t}));
  try{
    const r=await cloud.sb.from('lumea_blocks').upsert(rows,{onConflict:'world_id,x,z,y'});
    if(r.error)throw r.error;
    batch.forEach(e=>{if(cloud.pending.get(e[0])===e[1])cloud.pending.delete(e[0])});
    cloud.failN=0;
  }catch(e){
    const denied=e&&(e.code==='42501'||/row-level|permission|policy/i.test(e.message||''));
    if(denied){
      cloud.pending.clear();
      if(!cloud.warnedDeny){cloud.warnedDeny=true;showToast('Nu ai voie să construiești în această lume.',4000)}
    }else{cloud.failN++;if(cloud.failN===1||cloud.failN%6===0)showToast('Nu s-a putut salva în cloud. Reîncerc…',3000)}
  }
  cloud.flushing=false;
  if(cloud.pending.size)cloud.tFlush=cloud.failN?4:.3;
}
function cloudTick(){
  const _n=performance.now(),dt=cloud.last?Math.min((_n-cloud.last)/1000,1):0;cloud.last=_n;
  if(cloud.tFlush>0){cloud.tFlush-=dt;if(cloud.tFlush<=0){cloud.tFlush=0;cloudFlush()}}
  if(!cloud.live)return;
  cloud.tBq+=dt;
  if(cloud.tBq>=.25&&cloud.bq.length){
    cloud.tBq=0;const b=cloud.bq.splice(0,200);
    try{cloud.ch.send({type:'broadcast',event:'blk',payload:{b}})}catch(e){}
  }
  cloud.tPos+=dt;
  if(cloud.tPos>=.15&&gameRunning){
    cloud.tPos=0;
    try{cloud.ch.send({type:'broadcast',event:'pos',payload:{id:cloud.sid,n:cloud.name,
      x:+camera.position.x.toFixed(2),y:+camera.position.y.toFixed(2),z:+camera.position.z.toFixed(2),yw:+yaw.toFixed(2)}})}catch(e){}
  }
  cloud.tPull+=dt;
  if(cloud.tPull>=20){cloud.tPull=0;cloudPull()}
}

/* ── canalul în timp real ── */
function cloudConnect(){
  if(!cloud.world||cloud.ch)return;
  const ch=cloud.sb.channel('lumea:'+cloud.world.id,{config:{private:true,broadcast:{self:false},presence:{key:cloud.sid}}});
  ch.on('broadcast',{event:'blk'},m=>{
    const b=m&&m.payload&&m.payload.b;if(!Array.isArray(b))return;
    for(const e of b.slice(0,200))if(Array.isArray(e))cloudApply(e[0],e[1],e[2],e[3]);
  });
  ch.on('broadcast',{event:'pos'},m=>{const p=m&&m.payload;if(p&&p.id&&p.id!==cloud.sid)updateRemote(p)});
  ch.on('broadcast',{event:'chat'},m=>{const p=m&&m.payload;if(p&&typeof p.m==='string'&&p.id!==cloud.sid)chatReceive(p.id,p.n,p.m)});
  ch.on('presence',{event:'join'},m=>{
    if(m.key===cloud.sid)return;
    const p=m.newPresences&&m.newPresences[0];
    showToast('☩ '+String(p&&p.n||'Cineva').slice(0,16)+' a intrat în lume');updateNetHud();
  });
  ch.on('presence',{event:'leave'},m=>{
    if(m.key===cloud.sid)return;
    const p=m.leftPresences&&m.leftPresences[0];
    removeRemote(m.key,true);
    showToast('☩ '+String(p&&p.n||'Cineva').slice(0,16)+' a plecat');updateNetHud();
  });
  let first=true;
  ch.subscribe(st=>{
    if(st==='SUBSCRIBED'){
      cloud.live=true;
      try{ch.track({n:cloud.name,u:cloud.uid})}catch(e){}
      if(!first)cloudPull();
      first=false;updateNetHud();
    }else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'||st==='CLOSED'){
      if(cloud.live)showToast('Conexiunea live s-a întrerupt. Reîncerc…',3000);
      cloud.live=false;
    }
  });
  cloud.ch=ch;
}
function cloudLeave(){
  try{cloudFlush()}catch(e){}
  try{if(cloud.ch){cloud.ch.untrack();cloud.sb.removeChannel(cloud.ch)}}catch(e){}
  cloud.ch=null;cloud.live=false;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&cloud.world)cloudFlush()});
window.addEventListener('pagehide',()=>{if(cloud.world)cloudLeave()});

/* ── fereastra „Lumi online” ── */
function cloudAgo(iso){
  const s=Math.max(0,(Date.now()-new Date(iso).getTime())/1000);
  if(s<90)return 'acum';if(s<3600)return 'acum '+Math.round(s/60)+' min';
  if(s<86400)return 'acum '+Math.round(s/3600)+' h';return 'acum '+Math.round(s/86400)+' zile';
}
function cloudOpen(tab){
  $c('cloud-panel').style.display='flex';
  if(!cloud.ok){
    $c('cp-who').textContent='';
    $c('cp-body').innerHTML='<p>Ca să joci online, intră în contul tău <b>NIKA</b> din aplicație, apoi deschide jocul de acolo.</p>';
    cloudMsg('');return;
  }
  $c('cp-who').textContent='Jucător: '+cloud.name+(cloud.approved?'':' · cont încă neactivat');
  cloudTab(tab||cloud.tab);
}
async function cloudTab(tab){
  cloud.tab=tab;cloudMsg('');
  document.querySelectorAll('.cp-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  const body=$c('cp-body');body.innerHTML='<p>Se încarcă…</p>';
  if(!cloud.approved){body.innerHTML='<p>Contul tău NIKA nu e încă activ. Confirmă adresa de e-mail ca să poți intra în lumile online.</p>';return}
  try{
    if(tab==='common'){
      const r=await cloud.sb.from('lumea_worlds').select(CLOUD_COLS).eq('kind','shared').maybeSingle();
      if(r.error||!r.data){body.innerHTML='<p>Lumea comună nu e pregătită încă. Administratorul trebuie să ruleze fișierul <b>lumea-online.sql</b> în Supabase.</p>';return}
      const w=r.data;cloud.sharedRow=w;
      body.innerHTML='<p>O singură planșă pentru toți membrii NIKA. Construiți împreună, vă vedeți între voi și tot ce faceți rămâne salvat.</p>'
        +'<div class="cp-item"><div class="nm"><b>☩ '+escH(w.name)+'</b><small>activă '+cloudAgo(w.updated_at)+'</small></div><button class="cp-b go" data-act="enter" data-id="'+escH(w.id)+'">Intră</button></div>';
    }else if(tab==='mine'){
      const r=await cloud.sb.from('lumea_worlds').select(CLOUD_COLS).eq('owner',cloud.uid).order('created_at',{ascending:false});
      if(r.error)throw r.error;
      const L=r.data||[];cloud.mine=L;
      let h='<p>Fă-ți o planșă nouă a ta (cel mult 5). Tu construiești în ea; ceilalți o pot vizita.</p>'
        +'<div class="cp-row"><input id="cp-newname" maxlength="40" placeholder="Numele lumii noi…"><button class="cp-b go" data-act="create">Creează</button></div>';
      if(!L.length)h+='<p>Încă nu ai nicio lume a ta.</p>';
      L.forEach(w=>{h+='<div class="cp-item"><div class="nm"><b>'+escH(w.name)+'</b><small>'+(w.open_build?'🔨 vizitatorii pot construi':'👁 doar vizită')+' · '+cloudAgo(w.updated_at)+'</small></div>'
        +'<button class="cp-b sm" data-act="toggle" data-id="'+escH(w.id)+'" title="Schimbă cine poate construi">'+(w.open_build?'Închide':'Deschide')+'</button>'
        +'<button class="cp-b sm" data-act="del" data-id="'+escH(w.id)+'" title="Șterge lumea">🗑</button>'
        +'<button class="cp-b go" data-act="enter" data-id="'+escH(w.id)+'">Intră</button></div>'});
      body.innerHTML=h;
    }else{
      const r=await cloud.sb.from('lumea_worlds').select(CLOUD_COLS).eq('kind','personal').order('updated_at',{ascending:false}).limit(100);
      if(r.error)throw r.error;
      const L=(r.data||[]).filter(w=>w.owner!==cloud.uid);cloud.others=L;
      let h='<p>Lumile celorlalți membri. Poți intra să le vezi și să te plimbi prin ele.</p>'
        +'<div class="cp-row"><input id="cp-find" placeholder="Caută după nume sau creator…"></div><div id="cp-list"></div>';
      body.innerHTML=h;cloudRenderOthers('');
    }
  }catch(e){body.innerHTML='<p>Nu am putut încărca lumile. Verifică internetul și încearcă din nou.</p>';console.warn(e)}
}
function cloudRenderOthers(q){
  const el=$c('cp-list');if(!el)return;q=q.trim().toLowerCase();
  const L=(cloud.others||[]).filter(w=>!q||w.name.toLowerCase().includes(q)||(w.owner_name||'').toLowerCase().includes(q));
  if(!L.length){el.innerHTML='<p>'+(q?'Nicio lume găsită.':'Niciun membru nu și-a făcut încă o lume.')+'</p>';return}
  el.innerHTML=L.map(w=>'<div class="cp-item"><div class="nm"><b>'+escH(w.name)+'</b><small>de '+escH(w.owner_name||'un membru')+' · '+(w.open_build?'🔨 poți construi':'👁 doar vizită')+' · '+cloudAgo(w.updated_at)+'</small></div>'
    +'<button class="cp-b go" data-act="enter" data-id="'+escH(w.id)+'">Vizitează</button></div>').join('');
}
async function cloudCreate(){
  const inp=$c('cp-newname');const name=(inp&&inp.value||'').trim().slice(0,40);
  if(!name){cloudMsg('Scrie un nume pentru lume.',true);return}
  cloudMsg('Se creează…');
  const r=await cloud.sb.from('lumea_worlds').insert({name,kind:'personal'}).select(CLOUD_COLS).single();
  if(r.error){cloudMsg(/cel mult 5/i.test(r.error.message||'')?'Poți avea cel mult 5 lumi.':'Nu am putut crea lumea.',true);return}
  cloudEnter(r.data);
}
document.addEventListener('click',async e=>{
  const t=e.target.closest&&e.target.closest('#cloud-panel [data-act],#cloud-panel [data-tab],#cp-close');
  if(!t)return;
  if(t.id==='cp-close'){$c('cloud-panel').style.display='none';return}
  if(t.dataset.tab){cloudTab(t.dataset.tab);return}
  const id=t.dataset.id,act=t.dataset.act;
  try{
    if(act==='enter'){
      const w=(cloud.mine||[]).concat(cloud.others||[],cloud.sharedRow?[cloud.sharedRow]:[]).find(x=>x.id===id);
      if(w)cloudEnter(w);
    }else if(act==='create')await cloudCreate();
    else if(act==='toggle'){
      const w=(cloud.mine||[]).find(x=>x.id===id);if(!w)return;
      const r=await cloud.sb.from('lumea_worlds').update({open_build:!w.open_build}).eq('id',id);
      if(r.error)cloudMsg('Nu am putut schimba.',true);else cloudTab('mine');
    }else if(act==='del'){
      if(!window.confirm('Ștergi definitiv această lume și tot ce ai construit în ea?'))return;
      const r=await cloud.sb.from('lumea_worlds').delete().eq('id',id);
      if(r.error)cloudMsg('Nu am putut șterge.',true);else cloudTab('mine');
    }
  }catch(err){cloudMsg('Ceva n-a mers. Încearcă din nou.',true)}
});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='cp-find')cloudRenderOthers(e.target.value)});
$c('btn-cloud').addEventListener('click',()=>cloudOpen('common'));
$c('btn-cloud-p').addEventListener('click',()=>{if(cloud.world)cloudFlush();cloudOpen(cloud.world?'visit':'common')});
$c('btn-menu-p').addEventListener('click',()=>{saveNow();if(cloud.world)cloudLeave();try{sessionStorage.removeItem('lumea-next')}catch(e){}location.reload()});
cloudInit();

/* ══ MENIU START ══ */
if(hasSave)document.getElementById('btn-continue').style.display='block';

async function startGame(cont){
  // Citește numele lumii
  const inp=document.getElementById('world-name-input').value.trim();
  if(cloud.world)worldName=cloud.world.name;else if(inp)worldName=inp;
  document.getElementById('screen-start').style.display='none';
  // Arată loading screen
  loadScreen.style.display='flex';loadScreen.style.opacity='1';
  readPlayerName();
  // joc nou peste o lume salvată: păstrăm o copie de siguranță a celei vechi (salvarea e acum automată)
  if(!cont&&!cloud.world&&netRole!=='guest'){try{const old=localStorage.getItem(SAVE_KEY);if(old)localStorage.setItem(SAVE_KEY+'-prev',old)}catch(e){}}
  clearWorld();userEdits={};goneNature=new Set();trackEdits=false;saveDirty=false;
  if(!cont&&!cloud.world){try{localStorage.removeItem(posKey())}catch(e){}}
  setLoad(0,LOAD_MSGS[0]);
  await new Promise(r=>setTimeout(r,60));
  // Generează teren în mini-chunks pentru a actualiza progresul
  const ROWS=CHUNK;
  for(let x=0;x<ROWS;x++){
    for(let z=0;z<ROWS;z++){
      const h=tH(x,z);
      worldMap[wk(x,h,z)]='grass';
      if(h-1>=0)worldMap[wk(x,h-1,z)]='dirt';
      if(h-2>=0)worldMap[wk(x,h-2,z)]='dirt';
      for(let y=h-3;y>=0;y--)worldMap[wk(x,y,z)]='stone';
    }
    if(x%4===3){
      const p=((x+1)/ROWS)*55;
      setLoad(p,LOAD_MSGS[0]);
      await new Promise(r=>setTimeout(r,0));
    }
  }
  setLoad(55,LOAD_MSGS[1]);await new Promise(r=>setTimeout(r,30));
  buildStructures();
  baseWorld=(netRole==='host')?Object.assign({},worldMap):{}; // copia lumii de bază trebuie doar gazdei din camera cu cod
  if(cloud.world){setLoad(80,'Se încarcă construcțiile din lume...');try{await cloudLoadBlocks()}catch(e){console.warn(e);showToast('Nu am putut încărca tot din cloud. Reîncarcă lumea.',5000)}}
  setLoad(78,LOAD_MSGS[2]);await new Promise(r=>setTimeout(r,30));
  if(cont){loadSaved();setLoad(88,LOAD_MSGS[3]);}
  else setLoad(88,LOAD_MSGS[3]);
  refreshMeshes();
  buildNature();
  // Obiectele metalice (cruci, clopote) au nevoie de mediu ca să nu iasă negre
  try{scene.traverse(o=>{if(!o.isMesh||o.userData.noEnv)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{
    if(m&&m.isMeshStandardMaterial&&m.metalness>.25&&!m.envMap&&ENV){m.envMap=ENV;m.envMapIntensity=m.userData.env0=1.1;m.needsUpdate=true;ENV_MATS.push(m)}})})}catch(e){}
  trackEdits=true;
  netWorldReady=true;
  { const q=netQueue;netQueue=[];q.forEach(fn=>{try{fn()}catch(e){console.warn(e)}}); }
  await new Promise(r=>setTimeout(r,40));
  setLoad(100,LOAD_MSGS[4]);
  await new Promise(r=>setTimeout(r,500));
  hideLoading();
  showGameUI();
  if(cont||cloud.world)restorePos();
  if(cloud.world){cloudConnect();updateNetHud();setTimeout(()=>showToast(cloud.canBuild?'☩ '+worldName+': construiești aici':'👁 Vizitezi '+worldName+': poți privi, nu construi',5000),1500)}
  setTimeout(()=>{
    showHint(cont?'Construcție restaurată ✓ ☩':'Urmărește cardul din stânga-sus: îți arată exact ce ai de făcut ☩');
    if(netRole==='host')showToast('☩ Codul camerei: '+roomCode+' — dă-l prietenului (îl găsești și în Pauză)',9000);
    else if(netRole==='guest')showToast('☩ Ai intrat în camera '+roomCode,4000);
    // Tutorial prima oară
    if(!cont){
      try{const seen=localStorage.getItem(TUT_KEY);if(!seen)setTimeout(()=>showTutorial(),1800);}catch(e){}
    }
  },1300);
}

document.getElementById('btn-play').addEventListener('click',()=>startGame(false));
document.getElementById('btn-continue').addEventListener('click',()=>startGame(true));

/* ══ INPUT ══ */
const isMobile='ontouchstart' in window;
const keys={};
document.addEventListener('keydown',e=>{
  if(!gameRunning)return;
  if(e.code==='Escape'){
    if(document.getElementById('ending-overlay').style.display==='flex'){closeEnding();return;}
    if(document.getElementById('inv-overlay').style.display==='flex'){closeInventory();return;}
    if(document.getElementById('missions-panel').style.display==='flex'){closeMissions();return;}
    if(document.getElementById('craft-panel').style.display==='flex'){closeCraft();return;}
    if(mkOpened){mkClose();return;}
    if(infoOpened){infoClose();return;}
    setPause(!gamePaused);return;
  }
  if(e.code==='KeyS'&&(e.ctrlKey||e.metaKey)){e.preventDefault();saveWorld();return;}
  if(gamePaused){
    if((e.code==='KeyE'||e.code==='KeyI')&&document.getElementById('inv-overlay').style.display==='flex')closeInventory();
    return;
  }
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  keys[e.code]=true;
  const n=parseInt(e.key,10);if(n>=1&&n<=9)selectGlobalSlot(n-1);
  if(e.repeat)return;
  if(e.code==='KeyB')playBell();
  if(e.code==='KeyE'||e.code==='KeyI'){const io=document.getElementById('inv-overlay');if(io&&io.style.display==='flex')closeInventory();else openInventory();}
  if(e.code==='KeyF')toggleFly();
  if(e.code==='Space'){const tj=Date.now();if(tj-lastJumpTime<450)toggleFly();lastJumpTime=tj;}
  if(e.code==='KeyM')toggleMusic();
  if(e.code==='KeyR')cycleWeather();
  if(e.code==='KeyC')openCraft();
  if(e.code==='KeyZ')undoPlace();
  if(e.code==='KeyQ'&&!e.repeat){const hq=aimHit;if(hq&&placeAtCell(cellFromHit(hq)))showHint(`Plasat: ${BT[selB].label}`)}
});
document.addEventListener('keyup',e=>{keys[e.code]=false});
document.addEventListener('wheel',e=>{
  if(!gameRunning||gamePaused||isMobile)return;
  e.preventDefault();
  selectGlobalSlot((selB+(e.deltaY>0?1:-1)+BT.length)%BT.length);
},{passive:false});

canvas.addEventListener('click',()=>{if(gameRunning&&!isMobile&&!gamePaused)canvas.requestPointerLock()});
// Desktop: ținut click stânga = sparge bloc progresiv
let lastRightPlace=-1e9;
canvas.addEventListener('mousedown',e=>{
  if(!gameRunning||gamePaused||document.pointerLockElement!==canvas)return;
  if(e.button===2){
    const hr=aimHit;lastRightPlace=performance.now();
    if(hr&&placeAtCell(cellFromHit(hr)))showHint(`Plasat: ${BT[selB].label}`);
    return;
  }
  if(e.button===0){
    breakHeld=true;
    const h=aimHit;
    if(h){
      const p=h.object.position;
      startBreak(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z));
    }
  }
});
canvas.addEventListener('mouseup',e=>{
  if(e.button===0){breakHeld=false;stopBreak();}
});
canvas.addEventListener('mouseleave',()=>{breakHeld=false;stopBreak();});
canvas.addEventListener('contextmenu',e=>{
  e.preventDefault();
  if(!gameRunning||gamePaused)return;
  if(performance.now()-lastRightPlace<150)return; // deja plasat de mousedown
  const h=aimHit;if(!h)return;
  if(placeAtCell(cellFromHit(h)))showHint(`Plasat: ${BT[selB].label}`);
});

let yaw=-2.4,pitch=-.12;
document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement===canvas&&!gamePaused){
    yaw-=e.movementX*.0022;pitch-=e.movementY*.0022;
    pitch=Math.max(-1.2,Math.min(1.2,pitch));
  }
});

let jumpPressed=false,jumpHeld=false;
const jumpBtn=document.getElementById('jump-btn');
jumpBtn.addEventListener('touchstart',e=>{
  e.preventDefault();
  const t=Date.now();
  // o apăsare = salt; două apăsări rapide = pornește/oprește zborul
  if(t-lastJumpTime<380){lastJumpTime=0;toggleFly();jumpHeld=false;jumpPressed=false;return;}
  lastJumpTime=t;
  jumpPressed=true;jumpHeld=true;
},{passive:false});
jumpBtn.addEventListener('touchend',e=>{e.preventDefault();jumpHeld=false;},{passive:false});
jumpBtn.addEventListener('touchcancel',e=>{jumpHeld=false;},{passive:false});
document.getElementById('save-orb').addEventListener('click',saveWorld);
document.getElementById('shot-btn').addEventListener('click',savePhoto);
document.getElementById('rot-btn').addEventListener('click',rotateScreen);
document.getElementById('bell-btn').addEventListener('click',playBell);
document.getElementById('bell-btn').addEventListener('touchend',e=>{e.preventDefault();playBell()});
document.getElementById('music-btn').addEventListener('click',toggleMusic);
document.getElementById('music-btn').addEventListener('touchend',e=>{e.preventDefault();toggleMusic()});
document.getElementById('weather-orb').addEventListener('click',cycleWeather);
document.getElementById('weather-orb').addEventListener('touchend',e=>{e.preventDefault();cycleWeather()});
document.getElementById('craft-btn').addEventListener('click',openCraft);
document.getElementById('craft-btn').addEventListener('touchend',e=>{e.preventDefault();openCraft()});

// D-PAD — stare butoane
const dpState={up:false,down:false,left:false,right:false};
const jS={active:false,dx:0,dy:0};
let joyPointer=null;
const joyWrap=document.getElementById('joy-wrap');
const joyThumb=document.getElementById('joy-thumb');
function updateJoystick(e){
  const rect=joyWrap.getBoundingClientRect();
  const radius=rect.width*.34;
  let dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2);
  const length=Math.hypot(dx,dy);
  if(length>radius){dx=dx/length*radius;dy=dy/length*radius;}
  jS.dx=dx/radius;jS.dy=dy/radius;
  joyThumb.style.left=`${50+jS.dx*34}%`;
  joyThumb.style.top=`${50+jS.dy*34}%`;
}
function resetJoystick(){
  jS.active=false;joyPointer=null;jS.dx=0;jS.dy=0;
  joyThumb.style.left='50%';joyThumb.style.top='50%';
}
joyWrap.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  e.preventDefault();jS.active=true;joyPointer=e.pointerId;
  updateJoystick(e);
});
document.addEventListener('pointermove',e=>{
  if(jS.active&&e.pointerId===joyPointer)updateJoystick(e);
});
document.addEventListener('pointerup',e=>{
  if(jS.active&&e.pointerId===joyPointer)resetJoystick();
});
document.addEventListener('pointercancel',e=>{
  if(jS.active&&e.pointerId===joyPointer)resetJoystick();
});
let mobileSprint=false,mobileSneak=false;
document.getElementById('sprint-btn').addEventListener('click',e=>{
  mobileSprint=!mobileSprint;e.currentTarget.classList.toggle('active',mobileSprint);
  e.currentTarget.setAttribute('aria-pressed',String(mobileSprint));
});
(function(){const sb=document.getElementById('sneak-btn');
  sb.addEventListener('touchstart',e=>{if(flyMode){e.preventDefault();flyDown=true;}},{passive:false});
  const up=e=>{if(flyDown){e.preventDefault();flyDown=false;}};
  sb.addEventListener('touchend',up,{passive:false});sb.addEventListener('touchcancel',up,{passive:false});
})();
document.getElementById('sneak-btn').addEventListener('click',e=>{
  if(flyMode)return;
  mobileSneak=!mobileSneak;e.currentTarget.classList.toggle('active',mobileSneak);
  e.currentTarget.setAttribute('aria-pressed',String(mobileSneak));
});

function setupDpadBtn(id,dir){
  const el=document.getElementById(id);
  if(!el)return;
  el.addEventListener('touchstart',e=>{e.preventDefault();dpState[dir]=true;el.classList.add('pressed')},{passive:false});
  el.addEventListener('touchend',e=>{e.preventDefault();dpState[dir]=false;el.classList.remove('pressed')},{passive:false});
  el.addEventListener('touchcancel',e=>{dpState[dir]=false;el.classList.remove('pressed')});
}
setupDpadBtn('dp-up','up');
setupDpadBtn('dp-down','down');
setupDpadBtn('dp-left','left');
setupDpadBtn('dp-right','right');

const lZ=document.getElementById('look-zone');
const lSt={active:false,id:-1,px:0,py:0,sx:0,sy:0,moved:false,t0:0,holding:false};
const TAP_MOVE_PX=10,HOLD_MS=220;
let holdTimer=null;
function endTouchHold(){
  clearTimeout(holdTimer);holdTimer=null;
  if(lSt.holding){lSt.holding=false;breakHeldMobile=false;touchAim=null;stopBreak();}
}
lZ.addEventListener('touchstart',e=>{
  e.preventDefault();
  if(lSt.active||gamePaused)return;
  const t=e.changedTouches[0];
  lSt.active=true;lSt.id=t.identifier;lSt.px=lSt.sx=t.clientX;lSt.py=lSt.sy=t.clientY;
  lSt.moved=false;lSt.holding=false;lSt.t0=Date.now();lSt.drag=0;
  clearTimeout(holdTimer);
  // ținut scurt pe un bloc = începe spargerea lui
  holdTimer=setTimeout(()=>{
    holdTimer=null;
    if(!lSt.active||lSt.moved||gamePaused)return;
    const h=getHitFromScreen(lSt.sx,lSt.sy);
    touchAim={x:lSt.sx,y:lSt.sy};
    if(!h&&!(treeCol.size&&treeRay())){touchAim=null;return}
    lSt.holding=true;breakHeldMobile=true;
    if(h){const p=h.object.position;startBreak(Math.floor(p.x),Math.floor(p.y),Math.floor(p.z))}
    if(navigator.vibrate){try{navigator.vibrate(10)}catch(_){}}
  },HOLD_MS);
},{passive:false});
document.addEventListener('touchmove',e=>{
  for(const t of e.changedTouches){
    if(t.identifier===lSt.id&&lSt.active&&!gamePaused){
      if(!lSt.moved){
        // sub 10px = tremur de deget, nu rotește camera (ca tap-ul să nimerească exact)
        if(Math.hypot(t.clientX-lSt.sx,t.clientY-lSt.sy)<TAP_MOVE_PX)continue;
        lSt.moved=true;endTouchHold();
        lSt.px=t.clientX;lSt.py=t.clientY;continue;
      }
      const dx=t.clientX-lSt.px,dy=t.clientY-lSt.py;
      if(Math.hypot(dx,dy)<2.2)continue;
      lSt.drag=(lSt.drag||0)+Math.hypot(dx,dy);if(lSt.drag>60&&placeTarget)placeTarget=null; // te-ai uitat în altă parte → revii la țintirea cu cruciulița
      yaw-=dx*.0052;pitch-=dy*.0052;pitch=Math.max(-1.2,Math.min(1.2,pitch));
      lSt.px=t.clientX;lSt.py=t.clientY;
    }
  }
},{passive:false});
function touchFinish(e){
  for(const t of e.changedTouches){
    if(t.identifier!==lSt.id||!lSt.active)continue;
    const wasTap=!lSt.moved&&!lSt.holding&&(Date.now()-lSt.t0)<HOLD_MS+120&&e.type==='touchend';
    endTouchHold();
    lSt.active=false;lSt.id=-1;
    if(wasTap&&gameRunning&&!gamePaused){
      // ca în Minecraft PE: atingere scurtă = plasează, ținut = sparge
      const h=getHitFromScreen(t.clientX,t.clientY);
      if(h)placeAtCell(cellFromHit(h));
    }
  }
}
document.addEventListener('touchend',touchFinish);
document.addEventListener('touchcancel',touchFinish);

// Pauza pe mobil — tap pe HUD
document.getElementById('hud').style.pointerEvents='auto';
document.getElementById('hud').addEventListener('click',()=>{if(gameRunning)setPause(!gamePaused)});

/* ══ RESIZE ══ */
function resize(){
  const vv=window.visualViewport;
  const w=Math.round(window.innerWidth||(vv&&vv.width)||document.documentElement.clientWidth);
  const h=Math.round(window.innerHeight||(vv&&vv.height)||document.documentElement.clientHeight);
  if(!w||!h)return;
  renderer.setSize(w,h);
  camera.aspect=w/h;camera.updateProjectionMatrix();
  if(typeof rainCv!=='undefined'&&rainCv){rainCv.width=w;rainCv.height=h;}
}
resize();
window.addEventListener('resize',resize);
// la rotirea telefonului dimensiunea se stabilizează abia după o clipă
window.addEventListener('orientationchange',()=>{[60,250,600].forEach(t=>setTimeout(resize,t));});
if(window.visualViewport)window.visualViewport.addEventListener('resize',resize);
if(window.matchMedia){try{window.matchMedia('(orientation:landscape)').addEventListener('change',()=>{[60,250,600].forEach(t=>setTimeout(resize,t));});}catch(_){}}
try{if(screen.orientation&&screen.orientation.unlock)screen.orientation.unlock();}catch(_){}

/* ══ POZA PLANȘEI (buton 📷, pentru telefon) ══ */
function shotBlob(){return new Promise((res,rej)=>{try{renderer.render(scene,camera);canvas.toBlob(b=>b?res(b):rej(new Error('blob')),'image/png')}catch(e){rej(e)}})}
async function savePhoto(){
  let blob;
  try{blob=await shotBlob()}catch(e){showHint('Nu am putut face poza planșei');return}
  const ts=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
  const name='lumea-credintei-'+ts+'.png';
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(isIOS&&navigator.share){ // pe iPhone descărcarea directă nu merge bine: folosim „Salvează imaginea" din meniul de distribuire
    try{
      const file=new File([blob],name,{type:'image/png'});
      if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Lumea Credinței'});showHint('📷 Planșa salvată!');return}
    }catch(err){if(err&&err.name==='AbortError')return}
  }
  try{
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.download=name;a.href=url;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    showHint('📷 Planșa a fost salvată pe telefon (Descărcări)');
  }catch(e){
    const r=new FileReader();r.onload=()=>shareAsFallback(r.result,ts);r.readAsDataURL(blob);
  }
}

/* ══ ROTIRE ECRAN: urmărește cum ții telefonul + buton 🔄 manual ══ */
let rotManual=false;
const isLandscapeNow=()=>((screen.orientation&&screen.orientation.type)||(window.innerWidth>window.innerHeight?'landscape':'portrait')).indexOf('landscape')===0;
async function rotateScreen(){
  rotManual=true; // alegerea ta bate rotirea automată până la reîncărcare
  const want=isLandscapeNow()?'portrait':'landscape';
  try{
    if(!document.fullscreenElement&&document.documentElement.requestFullscreen){try{await document.documentElement.requestFullscreen()}catch(_){}}
    await screen.orientation.lock(want);
    showHint(want==='landscape'?'↔ Ecran pe orizontală':'↕ Ecran pe verticală');
  }catch(e){
    showHint('Ca să se rotească, oprește „Blocare rotire" din setările telefonului');
  }
}
(function(){
  if(!(window.matchMedia&&matchMedia('(pointer:coarse)').matches))return;
  if(!screen.orientation||!screen.orientation.lock)return;
  if(/iPad|iPhone|iPod/.test(navigator.userAgent))return;
  let want='',since=0,busy=false;
  window.addEventListener('deviceorientation',e=>{
    if(rotManual||busy||e.gamma==null||e.beta==null)return;
    const g=Math.abs(e.gamma),b=Math.abs(e.beta);
    let p='';
    if(g>55&&b<45)p='landscape';else if(b>55&&g<45)p='portrait';
    if(!p||p===(isLandscapeNow()?'landscape':'portrait')){want='';return}
    const now=Date.now();
    if(p!==want){want=p;since=now;return}
    if(now-since<600)return; // același unghi cel puțin 0,6 s, ca să nu sară la o mișcare scurtă
    busy=true;
    screen.orientation.lock(p).catch(()=>{}).finally(()=>{setTimeout(()=>{busy=false;want=''},1500)});
  },{passive:true});
})();

/* ══ ECRAN CURAT: buton mic care arată/ascunde restul butoanelor ══ */
(function(){
  const tg=document.getElementById('ui-toggle');
  if(tg)tg.addEventListener('click',e=>{
    e.preventDefault();
    const on=document.body.classList.toggle('show-all');
    tg.textContent=on?'✕':'☰';
  });
  // ieșire din joc spre aplicația NIKA (când jocul e într-un iframe)
  const ex=document.getElementById('btn-exit-app');
  if(ex&&window.parent!==window){
    ex.style.display='block';
    ex.addEventListener('click',()=>{try{window.parent.postMessage({type:'lumea-exit'},location.origin)}catch(_){}});
    const sh=document.getElementById('btn-share-app');
    if(sh){sh.style.display='block';sh.addEventListener('click',()=>{try{window.parent.postMessage({type:'lumea-share'},location.origin)}catch(_){}});}
  }
})();

/* ══ LOOP ══ */
const SUN_R=55;
const SPD=9,GRAV=24,JUMP=9;
let velY=0,onGround=false;

/* ══ MOD ZBOR ══ */
let flyMode=false,flyDown=false;
let lastJumpTime=0;
function toggleFly(){
  flyMode=!flyMode;
  velY=0;
  flyDown=false;
  const fb=document.getElementById('fly-btn');if(fb)fb.classList.toggle('active',flyMode);
  const jb=document.getElementById('jump-btn');if(jb)jb.innerHTML=flyMode?'▲<br><span style="font-size:.5rem;letter-spacing:.04em">SUS</span>':'↑<br><span style="font-size:.5rem;letter-spacing:.04em">SALT</span>';
  const sb=document.getElementById('sneak-btn');if(sb)sb.textContent=flyMode?'▼':'⇩';
  showHint(flyMode?'✈ Zbor: ▲ ține apăsat = sus, ▼ = jos. Privește în sus + înainte = urci':'🦶 Mod normal activ');
}
document.getElementById('fly-btn').addEventListener('click',toggleFly);

/* ══ BLOCK BREAKING PROGRESS ══ */
const BREAK_TIME={stone:1.2,brick:1.0,marble:1.1,cobble:0.9,
  dirt:0.4,grass:0.4,sand:0.35,clay:0.5,wood:0.7,
  gold:0.8,holy:1.5,glass_b:0.3,glass_r:0.3,glass_g:0.3,
  plank:0.5,water:0.1};
Object.keys(BREAK_TIME).forEach(k=>{BREAK_TIME[k]*=.3});
let breakTarget=null; // {x,y,z,progress,total}
let chopTarget=null; // copac în curs de tăiere: {x,z,progress,total,tick}
let breakHeld=false;  // mouse/touch manținut apăsat
let breakHeldMobile=false;
let touchAim=null; // {x,y} punctul de pe ecran atins (mobil), null = țintește cu crosshair
function currentHit(){return touchAim?getHitFromScreen(touchAim.x,touchAim.y):aimHit;}

// CSS progress bar spargere
const brkStyle=document.createElement('style');
brkStyle.textContent=`
#break-bar{position:fixed;bottom:max(178px,calc(env(safe-area-inset-bottom,0px) + 162px));left:50%;transform:translateX(-50%);width:120px;height:8px;background:rgba(0,0,0,.6);border-radius:4px;border:1px solid rgba(255,100,50,.5);display:none;z-index:25;overflow:hidden}
#break-fill{height:100%;width:0%;background:linear-gradient(90deg,#ff6030,#ffaa20);border-radius:4px;transition:width .05s linear}
`;
document.head.appendChild(brkStyle);
const brkBarHtml=document.createElement('div');
brkBarHtml.id='break-bar';
brkBarHtml.innerHTML='<div id="break-fill"></div>';
document.body.appendChild(brkBarHtml);


/* ══ TĂIAT COPACI (ținut apăsat pe un copac = îl tai; primești lemn; se vede și la ceilalți jucători) ══ */
const _aimV=new THREE.Vector3();
function aimDirVec(){
  if(touchAim){
    camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;camera.updateMatrixWorld(true);
    return _aimV.set(touchAim.x/window.innerWidth*2-1,-(touchAim.y/window.innerHeight)*2+1,.5).unproject(camera).sub(camera.position).normalize();
  }
  const cp=Math.cos(pitch);return _aimV.set(-Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp);
}
function treePointIn(q,px,py,pz){
  const dx=px-q.x,dz=pz-q.z;
  if(q.k===1){const dy=py-q.y;return dx*dx+dy*dy+dz*dz<q.r*q.r}
  if(py<q.y||py>q.y+q.h)return false;
  if(q.k===0){const rr=q.r+.13;return dx*dx+dz*dz<rr*rr}
  const rr=q.r*(1-(py-q.y)/q.h)*.9;return dx*dx+dz*dz<rr*rr;
}
function treeRay(){ // primul copac străpuns de raza privirii: {t,x,z} sau null
  if(!treeCol.size)return null;
  const o=camera.position,d=aimDirVec(),dx=d.x,dy=d.y,dz=d.z;
  for(let t=.35;t<=REACH;t+=.12){
    const px=o.x+dx*t,py=o.y+dy*t,pz=o.z+dz*t,x0=Math.floor(px),z0=Math.floor(pz);
    for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
      const parts=treeCol.get((x0+a)*4096+(z0+b));if(!parts)continue;
      for(let i=0;i<parts.length;i++)if(treePointIn(parts[i],px,py,pz))return{t,x:x0+a,z:z0+b,k:parts[i].k};
    }
  }
  return null;
}
function treeFirst(){ // copacul din cruciuliță, dacă e mai aproape decât blocul țintit
  const th=treeRay();if(!th)return null;
  const vh=currentHit();
  return(!vh||th.t<vh.distance)?th:null;
}
function treeFall(x,z,parts){ // animație scurtă: copacul se prăbușește
  try{
    const base=parts[0],g=new THREE.Group();g.position.set(base.x,base.y,base.z);
    makeStumps([[base.x,base.y,base.z,x,z]]);
    const wood=new THREE.MeshStandardMaterial({color:0x6b4a2b,roughness:1});
    parts.forEach(q=>{
      let m;
      if(q.k===0){m=new THREE.Mesh(new THREE.CylinderGeometry(q.r*.6,q.r,q.h,6),wood);m.position.set(q.x-base.x,q.y-base.y+q.h/2,q.z-base.z)}
      else if(q.k===1){m=new THREE.Mesh(new THREE.IcosahedronGeometry(q.r,1),new THREE.MeshStandardMaterial({color:0x2f6b2a,roughness:.9,flatShading:true}));m.position.set(q.x-base.x,q.y-base.y,q.z-base.z)}
      else{m=new THREE.Mesh(new THREE.ConeGeometry(q.r,q.h,7),new THREE.MeshStandardMaterial({color:0x1d4a2c,roughness:.9,flatShading:true}));m.position.set(q.x-base.x,q.y-base.y+q.h/2,q.z-base.z)}
      m.castShadow=true;g.add(m);
    });
    scene.add(g);
    // se prăbușește în direcția opusă jucătorului
    let ax=base.x-camera.position.x,az=base.z-camera.position.z;const L=Math.hypot(ax,az)||1;ax/=L;az/=L;
    const t0=performance.now(),DUR=900;
    (function step(){
      const k=Math.min(1,(performance.now()-t0)/DUR),e=k*k;
      g.rotation.x=az*e*1.45;g.rotation.z=-ax*e*1.45;
      if(k>.75){const f=1-(k-.75)/.25;g.scale.setScalar(Math.max(.01,f))}
      if(k<1)requestAnimationFrame(step);
      else{scene.remove(g);g.traverse(o=>{if(o.isMesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())}})}
    })();
  }catch(e){}
}
function fellTree(x,z,byPlayer){
  const parts=treeCol.get(x*4096+z);if(!parts)return false;
  if(byPlayer&&cloud.world&&!cloud.canBuild){showHint('👁 Ești vizitator aici: poți privi, nu construi');return false}
  const h=tH(x,z),copy=parts.slice();
  natureAt(x,h+1,z); // ascunde copacul + îl marchează ca tăiat (se salvează)
  if(byPlayer){
    netBlock(x,h+1,z,null); // se trimite și celorlalți jucători / în cloud
    invAdd('wood',4);showHint('🪓 +4 Lemn');
    treeFall(x,z,copy);
  }else treeFall(x,z,copy);
  return true;
}
function chopMode(th){
  if(!th)return null;
  const ft=fruitTrees.get(th.x*4096+th.z);
  return(th.k===1&&ft&&!ft.hidden)?'pick':'chop';
}
function chopStep(dt,th){
  if(!chopTarget){
    if(!th)return;
    const md=chopMode(th);
    chopTarget={x:th.x,z:th.z,mode:md,progress:0,total:md==='pick'?.9:2.4,tick:0};
    document.getElementById('break-bar').style.display='block';
  }
  const on=th&&th.x===chopTarget.x&&th.z===chopTarget.z&&chopMode(th)===chopTarget.mode;
  const bf=document.getElementById('break-fill');
  if(!on){
    chopTarget.progress=Math.max(0,chopTarget.progress-dt*3);
    if(bf)bf.style.width=Math.min(100,chopTarget.progress/chopTarget.total*100)+'%';
    if(chopTarget.progress<=0&&!th){stopBreak()}
    return;
  }
  chopTarget.progress+=dt;chopTarget.tick-=dt;
  if(chopTarget.tick<=0){
    chopTarget.tick=chopTarget.mode==='pick'?.3:.38;
    if(chopTarget.mode==='pick')playBlockAction(620+Math.random()*80,.05,'sine');
    else{playBlockAction(95+Math.random()*30,.09,'square');try{if(navigator.vibrate)navigator.vibrate(15)}catch(e){}}
  }
  if(bf)bf.style.width=Math.min(100,chopTarget.progress/chopTarget.total*100)+'%';
  if(chopTarget.progress>=chopTarget.total){
    const c=chopTarget;
    breakHeld=false;breakHeldMobile=false;touchAim=null;
    stopBreak();
    if(c.mode==='pick')pickFruit(c.x,c.z);
    else if(fellTree(c.x,c.z,true))playBreak();
  }
}

function startBreak(x,y,z){
  if(treeFirst())return; // un copac e mai aproape decât blocul: îl taie updateBreaking
  const type=worldMap[wk(x,y,z)];
  if(!type)return;
  const total=BREAK_TIME[type]||0.8;
  breakTarget={x,y,z,progress:0,total};
  document.getElementById('break-bar').style.display='block';
}
function stopBreak(){
  breakTarget=null;chopTarget=null;
  const bb=document.getElementById('break-bar');
  if(bb)bb.style.display='none';
  const bf=document.getElementById('break-fill');
  if(bf)bf.style.width='0%';
}
function updateBreaking(dt){
  if(chopTarget||(!breakTarget&&treeCol.size)){
    const th=treeFirst();
    if(chopTarget||th){chopStep(dt,th);return}
  }
  if(!breakTarget){
    // nicio țintă încă (ex: priveai în gol la atingere) → ia primul bloc țintit
    const h0=currentHit();
    if(h0){const p0=h0.object.position;startBreak(Math.floor(p0.x),Math.floor(p0.y),Math.floor(p0.z));}
    if(!breakTarget)return;
  }
  if(!worldMap[wk(breakTarget.x,breakTarget.y,breakTarget.z)]){stopBreak();return;}
  const hit=currentHit();
  let onTarget=false;
  if(hit){
    const hx=Math.floor(hit.object.position.x),hy=Math.floor(hit.object.position.y),hz=Math.floor(hit.object.position.z);
    onTarget=(hx===breakTarget.x&&hy===breakTarget.y&&hz===breakTarget.z);
  }
  if(!onTarget){
    // Ținta rămâne BLOCATĂ: dacă privirea iese de pe bloc, progresul scade, dar nu se sparge alt bloc
    breakTarget.progress=Math.max(0,breakTarget.progress-dt*3);
    const bf2=document.getElementById('break-fill');
    if(bf2)bf2.style.width=Math.min(100,(breakTarget.progress/breakTarget.total)*100)+'%';
    return;
  }
  breakTarget.progress+=dt;
  const pct=Math.min(100,(breakTarget.progress/breakTarget.total)*100);
  const bf=document.getElementById('break-fill');
  if(bf)bf.style.width=pct+'%';
  if(breakTarget.progress>=breakTarget.total){
    removeBlock(breakTarget.x,breakTarget.y,breakTarget.z,true);
    playBreak();
    breakHeld=false;breakHeldMobile=false;touchAim=null; // un singur bloc per apăsare
    stopBreak();
  }
}
function collidesAt(px,py,pz){
  const R=0.3,ys=[py+0.02,py+0.6,py+1.2,py+1.7];
  for(const cx of [px-R,px+R])for(const cz of [pz-R,pz+R])for(const yy of ys){
    if(worldMap[wk(Math.floor(cx),Math.floor(yy),Math.floor(cz))])return true;
  }
  return treeBlocked(px,py,pz);
}
function blockIntersectsPlayer(bx,by,bz){
  const R=0.3,fy=camera.position.y-1.65,px=camera.position.x,pz=camera.position.z;
  return bx<px+R&&bx+1>px-R&&bz<pz+R&&bz+1>pz-R&&by<fy+1.7&&by+1>fy;
}
function spawnPlayer(){
  const sx=SCL(16),sz=SCL(16);let gy=0;
  for(let y=40;y>=0;y--){if(worldMap[wk(sx,y,sz)]){gy=y+1;break}}
  camera.position.set(sx+.5,gy+1.65,sz+.5);velY=0;flyMode=false;
  const fb=document.getElementById('fly-btn');if(fb)fb.classList.remove('active');
}
const dir=new THREE.Vector3(),fwd=new THREE.Vector3(),rgt=new THREE.Vector3();
let last=performance.now();
const toEl=document.getElementById('time-orb');
let minimapTick=0;

let _fAcc=0,_fN=0;
function loop(){
  requestAnimationFrame(loop);
  const now=performance.now();const rawDt=now-last;const dt=Math.min(rawDt/1000,.05);last=now;
  // Rezoluție adaptivă: dacă jocul merge sacadat, scade ușor rezoluția; dacă merge lin, o urcă la loc
  if(gameRunning&&!gamePaused){_fAcc+=rawDt;_fN++;if(_fN>=90){const avg=_fAcc/_fN;_fAcc=0;_fN=0;
    if(avg>26&&curPR>PR_MIN){curPR=Math.max(PR_MIN,curPR-.25);renderer.setPixelRatio(curPR);resize();}
    else if(avg>34&&curPR<=PR_MIN&&sunLight.castShadow){sunLight.castShadow=false}
    else if(avg<18&&curPR<PR_MAX){curPR=Math.min(PR_MAX,curPR+.25);renderer.setPixelRatio(curPR);resize();}}}

  if(!gameRunning||gamePaused){if(gameRunning){updateAvatars(dt);netTick(dt);}renderer.render(scene,camera);return}

  // Vreme — animație ploaie + furtună
  if(weatherActive!=='senin'){
    drawRain();
    if(weatherActive==='furtuna'){
      thunderTimer-=dt;lightningTimer-=dt;
      if(thunderTimer<=0){thunderTimer=8+Math.random()*12;playThunder()}
      if(lightningTimer<=0){lightningTimer=4+Math.random()*8;flashLightning()}
    }
  }

  // Zi/noapte
  dayTime=(dayTime+DAY_SPEED)%1;
  const ang=dayTime*Math.PI*2;
  const sx=Math.cos(ang)*SUN_R,sy=Math.sin(ang)*SUN_R;
  sunM.position.set(camera.position.x+sx,sy,camera.position.z);
  skySphere.position.copy(camera.position);skyDome2.position.copy(camera.position);starsPts.position.copy(camera.position);sunM.lookAt(camera.position);
  haloM.position.copy(sunM.position);haloM.lookAt(camera.position);
  moonM.position.set(camera.position.x-sx,-sy,camera.position.z);moonM.lookAt(camera.position);
  sunM.visible=haloM.visible=sy>-5;moonM.visible=sy<5;
  sunLight.position.set(sx,sy,16);sunLight.intensity=Math.max(0,Math.sin(ang)*1.5);
  moonLight.position.set(-sx,-sy,16);moonLight.intensity=Math.max(0,-Math.sin(ang)*.25);
  let sc=skC(dayTime);
  // Vreme — modifică culorile cerului
  if(weatherActive==='ploaie'){sc=sc.clone().lerp(new THREE.Color(0x607888),.6)}
  else if(weatherActive==='furtuna'){sc=sc.clone().lerp(new THREE.Color(0x252e36),.8)}
  // Sky shader update
  const isDay=dayTime>.15&&dayTime<.85;
  const dawnDusk=Math.max(0,1-Math.abs(dayTime-.5)*4);
  let topC=sc.clone().multiplyScalar(.6);
  let botC=sc.clone();
  if(weatherActive==='senin'){
    if(dayTime<.25||dayTime>.75){// dawn/dusk — portocaliu
      botC.lerp(new THREE.Color(0xff8844),.3+dawnDusk*.4);
      topC.lerp(new THREE.Color(0x1a1060),.4);
    }
  }
  skyMat.uniforms.topColor.value.copy(topC);
  skyMat.uniforms.botColor.value.copy(botC);
  renderer.setClearColor(botC);
  scene.fog.color.copy(sc.clone().lerp(botC,.5));
  // Soare + lună animat pe orbită
  const sunAngle=(dayTime-.25)*Math.PI*2;
  sunMesh.position.set(camera.position.x+Math.cos(sunAngle)*70,Math.sin(sunAngle)*70,camera.position.z+5);
  sunMesh.visible=Math.sin(sunAngle)>-0.1;
  const moonAngle=sunAngle+Math.PI;
  moonMesh.position.set(camera.position.x+Math.cos(moonAngle)*70,Math.sin(moonAngle)*70,camera.position.z+5);
  moonMesh.visible=Math.sin(moonAngle)>-0.1;
  // Lumina soarelui pe orbită
  sunLight.position.copy(sunMesh.position);sunLight.target.position.copy(camera.position);sunLight.target.updateMatrixWorld();
  sunLight.intensity=Math.max(0,Math.sin(sunAngle))*2.2*(weatherActive==='furtuna'?.2:weatherActive==='ploaie'?.45:1);
  moonLight.position.copy(moonMesh.position);
  moonLight.intensity=Math.max(0,Math.sin(moonAngle))*.35;
  const baseAmb=isDay?.55:.18;
  ambLight.color.copy(amC(dayTime));
  ambLight.intensity=weatherActive==='furtuna'?baseAmb*.3:weatherActive==='ploaie'?baseAmb*.55:baseAmb;
  hemiLight.intensity=isDay?.5:.12;
  { // reflexii + apă după ora zilei
    const dayK=Math.max(.1,Math.min(1,Math.sin(sunAngle)*1.6+.3))*(weatherActive==='furtuna'?.35:weatherActive==='ploaie'?.6:1);
    for(let q=0;q<ENV_MATS.length;q++){const em=ENV_MATS[q];em.envMapIntensity=(em.userData.env0||1)*dayK}
    const wu=waterMat.uniforms;wu.uSun.value.copy(sunMesh.position).sub(camera.position).normalize();
    wu.uSky.value.copy(botC).multiplyScalar(.9);wu.uDay.value=dayK;
  }
  stM.opacity=Math.max(0,Math.min(.9,(.25-dayTime)*8+(dayTime-.75)*8));
  clouds.forEach(cl=>{
    cl.position.x+=cl.userData.sp;if(cl.position.x>CHUNK+90)cl.position.x=-90;
    const b=Math.max(.4,sunLight.intensity*.7+.3);cl.material.color.setRGB(b,b,b);
    cl.material.opacity=dayTime>.2&&dayTime<.8?.75:.3;
  });
  toEl.textContent=dayTime>.2&&dayTime<.8?'☀':'☽';

  // Miscare
  fwd.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).normalize();
  rgt.set(Math.cos(yaw),0,-Math.sin(yaw)).normalize();
  dir.set(0,0,0);
  // D-PAD + tastatură
  if(keys['KeyW']||keys['ArrowUp'])dir.addScaledVector(fwd,1);
  if(keys['KeyS']||keys['ArrowDown'])dir.addScaledVector(fwd,-1);
  if(keys['KeyA']||keys['ArrowLeft'])dir.addScaledVector(rgt,-1);
  if(keys['KeyD']||keys['ArrowRight'])dir.addScaledVector(rgt,1);
  // D-pad mobil — sus=înainte (fwd negativ față de convenție Three.js)
  if(dpState.up)dir.addScaledVector(fwd,1);
  if(dpState.down)dir.addScaledVector(fwd,-1);
  if(dpState.left)dir.addScaledVector(rgt,-1);
  if(dpState.right)dir.addScaledVector(rgt,1);
  if(jS.active){dir.addScaledVector(fwd,-jS.dy);dir.addScaledVector(rgt,jS.dx);}
  dir.y=0;if(dir.length()>0)dir.normalize();
  const sneaking=mobileSneak||keys['ShiftLeft']||keys['ShiftRight'];
  const sprinting=mobileSprint||keys['ControlLeft']||keys['ControlRight'];
  const moveSpeed=sneaking?SPD*.35:sprinting?SPD*1.6:SPD;

  // ── FIZICĂ (coliziune AABB reală, de la picioare) ──
  const EYE=1.65;
  let feetY=camera.position.y-EYE;
  if(collidesAt(camera.position.x,feetY,camera.position.z)){
    for(let i=0;i<80&&collidesAt(camera.position.x,feetY,camera.position.z);i++)feetY+=0.5;
    camera.position.y=feetY+EYE;velY=0;
  }
  const flyV=SPD*(sprinting?1.5:.8);
  const hv=flyMode?flyV:moveSpeed;
  const stepX=dir.x*hv*dt,stepZ=dir.z*hv*dt;
  const canStep=()=>!flyMode&&onGround&&!collidesAt(camera.position.x,feetY+1.02,camera.position.z);
  if(stepX!==0){const nx=camera.position.x+stepX;
    if(!collidesAt(nx,feetY,camera.position.z))camera.position.x=nx;
    else if(canStep()&&!collidesAt(nx,feetY+1.02,camera.position.z)){camera.position.x=nx;feetY=Math.round(feetY)+1;camera.position.y=feetY+EYE;}
  }
  if(stepZ!==0){const nz=camera.position.z+stepZ;
    if(!collidesAt(camera.position.x,feetY,nz))camera.position.z=nz;
    else if(canStep()&&!collidesAt(camera.position.x,feetY+1.02,nz)){camera.position.z=nz;feetY=Math.round(feetY)+1;camera.position.y=feetY+EYE;}
  }
  if(flyMode){
    let vy=0;
    // înainte + privire în sus/jos = urci/cobori singur
    let fa=0;
    if(keys['KeyW']||keys['ArrowUp'])fa+=1;if(keys['KeyS']||keys['ArrowDown'])fa-=1;
    if(dpState.up)fa+=1;if(dpState.down)fa-=1;if(jS.active)fa+=-jS.dy;
    fa=Math.max(-1,Math.min(1,fa));
    vy+=fa*Math.sin(pitch);
    if(keys['Space']||jumpHeld)vy+=1;
    if(keys['ShiftLeft']||keys['ShiftRight']||mobileSneak||flyDown)vy-=1;
    vy=Math.max(-1,Math.min(1,vy));
    jumpPressed=false;
    const ny=feetY+vy*flyV*dt;
    if(vy!==0&&!collidesAt(camera.position.x,ny,camera.position.z))camera.position.y=ny+EYE;
    velY=0;onGround=false;
  } else {
    if((keys['Space']||jumpPressed||jumpHeld)&&onGround){velY=JUMP;onGround=false;}
    jumpPressed=false;
    // la sol: fără gravitație care te trage și te ridică la fiecare cadru (asta făcea imaginea să tremure)
    const stuck=onGround&&velY<=0&&collidesAt(camera.position.x,feetY-.06,camera.position.z);
    if(stuck)velY=0;else velY=Math.max(-25,velY-GRAV*dt);
    const ny=stuck?feetY:feetY+velY*dt;
    if(stuck){onGround=true;}
    else if(collidesAt(camera.position.x,ny,camera.position.z)){
      if(velY<0){
        const snap=Math.floor(ny)+1;
        if(!collidesAt(camera.position.x,snap,camera.position.z))camera.position.y=snap+EYE;
        onGround=true;
      } else onGround=false;
      velY=0;
    } else {
      camera.position.y=ny+EYE;onGround=false;
    }
    if(camera.position.y<-15)spawnPlayer();
  }
  camera.position.x=Math.max(.6,Math.min(CHUNK-.6,camera.position.x));
  camera.position.z=Math.max(.6,Math.min(CHUNK-.6,camera.position.z));

  // Block breaking ținut apăsat
  if(breakHeld||breakHeldMobile)updateBreaking(dt);
  else if(breakTarget||chopTarget)stopBreak();
  camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;

  // Sunete de pași
  const moving=dir.length()>.01;
  if(moving&&onGround){
    stepTimer+=dt;
    if(stepTimer>=STEP_INTERVAL){
      stepTimer=0;
      const bx2=Math.floor(camera.position.x),bz2=Math.floor(camera.position.z);
      let footType='stone';
      for(let y=Math.floor(camera.position.y-1.65)-1;y>=0;y--){
        const t=worldMap[wk(bx2,y,bz2)];if(t){footType=t;break}
      }
      playStep(footType);
    }
  }else if(!moving)stepTimer=STEP_INTERVAL*.8;// reset parțial

  // Minimap (refresh la fiecare 6 frame-uri)
  minimapTick++;if(minimapTick%12===0){drawMinimap();updateSanctuaryTracker();}
  if(minimapTick%10===0){updatePlaceLabels();cullFar();}
  updateParticles(dt);
  updateAvatars(dt);netTick(dt);
  updateDoves(dt);
  updateHoverOutline();updateGhost();
  maybeBirdSound(dt);
  waterMat.uniforms.uTime.value+=dt;grassTime.value+=dt;flushDirty(4);

  // ── Animații bloc place/break ──
  for(let i=animTweens.length-1;i>=0;i--){
    const tw=animTweens[i];
    tw.t+=dt;
    if(tw.mode==='place'){
      const p=Math.min(tw.t/0.18,1);
      const s=p<0.6?(0.05+p/0.6*1.07):(1.12-(p-0.6)/0.4*0.12);
      tw.mesh.scale.setScalar(Math.max(0.01,s));
      tw.mesh.updateMatrix();
      if(p>=1){scene.remove(tw.mesh);animTweens.splice(i,1);}
    } else if(tw.mode==='break'){
      const p=Math.min(tw.t/0.14,1);
      tw.mesh.scale.setScalar(1+p*0.6);tw.mesh.updateMatrix();
      const mat=tw.mesh.material;
      if(Array.isArray(mat))mat.forEach(m=>m.opacity=1-p);
      else{mat.transparent=true;mat.opacity=1-p;}
      if(p>=1){scene.remove(tw.mesh);animTweens.splice(i,1);}
    }
  }

  renderer.render(scene,camera);
}
// Ascunde loading screen inițial — meniul start e gata
(function fadeOutInitLoad(){
  const ls=document.getElementById('screen-loading');
  if(!ls)return;
  ls.querySelector('#loading-msg').textContent='Gata ☩';
  ls.querySelector('#loading-bar').style.width='100%';
  ls.querySelector('#loading-pct').textContent='100%';
  setTimeout(()=>{
    ls.style.transition='opacity .5s ease';
    ls.style.opacity='0';
    setTimeout(()=>{ls.style.display='none'},520);
  },300);
})();

loop();

/* ══════════════════════════════════════════════════════════
   ETAPA 14 — SISTEM MISIUNI CREȘTINE
   Tradiție Bizantină (B) + Romano-Catolică (C) + Comună (X)
   ══════════════════════════════════════════════════════════ */
const MISS_KEY='lumea-credintei-missions';

/* Definiție misiuni — trad: 'biz'=Bizantin, 'cat'=Catolic, 'com'=Comun */
const MISSIONS=[
  /* ── NIVEL 1 — Primii pași ── */
  {id:'m01',name:'Primul Bloc',icon:'🪨',trad:'com',
   desc:'Plasează primul tău bloc de piatră. Începe construcția cu credință.',
   type:'place',block:'stone',target:1,
   reward:{type:'stone',qty:5},rewardText:'+5 Piatră'},

  {id:'m02',name:'Temeliile Credinței',icon:'🧱',trad:'com',
   desc:'Plasează 20 de blocuri de orice tip. Orice construcție sfântă pornește de la temelie.',
   type:'place',block:'any',target:20,
   reward:{type:'brick',qty:10},rewardText:'+10 Cărămidă'},

  /* ── NIVEL 2 — Tradiția Bizantină ── */
  {id:'m03',name:'Piatra Sfântă',icon:'⛪',trad:'biz',
   desc:'Plasează 5 blocuri Sfânt (holy). Materialul sfânt binecuvântează zidurile.',
   type:'place',block:'holy',target:5,
   reward:{type:'gold',qty:3},rewardText:'+3 Aur'},

  {id:'m04',name:'Turla Ortodoxă',icon:'☦',trad:'biz',
   desc:'Construiește o turlă de cel puțin 8 blocuri înălțime. Turla simbolizează cerul deschis.',
   type:'height',target:8,
   reward:{type:'holy',qty:4},rewardText:'+4 Bloc Sfânt'},

  {id:'m05',name:'Vitraliile Bizantine',icon:'🪟',trad:'biz',
   desc:'Plasează câte 2 blocuri din fiecare culoare de vitraliu (albastru, roșu, verde).',
   type:'multi_place',blocks:{glass_b:2,glass_r:2,glass_g:2},progress:{},
   reward:{type:'marble',qty:8},rewardText:'+8 Marmură'},

  {id:'m06',name:'Aurul Iconostasului',icon:'✨',trad:'biz',
   desc:'Plasează 8 blocuri de aur. Iconostasul bisericii ortodoxe strălucește în aur.',
   type:'place',block:'gold',target:8,
   reward:{type:'gold',qty:5},rewardText:'+5 Aur'},

  /* ── NIVEL 3 — Tradiția Romano-Catolică ── */
  {id:'m07',name:'Arcul Romanic',icon:'🏛',trad:'cat',
   desc:'Plasează 15 blocuri de marmură. Arhitectura romanică folosea marmura în mod simbolic.',
   type:'place',block:'marble',target:15,
   reward:{type:'holy',qty:6},rewardText:'+6 Bloc Sfânt'},

  {id:'m08',name:'Catedrala Gotică',icon:'⛩',trad:'cat',
   desc:'Construiește un zid de 5 blocuri lățime și 6 blocuri înălțime din cărămidă.',
   type:'wall',minWidth:5,minHeight:6,block:'brick',progress:0,
   reward:{type:'marble',qty:10},rewardText:'+10 Marmură'},

  {id:'m09',name:'Lumânările Liturgice',icon:'🕯',trad:'cat',
   desc:'Plasează 10 blocuri de lemn. Lemnul reprezintă Crucea și lumânările din altarul catolic.',
   type:'place',block:'wood',target:10,
   reward:{type:'brick',qty:15},rewardText:'+15 Cărămidă'},

  /* ── NIVEL 4 — Avansate ── */
  {id:'m10',name:'Mănăstirea Munților',icon:'🏔',trad:'biz',
   desc:'Plasează 30 de blocuri de piatră și 10 de lemn. Mănăstirile bizantine sunt clădite în stâncă.',
   type:'multi_place',blocks:{stone:30,wood:10},progress:{},
   reward:{type:'gold',qty:8},rewardText:'+8 Aur'},

  {id:'m11',name:'Absida Altarului',icon:'🕍',trad:'cat',
   desc:'Plasează 20 de blocuri de cărămidă și 5 de marmură. Absida e inima oricărei catedrale.',
   type:'multi_place',blocks:{brick:20,marble:5},progress:{},
   reward:{type:'holy',qty:10},rewardText:'+10 Bloc Sfânt'},

  {id:'m12',name:'Ctitorul',icon:'👑',trad:'com',
   desc:'Plasează în total 100 de blocuri. Ești ctitorul acestui lăcaș de cult.',
   type:'place',block:'any',target:100,
   reward:{type:'gold',qty:15},rewardText:'+15 Aur — Titlu: Ctitor'},

  /* ── NIVEL 5 — Avansate creștine ── */
  {id:'m13',name:'Rozeta Gotică',icon:'🌹',trad:'cat',
   desc:'Plasează 9 blocuri de vitraliu. Rozeta este simbolul iconic al catedralelor gotice romano-catolice — Notre-Dame, Chartres, Reims.',
   type:'place',block:'any',target:9,blockFilter:['glass_b','glass_r','glass_g'],
   reward:{type:'marble',qty:12},rewardText:'+12 Marmură'},

  {id:'m14',name:'Cupola Sfântă',icon:'🕌',trad:'biz',
   desc:'Construiește o cupolă: plasează 20 de blocuri de aur sau sfinte. Cupola simbolizează Cerul în arhitectura bizantină — Hagia Sophia, Sfânta Sofia.',
   type:'multi_place',blocks:{gold:10,holy:10},progress:{},
   reward:{type:'holy',qty:8},rewardText:'+8 Bloc Sfânt'},

  {id:'m15',name:'Pelerinul',icon:'🚶',trad:'com',
   desc:'Plasează 200 de blocuri total. Pelerinajul spre Ierusalim, Roma sau Athos era suprema dovadă de credință.',
   type:'place',block:'any',target:200,
   reward:{type:'gold',qty:20},rewardText:'+20 Aur — Titlu: Pelerin'},

  {id:'m16',name:'Sanctuarul Păcii',icon:'🕊',trad:'com',
    desc:'Încheie pelerinajul: plasează 20 de blocuri de marmură și 20 sfinte în perimetrul sanctuarului.',
   type:'multi_place',blocks:{marble:20,holy:20},progress:{},
    area:{minX:CHUNK-7,maxX:CHUNK-1,minZ:CHUNK-7,maxZ:CHUNK-1},
   reward:{type:'gold',qty:30},rewardText:'+30 Aur — Titlu: Păstrătorul Păcii'},
];

/* ══ SISTEM XP + NIVEL ══ */
const XP_KEY='lumea-credintei-xp';
const XP_LEVELS=[
  {level:1,name:'Ucenic',     xpNeeded:0},
  {level:2,name:'Zidar',      xpNeeded:50},
  {level:3,name:'Meșter',     xpNeeded:150},
  {level:4,name:'Ctitor',     xpNeeded:350},
  {level:5,name:'Arhitect',   xpNeeded:700},
  {level:6,name:'Luminător',  xpNeeded:1200},
  {level:7,name:'Sfânt',      xpNeeded:2000},
];
let playerXP=0;
let playerLevel=1;

function loadXP(){
  try{const s=localStorage.getItem(XP_KEY);if(s){const d=JSON.parse(s);playerXP=d.xp||0;playerLevel=d.level||1;}}catch(e){}
}
function saveXP(){
  try{localStorage.setItem(XP_KEY,JSON.stringify({xp:playerXP,level:playerLevel}));}catch(e){}
}
function getLevelData(lvl){return XP_LEVELS.find(l=>l.level===lvl)||XP_LEVELS[XP_LEVELS.length-1];}
function getNextLevel(lvl){return XP_LEVELS.find(l=>l.level===lvl+1)||null;}

function addXP(amount){
  spawnXPText(amount,window.innerWidth/2,window.innerHeight*0.42);
  playerXP+=amount;
  const nextLvl=getNextLevel(playerLevel);
  if(nextLvl&&playerXP>=nextLvl.xpNeeded){
    playerLevel=nextLvl.level;
    const ld=getLevelData(playerLevel);
    showToast(`✦ Nivel ${playerLevel}: ${ld.name}! ✦`,4500);
    try{
      initAudio();
      // Sunet nivel nou — arpegiu ascendent
      [523,659,784,1047].forEach((f,i)=>{
        const o=audioCtx.createOscillator(),g=audioCtx.createGain();
        o.frequency.value=f;o.type='sine';
        g.gain.setValueAtTime(0,audioCtx.currentTime+i*.12);
        g.gain.linearRampToValueAtTime(.35,audioCtx.currentTime+i*.12+.05);
        g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+i*.12+.6);
        o.connect(g);g.connect(audioCtx.destination);
        o.start(audioCtx.currentTime+i*.12);o.stop(audioCtx.currentTime+i*.12+.6);
      });
    }catch(e){}
  }
  saveXP();
  updateXPBar();
}

function updateXPBar(){
  const wrap=document.getElementById('xp-wrap');
  const label=document.getElementById('xp-label');
  const fill=document.getElementById('xp-bar-fill');
  if(!wrap)return;
  const ld=getLevelData(playerLevel);
  const next=getNextLevel(playerLevel);
  if(next){
    const pct=Math.min(100,((playerXP-ld.xpNeeded)/(next.xpNeeded-ld.xpNeeded))*100);
    fill.style.width=pct+'%';
    label.textContent=`Niv.${playerLevel} · ${ld.name} · ${playerXP}/${next.xpNeeded} XP`;
  } else {
    fill.style.width='100%';
    label.textContent=`Niv.${playerLevel} · ${ld.name} · MAX ✦`;
  }
}
loadXP();

/* ══ SPARKLE EFFECT ══ */
function spawnSparkle(screenX,screenY,color='#ffd700'){
  for(let i=0;i<8;i++){
    const s=document.createElement('div');
    s.className='sparkle-particle';
    const sz=3+Math.random()*4;
    const ang=Math.random()*Math.PI*2;
    const dist=20+Math.random()*40;
    s.style.cssText=`left:${screenX}px;top:${screenY}px;width:${sz}px;height:${sz}px;background:${color};--tx:${Math.cos(ang)*dist}px;--ty:${Math.sin(ang)*dist}px;`;
    document.body.appendChild(s);
    setTimeout(()=>s.remove(),850);
  }
}

function getCurBlock(){return BT[selB]?BT[selB].type:'stone';}

/* ══ INVENTORY GRID ══ */
const BLOCK_ICONS={
  stone:'🪨',dirt:'🟫',grass:'🟩',wood:'🪵',sand:'🏜️',
  clay:'🏺',brick:'🧱',marble:'⬜',gold:'🟡',holy:'✨',
  glass_b:'🔵',glass_r:'🔴',glass_g:'🟢',water:'💧',
  cobble:'🪨',plank:'🪵',
};
function openInventory(){
  const grid=document.getElementById('inv-grid');
  grid.innerHTML='';
  const allTypes=Object.keys(BLOCK_ICONS);
  // Afișăm toate tipurile, evidențiem cele cu qty>0
  allTypes.forEach(type=>{
    const qty=inventory[type]||0;
    const cell=document.createElement('div');
    cell.className='inv-cell'+(qty>0?' has-item':'');
    const icon=BLOCK_ICONS[type]||'📦';
    const btDef=BT.find(b=>b.type===type);
    const lbl=btDef?btDef.label:type;
    cell.innerHTML=`${icon}<span class="qty">${qty>0?qty:''}</span><span class="lbl">${lbl}</span>`;
    const gi=BT.findIndex(b=>b.type===type);
    if(gi>=0){
      cell.title=qty>0?`${lbl}: ${qty}`:lbl;
      cell.style.cursor='pointer';
      cell.addEventListener('click',()=>{
        // Selectează blocul (schimbă și categoria din bară, dacă e nevoie)
        selectGlobalSlot(gi);closeInventory();
      });
    }
    grid.appendChild(cell);
  });
  document.getElementById('inv-overlay').style.display='flex';
  if(typeof setPause==='function')setPause(true);
}
function closeInventory(){
  document.getElementById('inv-overlay').style.display='none';
  if(typeof setPause==='function')setPause(false);
}
document.getElementById('inv-btn').addEventListener('click',openInventory);
const moreBtn=document.getElementById('more-btn');if(moreBtn){moreBtn.addEventListener('click',e=>{e.preventDefault();openInventory();});}
document.getElementById('inv-close').addEventListener('click',closeInventory);
document.getElementById('inv-overlay').addEventListener('click',e=>{if(e.target===document.getElementById('inv-overlay'))closeInventory();});

/* ══ TUTORIAL ══ */
const TUT_KEY='lumea-credintei-tut-seen';
function showTutorial(){
  document.getElementById('tutorial-overlay').style.display='flex';
  if(typeof setPause==='function')setPause(true);
}
function closeTutorial(){
  document.getElementById('tutorial-overlay').style.display='none';
  if(typeof setPause==='function')setPause(false);
  try{localStorage.setItem(TUT_KEY,'1');}catch(e){}
}
document.getElementById('tutorial-close').addEventListener('click',closeTutorial);

/* Stare misiuni salvată */
let missState={};
function loadMissions(){
  try{const s=localStorage.getItem(MISS_KEY);if(s)missState=JSON.parse(s);}catch(e){}
  // Inițializează misiuni noi
  MISSIONS.forEach(m=>{
    if(!missState[m.id])missState[m.id]={done:false,progress:{}};
  });
}
function saveMissions(){
  try{localStorage.setItem(MISS_KEY,JSON.stringify(missState));}catch(e){}
}
loadMissions();

function showEnding(){
  const overlay=document.getElementById('ending-overlay');
  if(!overlay||overlay.style.display==='flex')return;
  document.getElementById('ending-world').textContent=worldName;
  document.getElementById('ending-stats').textContent=`${MISSIONS.length} misiuni · ${totalBlocksPlaced} blocuri plasate · ${playerXP} XP`;
  saveWorld();
  setPause(true);
  overlay.style.display='flex';
}
function closeEnding(){
  document.getElementById('ending-overlay').style.display='none';
  setPause(false);
}
document.getElementById('ending-close').addEventListener('click',closeEnding);

/* ── Toast notificări ── */
let toastTimer=null;
function showToast(msg,duration=3200){
  const t=document.getElementById('toast');
  if(!t)return;
  clearTimeout(toastTimer);
  t.textContent=msg;
  t.classList.add('show');
  toastTimer=setTimeout(()=>t.classList.remove('show'),duration);
}

/* ── Progres total ── */
let totalBlocksPlaced=0; // contor global de blocuri plasate

function hasWallShapeAt(m,placed){
  const orientations=[[m.minWidth,1],[1,m.minWidth]];
  for(const [widthX,widthZ] of orientations){
    for(let startX=placed.x-widthX+1;startX<=placed.x;startX++){
      for(let startZ=placed.z-widthZ+1;startZ<=placed.z;startZ++){
        for(let baseY=placed.y-m.minHeight+1;baseY<=placed.y;baseY++){
          let complete=true;
          for(let dx=0;dx<widthX&&complete;dx++)for(let dz=0;dz<widthZ&&complete;dz++){
            for(let dy=0;dy<m.minHeight;dy++){
              if(worldMap[wk(startX+dx,baseY+dy,startZ+dz)]!==m.block){complete=false;break;}
            }
          }
          if(complete)return true;
        }
      }
    }
  }
  return false;
}

/* ── Verificare și actualizare misiuni ── */
function checkMissions(eventType,data){
  let anyNew=false;
  MISSIONS.forEach((m,idx)=>{
    const st=missState[m.id];
    if(st.done)return;
    // Misiunile se deblochează secvențial (fiecare după precedenta)
    if(idx>0&&!missState[MISSIONS[idx-1].id].done)return;

    let progressed=false;

    if(eventType==='place'){
      if(m.type==='place'){
        const prev=st.progress.count||0;
        const matchesFilter=!m.blockFilter||m.blockFilter.includes(data.block);
        if(matchesFilter&&(m.block==='any'||m.block===data.block)){
          st.progress.count=(prev)+1;
          progressed=true;
        }
      }
      const inMissionArea=!m.area||(
        data.x>=m.area.minX&&data.x<=m.area.maxX&&
        data.z>=m.area.minZ&&data.z<=m.area.maxZ
      );
      if(m.type==='multi_place'&&m.blocks[data.block]&&inMissionArea){
        st.progress[data.block]=(st.progress[data.block]||0)+1;
        progressed=true;
      }
      if(m.type==='height'&&data.y+1>=m.target){
        st.progress.done=true;
        progressed=true;
      }
      if(m.type==='wall'){
        if(data.block===m.block){
          st.progress.count=(st.progress.count||0)+1;
          if(hasWallShapeAt(m,data))st.progress.done=true;
          progressed=true;
        }
      }
    }

    if(!progressed)return;

    // Verifică dacă misiunea e completă
    let complete=false;
    if(m.type==='place'||(m.type==='wall'&&st.progress.done)){
      complete=(st.progress.count||0)>=(m.target||(m.minWidth*m.minHeight));
    }
    if(m.type==='multi_place'){
      complete=Object.keys(m.blocks).every(b=>(st.progress[b]||0)>=m.blocks[b]);
    }
    if(m.type==='height'){
      complete=!!st.progress.done;
    }

    if(complete&&!st.done){
      st.done=true;
      anyNew=true;
      // Recompensă
      if(m.reward)invAdd(m.reward.type,m.reward.qty);
      // XP bonus misiune: 20 XP per misiune
      addXP(20);
      spawnSparkle(window.innerWidth/2,window.innerHeight*0.4,'#ffd700');
      showToast(`✦ Misiune completă: ${m.name} — ${m.rewardText} +20XP`,4000);
      // Sunet clopot scurt
      try{
        initAudio();
        const o=audioCtx.createOscillator(),g=audioCtx.createGain();
        o.frequency.value=660;o.type='sine';
        g.gain.setValueAtTime(.4,audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+1.2);
        o.connect(g);g.connect(audioCtx.destination);
        o.start();o.stop(audioCtx.currentTime+1.2);
      }catch(e){}
      if(m.id==='m16')showEnding();
    }
    saveMissions();
  });
  if(anyNew)renderMissionsPanel();
  updateMissionsBadge();
}

/* ── Badge număr misiuni disponibile ── */
function updateMissionsBadge(){
  const badge=document.getElementById('missions-badge');
  if(!badge)return;
  let avail=0;
  MISSIONS.forEach((m,i)=>{
    if(missState[m.id].done)return;
    if(i>0&&!missState[MISSIONS[i-1].id].done)return;
    avail++;
  });
  const newDone=MISSIONS.filter(m=>missState[m.id].done).length;
  if(newDone>0&&avail>0){
    badge.textContent=avail;
    badge.style.display='flex';
  }else{
    badge.style.display='none';
  }
}

/* ── Render panel misiuni ── */
function renderMissionsPanel(){
  const list=document.getElementById('missions-list');
  if(!list)return;
  const done=MISSIONS.filter(m=>missState[m.id].done).length;
  const total=MISSIONS.length;
  const pct=Math.round(done/total*100);
  const fill=document.getElementById('missions-progress-fill');
  if(fill)fill.style.width=pct+'%';

  list.innerHTML='';
  MISSIONS.forEach((m,idx)=>{
    const st=missState[m.id];
    const locked=idx>0&&!missState[MISSIONS[idx-1].id].done&&!st.done;
    const card=document.createElement('div');
    card.className='mission-card'+(st.done?' completed':locked?' locked':' active');

    // Progres
    let progVal=0,progMax=1;
    if(m.type==='place'){
      progVal=Math.min(st.progress.count||0,m.target);
      progMax=m.target;
    } else if(m.type==='multi_place'){
      const keys=Object.keys(m.blocks);
      progVal=keys.reduce((s,b)=>s+Math.min(st.progress[b]||0,m.blocks[b]),0);
      progMax=keys.reduce((s,b)=>s+m.blocks[b],0);
    } else if(m.type==='height'||m.type==='wall'){
      progVal=st.progress.done?1:0; progMax=1;
    }
    const pctP=Math.round(progVal/progMax*100);

    const tradLabel=m.trad==='biz'?'Bizantin':m.trad==='cat'?'Romano-Catolic':'Comun';
    const statusIcon=st.done?'✅':locked?'🔒':'▶';

    card.innerHTML=`
      <div class="mission-card-header">
        <div class="mission-icon">${m.icon}</div>
        <div class="mission-name">${m.name}</div>
        <span class="mission-trad ${m.trad}">${tradLabel}</span>
        <span class="mission-status-icon">${statusIcon}</span>
      </div>
      <div class="mission-desc">${locked?'Se deblochează după misiunea anterioară.':m.desc}</div>
      ${!locked&&!st.done&&MISSION_HOW[m.id]?`<div class="mission-how">👉 ${MISSION_HOW[m.id]}</div>`:''}
      ${!locked?`
      <div class="mission-progress">${st.done?'Completă!':progVal+' / '+progMax}</div>
      <div class="mission-progress-track"><div class="mission-progress-fill" style="width:${pctP}%"></div></div>
      <div class="mission-reward">🎁 Recompensă: ${m.rewardText}</div>`:''}
    `;
    list.appendChild(card);
  });
}

/* ── Deschide/închide panel misiuni ── */
function openMissions(){
  renderMissionsPanel();
  const p=document.getElementById('missions-panel');
  if(p){p.style.display='flex';setPause(true);}
}
function closeMissions(){
  const p=document.getElementById('missions-panel');
  if(p)p.style.display='none';
  setPause(false);
}

/* ── Conectează butoane ── */
document.getElementById('missions-close').addEventListener('click',closeMissions);
document.getElementById('missions-btn').addEventListener('click',openMissions);

/* ── Tastă M pentru misiuni ── */
// (integrăm în keydown existent prin patch)
document.addEventListener('keydown',function missionKey(e){
  if(e.code==='KeyN'&&gameRunning&&!gamePaused){
    openMissions();
  } else if(e.code==='KeyN'&&gamePaused){
    const p=document.getElementById('missions-panel');
    if(p&&p.style.display!=='none')closeMissions();
  }
});

/* ── Arată buton misiuni când jocul pornește ── */
function showMissionsBtn(){
  const btn=document.getElementById('missions-btn');
  if(btn)btn.style.display='flex';
  updateMissionsBadge();
}


/* ══════════════════════════════════════════════════════════
   ETAPA 15 — PORUMBEI 3D + SUNETE AMBIENTALE
   ══════════════════════════════════════════════════════════ */

/* ── PORUMBEI THREE.JS ── */
const DOVE_COUNT=6;
const doves=[];
let dovesReady=false;

function createDove(){
  const g=new THREE.Group();
  const wMat=new THREE.MeshStandardMaterial({color:0xf0ece4,roughness:.8,metalness:0});
  // Corp
  const body=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),wMat);
  body.scale.set(1,.65,1.4); g.add(body);
  // Cap
  const head=new THREE.Mesh(new THREE.SphereGeometry(.12,7,5),wMat);
  head.position.set(0,.1,.28); g.add(head);
  // Cioc
  const beak=new THREE.Mesh(new THREE.ConeGeometry(.03,.1,4),
    new THREE.MeshStandardMaterial({color:0xe8a040,roughness:.7}));
  beak.rotation.x=Math.PI/2; beak.position.set(0,.09,.42); g.add(beak);
  // Aripi
  const wingGeo=new THREE.PlaneGeometry(.55,.22);
  const wingMat=new THREE.MeshStandardMaterial({color:0xe8e2d8,roughness:.9,side:THREE.DoubleSide});
  const wL=new THREE.Mesh(wingGeo,wingMat);
  wL.position.set(-.32,.05,0); wL.rotation.z=.3; g.add(wL);
  const wR=new THREE.Mesh(wingGeo,wingMat);
  wR.position.set(.32,.05,0); wR.rotation.z=-.3; g.add(wR);
  // Coadă
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.1,.2,5),
    new THREE.MeshStandardMaterial({color:0xe0dcd2,roughness:.9}));
  tail.rotation.x=-Math.PI/2; tail.position.set(0,-.03,-.38); g.add(tail);
  scene.add(g);
  return{
    mesh:g,wingL:wL,wingR:wR,
    pos:new THREE.Vector3(4+Math.random()*(CHUNK-8),8+Math.random()*10,4+Math.random()*(CHUNK-8)),
    vel:new THREE.Vector3((Math.random()-.5)*3,(Math.random()-.5)*.5,(Math.random()-.5)*3),
    phase:Math.random()*Math.PI*2,
    turnTimer:Math.random()*3,
    landed:false,landTimer:0
  };
}

function initDoves(){
  if(dovesReady)return; dovesReady=true;
  for(let i=0;i<DOVE_COUNT;i++) doves.push(createDove());
}

function updateDoves(dt){
  if(!dovesReady)return;
  const t=performance.now()*.001;
  doves.forEach(d=>{
    if(d.landed){
      d.landTimer-=dt;
      const fs=Math.sin(t*1.2+d.phase)*.08;
      d.wingL.rotation.z=.1+fs; d.wingR.rotation.z=-.1-fs;
      if(d.landTimer<=0){
        d.landed=false;
        d.vel.set((Math.random()-.5)*4,1.5+Math.random()*2,(Math.random()-.5)*4);
      }
      return;
    }
    // Bătaie aripi
    const fl=Math.sin(t*6+d.phase)*.5;
    d.wingL.rotation.z=.3+fl; d.wingR.rotation.z=-.3-fl;
    d.wingL.position.y=.05+Math.abs(fl)*.08;
    d.wingR.position.y=.05+Math.abs(fl)*.08;
    // Mișcare
    d.pos.addScaledVector(d.vel,dt);
    d.vel.y-=.8*dt;
    // Aterizare/zbor
    if(d.pos.y<3.5){
      if(Math.random()<.4){d.pos.y=3.5;d.vel.set(0,0,0);d.landed=true;d.landTimer=2+Math.random()*4;}
      else{d.pos.y=3.5;d.vel.y=Math.abs(d.vel.y)*.7+1;}
    }
    if(d.pos.y>22) d.vel.y=-1;
    // Schimbare direcție
    d.turnTimer-=dt;
    if(d.turnTimer<=0){
      d.vel.x+=(Math.random()-.5)*2; d.vel.z+=(Math.random()-.5)*2;
      const sp=Math.sqrt(d.vel.x*d.vel.x+d.vel.z*d.vel.z);
      if(sp>5){d.vel.x*=5/sp;d.vel.z*=5/sp;}
      d.turnTimer=1.5+Math.random()*3;
    }
    // Bounds
    if(d.pos.x<1)d.vel.x=Math.abs(d.vel.x);
    if(d.pos.x>CHUNK-1)d.vel.x=-Math.abs(d.vel.x);
    if(d.pos.z<1)d.vel.z=Math.abs(d.vel.z);
    if(d.pos.z>CHUNK-1)d.vel.z=-Math.abs(d.vel.z);
    // Orientare
    if(d.vel.length()>.5) d.mesh.rotation.y=Math.atan2(d.vel.x,d.vel.z);
    d.mesh.position.copy(d.pos);
  });
}

/* ── SUNETE AMBIENTALE ── */
let ambientOn=false, ambientNodes=[], ambientMaster=null, birdTimer=0;

function startAmbient(){
  try{
    initAudio();
    if(audioCtx.state==='suspended')audioCtx.resume();
    stopAmbient();
    ambientMaster=audioCtx.createGain();
    ambientMaster.gain.value=0;
    ambientMaster.connect(audioCtx.destination);
    ambientMaster.gain.setValueAtTime(0,audioCtx.currentTime);
    ambientMaster.gain.linearRampToValueAtTime(.18,audioCtx.currentTime+2);
    // Vânt — noise filtrat
    const bufSize=audioCtx.sampleRate*3;
    const buf=audioCtx.createBuffer(1,bufSize,audioCtx.sampleRate);
    const data=buf.getChannelData(0);
    let lv=0;
    for(let i=0;i<bufSize;i++){const w=Math.random()*2-1;lv=.995*lv+.005*w;data[i]=lv*12;}
    const wind=audioCtx.createBufferSource();
    wind.buffer=buf; wind.loop=true;
    const wFilt=audioCtx.createBiquadFilter();
    wFilt.type='bandpass'; wFilt.frequency.value=320; wFilt.Q.value=.5;
    const wGain=audioCtx.createGain(); wGain.gain.value=.07;
    wind.connect(wFilt); wFilt.connect(wGain); wGain.connect(ambientMaster);
    wind.start(); ambientNodes.push(wind);
    // Clopote depărtate — recursive
    function schedBell(delay){
      const t=audioCtx.currentTime+delay;
      const o=audioCtx.createOscillator(),g=audioCtx.createGain();
      o.type='sine'; o.frequency.setValueAtTime(523,t);
      o.frequency.exponentialRampToValueAtTime(440,t+.8);
      g.gain.setValueAtTime(0,t);
      g.gain.linearRampToValueAtTime(.06,t+.05);
      g.gain.exponentialRampToValueAtTime(.001,t+3.5);
      o.connect(g); g.connect(ambientMaster);
      o.start(t); o.stop(t+3.5); ambientNodes.push(o);
      const id=setTimeout(()=>{if(ambientOn)schedBell(0);},(18+Math.random()*17)*1000);
      ambientNodes.push({stop:()=>clearTimeout(id)});
    }
    schedBell(4+Math.random()*6);
    // Drone gregorian
    const dr=audioCtx.createOscillator(),drG=audioCtx.createGain();
    dr.type='sine'; dr.frequency.value=110; drG.gain.value=.025;
    dr.connect(drG); drG.connect(ambientMaster); dr.start();
    ambientNodes.push(dr);
    ambientOn=true;
    const orb=document.getElementById('ambient-orb');
    if(orb){orb.textContent='🔊';orb.style.borderColor='var(--gold)';orb.style.color='var(--gold)';}
  }catch(e){console.warn('ambient err',e);}
}

function stopAmbient(){
  ambientNodes.forEach(n=>{try{if(n.stop)n.stop();}catch(e){}});
  ambientNodes=[];
  if(ambientMaster){try{ambientMaster.disconnect();}catch(e){} ambientMaster=null;}
  ambientOn=false;
  const orb=document.getElementById('ambient-orb');
  if(orb){orb.textContent='🔉';orb.style.borderColor='var(--ui-border)';orb.style.color='var(--fg2)';}
}

function maybeBirdSound(dt){
  if(!ambientOn)return;
  birdTimer-=dt; if(birdTimer>0)return;
  birdTimer=6+Math.random()*12;
  try{
    initAudio();
    const freqs=[1200,1500,1100,1400,1350];
    let delay=0;
    freqs.slice(0,2+Math.floor(Math.random()*3)).forEach(f=>{
      const o=audioCtx.createOscillator(),g=audioCtx.createGain();
      o.type='sine'; o.frequency.value=f+Math.random()*200;
      const t=audioCtx.currentTime+delay;
      g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(.04,t+.02);
      g.gain.exponentialRampToValueAtTime(.001,t+.12);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t+.14); delay+=.1+Math.random()*.08;
    });
  }catch(e){}
}

document.getElementById('ambient-orb').addEventListener('click',()=>{
  if(ambientOn)stopAmbient(); else startAmbient();
});

function showAmbientOrb(){
  const o=document.getElementById('ambient-orb');
  if(o)o.style.display='flex';
}




/* ══ FRUCTE, BUTURUGI, CĂMARĂ, PIAȚĂ ȘI DONAȚII ══ */
const FRUITS={mar:{n:'Mere',ic:'🍎',c:0xd8322b},par:{n:'Pere',ic:'🍐',c:0xd9c93a},prun:{n:'Prune',ic:'🫐',c:0x5b3a8f},cires:{n:'Cireșe',ic:'🍒',c:0x9c1030}};
const FKEYS=Object.keys(FRUITS);
const ECON_KEY='lumea-econ',FRUIT_KEY='lumea-fruit-ripe';
let econ={coins:0,fruit:{},goods:{},sugar:0,jars:0,donated:0};
try{const q=JSON.parse(localStorage.getItem(ECON_KEY)||'null');if(q&&typeof q==='object')econ=Object.assign(econ,q);econ.fruit=econ.fruit||{};econ.goods=econ.goods||{}}catch(e){}
function saveEcon(){try{localStorage.setItem(ECON_KEY,JSON.stringify(econ))}catch(e){}mkBtnRefresh()}
function fruitStateLoad(){try{return JSON.parse(localStorage.getItem(FRUIT_KEY)||'{}')||{}}catch(e){return{}}}
function fruitStateSave(){const o={},now=Date.now();fruitTrees.forEach((ft,k)=>{if(ft.hidden&&ft.ripeAt>now)o[k]=ft.ripeAt});try{localStorage.setItem(FRUIT_KEY,JSON.stringify(o))}catch(e){}}
function fruitShow(ft,show){if(!fruitMesh)return;ft.idxs.forEach(i=>fruitMesh.setMatrixAt(i,show?fruitMats[i]:ZERO_M));fruitMesh.instanceMatrix.needsUpdate=true}
setInterval(()=>{const now=Date.now();fruitTrees.forEach((ft,key)=>{if(ft.hidden&&now>=ft.ripeAt&&treeCol.has(key)){ft.hidden=false;fruitShow(ft,true)}})},1500);
function pickFruit(x,z){
  const key=x*4096+z,ft=fruitTrees.get(key);
  if(!ft||ft.hidden||!treeCol.has(key))return false;
  const f=FKEYS[ft.sp],n=5;
  ft.hidden=true;ft.ripeAt=Date.now()+150000;fruitShow(ft,false);fruitStateSave();
  econ.fruit[f]=(econ.fruit[f]||0)+n;saveEcon();addXP(4);
  showHint(FRUITS[f].ic+' +'+n+' '+FRUITS[f].n.toLowerCase());
  playBlockAction(520,.12,'sine');
  return true;
}
function makeStumps(list){ // buturugi: trunchi scurt + inel de ani deasupra
  try{
    const g1=new THREE.CylinderGeometry(.2,.29,.42,8);g1.translate(0,.21,0);
    const g2=new THREE.CylinderGeometry(.19,.19,.02,8);g2.translate(0,.43,0);
    const m1=new THREE.InstancedMesh(g1,new THREE.MeshStandardMaterial({color:0x6b4a2b,roughness:1}),list.length);
    const m2=new THREE.InstancedMesh(g2,new THREE.MeshStandardMaterial({color:0xc9a56e,roughness:.9}),list.length);
    const d=new THREE.Object3D();
    list.forEach((q,i)=>{d.position.set(q[0],q[1],q[2]);d.rotation.set(0,hh(q[3],q[4],160)*6.28,0);d.updateMatrix();m1.setMatrixAt(i,d.matrix);m2.setMatrixAt(i,d.matrix);natureReg(q[3],q[4],m1,i);natureReg(q[3],q[4],m2,i)});
    [m1,m2].forEach(m=>{m.instanceMatrix.needsUpdate=true;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;natureList.push(m);scene.add(m);worldObjects.push(m)});
  }catch(e){}
}

/* ── piața (Cămară · Vinde · Cumpără · Donează) ── */
const GOODS={compot:{n:'Compot',ic:'🥫',fr:3,p:8},dulceata:{n:'Dulceață',ic:'🍯',fr:4,p:12}};
const MK_BLOCKS=[['wood',2],['stone',1],['clay',2],['brick',3],['marble',5],['gold',8],['glass_b',4],['glass_r',4],['glass_g',4],['holy',15]];
const DON_TITLES=[[300,'Mare binefăcător'],[100,'Ctitor'],[25,'Prieten al bisericii']];
let mkOpened=false,mkTabId='camara';
const mkBlockLabel=t=>(BT.find(b=>b.type===t)||{}).label||t;
function mkTitle(){for(const [n,t] of DON_TITLES)if(econ.donated>=n)return t;return ''}
(function(){
  const st=document.createElement('style');
  st.textContent=`
#mk-btn{position:fixed;top:max(98px,calc(env(safe-area-inset-top,0px) + 94px));right:max(10px,env(safe-area-inset-right,0px));height:34px;padding:0 10px;border-radius:17px;background:#b8860b;border:2px solid #fff;color:#fff;font:700 .78rem system-ui,sans-serif;display:none;align-items:center;gap:4px;z-index:42;cursor:pointer;touch-action:manipulation;box-shadow:0 3px 12px rgba(0,0,0,.55)}
#mk-panel{position:fixed;inset:0;z-index:310;display:none;flex-direction:column;background:rgba(10,12,24,.97);color:#fff;font-family:system-ui,sans-serif;padding:max(10px,env(safe-area-inset-top,0px)) 12px max(10px,env(safe-area-inset-bottom,0px))}
#mk-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
#mk-head b{font-size:1.05rem}
#mk-coins{font-weight:800;color:#ffd96a}
#mk-x{border:0;border-radius:8px;background:#555;color:#fff;font-size:1rem;padding:6px 12px}
#mk-tabs{display:flex;gap:6px;margin-bottom:8px;overflow-x:auto}
#mk-tabs button{flex:1;min-width:76px;border:0;border-radius:8px;padding:9px 6px;background:#243055;color:#fff;font-size:.8rem;font-weight:700}
#mk-tabs button.on{background:#b8860b}
#mk-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:6px}
#mk-body .note{font-size:.76rem;color:#b9c3e6;line-height:1.35;padding:2px 2px 4px}
#mk-body .row{display:flex;align-items:center;gap:8px;background:#18203d;border-radius:10px;padding:8px 10px}
#mk-body .row .ic{font-size:1.5rem;width:34px;text-align:center}
#mk-body .row .tx{flex:1;min-width:0;font-size:.85rem;line-height:1.25}
#mk-body .row .tx small{display:block;color:#aab4d8;font-size:.7rem}
#mk-body .row button{border:0;border-radius:8px;background:#2a7a5b;color:#fff;padding:8px 10px;font-size:.78rem;font-weight:700;white-space:nowrap}
#mk-body .row button:disabled{background:#3a3f52;color:#808aa8}
`;
  document.head.appendChild(st);
  const btn=document.createElement('button');btn.id='mk-btn';btn.setAttribute('aria-label','Piața');document.body.appendChild(btn);
  const pan=document.createElement('div');pan.id='mk-panel';
  pan.innerHTML='<div id="mk-head"><b>🏪 Piața Lumii</b><span id="mk-coins"></span><button id="mk-x" type="button">✕</button></div><div id="mk-tabs"></div><div id="mk-body"></div>';
  document.body.appendChild(pan);
  btn.addEventListener('click',e=>{e.preventDefault();mkOpened?mkClose():mkOpen()});
  btn.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  pan.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  pan.querySelector('#mk-x').addEventListener('click',mkClose);
  const tabs=pan.querySelector('#mk-tabs');
  [['camara','🫙 Cămara'],['vinde','💰 Vinde'],['cumpara','🛒 Cumpără'],['doneaza','⛪ Donează']].forEach(t=>{
    const b=document.createElement('button');b.type='button';b.dataset.t=t[0];b.textContent=t[1];
    b.addEventListener('click',()=>{mkTabId=t[0];mkRender()});tabs.appendChild(b);
  });
  document.addEventListener('keydown',e=>{
    if(e.code==='KeyP'&&gameRunning&&!gamePaused&&!chatOpen){e.preventDefault();mkOpen()}
  });
  setInterval(()=>{btn.style.display=(gameRunning&&!mkOpened)?'flex':'none';mkBtnRefresh()},800);
})();
function mkBtnRefresh(){const b=document.getElementById('mk-btn');if(b)b.textContent='🏪 '+econ.coins+' lei'}
function mkOpen(){
  if(!gameRunning||gamePaused||mkOpened)return;
  setPause(true);document.getElementById('screen-pause').style.display='none';
  mkOpened=true;document.getElementById('mk-panel').style.display='flex';mkRender();
}
function mkClose(){
  if(!mkOpened)return;
  mkOpened=false;document.getElementById('mk-panel').style.display='none';setPause(false);
}
function mkRow(ic,title,sub,btns){
  const d=document.createElement('div');d.className='row';
  const i=document.createElement('div');i.className='ic';i.textContent=ic;
  const t=document.createElement('div');t.className='tx';t.textContent=title;
  if(sub){const s=document.createElement('small');s.textContent=sub;t.appendChild(s)}
  d.appendChild(i);d.appendChild(t);
  (btns||[]).forEach(b=>{const e=document.createElement('button');e.type='button';e.textContent=b[0];e.disabled=!b[2];e.addEventListener('click',()=>{b[1]();mkRender()});d.appendChild(e)});
  return d;
}
function mkNote(t){const d=document.createElement('div');d.className='note';d.textContent=t;return d}
function mkRender(){
  document.getElementById('mk-coins').textContent='💰 '+econ.coins+' lei';
  document.querySelectorAll('#mk-tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===mkTabId));
  const body=document.getElementById('mk-body');body.textContent='';
  if(mkTabId==='camara'){
    body.appendChild(mkNote('Compotul cere 3 fructe, 1 zahăr și 1 borcan. Dulceața cere 4 fructe, 1 zahăr și 1 borcan. Zahărul și borcanele se cumpără din tab-ul Cumpără. Fructele le culegi din pomii fructiferi: țintești coroana cu fructe și ții apăsat.'));
    body.appendChild(mkRow('🧂','Zahăr: '+econ.sugar+'  ·  🫙 Borcane: '+econ.jars,'',[]));
    let any=false;
    FKEYS.forEach(f=>{
      const q=econ.fruit[f]||0;if(!q)return;any=true;
      const btns=Object.keys(GOODS).map(g=>{
        const G=GOODS[g];
        return[G.n,()=>{
          if(q<G.fr||econ.sugar<1||econ.jars<1)return;
          econ.fruit[f]-=G.fr;econ.sugar--;econ.jars--;
          const k=g+'_'+f;econ.goods[k]=(econ.goods[k]||0)+1;saveEcon();addXP(8);
          showHint(G.ic+' '+G.n+' de '+FRUITS[f].n.toLowerCase()+' gata!');
        },q>=G.fr&&econ.sugar>=1&&econ.jars>=1];
      });
      body.appendChild(mkRow(FRUITS[f].ic,FRUITS[f].n+': '+q,'Alege ce prepari',btns));
    });
    if(!any)body.appendChild(mkNote('Nu ai fructe încă. Caută pomi cu fructe colorate în coroană.'));
  }else if(mkTabId==='vinde'){
    body.appendChild(mkNote('Fructele proaspete se vând ieftin (1 leu bucata). Compotul (8 lei) și dulceața (12 lei) aduc mai mult.'));
    let any=false;
    FKEYS.forEach(f=>{
      const q=econ.fruit[f]||0;if(!q)return;any=true;
      body.appendChild(mkRow(FRUITS[f].ic,FRUITS[f].n+': '+q,'1 leu bucata',[['Vinde tot',()=>{econ.coins+=q;econ.fruit[f]=0;saveEcon()},true]]));
    });
    Object.keys(GOODS).forEach(g=>FKEYS.forEach(f=>{
      const k=g+'_'+f,q=econ.goods[k]||0;if(!q)return;any=true;const G=GOODS[g];
      body.appendChild(mkRow(G.ic,G.n+' de '+FRUITS[f].n.toLowerCase()+': '+q,G.p+' lei bucata',[
        ['Vinde 1',()=>{econ.goods[k]--;econ.coins+=G.p;saveEcon();addXP(2)},true],
        ['Vinde tot',()=>{econ.coins+=G.p*q;econ.goods[k]=0;saveEcon();addXP(2*q)},q>1]]));
    }));
    if(!any)body.appendChild(mkNote('Nu ai nimic de vândut deocamdată.'));
  }else if(mkTabId==='cumpara'){
    body.appendChild(mkNote('Pentru atelierul tău și pentru cămară.'));
    body.appendChild(mkRow('🧂','Zahăr (ai '+econ.sugar+')','2 lei',[['+1',()=>{econ.coins-=2;econ.sugar++;saveEcon()},econ.coins>=2],['+5',()=>{econ.coins-=10;econ.sugar+=5;saveEcon()},econ.coins>=10]]));
    body.appendChild(mkRow('🫙','Borcan (ai '+econ.jars+')','1 leu',[['+1',()=>{econ.coins-=1;econ.jars++;saveEcon()},econ.coins>=1],['+5',()=>{econ.coins-=5;econ.jars+=5;saveEcon()},econ.coins>=5]]));
    MK_BLOCKS.forEach(([t,p])=>{
      body.appendChild(mkRow('🧱',mkBlockLabel(t)+' (ai '+(inventory[t]||0)+')',p+' lei bucata',[
        ['+1',()=>{econ.coins-=p;invAdd(t,1);saveEcon()},econ.coins>=p],
        ['+5',()=>{econ.coins-=p*5;invAdd(t,5);saveEcon()},econ.coins>=p*5]]));
    });
  }else{
    const tt=mkTitle();
    body.appendChild(mkNote('Darul tău merge la biserică. Nu primești nimic material în schimb, doar bucuria faptei bune. Total donat: '+econ.donated+' lei'+(tt?' · '+tt:'')+'.'));
    [5,10,25,50].forEach(a=>{
      body.appendChild(mkRow('🙏','Donează '+a+' lei','',[['Donez',()=>{
        if(econ.coins<a)return;
        econ.coins-=a;econ.donated+=a;saveEcon();addXP(a);
        try{playBell()}catch(e){}
        showToast('🙏 Dumnezeu să primească darul tău!'+(mkTitle()?' · '+mkTitle():''),3500);
      },econ.coins>=a]]));
    });
  }
}

/* ══ CHAT ÎN JOC (lumi online + camere cu cod) ══ */
const chatLog=[];let chatOpen=false,chatLastSend=0,chatUnread=0;
/* ── memoria chatului: se păstrează ultimele mesaje pe acest telefon (pe lume / cameră) și, în lumile online, în cloud ── */
let chatKey='';
function chatRoomKey(){
  if(cloud.world&&cloud.world.id)return 'w:'+cloud.world.id;
  if(netRole&&roomCode)return 'p:'+roomCode;
  return '';
}
function chatStoreLoad(k){try{const a=JSON.parse(localStorage.getItem('lumea-chat:'+k)||'[]');return Array.isArray(a)?a.filter(m=>m&&typeof m.t==='string'&&typeof m.n==='string').slice(-80):[]}catch(e){return[]}}
function chatStoreSave(){
  if(!chatKey)return;
  try{localStorage.setItem('lumea-chat:'+chatKey,JSON.stringify(chatLog.slice(-80).map(m=>({n:m.n,t:m.t,me:!!m.me,ts:m.ts||0}))))}catch(e){}
}
function chatMerge(list){ // adaugă mesaje mai vechi, fără dubluri, în ordine de timp
  let add=0;
  list.forEach(m=>{
    if(!m||!m.t||!m.n)return;
    if(chatLog.some(x=>x.t===m.t&&x.n===m.n&&Math.abs((x.ts||0)-(m.ts||0))<6000))return;
    chatLog.push({n:String(m.n).slice(0,16),t:String(m.t).slice(0,160),me:!!m.me,ts:+m.ts||0,old:true});add++;
  });
  if(add){chatLog.sort((a,b)=>(a.ts||0)-(b.ts||0));while(chatLog.length>80)chatLog.shift();chatStoreSave();if(chatOpen)chatRenderLog()}
}
function chatEnsureLoaded(){
  const k=chatRoomKey();if(!k||k===chatKey)return;
  chatKey=k;chatLog.length=0;
  chatMerge(chatStoreLoad(k));
  if(k.startsWith('w:')&&cloud.sb&&cloud.live){ // istoricul comun al lumii (dacă s-a rulat lumea-chat.sql)
    const wid=cloud.world.id;
    try{
      cloud.sb.from('lumea_chat').select('author,author_name,text,created_at').eq('world_id',wid).order('created_at',{ascending:false}).limit(60)
        .then(r=>{
          if(!r||r.error||!Array.isArray(r.data)||chatKey!=='w:'+wid)return;
          chatMerge(r.data.map(x=>({n:x.author_name||'Pelerin',t:x.text,me:x.author===cloud.uid,ts:Date.parse(x.created_at)||0})));
        }).catch(()=>{});
    }catch(e){}
  }
}
(function(){
  const st=document.createElement('style');
  st.textContent=`
#chat-btn{position:fixed;top:max(54px,calc(env(safe-area-inset-top,0px) + 50px));right:max(10px,env(safe-area-inset-right,0px));width:38px;height:38px;border-radius:50%;background:#2a7a5b;border:2px solid #fff;color:#fff;font-size:1rem;display:none;align-items:center;justify-content:center;z-index:42;cursor:pointer;touch-action:manipulation;box-shadow:0 3px 12px rgba(0,0,0,.55);padding:0}
#chat-btn.has{background:#d94a2b}
#chat-feed{position:fixed;left:max(10px,env(safe-area-inset-left,0px));top:max(158px,calc(env(safe-area-inset-top,0px) + 154px));width:min(66vw,340px);z-index:35;pointer-events:none;display:flex;flex-direction:column;gap:3px}
#chat-feed div{background:rgba(0,0,0,.52);color:#fff;font:600 .74rem/1.3 system-ui,sans-serif;padding:3px 8px;border-radius:6px;text-shadow:0 1px 2px #000;word-break:break-word;transition:opacity .7s}
#chat-panel{position:fixed;left:0;right:0;top:0;z-index:320;display:none;flex-direction:column;gap:8px;background:rgba(8,10,20,.94);padding:max(10px,env(safe-area-inset-top,0px)) 10px 10px;max-height:62vh;border-bottom:2px solid #ffc83d}
#chat-log{overflow-y:auto;flex:1;min-height:60px;display:flex;flex-direction:column;gap:4px;font:.82rem/1.35 system-ui,sans-serif;color:#fff;-webkit-overflow-scrolling:touch}
#chat-log div{word-break:break-word}
#chat-row{display:flex;gap:6px}
#chat-in{flex:1;min-width:0;font-size:16px;padding:9px 10px;border-radius:8px;border:1px solid #ffc83d;background:#111a33;color:#fff;outline:none}
#chat-row button{border:0;border-radius:8px;padding:0 14px;font-size:.9rem;font-weight:700;color:#fff;background:#2a7a5b}
#chat-row button.x{background:#555;padding:0 12px}
`;
  document.head.appendChild(st);
  const btn=document.createElement('button');btn.id='chat-btn';btn.textContent='💬';btn.setAttribute('aria-label','Chat');document.body.appendChild(btn);
  const feed=document.createElement('div');feed.id='chat-feed';document.body.appendChild(feed);
  const pan=document.createElement('div');pan.id='chat-panel';
  pan.innerHTML='<div id="chat-log"></div><div id="chat-row"><input id="chat-in" type="text" maxlength="160" placeholder="Scrie un mesaj..." autocomplete="off" enterkeyhint="send"><button id="chat-send" type="button">Trimite</button><button id="chat-close" class="x" type="button">✕</button></div>';
  document.body.appendChild(pan);
  const inp=pan.querySelector('#chat-in');
  // tastele scrise în chat nu trebuie să miște jucătorul
  ['keydown','keyup','keypress'].forEach(ev=>inp.addEventListener(ev,e=>{
    e.stopPropagation();
    if(ev==='keydown'){
      if(e.key==='Enter'){e.preventDefault();chatSubmit()}
      else if(e.key==='Escape'){e.preventDefault();chatClose()}
    }
  }));
  btn.addEventListener('click',e=>{e.preventDefault();chatOpen?chatClose():chatOpenUi()});
  btn.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  pan.querySelector('#chat-send').addEventListener('click',chatSubmit);
  pan.querySelector('#chat-close').addEventListener('click',chatClose);
  pan.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  // T sau Enter deschide chatul (calculator)
  document.addEventListener('keydown',e=>{
    if(!gameRunning||gamePaused||chatOpen||!chatOnline())return;
    if(e.code==='KeyT'||e.code==='Enter'){e.preventDefault();chatOpenUi()}
  });
  setInterval(()=>{btn.style.display=(gameRunning&&chatOnline())?'flex':'none'},800);
})();
function chatOnline(){return !!((cloud.world&&cloud.live)||netRole)}
function chatColor(name){let h=0;name=String(name);for(let i=0;i<name.length;i++)h=(h*31+name.charCodeAt(i))>>>0;return 'hsl('+(h%360)+',70%,70%)'}
function chatOpenUi(){
  if(!chatOnline()){showHint('Chatul merge doar într-o lume online sau într-o cameră cu alți jucători');return}
  chatEnsureLoaded();
  chatOpen=true;chatUnread=0;document.getElementById('chat-btn').classList.remove('has');
  try{if(document.pointerLockElement)document.exitPointerLock()}catch(e){}
  for(const k in keys)keys[k]=false;
  breakHeld=false;breakHeldMobile=false;
  document.getElementById('chat-panel').style.display='flex';
  chatRenderLog();
  setTimeout(()=>{const i=document.getElementById('chat-in');i.value='';i.focus()},30);
}
function chatClose(){
  chatOpen=false;
  document.getElementById('chat-panel').style.display='none';
  document.getElementById('chat-in').blur();
}
function chatDayLabel(ts){
  const d=new Date(ts),n=new Date(),k=x=>x.getFullYear()+'-'+x.getMonth()+'-'+x.getDate();
  if(k(d)===k(n))return 'Azi';
  const y=new Date(n);y.setDate(n.getDate()-1);if(k(d)===k(y))return 'Ieri';
  return d.toLocaleDateString('ro-RO',{day:'numeric',month:'long'});
}
function chatRenderLog(){
  const el=document.getElementById('chat-log');el.textContent='';
  let last='';
  if(!chatLog.length){const e=document.createElement('div');e.style.cssText='opacity:.6;text-align:center;font-size:.76rem';e.textContent='Niciun mesaj încă. Scrie primul!';el.appendChild(e)}
  chatLog.forEach(m=>{
    if(m.ts){const dl=chatDayLabel(m.ts);if(dl!==last){last=dl;const s=document.createElement('div');s.style.cssText='text-align:center;font-size:.68rem;opacity:.55;margin:4px 0 1px';s.textContent=dl;el.appendChild(s)}}
    const ln=chatLine(m);
    if(m.ts){const tm=document.createElement('span');tm.style.cssText='opacity:.45;font-size:.66rem;margin-left:6px';tm.textContent=new Date(m.ts).toLocaleTimeString('ro-RO',{hour:'2-digit',minute:'2-digit'});ln.appendChild(tm)}
    el.appendChild(ln);
  });
  el.scrollTop=el.scrollHeight;
}
function chatLine(m){
  const d=document.createElement('div'),b=document.createElement('b');
  b.textContent=m.n+': ';b.style.color=m.me?'#ffd96a':chatColor(m.n);
  d.appendChild(b);d.appendChild(document.createTextNode(m.t));return d;
}
function chatClean(t){return String(t==null?'':t).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,160)}
function chatPush(id,name,text,me){
  chatEnsureLoaded();
  const m={n:String(name||'Pelerin').slice(0,16),t:text,me:!!me,ts:Date.now()};
  chatLog.push(m);if(chatLog.length>80)chatLog.shift();
  chatStoreSave();
  // în ecran, ultimele mesaje, care se sting după câteva secunde
  const feed=document.getElementById('chat-feed'),ln=chatLine(m);feed.appendChild(ln);
  while(feed.children.length>5)feed.removeChild(feed.firstChild);
  setTimeout(()=>{ln.style.opacity='0'},9000);setTimeout(()=>{if(ln.parentNode)ln.parentNode.removeChild(ln)},9800);
  if(chatOpen)chatRenderLog();
}
function chatReceive(id,name,text){
  text=chatClean(text);if(!text)return;
  const p=netPlayers.get(id);
  chatPush(id,(p&&p.name)||name,text,false);
  chatBubble(id,text);
  if(!chatOpen){chatUnread++;document.getElementById('chat-btn').classList.add('has')}
  playBlockAction(880,.07,'sine');
}
function chatSubmit(){
  const inp=document.getElementById('chat-in'),text=chatClean(inp.value);
  if(!text){chatClose();return}
  const now=Date.now();
  if(now-chatLastSend<700){showHint('Mai încet, te rog 🙂');return}
  let ok=false;
  try{
    if(cloud.world&&cloud.live&&cloud.ch){cloud.ch.send({type:'broadcast',event:'chat',payload:{id:cloud.sid,n:cloud.name,m:text}});ok=true}
    else if(netRole==='host'){netBroadcast({t:'chat',id:'host',n:playerName,m:text},null);ok=true}
    else if(netRole==='guest'&&netHostConn&&netHostConn.open){netHostConn.send({t:'chat',m:text});ok=true}
  }catch(e){}
  if(!ok){showHint('Mesajul nu a putut fi trimis. Verifică conexiunea.');return}
  chatLastSend=now;
  chatPush('me',cloud.world?cloud.name:playerName,text,true);
  if(cloud.world&&cloud.live&&cloud.sb){try{cloud.sb.from('lumea_chat').insert({world_id:cloud.world.id,author_name:cloud.name,text}).then(()=>{},()=>{})}catch(e){}}
  inp.value='';chatClose();
}
function chatBubble(id,text){ // baloan deasupra capului jucătorului care a scris
  try{
    const p=netPlayers.get(id);if(!p||!p.mesh)return;
    if(p.bubble){p.mesh.remove(p.bubble);p.bubble.material.map.dispose();p.bubble.material.dispose();clearTimeout(p.bubbleT);p.bubble=null}
    const W=380,c=document.createElement('canvas'),x=c.getContext('2d');
    x.font='600 26px system-ui,Arial,sans-serif';
    const words=text.split(' '),lines=[];let cur='';
    for(const w of words){const t=cur?cur+' '+w:w;if(x.measureText(t).width>W-36&&cur){lines.push(cur);cur=w}else cur=t}
    if(cur)lines.push(cur);
    if(lines.length>3){lines.length=3;lines[2]=lines[2].slice(0,-1)+'…'}
    const LH=34,H=lines.length*LH+30;c.width=W;c.height=H;
    x.font='600 26px system-ui,Arial,sans-serif';
    x.fillStyle='rgba(255,255,255,.95)';x.beginPath();
    if(x.roundRect)x.roundRect(2,2,W-4,H-4,16);else x.rect(2,2,W-4,H-4);
    x.fill();x.fillStyle='#14182a';x.textBaseline='middle';x.textAlign='center';
    lines.forEach((l,i)=>x.fillText(l,W/2,18+LH*i+LH/2,W-30));
    const tex=new THREE.CanvasTexture(c);
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthTest:false}));
    const sw=2.3;sp.scale.set(sw,sw*H/W,1);sp.position.set(0,2.55+sw*H/W/2,0);sp.renderOrder=30;
    p.mesh.add(sp);p.bubble=sp;
    p.bubbleT=setTimeout(()=>{if(p.bubble===sp){p.mesh.remove(sp);tex.dispose();sp.material.dispose();p.bubble=null}},7000);
  }catch(e){}
}


/* ══ GHID: buton „i”, săgeți de ajutor, etichetă la țintire, săgeată spre pomii cu fructe, aranjare pe orizontal ══ */
let infoOpened=false;
(function(){
  const st=document.createElement('style');
  st.textContent=`
#info-btn{position:fixed;top:max(142px,calc(env(safe-area-inset-top,0px) + 138px));right:max(10px,env(safe-area-inset-right,0px));width:34px;height:34px;border-radius:50%;background:#3b6fd4;border:2px solid #fff;color:#fff;font:italic 800 1.05rem Georgia,serif;display:none;align-items:center;justify-content:center;z-index:42;cursor:pointer;touch-action:manipulation;box-shadow:0 3px 12px rgba(0,0,0,.55);padding:0}
#info-panel{position:fixed;inset:0;z-index:315;display:none;flex-direction:column;background:rgba(10,12,24,.97);color:#fff;font-family:system-ui,sans-serif;padding:max(10px,env(safe-area-inset-top,0px)) 14px max(10px,env(safe-area-inset-bottom,0px))}
#info-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
#info-head b{font-size:1.05rem}
#info-x{border:0;border-radius:8px;background:#555;color:#fff;font-size:1rem;padding:6px 12px}
#info-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;column-gap:18px}
#info-body section{break-inside:avoid;background:#18203d;border-radius:10px;padding:9px 11px;margin-bottom:8px;font-size:.82rem;line-height:1.4}
#info-body h4{margin:0 0 3px;font-size:.9rem;color:#ffd96a}
#info-body button{margin-top:6px;border:0;border-radius:8px;background:#2a7a5b;color:#fff;padding:9px 12px;font-weight:700;font-size:.82rem}
#aim-tip{position:fixed;left:50%;top:calc(50% + 30px);transform:translateX(-50%);z-index:30;pointer-events:none;display:none;background:rgba(0,0,0,.62);color:#fff;font:700 .78rem system-ui,sans-serif;padding:5px 11px;border-radius:14px;text-shadow:0 1px 2px #000;white-space:nowrap}
#tour{position:fixed;inset:0;z-index:330;pointer-events:none}
#tour div{position:fixed;background:#ffc83d;color:#1a1200;font:800 .78rem system-ui,sans-serif;padding:5px 10px;border-radius:14px;box-shadow:0 3px 10px rgba(0,0,0,.5);white-space:nowrap;animation:tourBob .8s ease-in-out infinite alternate}
@keyframes tourBob{from{transform:translateX(0)}to{transform:translateX(-9px)}}
@media (orientation:landscape) and (max-height:520px){
  #chat-feed{left:max(190px,calc(env(safe-area-inset-left,0px) + 186px));top:34px;width:min(34vw,300px)}
  #chat-panel{max-height:min(62vh,150px);padding-top:max(6px,env(safe-area-inset-top,0px));gap:5px}
  #chat-log{min-height:34px;font-size:.76rem}
  #chat-in{padding:6px 8px}
  #mk-panel{padding-top:max(6px,env(safe-area-inset-top,0px));padding-bottom:max(6px,env(safe-area-inset-bottom,0px))}
  #mk-head{margin-bottom:4px}
  #mk-tabs{margin-bottom:4px}
  #mk-tabs button{padding:6px 4px}
  #mk-body .row{padding:5px 8px}
  #mk-body .row .ic{font-size:1.2rem}
  #info-body{column-count:2}
  #aim-tip{top:calc(50% + 22px);font-size:.72rem;padding:3px 9px}
}
`;
  document.head.appendChild(st);
  const btn=document.createElement('button');btn.id='info-btn';btn.textContent='i';btn.setAttribute('aria-label','Informații');document.body.appendChild(btn);
  const pan=document.createElement('div');pan.id='info-panel';
  pan.innerHTML='<div id="info-head"><b>ℹ️ Cum se joacă</b><button id="info-x" type="button">✕</button></div><div id="info-body"></div>';
  document.body.appendChild(pan);
  const body=pan.querySelector('#info-body');
  const SECT=[
    ['🧭 Mișcare','Telefon: crucea din stânga te mută, iar glisând degetul pe ecran privești în jur. Calculator: W A S D, mouse și Spațiu pentru salt. Jocul merge și pe vertical, și pe orizontal.'],
    ['🧱 Plasare și spargere','Telefon: o atingere scurtă pe locul dorit plasează blocul ales din bara de jos; ținând degetul apăsat pe un bloc îl spargi. Calculator: clic dreapta sau tasta Q plasează, clic stânga ținut sparge, Z anulează ultimul bloc. Pe calculator trebuie să faci mai întâi un clic pe joc, ca să se blocheze cursorul.'],
    ['🪓 Tăiat copaci','Țintește trunchiul cu cruciulița și ține apăsat ⚔ (pe calculator, click stânga ținut) aproximativ 2 secunde. Primești 4 lemne și rămâne o buturugă. O etichetă sub cruciuliță îți spune ce poți face.'],
    ['🍎 Fructe','Unii pomi au bile colorate în coroană (mere, pere, prune, cireșe). Țintește coroana și ține apăsat: culegi 5 fructe. Fructele cresc la loc după aproximativ 2,5 minute. O săgeată galbenă ▼ îți arată cel mai apropiat pom cu fructe.'],
    ['🏪 Piața','Butonul 🏪 sau tasta P. În Cămară faci compot sau dulceață din fructe, zahăr și borcan. La Vinde primești lei. La Cumpără iei zahăr, borcane și materiale. La Donează dai lei bisericii.'],
    ['💬 Chat','Butonul 💬 sau tasta T (sau Enter), doar în lumile online și în camerele cu alți jucători. Mesajul apare pe ecran și într-un baloan deasupra capului tău.'],
    ['⚒ Atelier și inventar','Atelierul (tasta C) transformă materialele în scânduri, cărămizi, cruci și clopotnițe. Inventarul se deschide cu 🎒 sau tasta E.']
  ];
  SECT.forEach(q=>{const s=document.createElement('section'),h=document.createElement('h4'),t=document.createElement('div');h.textContent=q[0];t.textContent=q[1];s.appendChild(h);s.appendChild(t);body.appendChild(s)});
  const s2=document.createElement('section'),b2=document.createElement('button');b2.type='button';b2.textContent='➜ Arată săgețile de ajutor';
  b2.addEventListener('click',()=>{infoClose();setTimeout(tourShow,300)});s2.appendChild(b2);body.appendChild(s2);
  btn.addEventListener('click',e=>{e.preventDefault();infoOpened?infoClose():infoOpen()});
  btn.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  pan.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
  pan.querySelector('#info-x').addEventListener('click',infoClose);
  document.addEventListener('keydown',e=>{if(e.code==='KeyH'&&gameRunning&&!gamePaused&&!chatOpen){e.preventDefault();infoOpen()}});
  const tip=document.createElement('div');tip.id='aim-tip';document.body.appendChild(tip);
  setInterval(()=>{
    btn.style.display=(gameRunning&&!infoOpened&&!mkOpened)?'flex':'none';
    // etichetă la țintire
    let txt='';
    if(gameRunning&&!gamePaused&&!chatOpen&&!mkOpened&&!infoOpened&&treeCol.size){
      try{
        const th=treeFirst();
        if(th){const md=chopMode(th);txt=md==='pick'?'🍎 Ține apăsat: culegi fructe':'🪓 Ține apăsat: tai copacul'}
      }catch(e){}
    }
    if(txt){tip.textContent=txt;tip.style.display='block'}else tip.style.display='none';
  },140);
  // prima dată când intri în joc, arată săgețile de ajutor
  setInterval(()=>{
    if(!gameRunning||gamePaused||tutorialUp())return;
    try{if(localStorage.getItem('lumea-tour-247'))return;localStorage.setItem('lumea-tour-247','1')}catch(e){return}
    setTimeout(tourShow,2500);
  },2000);
})();
function infoOpen(){
  if(!gameRunning||gamePaused||infoOpened)return;
  setPause(true);document.getElementById('screen-pause').style.display='none';
  infoOpened=true;document.getElementById('info-panel').style.display='flex';
}
function infoClose(){
  if(!infoOpened)return;
  infoOpened=false;document.getElementById('info-panel').style.display='none';setPause(false);
}
function tutorialUp(){const t=document.getElementById('tutorial-overlay');return !!t&&getComputedStyle(t).display!=='none'}
function tourShow(){
  if(!gameRunning||gamePaused||tutorialUp())return;
  const old=document.getElementById('tour');if(old)old.remove();
  const ov=document.createElement('div');ov.id='tour';
  [['info-btn','Informații ➜'],['mk-btn','Piața ➜'],['chat-btn','Chat ➜']].forEach(([id,txt])=>{
    const el=document.getElementById(id);if(!el||el.style.display==='none')return;
    const r=el.getBoundingClientRect();if(!r.width)return;
    const d=document.createElement('div');d.textContent=txt;
    d.style.right=Math.round(window.innerWidth-r.left+8)+'px';d.style.top=Math.round(r.top+r.height/2-14)+'px';
    ov.appendChild(d);
  });
  if(!ov.children.length)return;
  document.body.appendChild(ov);
  setTimeout(()=>{if(ov.parentNode)ov.remove()},9000);
}
/* săgeată galbenă deasupra celui mai apropiat pom cu fructe */
(function(){
  let arrow=null,tgt=null,nextPick=0;
  function mk(){
    const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
    x.fillStyle='#ffc83d';x.strokeStyle='#3a2a00';x.lineWidth=5;x.lineJoin='round';
    x.beginPath();x.moveTo(8,10);x.lineTo(56,10);x.lineTo(32,56);x.closePath();x.fill();x.stroke();
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
    sp.scale.set(.8,.8,1);sp.renderOrder=40;sp.visible=false;scene.add(sp);return sp;
  }
  function loop(t){
    requestAnimationFrame(loop);
    try{
      if(!gameRunning||gamePaused||!fruitTrees.size){if(arrow)arrow.visible=false;return}
      if(!arrow)arrow=mk();
      if(t>=nextPick){
        nextPick=t+400;tgt=null;let best=18*18;
        const cx=camera.position.x,cz=camera.position.z;
        fruitTrees.forEach((ft,key)=>{
          if(ft.hidden)return;const parts=treeCol.get(key);if(!parts)return;
          const dx=ft.x+.5-cx,dz=ft.z+.5-cz,d=dx*dx+dz*dz;
          if(d<best&&d>2.5*2.5){best=d;let top=parts[0].y;parts.forEach(q=>{top=Math.max(top,q.k===1?q.y+q.r:q.y+q.h)});tgt={x:ft.x+.5,y:top+.9,z:ft.z+.5}}
        });
      }
      if(!tgt){arrow.visible=false;return}
      arrow.visible=true;arrow.position.set(tgt.x,tgt.y+Math.sin(t*.004)*.18,tgt.z);
    }catch(e){}
  }
  requestAnimationFrame(loop);
})();

/* ── ATTACK / PLACE BUTOANE MOBILE ── */
function showGameButtons(){
  [].forEach(id=>{
    const el=document.getElementById(id);
    if(el)el.style.display=id.includes('label')?'block':'flex';
  });
}

// Attack = distruge bloc (simular click stânga)
document.getElementById('attack-btn').addEventListener('touchstart',e=>{
  e.preventDefault();
  if(!gameRunning||gamePaused)return;
  touchAim=null;breakHeldMobile=true;
  const hit=aimHit;
  if(hit){
    const hx=Math.floor(hit.object.position.x);
    const hy=Math.floor(hit.object.position.y);
    const hz=Math.floor(hit.object.position.z);
    startBreak(hx,hy,hz);
  }
},{passive:false});
document.getElementById('attack-btn').addEventListener('touchend',e=>{
  e.preventDefault();
  breakHeldMobile=false;
  stopBreak();
},{passive:false});
document.getElementById('attack-btn').addEventListener('touchcancel',e=>{
  breakHeldMobile=false;stopBreak();
},{passive:false});

// Place = plasează blocul în locul ales (fantoma); dacă n-ai ales nimic, unde țintește cruciulița
document.getElementById('place-btn').addEventListener('touchstart',e=>{
  e.preventDefault();
  if(!gameRunning||gamePaused)return;
  const c=placeTarget||(aimHit?cellFromHit(aimHit):null);
  if(!c){showHint('Țintește un bloc cu cruciulița sau atinge locul dorit');return;}
  if(placeAtCell(c))placeTarget=null;
},{passive:false});
// Anulează ultimul bloc plasat
document.getElementById('undo-btn').addEventListener('touchstart',e=>{e.preventDefault();undoPlace()},{passive:false});

})();