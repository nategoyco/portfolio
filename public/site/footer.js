// The crew in the footer: N, Pulse, Flash and Play. Flat drawings from Figma (Studio Crew) given a little depth, worked out here and drawn with WebGL.
// They only load near the end of the page. Shapes live in crew.json
{const foot=document.getElementById('footer'),keep=foot&&foot.querySelector('[data-keep]');if(keep)keep.onclick=()=>document.getElementById('keep').click();
if(foot){const io=new IntersectionObserver(l=>{if(l.some(e=>e.isIntersecting)){io.disconnect();fetch('/site/crew.json').then(r=>r.json()).then(start).catch(()=>{})}},{rootMargin:'120% 0px'});io.observe(foot)}}
function start(D){
const foot=document.getElementById('footer'),cv=document.getElementById('crew'),gl=cv.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:true}),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!gl)return;const root=document.documentElement,$=s=>foot.querySelector(s);
const {sin,cos,abs,min,max,PI,hypot,sign,exp,random}=Math,clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+random()*(b-a);
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
// ---- drawing: every point is worked out here, then sent over in one go
const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o},pg=gl.createProgram();
gl.attachShader(pg,sh(gl.VERTEX_SHADER,'attribute vec3 p;attribute vec3 c;uniform vec2 s;varying vec3 v;void main(){v=c;gl_Position=vec4(p.x/s.x*2.-1.,1.-p.y/s.y*2.,-p.z/2000.,1.);}'));
gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}'));
gl.linkProgram(pg);gl.useProgram(pg);const vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
for(const[n,o]of[['p',0],['c',12]]){const l=gl.getAttribLocation(pg,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,24,o)}
gl.enable(gl.DEPTH_TEST);const uS=gl.getUniformLocation(pg,'s');
const VB=new Float32Array(6*50000),IB=new Uint16Array(180000);let nv=0,ni=0;
const vert=(x,y,z,c)=>{const o=nv*6;VB[o]=x;VB[o+1]=y;VB[o+2]=z;VB[o+3]=c[0];VB[o+4]=c[1];VB[o+5]=c[2];return nv++};
const RN=14,RC=[...Array(RN)].map((_,i)=>[cos(i/RN*2*PI),sin(i/RN*2*PI)]);
// a round ended stroke. m: how the nib is turned, for lines that lie on a turned face
function stroke(P,r,c,m){let q=null;for(let k=0;k<P.length;k++){const[x,y,z]=P[k],R=Array.isArray(r)?r[k]:r,o=vert(x,y,z,c);for(const[a,b]of RC)vert(x+(m?a*m[0]+b*m[1]:a)*R,y+(m?a*m[2]+b*m[3]:b)*R,z,c);
  for(let i=0;i<RN;i++){IB[ni++]=o;IB[ni++]=o+1+i;IB[ni++]=o+1+(i+1)%RN}
  if(q!==null){// join: widest pair across the line
   const dx=x-q.x,dy=y-q.y;let hi=0,lo=0,H=-1e9,L=1e9;for(let i=0;i<RN;i++){const u=(VB[(o+1+i)*6]-x)*-dy+(VB[(o+1+i)*6+1]-y)*dx;if(u>H){H=u;hi=i}if(u<L){L=u;lo=i}}
   IB.set([q.o+1+hi,q.o+1+lo,o+1+hi,q.o+1+lo,o+1+lo,o+1+hi],ni);ni+=6}q={x,y,o}}}
// ---- the crew
const b64=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
const WHO={n:{look:1,k:70,every:[4,8]},pulse:{look:.45,k:16,every:[7,12]},flash:{look:.8,k:55,every:[5,9]},play:{look:1,k:90,every:[3.5,7]}};
let S=.6,W=1,HH=1,ink=[1,1,1],T=0,plats=[],floor=0;const black=rgb('#0c0c0b');
const crew=D.map((d,i)=>{const a=b64(d.v,Int16Array),P=new Float32Array(d.n*5);for(let k=0;k<d.n;k++){P[k*5]=a[k*5]/200;P[k*5+1]=a[k*5+1]/200;P[k*5+2]=a[k*5+2]/200;P[k*5+3]=a[k*5+3]/30000;P[k*5+4]=a[k*5+4]/30000}
 const c=rgb(d.col);return{...d,i,P,I:b64(d.i,Uint16Array),c,w:WHO[d.name],x:0,y:0,vx:0,vy:0,a:0,va:0,yaw:0,vyaw:0,pit:0,vpit:0,sq:1,vsq:0,bend:0,vb:0,by:0,vby:0,
  pk:{x:0,y:0,d:0,v:0,t:0},air:true,on:null,ph:0,blink:rnd(1,3),shut:0,joy:0,wow:0,wave:0,open:0,mo:0,next:rnd(2,5),away:0,plan:null,spin:0,seen:0,
  arms:d.arms.map((p,s)=>({p,s:s?1:-1,t1:0,v1:0,t2:0,v2:0})),legs:d.legs.map((p,s)=>({p,s:s?1:-1,B:[0,0,0,0],C:[0,0,0,0]})),
  bot:max(...d.hull.map(h=>h[1])),ex:d.eyes.map(()=>null)}});
const H=74;// how high the middle stands above the ground, in drawing units
const by=Object.fromEntries(crew.map(c=>[c.name,c]));
const skin=(d,x,y)=>{const g=35,u=clamp((x+68)/4,0,33.99),v=clamp((y+68)/4,0,33.99),i=u|0,j=v|0,f=u-i,k=v-j,h=d.h;return(mix(mix(h[j*g+i],h[j*g+i+1],f),mix(h[(j+1)*g+i],h[(j+1)*g+i+1],f),k))/8};
function frameOf(c){const cy=cos(c.yaw+c.spin),sy=sin(c.yaw+c.spin),cp=cos(c.pit),sp=sin(c.pit),ca=cos(c.a),sa=sin(c.a),q=c.sq,qx=1/Math.sqrt(q);
 const lift=c.air?0:(1-q)*(H-10)*S,k=c.pk,Z=c.i*220-330;
 return(x,y,z)=>{const e=(c.on&&!c.air?30:0)-y;const e2=e*abs(e)*.00016;x+=c.bend*e2*60;y+=c.by*abs(e2)*20;
  const dx=x-k.x,dy=y-k.y,g=exp(-(dx*dx+dy*dy)/420)*k.d;if(z>0)z-=g*13;x+=dx*g*.16;y+=dy*g*.16;
  const X=x*cy+z*sy,z1=-x*sy+z*cy,Y=y*cp+z1*sp,z2=-y*sp+z1*cp;
  return[c.x+(X*ca-Y*sa)*S*qx,c.y+lift+(X*sa+Y*ca)*S*q,Z+z2*S]}}
const EYE={dot:[[0,-.5],[0,-.33],[0,-.16],[0,0],[0,.16],[0,.33],[0,.5]],happy:[[-4.2,1.6],[-3,-.4],[-1.6,-1.6],[0,-2],[1.6,-1.6],[3,-.4],[4.2,1.6]],sleep:[[-4,-1.2],[-2.8,.2],[-1.4,1],[0,1.3],[1.4,1],[2.8,.2],[4,-1.2]],line:[[-3.4,0],[-2.2,0],[-1.1,0],[0,0],[1.1,0],[2.2,0],[3.4,0]],wink:[[2.6,-3.6],[.9,-2.3],[-.8,-.9],[-2.6,.5],[-.6,1.5],[1.4,2.5],[3.4,3.5]],wide:[[0,-1.6],[0,-1.1],[0,-.5],[0,0],[0,.5],[0,1.1],[0,1.6]]};
const ER={dot:3.2,happy:1.55,sleep:1.5,line:1.5,wink:1.5,wide:3.7};
function draw(c,dt){const F=frameOf(c),Q=c.P,o=nv,ty=min(1,abs(sin(c.yaw+c.spin))*1.5+abs(sin(c.pit))*1.1+(cos(c.yaw+c.spin)<0?1:0)),col=c.c,cc=[0,0,0];
 for(let k=0;k<c.n;k++){const p=F(Q[k*5],Q[k*5+1],Q[k*5+2]),sd=clamp((1-Q[k*5+3]-.42)/.58,0,1),side=sd*sd*(3-2*sd),dk=1-side*(.03+.19*ty)-max(0,Q[k*5+4])*side*.07*ty;cc[0]=col[0]*dk;cc[1]=col[1]*dk*(1-side*ty*.05);cc[2]=col[2]*dk;vert(p[0],p[1],p[2],cc)}
 for(let k=0;k<c.I.length;k++)IB[ni++]=c.I[k]+o;
 // face
 const cw=cos(c.yaw+c.spin),fx=c.fx,fy=c.fy,ca=cos(c.a),sa=sin(c.a),kx=max(.25,abs(cw)),ky=max(.4,abs(cos(c.pit))),m=[ca*kx*S,-sa*ky*S,sa*kx*S,ca*ky*S];
 if(cw>-.2){const at=(x,y)=>F(x,y,skin(c,x,y)+1.6);
  c.eyes.forEach((e,j)=>{const s=c.ex[j];stroke(s.map(p=>at(e[0]+fx+p[0],e[1]+fy+p[1])),s.r,black,m)});
  const mo=c.mo,M=[];for(let i=0;i<9;i++){const u=i/4-1;M.push(at(c.mouth[0]+fx+u*mix(6.4+c.joyS*1.6,2.1,mo),c.mouth[1]+fy+mix((1-u*u)*(3.6+c.joyS*1.6)-1.4+u*c.skew,u*u*-.6+1.5,mo)))}
  stroke(M,mix(1.4,4.4,mo),black,m);
  if(c.joyS>.3||mo>.5){}}
 // arms
 for(const A of c.arms){const s0=A.p[0],P=A.p.map((p,i)=>{const t=i/(A.p.length-1),th=(A.t1+A.t2*t)*A.s,x=p[0]-s0[0],y=p[1]-s0[1];return F(s0[0]+x*cos(th)-y*sin(th),s0[1]+x*sin(th)+y*cos(th),0)});stroke(P,3*S,ink)}
 for(const L of c.legs){const a=F(L.p[0][0],L.p[0][1]-6,0),b=[L.B[0],L.B[1],a[2]],d=[L.C[0],L.C[1],a[2]];stroke([a,b,d],3*S,ink)}}
// ---- the page as a place to stand
const LT=[[0,43.6,0],[44,148,172.2],[176,262,56],[292,309,57.7],[309,351,14],[351,378,57.7],[388.5,430,0],[452,548,56],[620,638,57.7],[638,680,14],[680,707,57.7],[738,832,56],[869,911,0],[931.6,973,0],[1023,1075,57.7],[1164,1320,-6]];
let box={left:0,top:0};
function measure(first){const d=min(devicePixelRatio||1,2),f=foot.getBoundingClientRect();W=foot.clientWidth;HH=Math.round(max(f.height+260,innerHeight));cv.style.height=HH+'px';if(cv.width!==(W*d|0)||cv.height!==(HH*d|0)){cv.width=W*d;cv.height=HH*d;gl.viewport(0,0,cv.width,cv.height)}
 box=cv.getBoundingClientRect();const at=e=>{const r=e.getBoundingClientRect();return{left:r.left-box.left,right:r.right-box.left,top:r.top-box.top,width:r.width}};
 const h=at($('h2 svg')),k=h.width/1320,s0=S;S=max(.4,.86*k);floor=at($('#ground')).top;
 plats=LT.map((p,i)=>({x0:h.left+p[0]*k,x1:h.left+p[1]*k,y:h.top+(p[2]+6)*k,i}));plats.push({x0:-1e4,x1:1e4,y:floor,i:99});
 const hy=plats[0].y;by.n.home={p:0,x:min(plats[0].x1,max((plats[0].x0+plats[0].x1)/2,66*S))};by.flash.home={p:12,x:(plats[12].x0+plats[12].x1)/2};
 const r=h.right,g=max(74,150*S);by.play.home={p:16,x:r-g*.45};by.pulse.home={p:16,x:r-g*1.5};
 if(first||s0!==S)for(const c of crew){c.x=c.home.x;const y=plats[c.home.p].y-H*S;c.y=first&&!calm?-90-c.i*170:y;c.vx=c.vy=c.a=c.va=0;c.air=true;c.on=null;c.plan=c.crouch=null;c.aim=plats[c.home.p];c.aimx=c.home.x;c.legs.forEach(l=>{l.B=[c.x,c.y+60*S,0,0];l.C=[c.x,c.y+66*S,0,0]})}
 ink=getComputedStyle(root).getPropertyValue('--ink').trim();ink=rgb(ink)}
// ---- hands on
const coarse=matchMedia('(pointer:coarse)').matches,pt={x:0,y:0,t:-9,sp:0};let held=null,down=null,ate=false;
const near=(x,y)=>{let b=null,bd=1e9;for(const c of crew){const d=hypot(x-c.x,(y-c.y)*.92);if(d<64*S+(coarse?12:0)&&d<bd){b=c;bd=d}}return b};
const pat=(c,x,y)=>{const dx=(x-c.x)/S,dy=(y-c.y)/S,A=-c.a;c.pk.x=dx*cos(A)-dy*sin(A);c.pk.y=dx*sin(A)+dy*cos(A);c.pk.t=1};
const here=e=>[e.clientX-box.left,e.clientY-box.top];
const down0=e=>{if(e.button||!live)return;box=cv.getBoundingClientRect();const[x,y]=here(e);pt.x=x;pt.y=y;pt.t=T;const c=near(x,y);ate=!!c;if(!c)return;e.preventDefault();e.stopPropagation();down={c,x,y};pat(c,x,y);foot.classList.add('held')};
addEventListener('pointerdown',down0,{capture:true});
addEventListener('pointermove',e=>{if(!live)return;const[x,y]=here(e);pt.x=x;pt.y=y;pt.t=T;
 if(down&&!held&&hypot(x-down.x,y-down.y)>6){const c=held=down.c,A=-c.a,dx=(down.x-c.x)/S,dy=(down.y-c.y)/S;c.g=[dx*cos(A)-dy*sin(A),dx*sin(A)+dy*cos(A)];c.pk.t=.25;c.plan=null;c.on=null;c.air=true}
 if(!down)foot.classList.toggle('grab',!!near(x,y))},{passive:true});
const letgo=()=>{if(down){const c=down.c;c.pk.t=0;if(held){c.vx=clamp(c.vx,-1500,1500);c.vy=clamp(c.vy,-1500,1300);c.away=0}else tap(c)}held=down=null;foot.classList.remove('held')};
addEventListener('pointerup',letgo);addEventListener('pointercancel',letgo);
addEventListener('click',e=>{if(ate&&e.detail){ate=false;e.preventDefault();e.stopPropagation()}},{capture:true});
foot.addEventListener('touchstart',e=>{box=cv.getBoundingClientRect();if(e.touches.length==1&&live&&near(...here(e.touches[0])))e.preventDefault()},{passive:false});
foot.addEventListener('dragstart',e=>e.preventDefault());
const hop=(c,v=420)=>{if(!c.air){c.vsq-=5;c.crouch={t:.12,v}}};
function tap(c){c.joy=1;c.vsq-=4;c.next=max(c.next,3);if(c.name==='n'){c.wave=1.6;hop(c,360)}else if(c.name==='flash'){hop(c,440);c.twirl=1}else if(c.name==='pulse'){c.awake=3;c.wow=.7;hop(c,240)}else{c.dash=1;hop(c,300)}}
// ---- being alive
function mind(c,dt){c.next-=dt;c.wave=max(0,c.wave-dt);c.awake=max(0,(c.awake||0)-dt);
 const d=T-pt.t<3?hypot(pt.x-c.x,pt.y-c.y):1e9;if(d<150*S+60&&!c.seen&&c!==held){c.seen=1;if(c.name==='n'&&!down)c.wave=1.5;if(c.name==='pulse')c.awake=2.2;if(c.name==='play'&&!c.air)hop(c,260)}if(d>330*S+90)c.seen=0;
 if(c===held||c.air||c.crouch)return;const hp=plats[c.home.p];
 if(c.plan){const p=c.plan;if(p.k==='run'){const dx=p.x-c.x;if(abs(dx)<5){c.plan=p.then||null;if(!c.plan){c.next=rnd(...c.w.every)}}else{const v=p.v*sign(dx);c.vx+=(v-c.vx)*min(1,dt*9);c.stepping=1;const o=c.name!=='pulse'&&crew.find(o=>o!==c&&!o.air&&o.on===c.on&&(o.x-c.x)*sign(dx)>30*S&&(o.x-c.x)*sign(dx)<112*S&&abs(dx)>90*S);if(o){const G=2300*max(.7,S);c.air=true;c.on=null;c.vy=-Math.sqrt(2*G*128*S);c.vx=sign(dx)*max(330*S+60,abs(c.vx));if(random()<.6)c.twirl=1;c.leap=1;o.awake=1.2}}}return}
 if(abs(c.a)>.1)return;
 const far=abs(c.x-c.home.x);if(c.on!==hp||far>8){c.away+=dt;if(c.away>1.1){c.away=0;
   if(c.on===hp)c.plan={k:'run',x:c.home.x,v:c.name==='pulse'?90*S+20:210*S+30};
   else{const lim=max(170,W*.24),dx=clamp(c.home.x-c.x,-lim,lim),last=far<=lim;if(!last&&c.on.i===99)c.plan={k:'run',x:c.x+dx,v:260*S+60};else c.crouch={t:.2,to:last?hp:plats[16],x:last?c.home.x:c.x+dx}}}return}c.away=0;
 if(c.next<0&&!calm&&!down){c.next=rnd(...c.w.every);const r=random();
  if(c.name==='n'){if(r<.5){hop(c,300);c.again=1}else c.wave=1.5}
  else if(c.name==='flash'){if(r<.6){hop(c,440);c.twirl=1;c.joy=.6}else c.wave=1.2}
  else if(c.name==='pulse'){if(r<.5){c.yawn=1.6}else c.vb+=9}
  else{const L=c.home.x-min(W*.28,330*S+60);c.plan={k:'run',x:L,v:330*S+60,then:{k:'run',x:c.home.x,v:330*S+60}}}}}
const sup=c=>{const s=sin(c.a),q=cos(c.a);let m=0;for(const h of c.hull)m=max(m,h[0]*s+h[1]*q);return mix(max(m,H*max(0,q)),H,abs(c.a)<.5?1:0)*S};
function step(c,dt){const G=2300*max(.7,S),ovx=c.vx,ovy=c.vy;
 if(c.crouch){c.crouch.t-=dt;c.vsq-=26*dt;c.vx*=exp(-12*dt);if(c.crouch.t<=0){const k=c.crouch;c.crouch=null;c.air=true;c.vsq+=5;
   if(k.to){const y1=k.to.y-H*S,top=min(c.y,y1)-70*S-20,v=Math.sqrt(2*G*(c.y-top)),t=v/G+Math.sqrt(2*max(0,y1-top)/G);c.vy=-v;c.vx=(k.x-c.x)/t;c.aim=k.to;c.aimx=k.x;if(c.name==='flash'||c.name==='n')c.twirl=1}else c.vy=-k.v*Math.sqrt(S/.6);c.on=null}}
 if(c===held){const ca=cos(c.a),sa=sin(c.a),gx=(c.g[0]*ca-c.g[1]*sa)*S,gy=(c.g[0]*sa+c.g[1]*ca)*S,ax=(pt.x-gx-c.x)*420-c.vx*30,ay=(pt.y-gy-c.y)*420-c.vy*30;c.vx+=ax*dt;c.vy+=ay*dt;
  const ex=-clamp(ax,-9000,9000)*.5,ey=G-clamp(ay,-3000,3000)*.2;c.va+=((-gx)*ey-(-gy)*ex)/(gx*gx+gy*gy+900*S*S)*dt*.8;c.va*=exp(-3.2*dt);c.air=true;c.on=null}
 else if(c.air)c.vy+=G*dt;
 const y0=c.y+sup(c);c.x+=c.vx*dt;c.y+=c.vy*dt;c.a+=c.va*dt;if(c!==held){if(c.a>PI)c.a-=2*PI;if(c.a<-PI)c.a+=2*PI}
 const h=sup(c);
 if(c.air&&c!==held&&c.vy>=0){for(const p of plats){if(c.aim&&(c.aim.i!==p.i))continue;if(!c.aim&&(c.x<p.x0-5*S||c.x>p.x1+5*S))continue;if(y0<=p.y+3&&c.y+h>=p.y||p.i===99&&c.y+h>=p.y){c.y=p.y-h;const v=c.vy;c.vsq-=min(13,v/95);c.vb+=c.vx*.012;if(v>900)c.wow=.8;
     if(c.aim)c.x=clamp(c.aimx,p.x0,p.x1);c.aim=null;
     if(v>520&&abs(c.a)<.6&&!c.again&&!c.leap||abs(c.a)>=.6){c.vy=-max(abs(c.a)>=.6?380:0,v*.34);c.va=abs(c.a)>=.6?-c.a*3.6:c.va*.4;c.vx*=.6}
     else{c.air=false;c.on=p;c.vy=0;c.vx*=c.leap?1:.35;c.leap=0;if(c.again){c.again=0;hop(c,250)}}break}}}
 if(!c.air){c.vx*=exp(-(c.plan?1:9)*dt);if(c.on.i!==99&&(c.x<c.on.x0-max(5,7*S)||c.x>c.on.x1+max(5,7*S))){c.air=true;c.on=null;c.plan=null}else c.y=c.on.y-h}
 if(c.air&&c!==held){c.va+=-c.a*14*dt;c.va*=exp(-.9*dt)}else if(!c.air){c.va+=(-c.a*170+(c.plan?c.vx*.035:0)-c.va*17)*dt}
 const e=34*S;if(c!==held){if(c.x<e){c.x=e;if(c.vx<0){c.vb+=c.vx*.02;c.va+=3;c.vx*=-.55}}if(c.x>W-e){c.x=W-e;if(c.vx>0){c.vb+=c.vx*.02;c.va-=3;c.vx*=-.55}}if(c.y<-900)c.y=-900;if(c.y>floor+300)c.y=0}
 if(c.twirl){c.twirl=0;c.spinT=2*PI*(c.vx<-20?-1:1);c.spin=0}
 if(c.spinT){c.spin+=(sign(c.spinT)*11)*dt;if(abs(c.spin)>=abs(c.spinT)){c.spin=0;c.spinT=0}}
 c.vsq+=((1-c.sq)*260-c.vsq*13)*dt;c.sq=clamp(c.sq+c.vsq*dt,.6,1.35);
 const ax=clamp((c.vx-ovx)/dt,-9000,9000),ay=clamp((c.vy-ovy)/dt,-9000,9000);
 c.vb+=(-ax*.008-c.bend*190-c.vb*9)*dt;c.bend=clamp(c.bend+c.vb*dt,-1.1,1.1);
 for(const A of c.arms){const up=c===held||c.air&&abs(c.vy)>200?-(c.vy>0||c===held?.55:-.25):0,wv=c.wave>0&&(A.s>0)?1:0;
  let t=up+(wv?-.35+sin(T*13)*.18:0)+(calm||c.air?0:sin(T*1.7+A.s+c.i)*.035)+(c.plan?sin(c.ph+(A.s>0?PI:0))*.5:0)+(c.yawn>0?-.5:0)+c.joyS*-.18,u=wv?sin(T*13-.9)*.5:0;
  if(c===held)t+=sin(T*17+A.s)*.12;
  A.v1+=((t-A.t1)*210-A.v1*13+ax*A.s*-.006+ay*.004)*dt;A.t1=clamp(A.t1+A.v1*dt,-1.5,1.3);A.v2+=((u-A.t2)*130-A.v2*8+ax*A.s*-.007+ay*.006)*dt;A.t2=clamp(A.t2+A.v2*dt,-1.4,1.4)}
 c.pk.v+=((c.pk.t-c.pk.d)*420-c.pk.v*(c.pk.t?24:11))*dt;c.pk.d+=c.pk.v*dt;
}
function pose(c,dt){const ease=k=>1-exp(-k*dt);
 if(c.stepping&&!c.air)c.ph+=abs(c.vx)*dt/(15*S);const walking=c.stepping&&!c.air;c.stepping=0;
 c.yawn=max(0,(c.yawn||0)-dt);c.joy=max(0,c.joy-dt*.8);c.wow=max(0,c.wow-dt);c.joyS=mix(c.joyS||0,min(1,c.joy*2),ease(16));
 // where it looks
 let lx=sin(T*.5+c.i*2)*.35,ly=sin(T*.37+c.i)*.15;if(T-pt.t<4){lx=clamp((pt.x-c.x)/(260*S+60),-1,1);ly=clamp((pt.y-c.y)/(260*S+60),-1,1)}else{const o=crew[(c.i+1+(T/5|0))%4];if(o.air||o===held)lx=clamp((o.x-c.x)/200,-1,1),ly=clamp((o.y-c.y)/200,-1,1)}
 if(c.plan&&walking){lx=sign(c.vx);ly=0}if(calm&&T-pt.t>4)lx=ly=0;const w=c.name==='pulse'&&!c.awake?.35:1;
 c.vyaw+=((lx*.62*w-c.yaw)*c.w.k-c.vyaw*(1.5*Math.sqrt(c.w.k)))*dt;c.yaw+=c.vyaw*dt;c.vpit+=((ly*.34*w-c.pit)*c.w.k-c.vpit*(1.5*Math.sqrt(c.w.k)))*dt;c.pit+=c.vpit*dt;
 c.fx=mix(c.fx||0,lx*(c.name==='n'?1.2:3)*w,ease(9));c.fy=mix(c.fy||0,ly*(c.name==='n'?1:2.4)*w,ease(9));
 c.blink-=dt;if(c.blink<0){c.blink=rnd(1.8,5);c.shut=.13}c.shut=max(0,c.shut-dt);
 const fast=c===held||c.air&&hypot(c.vx,c.vy)>650||c.wow>0;c.skew=0;
 c.eyes.forEach((e,j)=>{let s=c.name==='pulse'?(c.awake>0?'dot':'sleep'):c.name==='flash'&&j?(T%9>7?'dot':'wink'):'dot';if(c.shut>0&&s==='dot')s='line';if(c.pk.t>=1)s='wink';if(c.joy>.35)s='happy';if(c.yawn>.3)s='line';if(fast&&c.pk.t<1&&c.joy<.35)s='wide';
  const E=EYE[s],o=c.ex[j]||(c.ex[j]=Object.assign(E.map(p=>[...p]),{r:ER[s]})),k=ease(s==='line'?60:26),f=s==='wink'&&!j&&c.pk.t>=1?-1:1;E.forEach((p,i)=>{o[i][0]=mix(o[i][0],p[0]*f,k);o[i][1]=mix(o[i][1],p[1],k)});o.r=mix(o.r,ER[s],k)});
 c.mo=mix(c.mo,fast&&c.joy<.35?.8:c.yawn>.3?1:0,ease(16));
 // feet: planted on the ground, loose in the air
 const F=frameOf(c),n=3,h=dt/n;for(const L of c.legs){const a=F(L.p[0][0],L.p[0][1],0);let b,d,k,z;const gy=c.on?c.on.y-3*S:0;
  if(!c.air){const t=c.ph+(L.s>0?PI:0),st=walking?sin(t)*13*S:0,li=walking?max(0,cos(t))*11*S:0,dir=walking?sign(c.vx):L.s;let bx=c.x+(L.s*mix(abs(L.p[0][0])*.5+9,8,walking?1:0)+(L.p[0][0]*.35))*S*(walking?.5:1)+st;
   if(c.on.i!==99)bx=clamp(bx,c.on.x0+2*S,max(c.on.x0+2*S,c.on.x1-2*S));b=[bx,gy-li];d=[bx+dir*15*S,gy-li-(walking?li*.3:0)];k=walking?1500:900;z=walking?60:48}
  else{const q=F(...L.p[1],0),r=F(...L.p[2],0),run=c===held?sin(T*15+L.s*1.6)*6*S:0;b=[q[0]+run,q[1]];d=[r[0]+run*1.6,r[1]];k=360;z=17}
  for(let i=0;i<n;i++)for(const[P,t]of[[L.B,b],[L.C,d]]){P[2]+=((t[0]-P[0])*k-P[2]*z)*h;P[3]+=((t[1]-P[1])*k-P[3]*z)*h;P[0]+=P[2]*h;P[1]+=P[3]*h}
  if(!c.air){L.B[1]=min(L.B[1],gy);L.C[1]=min(L.C[1],gy)}
  const mx=62*S,fix=(P,o,m)=>{const x=P[0]-o[0],y=P[1]-o[1],l=hypot(x,y);if(l>m){P[0]=o[0]+x/l*m;P[1]=o[1]+y/l*m}};fix(L.B,a,mx);fix(L.C,L.B,24*S)}
}
function bump(dt){for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=crew[i],b=crew[j],dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)||1,o=82*S-d;if(o>0&&!a.leap&&!b.leap&&!a.aim&&!b.aim&&!(a.plan||b.plan)){const f=o*(a===held||b===held?90:46)*dt*S*4,ux=dx/d,uy=dy/d;for(const[c,s]of[[a,-1],[b,1]]){if(c===held)continue;if(c.air){c.vy+=uy*f*s*.7;c.vx+=ux*f*s}else{c.vx+=ux*f*s*1.4;c.vb+=ux*s*f*.02}}
  const v=hypot(a.vx-b.vx,a.vy-b.vy);if(v>420)for(const c of[a,b])if(c!==held&&!c.air){c.wow=.7;hop(c,220)}}}}
function adv(dt){const n=max(1,Math.ceil(dt/.006)),h=dt/n;for(const c of crew)mind(c,dt);for(let i=0;i<n;i++){T+=h;for(const c of crew){c.joyS=c.joyS||0;step(c,h)}bump(h)}for(const c of crew)pose(c,dt)}
function paint(dt){nv=ni=0;for(const c of crew)draw(c,dt);gl.uniform2f(uS,W,HH);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.bufferData(gl.ARRAY_BUFFER,VB.subarray(0,nv*6),gl.DYNAMIC_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,IB.subarray(0,ni),gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,ni,gl.UNSIGNED_SHORT,0)}
// they sleep until the footer has come up, then drop in. Once it is out of sight they stop, and arrive again next time
let live=false,last=0,id=0;
function frame(t){if(!live)return;id=requestAnimationFrame(frame);if(document.hidden||document.querySelector('dialog[open]')){last=t;return}const dt=min(.05,(t-last)/1000||.016);last=t;box=cv.getBoundingClientRect();adv(dt);paint()}
function look(){const f=foot.getBoundingClientRect(),up=innerHeight-f.top;if(!live&&up>f.height*.72){live=true;measure(true);last=performance.now();id=requestAnimationFrame(frame)}else if(live&&up<=0){live=false;cancelAnimationFrame(id);letgo();gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}}
let was='';const fit=()=>{const k=foot.clientWidth+'x'+foot.offsetHeight+'x'+innerHeight;if(live&&k!==was)measure();was=k};
new ResizeObserver(fit).observe(foot);addEventListener('resize',fit);addEventListener('scroll',look,{passive:true});new MutationObserver(()=>live&&measure()).observe(root,{attributes:true,attributeFilter:['class']});look();
window.__crew={crew,by,adv,paint}}
