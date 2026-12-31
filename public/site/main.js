// load listeners also fire if the page had already loaded before this script ran
const __ready=f=>document.readyState=='complete'?f():addEventListener('load',f);

{
const MOTION={tilt:5,perspective:512,blur:36,settle:[170,27],glide:6,calm:750}; // everything follows the scroll position. settle is a spring with no bounce, for the ruler. glide is the pace between sections (lower is slower), calm is the shortest time between two moves in ms
const CDN='https://images.squarespace-cdn.com/content/v1/696816039acee237ff084624/';
const SQ=1,W=16/9,P=800/533;
// the work lives in work.js, which the admin page at /admin edits. Each piece: [file, title, line under it, shape, full size path on the CDN or 'here', large width]
const WORK=window.WORK||{groups:[],fan:[],featured:[]};
const GROUPS=WORK.groups.map(g=>[g.name,g.color,g.items.map(q=>[q.key,q.title,q.caption,q.ratio,q.src,q.lw]),g.heading]),PIECE=k=>GROUPS.flatMap(g=>g[2]).find(q=>q[0]==k);

const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],root=document.documentElement;
// a whole section only gets an outline while someone is moving around with the Tab key, not after a click or any other key
addEventListener('keydown',e=>{if(e.key=='Tab')root.classList.add('tabbing')},true);addEventListener('pointerdown',()=>root.classList.remove('tabbing'),true);
const still=matchMedia('(prefers-reduced-motion:reduce)'),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const behavior=()=>still.matches?'auto':'smooth';
const arrow=d=>`<svg viewBox="0 0 24 24"><path d="${d<0?'M20 12H4m6-6-6 6 6 6':'M4 12h16m-6-6 6 6-6 6'}"/></svg>`;
// the hand of covers on the first screen
const FAN=WORK.fan.map(PIECE).filter(Boolean),MID=(FAN.length-1)/2;
$('#fan').innerHTML=FAN.map((q,n)=>`<button style="--k:${n-MID};--n:${Math.abs(n-MID)}" data-k="${n}" aria-label="Enlarge ${q[1]}"><img src="${q[4]=="here"?`/img/${q[0]}.webp`:`${CDN+q[4]}?format=${q[3]>1.2?1500:1000}w`}" fetchpriority="${Math.abs(n-MID)<3?'high':'auto'}" decoding="async" onerror="this.onerror=null;this.src='/img/${q[0]}.webp'" alt=""></button>`).join('');

// on shorter screens the covers sit lower, so they never run into the logos
const clearFan=()=>{const w=$('.with'),f=$('#fan');f.style.translate=`0 ${Math.max(0,w.offsetTop+w.offsetHeight+14-f.offsetTop)}px`};addEventListener('resize',clearFan);__ready(clearFan);document.fonts?.ready.then(clearFan);
const stops=$$('.stop').map((el,i)=>({el,i,page:$('.page',el),y:0}));

// the ruler
const bar=$('#bar'),marks=[];let y=0;
stops.forEach(s=>{const b=document.createElement('button');b.textContent=s.el.dataset.label;s.y=y+=s.i?36:0;b.style.top=y+'px';b.onclick=()=>go(s.i);bar.append(b);marks.push({b,y,s})});

// a spring that keeps its speed between frames. Returns true while it is still moving
let dt=1/60;
const spring=(o,k,goal,[st,da],eps=.0006)=>{const v=k+'_v';o[v]??=0;for(let n=0;n<3;n++){const h=dt/3;o[v]+=((goal-o[k])*st-o[v]*da)*h;o[k]+=o[v]*h}if(Math.abs(goal-o[k])<eps&&Math.abs(o[v])<eps*12){o[k]=goal;o[v]=0;return false}return true};
// eases out of one section and settles into the next. A new move picks up the speed of the one before, so nothing jerks
const coarse=matchMedia('(pointer:coarse)').matches,gliding=new Map(),halt=el=>{const g=gliding.get(el);if(!g)return;cancelAnimationFrame(g.id);gliding.delete(el);if(el==root)drive(false)};
function glide(el,prop,to,w=MOTION.glide,done,push){const old=gliding.get(el),v=push??(old?old.v:0);halt(el);const from=el[prop],d=to-from,t0=performance.now(),g={v};if(still.matches||Math.abs(d)<1){el[prop]=to;if(el==root)drive(false);done?.();return}
 const set=el==root?put:y=>el[prop]=y;gliding.set(el,g);if(el==root)drive(true);const c=w*d-v,step=n=>{const t=Math.max(0,n-t0)/1000,e=Math.exp(-w*t),left=e*(d+c*t);g.v=e*(w*d-c+w*c*t);if(t>.2&&Math.abs(left)<.7&&Math.abs(g.v)<12||t>3){set(to);halt(el);done?.();return}set(to-left);g.id=requestAnimationFrame(step)};g.id=requestAnimationFrame(step)}
addEventListener('touchstart',()=>{[...gliding.keys()].forEach(e=>e!=root&&halt(e));stopDrift()},{passive:true});
const room=s=>s.i?s.el.scrollHeight-s.el.clientHeight:0;
function go(i,end){stopDrift();const s=stops[clamp(i,0,stops.length-1)],far=Math.abs(s.i-now),y=end?room(s):0;if(s.i==now&&!gliding.has(root))glide(s.el,'scrollTop',y);else s.el.scrollTop=y;glide(root,'scrollTop',scrollY+s.el.getBoundingClientRect().top,far>2?5:MOTION.glide)}
// wheel and keys inside a long section. Says 0 if there was nowhere to go, 2 once it reaches the edge
let drift=null;const stopDrift=()=>{if(drift)cancelAnimationFrame(drift.id);drift=null};
function inside(s,by){const e=s.el,b=room(s);if(drift&&drift.e!=e)stopDrift();const from=drift?drift.to:e.scrollTop,to=clamp(from+by,0,b);if(b<6||Math.abs(to-from)<1)return 0;halt(e);
 if(still.matches)e.scrollTop=to;else if(drift)drift.to=to;else{const d=drift={e,to,y:e.scrollTop,t:performance.now()};const step=n=>{if(drift!=d)return;const k=1-Math.exp(-13*Math.min(.05,Math.max(0,n-d.t)/1000));d.t=n;d.y+=(d.to-d.y)*k;if(Math.abs(d.to-d.y)<.6){e.scrollTop=d.to;drift=null;return}e.scrollTop=d.y;d.id=requestAnimationFrame(step)};d.id=requestAnimationFrame(step)}
 return by>0&&to>b-2||by<0&&to<2?2:1}

let now=0,raf=0,rail=0,lastF=0,off=0,driving=false;const rl={y:0};
// moves the page and draws the blur and tilt in the same frame, so they never lag behind. off is the part of a pixel the browser rounds away
function put(y){root.scrollTop=y;off=y-root.scrollTop;if(Math.abs(off)>=1)off=0;cancelAnimationFrame(raf);frame()}
function drive(v){if(driving==v)return;driving=v;$('#run')?.classList.toggle('hold',v);root.classList.toggle('moving',v);if(!v){off=0;tick()}}
function frame(tm=performance.now()){raf=0;dt=tm-lastF>90||tm<=lastF?1/60:Math.min((tm-lastF)/1000,1/30);lastF=tm;let busy=false,vh=innerHeight,near=0,nd=9e9;
 const R=stops.map(s=>{const r=s.el.getBoundingClientRect();return{top:r.top-off,bottom:r.bottom-off,k:s.el.scrollTop,h:r.height}}); // read everything first, then write
 stops.forEach((s,i)=>{const r=R[i],raw=r.top>0?r.top/vh:r.bottom<vh?(r.bottom-vh)/vh:0,d=Math.abs(raw);if(d<nd){nd=d;near=i}
  const goal=clamp(raw,-1.2,1.2),st=s.page.style;
  const side=d>.98?Math.sign(raw):0;if(side&&side!=s.side&&i){const y=side<0?room(s):0;if(Math.abs(r.k-y)>1)s.el.scrollTop=R[i].k=y}s.side=side; // off screen, wait at the edge you would come in from
  if(d>(still.matches?.98:1.15)){if(!coarse||!i||still.matches)st.visibility='hidden';return}st.visibility='';st.translate=off?`0 ${(-off).toFixed(3)}px`:'';
  if(still.matches){st.transform=st.filter='';st.opacity=1;if(false){const a=Math.min(Math.abs(goal),1),f=$('#fan').style;f.setProperty('--spread',(12.4-a*8).toFixed(2)+'deg');f.setProperty('--rise',a.toFixed(3));document.querySelector('.with')?.style.setProperty('--rise',a.toFixed(3))}}
  else{const p=goal,a=Math.abs(p),b=MOTION.blur*(coarse?0:innerWidth<640?.6:1)*(i==1&&p>0?.35:1)*Math.min(a,1)**2.4;
   st.transformOrigin=`50% ${(R[i].k+(p>0?0:r.h)).toFixed(1)}px`;
   st.transform=a<.0005?'none':`perspective(${MOTION.perspective}px) rotateX(${(-p*MOTION.tilt*(coarse?.6:1)).toFixed(3)}deg)`;
   st.filter=b<.15?'none':`blur(${b.toFixed(2)}px)`;st.opacity=(1-a*.5)*(i==1&&p>0?1-Math.min(a,1)**8:1);
   if(!i){const f=$('#fan').style;f.setProperty('--spread',(12.4-a*8).toFixed(2)+'deg');f.setProperty('--rise',a.toFixed(3));document.querySelector('.with')?.style.setProperty('--rise',a.toFixed(3))}}
  st.pointerEvents=d>.5?'none':'';});
 // position on the ruler, blended between the two stops on screen
 const at=s=>s.y;
 const s=stops[near],n=stops[near+(R[near].top>0?-1:1)],f=n?Math.min(nd,1):0,goal=at(s)+(n?(at(n)-at(s))*f:0);
 if(still.matches)rl.y=goal;else if(spring(rl,'y',goal,MOTION.settle,.08))busy=true;rail=rl.y;
 bar.style.transform=`translateY(${-rail}px)`;
 marks.forEach(m=>{const d=Math.abs(m.y-rail),on=m.s==s;m.b.classList.toggle('on',on);m.b.style.opacity=on?1:clamp(.75-d/(vh*.75),.62,.7);m.b.style.filter=d>120&&!still.matches?`blur(${Math.min(3,(d-120)/110).toFixed(1)}px)`:''});
 if(near!=now){now=near;root.classList.toggle('reading',s.el.classList.contains('txt'));root.classList.toggle('home',!near);$$('#nav .lk').forEach(l=>{const on=l.dataset.to==s.el.id;l.classList.toggle('on',on);on?l.setAttribute('aria-current','true'):l.removeAttribute('aria-current')});root.style.setProperty('--glow',s.el.id=='contact'?'#5a2c14':s.i?'transparent':'#5a2c14')}
 if(busy)tick()}
const tick=()=>{if(!driving)raf||=requestAnimationFrame(frame)};
// wheel and trackpad: one flick moves one screen. A long section scrolls to its bottom and waits there for a fresh flick
{let lock=false,at=0,last=0,acc=0,prev=0,edge=0;
addEventListener('wheel',e=>{if(root.classList.contains('asking')||e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;const n=e.timeStamp,a=Math.abs(e.deltaY)*(e.deltaMode?33:1),dir=Math.sign(e.deltaY),s=stops[now];
 const rest=n-last>160;last=n;const same=prev;prev=a;
 if(edge&&dir!=edge){edge=0;lock=false;acc=0}
 else if(rest&&n-at>(edge?600:MOTION.calm)){lock=false;edge=0;acc=0}
 if(lock){e.preventDefault();if(edge?n-at>600&&a>same*1.5+12:n-at>MOTION.calm+150&&(a>same*1.5+5||a>=80&&a>=same)){lock=false;edge=0;acc=0}else return}
 const moved=inside(s,dir*a);if(moved){e.preventDefault();if(moved==2){lock=true;edge=dir;at=n}return}
 if(dir<0&&!now&&scrollY<=1)return; // the pull to refresh takes it from here
 e.preventDefault();acc+=dir*a;if(Math.abs(acc)<14||now+dir<0||now+dir>=stops.length)return;
 lock=true;edge=0;at=n;acc=0;go(now+dir,dir<0)},{passive:false})}
// touch: inside a long section the phone scrolls as usual. From its edge, the page follows the finger and settles on the next section
{let t=null;const at=e=>e.changedTouches[0],lost=()=>root.classList.contains('asking')||(visualViewport?.scale??1)>1.05;
addEventListener('touchstart',e=>{if(coarse||e.touches.length>1||lost()){if(t?.on)drop(0);t=null;return}const p=at(e);t={x:p.clientX,y:p.clientY,mode:0,log:[]}},{passive:true});
addEventListener('touchmove',e=>{if(!t)return;const p=at(e),dx=p.clientX-t.x,dy=p.clientY-t.y;
 if(!t.mode){if(!dx&&!dy)return;const dir=dy<0?1:-1,s=stops[now],k=s.el.scrollTop,free=room(s);
  if(Math.abs(dx)>Math.abs(dy)||e.target.closest?.('textarea,select')||!gliding.has(root)&&(dir>0?k<free-2:k>2&&free>2)||now+dir<0||now+dir>=stops.length){t.mode=2;return}
  t.mode=1;t.on=true;t.dir=dir;t.i=now;t.y=p.clientY;halt(root);t.from=t.to=scrollY;drive(true);const g=t;(function follow(){if(t!=g||!g.on)return;put(g.to);requestAnimationFrame(follow)})();
  const top=i=>scrollY+stops[clamp(i,0,stops.length-1)].el.getBoundingClientRect().top;t.lo=top(now-1);t.home=top(now);t.hi=top(now+1);if(dir>0&&k<free-2)t.hi=t.home;if(dir<0&&k>2)t.lo=t.home}
 if(t.mode!=1)return;if(e.cancelable)e.preventDefault();t.to=clamp(t.from-(p.clientY-t.y),t.lo,t.hi);t.log.push([e.timeStamp,p.clientY]);while(t.log.length>2&&e.timeStamp-t.log[0][0]>90)t.log.shift()},{passive:false});
function drop(n){const g=t;g.on=false;put(g.to);const a=g.log[0],b=g.log.at(-1);let v=a&&b&&b[0]>a[0]&&n-b[0]<70?(a[1]-b[1])/(b[0]-a[0])*1000:0;const moved=scrollY-g.home,side=Math.sign(moved);
 const next=side&&(v*side>220||Math.abs(moved)>innerHeight*.2&&v*side>-120)?clamp(g.i+side,0,stops.length-1):g.i,to=next==g.i?g.home:side>0?g.hi:g.lo,d=to-scrollY;
 if(next!=g.i)stops[next].el.scrollTop=side<0?room(stops[next]):0;
 const w=clamp(d?v/d:0,7,11);if(v*d<0||Math.abs(v)>Math.abs(w*d))v=v*d<0?0:w*d;if(Math.abs(d)<1)drive(false);glide(root,'scrollTop',to,w,null,v)}
for(const n of['touchend','touchcancel'])addEventListener(n,e=>{if(t?.on)drop(e.timeStamp);t=null},{passive:true})}
addEventListener('scroll',tick,{passive:true});
// anything else that moves the page (tabbing, find, turning the phone) gets lined up again
{let w;const line=fast=>{if(coarse||driving||(visualViewport?.scale??1)>1.05)return;const y=scrollY+stops[now].el.getBoundingClientRect().top;if(Math.abs(y-scrollY)>1.5)fast?scrollTo(0,y):glide(root,'scrollTop',y)};
addEventListener('scroll',()=>{clearTimeout(w);w=setTimeout(line,180)},{passive:true});addEventListener('resize',()=>{line(true);tick()})}
still.addEventListener('change',tick);

addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey||root.classList.contains('asking')||e.target.matches('input,textarea'))return;const s=stops[now];
 const page=e.key=='PageDown'||e.key=='PageUp'||e.key==' '&&!e.target.closest('button,a,summary'),dir=e.key=='ArrowDown'||e.key=='PageDown'||e.key==' '&&page&&!e.shiftKey?1:e.key=='ArrowUp'||page?-1:0;
 if(!dir)return;e.preventDefault();if(inside(s,dir*(page?innerHeight*.8:110))||e.repeat||now+dir<0||now+dir>=stops.length)return;go(now+dir,dir<0)});
const to=id=>go(stops.findIndex(s=>s.el.id==id));window.__goto=el=>to(el.id);$$('[data-to]').forEach(b=>b.onclick=()=>to(b.dataset.to));
// every visit starts in white. The button switches to black until the page is reloaded
$('#theme').onclick=()=>{const l=root.classList.toggle('light');$('meta[name=theme-color]').content=l?'#ffffff':'#000000'};
try{localStorage.removeItem('ng-mode')}catch{}

// the moving row of logos, from each one's own website: file, name, share of the row's height, 1 to spell the name out beside it
const WITH=[['cfa','Chick-fil-A',.82],['brandon','Brandon Lake',.36],['maverick','Maverick City Music'],['pat','Pat Barrett',.86],['phil','Phil Wickham',.32],['tithely','Tithely',.66],['dcc','Design Church Co.',.95],['word','The Word Church',.9,1],['tlcc','The Life Christian Church',.74,1],['avenue','Avenue Tampa',.5,1]];
$('#run').innerHTML=[0,1].map(d=>`<ul${d?' aria-hidden="true"':''}>${WITH.map(([f,n,k,t])=>`<li>${f=='maverick'?'<svg viewBox="0 0 1178 722" aria-hidden="true"><path fill-rule="evenodd" d="M0,719.5L415,0.5L588,297.5L761,0.5L1176.5,720L719,720.5L415,197.5L170.5,621L401,621.5L474,496.5L530.5,596L459.5,719L0,720.5Z M1005.5,621L760,197.5L645.5,398L766.5,608L775,621.5L1005.5,621Z"/></svg>MAVERICK CITY':`<img src="img/logos/${f}.webp" alt="${t?'':n}" style="--s:${k}">${t?`<b>${n}</b>`:''}`}</li>`).join('')}</ul>`).join('');
// the grid of everything. Rows are worked out so every piece keeps its shape and every row fills the width
// what people see first in My work: the best known artists and churches, in this order
const BEST=WORK.featured;
const KINDS=[['Featured',BEST.map(PIECE).filter(Boolean)],...WORK.groups.map((g,i)=>[g.tab,GROUPS[i][2]]),['Everything',GROUPS.flatMap(g=>g[2])]].filter(k=>k[1].length);
const grid=$('#grid'),big=$('#big'),here=q=>q[4]=='here',full=q=>here(q)?`img/${q[0]}-l.webp`:`${CDN+q[4]}?format=2500w`;let kind=0,wide=0,open=0,set=[],from=grid;
const tile=(q,k,w)=>`<button class="tile${q[0].startsWith('t_')?' tee':''}" style="--r:${q[3]}" data-k="${k}" aria-label="Enlarge ${q[1]}, ${q[2]}"><img loading="lazy" decoding="async" sizes="${w}px" srcset="${here(q)?`img/${q[0]}.webp ${Math.round((q[0].startsWith('t_')?/worth|evid|stone/.test(q[0])?800:640:1000)*Math.min(q[3],1))}w, img/${q[0]}-l.webp ${{nueva:2400,jesus_live:2400,stories:1920,pb_bf:1920,t_crew:1529,t_worth:2000,t_evidence:2000,t_stone:2000}[q[0]]||q[5]||1080}w`:[500,750,1000,1500].map(w=>`${CDN+q[4]}?format=${w}w ${w}w`).join()}" src="${here(q)?`img/${q[0]}.webp`:`${CDN+q[4]}?format=750w`}" onerror="this.onerror=null;this.removeAttribute('srcset');this.src='img/${q[0]}.webp'" alt=""></button>`;
function rows(list,W,gap){const aim=W*(W<640?.37:W<900?.26:.19),n=list.length,best=[0],from=[];
 for(let j=1;j<=n;j++){best[j]=1e9;for(let i=j-1,sum=0;i>=0&&j-i<9;i--){sum+=list[i][3];const c=best[i]+Math.log((W-gap*(j-i-1))/sum/aim)**2;if(c<best[j]){best[j]=c;from[j]=i}}}
 const out=[];for(let j=n;j;j=from[j])out.unshift([from[j],j]);return out}
function fill(){const list=KINDS[kind][1],W=grid.clientWidth,gap=parseFloat(getComputedStyle(grid).rowGap);wide=W;
 grid.innerHTML=rows(list,W,gap).map(([a,b])=>{const l=list.slice(a,b),h=(W-gap*(b-a-1))/l.reduce((t,q)=>t+q[3],0);return`<div>${l.map((q,k)=>tile(q,a+k,Math.ceil(h*q[3]))).join('')}</div>`}).join('')}
// pictures a little below the fold load before you get to them
const early=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){e.target.loading='eager';early.unobserve(e.target)}}),{root:$('#all'),rootMargin:'900px 0px'}),ahead=()=>$$('img',grid).forEach(i=>early.observe(i));__ready(ahead);
$('#pick').innerHTML=KINDS.map(([n,l],i)=>`<button aria-pressed="${!i}"><span>${n}</span><small>${l.length}</small></button>`).join('');
$$('#pick button').forEach((b,i)=>b.onclick=()=>{if(i==kind)return;kind=i;$$('#pick button').forEach((e,k)=>e.setAttribute('aria-pressed',k==i));const row=$('#pick');row.scrollTo({left:b.offsetLeft-row.offsetLeft-(row.clientWidth-b.offsetWidth)/2,behavior:behavior()});
 fill();ahead();if(!still.matches)grid.animate([{opacity:0,filter:'blur(18px)'},{opacity:1,filter:'blur(0)'}],{duration:650,easing:'cubic-bezier(.16,1,.3,1)'});tick()});
addEventListener('resize',()=>{if(grid.clientWidth!=wide)fill()});fill();
// enlarge from the grid: the piece grows out of its place, and goes back to it
const pic=$('img',big),tileOf=k=>$(`[data-k="${k}"]`,from);
function place(q){const r=q[3],pad=innerWidth<640?12:40,h=Math.min(innerHeight-74-Math.max(pad,20),(innerWidth-pad*2)/r),w=h*r;Object.assign(pic.style,{width:w+'px',height:h+'px',left:(innerWidth-w)/2+'px',top:(innerHeight-74-h)/2+6+'px'})}
const CURVE='cubic-bezier(.32,.72,0,1)';let moving=Promise.resolve(),fly=null;
// the real piece is hidden while its enlarged copy is out, so there is only ever one of it
const hide=k=>{$$('.away').forEach(e=>e.classList.remove('away'));if(k!=null)tileOf(k).classList.add('away')};
function show(k,dir){const list=set,q=list[k],t=$('img',tileOf(k)),src=t.currentSrc||t.src;open=k;hide(k);pic.className=q[0].startsWith('t_')?'tee':'';pic.alt=q[1]+', '+q[2];pic.src=src;pic.style.backgroundImage=pic.className?'none':`url("${src}")`;place(q);
 const f=new Image();f.src=full(q);f.decode().then(()=>moving).then(()=>{if(open==k&&big.open&&!shutting)pic.src=f.src}).catch(()=>{}); // full size swaps in once it is ready and nothing is moving
 $('.p',big).disabled=!k;$('.n',big).disabled=k==list.length-1;if(dir&&!still.matches)pic.animate([{opacity:0,filter:'blur(16px)'},{opacity:1,filter:'blur(0)'}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'})}
// where the piece sits on the page, as a transform of the enlarged copy
function seat(){const e=tileOf(open),a=e.getBoundingClientRect(),w=pic.offsetWidth,h=pic.offsetHeight,m=new DOMMatrix(getComputedStyle(e).transform),z=e.offsetWidth/w;
 return{transform:`translate(${a.left+a.width/2-pic.offsetLeft-w/2}px,${a.top+a.height/2-pic.offsetTop-h/2}px) rotate(${Math.atan2(m.b,m.a)}rad) scale(${z})`,borderRadius:(parseFloat(getComputedStyle(from==grid?e:$('img',e)).borderTopLeftRadius)||0)/z+'px'}}
function move(back){const d=back?440:520,o={duration:d,easing:CURVE,fill:back?'forwards':'none'},now=getComputedStyle(pic),here={transform:now.transform,borderRadius:now.borderTopLeftRadius},veil=$('.veil',big),v=getComputedStyle(veil).opacity;
 const rest={transform:'none',borderRadius:'16px'},f=back?[here,seat()]:[seat(),rest];fly?.forEach(a=>a.cancel());
 fly=[pic.animate(f,o),veil.animate([{opacity:back?v:0},{opacity:back?0:.97}],{...o,duration:back?d*.85:d*.8,easing:'ease-out'}),...$$('button',big).map(b=>b.animate(back?{opacity:0}:[{opacity:0},{}],{...o,duration:back?140:300}))];
 if(back&&from!=grid)fly.push(pic.animate({opacity:0},{duration:150,delay:d-190,fill:'forwards'})); // the covers overlap each other, so melt into place
 if(back&&from!=grid)setTimeout(()=>hide(),d-200);return moving=fly[0].finished.catch(()=>{})}
const view=(box,list,k)=>{if(big.open)return;from=box;set=list;root.classList.add('asking');big.showModal();show(k);$('.x',big).focus({focusVisible:false});if(!still.matches)move()};
grid.onclick=e=>{const t=e.target.closest('.tile');if(t)view(grid,KINDS[kind][1],+t.dataset.k)};$$('#fan button').forEach((b,k)=>b.onclick=()=>view($('#fan'),FAN,k));
let shutting=false;async function shut(){if(shutting)return;shutting=true;
 if(from==grid){const e=$('#all'),a=tileOf(open).getBoundingClientRect(),lo=78,hi=innerHeight-56;if(a.top<lo||a.bottom>hi)e.scrollTop+=a.height>hi-lo||a.top<lo?a.top-lo:a.bottom-hi} // bring its place into view behind the scenes
 if(!still.matches)await move(true);hide();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));big.close();fly?.forEach(a=>a.cancel());fly=null;shutting=false}
const turn=d=>{if(!shutting&&set[open+d])show(open+d,d)};
$('.p',big).innerHTML=arrow(-1);$('.n',big).innerHTML=arrow(1);$('.p',big).onclick=()=>turn(-1);$('.n',big).onclick=()=>turn(1);
big.addEventListener('cancel',e=>{e.preventDefault();shut()});big.addEventListener('close',()=>{root.classList.remove('asking');tileOf(open)?.focus({preventScroll:true,focusVisible:false})});
big.addEventListener('keydown',e=>{if(e.key=='ArrowRight'||e.key=='ArrowLeft'){e.preventDefault();turn(e.key=='ArrowRight'?1:-1)}});
{let x=null,y=0,swiped=false;big.addEventListener('touchstart',e=>{swiped=false;x=e.touches.length==1&&(visualViewport?.scale??1)<1.05?e.touches[0].clientX:null;y=e.touches[0].clientY},{passive:true});big.addEventListener('touchend',e=>{if(x==null)return;const t=e.changedTouches[0],d=t.clientX-x,v=t.clientY-y;x=null;if(Math.abs(d)>45&&Math.abs(d)>Math.abs(v)){swiped=true;turn(d<0?1:-1)}else if(Math.abs(v)>70){swiped=true;shut()}});
big.addEventListener('wheel',e=>{if(!e.ctrlKey)e.preventDefault()},{passive:false});big.addEventListener('click',e=>{if(swiped){swiped=false;return}if(!e.target.closest('.p,.n'))shut()})}
addEventListener('resize',()=>{if(big.open)place(set[open])});

{const io=new IntersectionObserver(l=>l.forEach(e=>e.target.classList.toggle('here',e.isIntersecting)));$$('.stop').forEach(e=>io.observe(e))}
// slow grainy colour, behind the covers and at the very end
let fingerDown=false;addEventListener('touchstart',()=>fingerDown=true,{passive:true});addEventListener('touchend',e=>{if(!e.touches.length)fingerDown=false},{passive:true});addEventListener('touchcancel',()=>fingerDown=false,{passive:true});
$$('.tone').forEach((c,end)=>{const g=c.getContext('webgl',{premultipliedAlpha:true,antialias:false,powerPreference:'low-power'}),home=c.parentElement;let mx=.5,my=.4,x=.5,y=.4,last=0,t=40;
if(g){const sh=(k,q)=>{const o=g.createShader(k);g.shaderSource(o,q);g.compileShader(o);return o},P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
g.attachShader(P,sh(g.FRAGMENT_SHADER,`precision highp float;uniform vec2 R,M;uniform float T,D,E;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=gl_FragCoord.xy/R,a=vec2(R.x/R.y,1.);vec2 q=u*a*1.5;float t=T*.05;
vec2 w=vec2(n(q+vec2(t,-t*.7)),n(q*1.1+vec2(5.2-t*.8,1.3+t)));float f=n(q*1.2+w*2.2+vec2(0.,-t*1.2)),k=n(q*.9-w*1.6+vec2(3.1+t,7.));
float m=1.-smoothstep(0.,.55,length((u-M)*a*vec2(.8,1.)));
float al=smoothstep(.56-E*.06,.1-E*.16,u.y+(f-.5)*.42-m*.07)*smoothstep(.1,.7,f+m*.2);
vec3 c=mix(vec3(1.,.27,.06),vec3(1.,.66,.36),smoothstep(.35,.75,k));c=mix(c,vec3(.74,.1,.05),smoothstep(.55,.85,w.x)*.8);
float s=h(gl_FragCoord.xy+fract(floor(T*9.)*.137)*91.);al=clamp(al*(.62+.16*D)+(s-.5)*(.16+al)*smoothstep(0.,.25,al)*.95,0.,1.);gl_FragColor=vec4(c*al,al);}`));
g.linkProgram(P);if(g.getProgramParameter(P,g.LINK_STATUS)){g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'p');g.vertexAttribPointer(g.getAttribLocation(P,'p'),2,g.FLOAT,false,0,0);const U=k=>g.getUniformLocation(P,k),uR=U('R'),uM=U('M'),uT=U('T'),uD=U('D'),uE=U('E');
const size=()=>{const d=coarse?.5:1;c.width=Math.max(1,c.offsetWidth*d);c.height=Math.max(1,c.offsetHeight*d);g.viewport(0,0,c.width,c.height);paint()},paint=()=>{g.uniform2f(uR,c.width,c.height);g.uniform2f(uM,x,1-y);g.uniform1f(uT,t+end*60);g.uniform1f(uE,end);g.uniform1f(uD,root.classList.contains('light')?0:1);g.drawArrays(g.TRIANGLES,0,3)};
size();addEventListener('resize',size);const loop=n=>{requestAnimationFrame(loop);if(n-last<(coarse?48:32)||driving||fingerDown||document.hidden||!home.classList.contains('here')||$('dialog[open]'))return;t+=Math.min(.1,(n-last)/1000);last=n;x+=(mx-x)*.05;y+=(my-y)*.05;paint()};if(!still.matches)requestAnimationFrame(loop);if(!coarse)home.addEventListener('pointermove',e=>{mx=e.clientX/innerWidth;my=e.clientY/innerHeight})}}});
// cursor: covers shift in depth and the lettering opens onto the artwork
if(!coarse&&!still.matches){const fan=$$('#fan button'),words=$$('h1 .bl,#contact h2 .bl');let X=innerWidth/2,Y=innerHeight/2,lx=X,ly=Y,fx=0,fy=0,run=0,near=false;const rad=words.map(()=>0);
words.forEach((w,i)=>{w.style.setProperty('--art',`url(/img/${['hfh','mav','worthy'][i]}.webp)`);setTimeout(()=>w.classList.add('lit'),2200)});
const step=()=>{lx+=(X-lx)*.2;ly+=(Y-ly)*.2;const home=root.classList.contains('home'),gx=home?X/innerWidth-.5:0,gy=home?Y/innerHeight-.5:0;fx+=(gx-fx)*.07;fy+=(gy-fy)*.07;let busy=Math.abs(X-lx)+Math.abs(Y-ly)>.2||Math.abs(gx-fx)+Math.abs(gy-fy)>.0008;
 if(home)fan.forEach((b,i)=>{const d=1-Math.abs(i-3)*.24;b.firstChild.style.setProperty('--px',(-fx*30*d).toFixed(1)+'px');b.firstChild.style.setProperty('--py',(-fy*18*d).toFixed(1)+'px')});if(home||root.querySelector('#contact.here')){
 words.forEach((w,i)=>{const r=w.getBoundingClientRect(),dx=Math.max(r.left-X,0,X-r.right),dy=Math.max(r.top-Y,0,Y-r.bottom),want=Math.hypot(dx,dy)<90?r.height*1.25:0;rad[i]+=(want-rad[i])*.12;if(Math.abs(want-rad[i])>.4)busy=true;w.style.setProperty('--mx',(lx-r.left).toFixed(0)+'px');w.style.setProperty('--my',(ly-r.top).toFixed(0)+'px');w.style.setProperty('--rr',rad[i].toFixed(1)+'px')})}
 run=busy?requestAnimationFrame(step):0};
addEventListener('pointermove',e=>{if(e.pointerType!='mouse')return;X=e.clientX;Y=e.clientY;run||=requestAnimationFrame(step)},{passive:true});}

// hand drawn lines over the photo. Each: points on a 1000 by 1000 grid, width, colour (e is ember), seconds to draw, when to start
{const ink=$('#ink'),about=$('#about'),zig=(x,y,w,h,n,k)=>[...Array(n)].map((_,i)=>[x+w*i/(n-1)+(i%2?k:0),y+(i%2?-h:0)+14*Math.sin(i*2.1)]),
side=[[64,1010],[98,900],[112,800],[132,700],[196,622],[290,580],[362,548],[368,512],[326,446],[314,350],[318,250],[278,176],[290,108],[376,68],[436,56],[500,20],[588,42],[654,92],[676,176],[694,290],[694,352],[662,412],[642,486],[700,524],[796,588],[866,686],[900,820],[898,1010]],
LINES=[[side,6,'',2.6,.35],[side.slice(5,23).map(([x,y],i)=>[x+(x<500?-15:15)+5*Math.sin(i*1.9),y-9+6*Math.cos(i*1.3)]),3.5,'',1.7,1.3],
[[[244,92],[192,62]],8,'e',.2,2.2],[[[232,150],[164,146]],8,'e',.2,2.3],[[[246,210],[188,236]],8,'e',.2,2.4],[[[722,90],[772,56]],8,'e',.2,2.5],[[[738,152],[806,142]],8,'e',.2,2.6],[[[734,214],[794,238]],8,'e',.2,2.7],
[zig(560,930,290,150,17,14),6,'e',1.3,2.5]];
const path=(l,k,sharp)=>{const q=l.map(([x,y],i)=>[x+Math.sin(i*12.9+k*78.2)*2.6,y+Math.sin(i*39.3+k*41.7)*2.6]);let d='M'+q[0];for(let i=0;i<q.length-1;i++){const a=q[i-1]||q[i],b=q[i],c=q[i+1],e=q[i+2]||c,t=sharp?.02:.17;d+=`C${[b[0]+(c[0]-a[0])*t,b[1]+(c[1]-a[1])*t,c[0]-(e[0]-b[0])*t,c[1]-(e[1]-b[1])*t,c[0],c[1]].map(v=>v.toFixed(1))}`}return d};
const set=LINES.map(([l],i)=>[0,1,2,3].map(k=>path(l,k,i==8)));ink.innerHTML=LINES.map(([,w,c,t,d],i)=>`<path class="${c}" pathLength="1" style="--w:${w};--t:${t}s;--d:${d}s" d="${set[i][0]}"/>`).join('');
const el=$$('path',ink);let k=0;if(!still.matches)setInterval(()=>{if(driving||document.hidden||!about.classList.contains('here'))return;k=(k+1)%4;el.forEach((e,i)=>e.setAttribute('d',set[i][k]))},150)}

// questions: one open at a time. The answer stays in the page until it has finished closing
const faq=$$('#about details'),fold=(d,v)=>{if(v){d.open=true;d.offsetHeight}d.classList.toggle('on',v);$('summary',d).setAttribute('aria-expanded',v);if(!v&&still.matches)d.open=false};
faq.forEach(d=>{$('summary',d).onclick=e=>{e.preventDefault();const v=!d.classList.contains('on');faq.forEach(o=>{if(o!=d&&o.classList.contains('on'))fold(o,false)});fold(d,v)};$('.ans',d).addEventListener('transitionend',e=>{if(e.propertyName=='grid-template-rows'&&e.target==e.currentTarget&&!d.classList.contains('on'))d.open=false});d.addEventListener('toggle',()=>{if(d.open&&!d.classList.contains('on')&&!$('.ans',d).getAnimations().length)fold(d,true)})});

// what I can help with. The last list is the work shown in each card, left to right
const HELP=[['Sermon series','Title art, slides, lower thirds and social posts',['next','rts','welcome']],['Events','Announcements, signage and everything on screen',['hosting','noche','summer']],['Social','Posts, stories and carousels',['bl_bf','acoustic','igaf']],['Kids and students','Series art, weekly nights, camps and shirts',['hs','t_nona']],['Print','Booklets, mailers, banners and signs',['greater','increase']],['Merch','Shirts and hoodies, ready for your printer',['t_hopes','t_firm','t_hand']],['Screens','Openers, song visuals and LED backgrounds',['jesus2','silhouette','worthy']],['Music','Cover art, tour merch and release graphics',['mav','ptlf','raine']]];
$('#help').innerHTML=HELP.map(([n,d,l])=>`<li><button data-ask="${n}"><b>${n}</b><span>${d}</span><i aria-hidden="true">${l.map((f,k)=>{const r=(PIECE(f)||[0,0,0,1])[3],x=k-(l.length-1)/2,w=f.startsWith('t_')?178:r>1.2?196:r>.9?142:r>.7?122:96;return`<img${f.startsWith('t_')?' class="tee"':''} loading="lazy" decoding="async" src="img/${f}.webp" alt="" style="--r:${r};--k:${x*(l.length<3?1.5:r>1.3?1:1.35)};--w:${w}px;--m:${Math.round(w*.7)}px;--s:${Math.round(w*.78)}px;z-index:${x?1:2}">`}).join('')}</i></button></li>`).join('');

// labels that roll letter by letter on hover. data-next is the label it rolls to, or it repeats itself
function label(b,t){const cut=x=>[...x].map((c,i)=>`<s style="--i:${i}">${c}</s>`).join('');b.classList.add('roll');b.innerHTML=`<l-t>${t}</l-t><l-a aria-hidden="true">${cut(t)}</l-a><l-b aria-hidden="true">${cut(b.dataset.next||t)}</l-b>`;
 const h=b.closest('button,a');if(h.rolls)return;h.rolls=1;const set=v=>h.classList.toggle('on-roll',v);h.addEventListener('pointerenter',e=>{if(e.pointerType!='touch')set(true)});h.addEventListener('pointerleave',()=>set(h.matches(':focus-visible')));h.addEventListener('focus',()=>{if(h.matches(':focus-visible'))set(true)});h.addEventListener('blur',()=>set(false))}
$$('.btn:not(.ic),.lk,.pick span').forEach(b=>label(b,b.textContent));
// the sign up forms are in Tally: tally.so/forms/o9yg65 (start a project) and tally.so/forms/Vp0qEN (keep me posted). The buttons picked in step 1 go along as Needs and Plan
const TALLY={start:'o9yg65',later:'Vp0qEN'},INBOX='nategoyco@gmail.com',ask=$('#ask'),form=$('form',ask),done=$('.done',ask);let sheet='',slow=0;
const ready=()=>window.Tally?Promise.resolve():ready.p||=new Promise((y,n)=>{const t=document.createElement('script');t.src='https://tally.so/widgets/embed.js';t.onload=y;t.onerror=()=>{ready.p=null;t.remove();n()};document.head.append(t)});
function tally(id,extra={}){const box=$('#tally'),f=document.createElement('iframe'),u=new URLSearchParams({alignLeft:1,hideTitle:1,transparentBackground:1,dynamicHeight:1,...extra});sheet=id;box.className='';box.innerHTML='<p role="status">One second</p>';f.title='Your details';f.height=id==TALLY.start?430:200;f.dataset.tallySrc=`https://tally.so/embed/${id}?${u}`;box.append(f);
 ready().then(()=>window.Tally.loadEmbeds()).catch(()=>{f.src=f.dataset.tallySrc});clearTimeout(slow);
 slow=setTimeout(()=>{if(!box.className)$('p',box).innerHTML=`The form isn’t loading. Email me at <a href="mailto:${INBOX}">${INBOX}</a> instead.`},9000)}
addEventListener('message',e=>{if(e.origin!='https://tally.so'||typeof e.data!='string'||!e.data.includes('Tally.'))return;let m;try{m=JSON.parse(e.data)}catch{return}if(m.payload?.formId!=sheet)return;
 if(m.event=='Tally.FormLoaded'){clearTimeout(slow);$('#tally').className='on'}
 if(m.event=='Tally.FormSubmitted'){const late=sheet==TALLY.later,n=late?'':String(m.payload.fields?.find(q=>q.title=='Name')?.answer?.value||'').trim().split(' ')[0];form.reset();finish(late?'You’re on the list':n?`Got it, ${n}`:'Got it',late?'I’ll let you know when a spot opens.':'Thanks for reaching out. I’ll reply by email.',[['Done','',()=>ask.close()]])}});
const chips=(id,type,list)=>$(id).innerHTML=list.map(t=>`<label><input type="${type}" name="${id.slice(1)}" value="${t}"><span>${t}</span></label>`).join('');
chips('#need','checkbox',[...HELP.map(h=>h[0]),'Branding','Something else']);chips('#how','radio',['One project','Monthly','Monthly plus','Not sure yet']);
const got=id=>$$(id+' input:checked').map(i=>i.value).join(', '),at=n=>{form.dataset.at=n;$('#stepn').textContent=n+' of 2';$('#where').textContent='Where should I reply?';$('#back').hidden=false;if(n==1)$('#tally').textContent='';ask.scrollTop=0};
function openAsk(b){form.hidden=false;done.hidden=true;at(1);if(b.dataset.ask)$$('#need input').forEach(i=>{if(i.value==b.dataset.ask)i.checked=true});if(b.dataset.how)$$('#how input').forEach(i=>i.checked=i.value==b.dataset.how);root.classList.add('asking');ask.showModal();ready().catch(()=>{})}
$('#keep').onclick=()=>{form.hidden=false;done.hidden=true;at(2);$('#stepn').textContent='';$('#where').textContent='Keep me posted';$('#back').hidden=true;tally(TALLY.later);root.classList.add('asking');ask.showModal()};
$$('[data-ask]').forEach(b=>b.onclick=()=>openAsk(b));$('.x',ask).onclick=()=>ask.close();ask.addEventListener('close',()=>root.classList.remove('asking'));ask.addEventListener('pointerdown',e=>{const q=ask.getBoundingClientRect();if(e.target==ask&&(e.clientX<q.left||e.clientX>q.right||e.clientY<q.top||e.clientY>q.bottom))ask.close()});
const toTally=()=>{at(2);tally(TALLY.start,{Needs:got('#need')||'Not given',Plan:got('#how')||'Not given'})};$('#nextstep').onclick=toTally;$('#back').onclick=()=>at(1);
function finish(title,text,acts){form.hidden=true;done.hidden=false;$('h2',done).textContent=title;$('p',done).textContent=text;const a=$('.acts',done);a.textContent='';acts.forEach(([t,href,fn])=>{const b=document.createElement(href?'a':'button');b.className='btn'+(a.children.length?'':' solid');label(b,t);if(href)b.href=href;else b.onclick=()=>fn(b);a.append(b)});done.focus()}
form.addEventListener('submit',e=>{e.preventDefault();if(form.dataset.at=='1')toTally()});

// pull to refresh: drag down on the first screen (touch, trackpad, wheel or mouse), let go, and light wipes the page and replays the intro
{const PULL={go:.6,reach:.3,drop:74,blur:matchMedia('(pointer:coarse)').matches?0:15,wave:950}; // how far counts, share of the screen to get there, px, px, ms
const el=$('#bloom'),kids=[...$('#home .page').children],railEl=$('#rail'),ease=t=>1-(1-t)**3,sm=t=>(t=clamp(t,0,1))*t*(3-2*t);
let goal=0,p=0,on=false,run=0,busy=false,buzzed=false;
const ready=()=>!root.classList.contains('asking')&&!busy&&!still.matches&&scrollY<=1;
const body=(v,b)=>{kids.forEach(k=>{k.style.translate=v?`0 ${(v*PULL.drop).toFixed(1)}px`:'';k.style.filter=b>.02?`blur(${(b*PULL.blur).toFixed(1)}px)`:''})};
// ry: how far the light reaches. core: how much of it is pure white. a: strength. shade: the grey around it. hole: calm page colour opening up behind the wave
function light(ry,rx,core,a,shade,hole,tint=1){const c=(q,at)=>`rgba(${q.split(',').map(v=>Math.round(255-(255-v)*tint))},${(at*a).toFixed(3)}) `,m=k=>(core+(1-core)*k)*100+'%',lit=root.classList.contains('light'),bg=lit?'255,255,255':'0,0,0';
 const h=hole>0?`radial-gradient(${hole*1.1}px ${hole}px at 50% 0,rgb(${bg}) 62%,rgba(${lit?'226,221,224':'24,22,26'},.9) 78%,rgba(${lit?'255,236,226':'90,70,80'},.5) 90%,rgba(255,255,255,0)),`:'';
 el.style.background=`${h}radial-gradient(${rx.toFixed(0)}px ${ry.toFixed(0)}px at 50% 0,${c('255,255,255',1)}0%,${c('255,255,255',1)}${m(0)},${c('255,246,236',.97)}${m(.16)},${c('251,247,196',.92)}${m(.3)},${c('222,245,229',.85)}${m(.45)},${c('211,228,252',.76)}${m(.59)},${c('228,202,247',.6)}${m(.74)},${c('228,212,242',.22)}${m(.88)},${c('225,215,235',0)}100%),rgba(${lit?'88,76,82':'0,0,0'},${(shade*(lit?.2:.45)).toFixed(3)})`}
const reach=v=>innerHeight*(.2+.42*v),wide=v=>Math.min(innerWidth*.66,reach(v)*1.05);
const q={p:0};
function draw(){run=0;if(on){p+=(goal-p)*.28;q.p=p;q.p_v=0}else{const was=dt;dt=1/60;spring(q,'p',goal,MOTION.settle,.002);dt=was;p=q.p}if(goal===0&&p===0&&!on){el.style.visibility='';body(0,0);railEl.style.opacity='';return}
 el.style.visibility='visible';light(reach(p),wide(p),.16+.2*p,sm((p-.06)*1.7),sm(p*1.1),0);body(p,sm((p-.22)*1.4));railEl.style.opacity=1-sm(p*1.3);
 if(p>PULL.go&&!buzzed){buzzed=true;try{navigator.vibrate?.(8)}catch{}}
 run=requestAnimationFrame(draw)}
const wake=()=>{run||=requestAnimationFrame(draw)};
const pull=d=>{on=true;goal=1-Math.exp(-Math.max(0,d)/(innerHeight*PULL.reach));wake()};
function drop(){if(!on)return;on=false;root.classList.remove('pulling');buzzed=false;if(p>PULL.go)burst();else{goal=0;wake()}}
function burst(){busy=true;cancelAnimationFrame(run);run=0;goal=0;const p0=p,vh=innerHeight,r0=reach(p0),x0=wide(p0),far=Math.hypot(innerWidth/2,vh)*1.75,t0=performance.now();
 (function step(n){const t=clamp((n-t0)/PULL.wave,0,1),e=sm(t*.62)*.35+ease(t)*.65;
  light(r0+(far-r0)*e,x0+(far*1.05-x0)*e,.16+.2*p0+(.5-.2*p0)*e,1,(1-sm(t*2.6))*sm(p0*1.1),far*1.75*sm((t-.2)*1.25),1-.85*sm(t*2.4));body(p0*(1-ease(t)),(1-sm(t*3.2))*sm((p0-.22)*1.4));
  if(t<1)return requestAnimationFrame(step);
  el.style.background='var(--bg)';p=0;body(0,0);root.classList.add('replay');
  setTimeout(()=>{railEl.style.opacity='';void root.offsetWidth;root.classList.remove('replay');el.animate([{opacity:1},{opacity:0}],{duration:450,easing:'ease-out'}).onfinish=()=>{el.style.visibility='';el.style.background='';busy=false}},220)})(t0)}
// touch
let t0=null;
addEventListener('touchstart',e=>{t0=e.touches.length==1&&ready()?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
addEventListener('touchmove',e=>{if(!t0)return;const q=e.touches[0],d=q.clientY-t0.y;if(!on&&(d<=0||d<Math.abs(q.clientX-t0.x))){t0=null;return}if(e.cancelable)e.preventDefault();pull(d)},{passive:false});
const lift=()=>{t0=null;drop()};addEventListener('touchend',lift);addEventListener('touchcancel',lift);
// mouse
let m0=null;
$('#home').addEventListener('pointerdown',e=>{if(e.pointerType=='mouse'&&!e.button&&ready()&&!e.target.closest('button,a'))m0=e.clientY});
addEventListener('pointermove',e=>{if(m0===null||e.pointerType!='mouse')return;const d=e.clientY-m0;if(on||d>6){root.classList.add('pulling');getSelection()?.removeAllRanges();pull(d)}});
addEventListener('pointerup',()=>{if(m0!==null){m0=null;drop()}});addEventListener('blur',()=>{m0=null;drop()});
// trackpad and wheel: only a fresh upward scroll that starts at the very top counts
let sum=0,lastW=0,fresh=false,idle=0;
addEventListener('wheel',e=>{if(e.ctrlKey||m0!==null||t0)return;const n=performance.now(),gap=n-lastW;lastW=n;if(gap>200){fresh=ready();sum=0}
 if(!fresh||busy||e.deltaY>=0&&!on||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 sum=Math.max(0,sum-e.deltaY*(e.deltaMode?16:1));pull(sum*.75);clearTimeout(idle);const end=()=>{fresh=false;sum=0;drop()};if(p>PULL.go+.14&&Math.abs(e.deltaY)<8)end();else idle=setTimeout(end,190)},{passive:true})}


// past the end. Keep scrolling on the last section and the page stretches away from the dark underneath. Let go and it snaps back. Go far enough and it doesn't
{const FAR={wheel:3000,touch:.6,lift:.56},SAY=[[.07,'That’s the end of the site.'],[.22,'There’s nothing down here.'],[.38,'I wouldn’t scroll that far.'],[.55,'I’m warning you.'],[.72,'Seriously, let go.'],[.88,'Okay, don’t say I didn’t warn you.']];
const deep=$('#deep'),cv=$('canvas',deep),x=cv.getContext('2d'),line=$('p',deep),last=stops.length-1,foot=stops[last],main=foot.el;let goal=0,run=0,lastT=0,word=-1,ask=0,went=false,hot=0,streak=0,prev=0,lastW=0,fresh=false,finger=null,t=0;const q={p:0,p_v:0};let ease=0,pad=false;
const ready=()=>!went&&now==last&&!driving&&!root.classList.contains('asking')&&foot.el.scrollTop>=room(foot)-2&&(!coarse||scrollY>=root.scrollHeight-innerHeight-2),pre=()=>pre.p||=new Promise((y,n)=>{const e=document.createElement('script');e.src='abyss.js';e.onload=y;e.onerror=()=>{pre.p=null;e.remove();n()};document.head.append(e)});
new IntersectionObserver(l=>l.forEach(e=>e.isIntersecting&&setTimeout(()=>now==last&&pre().catch(()=>{}),600))).observe(foot.el);
const bits=[...Array(90)].map((_,i)=>({a:i*2.4,r:.25+(i*37%100)/100,s:.4+(i*53%100)/100}));
function draw(n){run=0;const dt=Math.min(.034,(n-lastT)/1000||.016);lastT=n;t+=dt;
 if(goal>0&&!finger&&n-hot>(ask||340)){goal=pad&&goal>.05?Math.max(0,goal-dt*.85):0}
 ease+=(goal-ease)*(1-Math.exp(-dt*(goal>0?10:60)));for(let i=0;i<4;i++){const h=dt/4,[k,d]=goal>0?[150,24]:[120,11];q.p_v+=((ease-q.p)*k-q.p_v*d)*h;q.p+=q.p_v*h} // loose on the way back, so it bounces
 if(goal<=0&&Math.abs(q.p)<.002&&Math.abs(q.p_v)<.02){q.p=q.p_v=ease=0;deep.style.visibility='';main.style.cssText='';root.classList.remove('pulling');word=-1;$('#deepsay').textContent='';return}
 const vw=innerWidth,vh=innerHeight,p=q.p,e=p>0?(1-Math.exp(-2*p))/(1-Math.exp(-2)):p*.35,lift=e*vh*FAR.lift,shake=goal>.72?(goal-.72)*9:0,jx=Math.sin(t*41)*shake*.35+Math.sin(t*23)*shake*.15;
 root.classList.add('pulling');main.style.transformOrigin='50% 100%';main.style.transform=still.matches?'':`perspective(1100px) translate3d(${jx.toFixed(1)}px,${(-lift).toFixed(1)}px,0) rotateX(${(-Math.max(0,e)*15).toFixed(2)}deg) scale(${(1-Math.max(0,e)*.05).toFixed(4)})`;
 deep.style.visibility='visible';const d=Math.min(devicePixelRatio||1,coarse?1.25:1.5);if(cv.width!=(vw*d|0)||cv.height!=(vh*d|0)){cv.width=vw*d|0;cv.height=vh*d|0}x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,vw,vh);
 if(lift>0){const y=vh-lift,bow=clamp(q.p_v*26+lift*.16,-60,130);x.save();x.beginPath();x.moveTo(0,vh);x.lineTo(0,y-2);x.quadraticCurveTo(vw/2,y-bow,vw,y-2);x.lineTo(vw,vh);x.closePath();x.fillStyle='#070303';x.fill();x.clip();
  const cx=vw/2+Math.sin(t*.7)*18,cy=vh+vh*.1*(1-e),R=Math.max(vw*.62,vh*.5);for(let i=13;i--;){const z=(i+1-(t*(.5+p*2.6))%1),k=1/(z*.34+.12);x.beginPath();x.ellipse(cx,cy+vh*.16-k*vh*.06,R*k*.36,R*k*.15,0,0,7);x.strokeStyle=`rgba(255,${74+i*4},20,${clamp(.75-z*.055,0,1)*clamp(z,0,1)})`;x.lineWidth=clamp(5/z,.6,4);x.stroke()}
  for(const b of bits){const k=((t*b.s*(.28+p*.9)+b.r*9)%1),rr=R*(1-k)*(.5+b.r*.6),al=Math.sin(k*3.14);x.fillStyle=`rgba(255,${110+b.r*90|0},60,${al*.85})`;const sz=(1-k)*3+.6;x.fillRect(cx+Math.cos(b.a+t*.2)*rr,cy+vh*.1+Math.sin(b.a+t*.2)*rr*.42,sz,sz)}
  x.restore();x.beginPath();x.moveTo(0,y-2);x.quadraticCurveTo(vw/2,y-bow,vw,y-2);x.strokeStyle=`rgba(255,74,20,${clamp(p*1.6,0,1)})`;x.lineWidth=2;x.stroke()}
 let w=-1;SAY.forEach(([k],i)=>{if(goal>=k)w=i});if(w!=word&&goal>0){word=w;if(w>=0){line.textContent=$('#deepsay').textContent=SAY[w][1];if(!still.matches)line.animate([{opacity:0,filter:'blur(12px)'},{opacity:1,filter:'blur(0)'}],{duration:320,easing:'ease-out'});if(w>2)try{navigator.vibrate?.(6+w*3)}catch{}}}
 line.style.transform=`translate(${(jx*1.4).toFixed(1)}px,${(-lift*.46+14).toFixed(1)}px)`;line.style.opacity=clamp(lift/90-.3,0,1);
 run=requestAnimationFrame(draw)}
const wake=()=>{if(!run){lastT=performance.now();run=requestAnimationFrame(draw)}};
const pull=v=>{goal=clamp(v,0,1);hot=performance.now();if(goal>.12)pre().catch(()=>{});wake();if(goal>=1)jump()};
function jump(){if(went)return;if(!window.Abyss){goal=.99;return}went=true;finger=null;cancelAnimationFrame(run);run=0;goal=ease=0;q.p=q.p_v=0;word=-1;stopDrift();halt(root);root.classList.add('asking','falling');deep.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-in'}).onfinish=()=>deep.style.visibility='';
 Abyss.start({main,still:still.matches,scroll:0,onDone(how){root.classList.remove('asking','falling','pulling');went=false;main.style.cssText='';if(how=='rope'){stops[last].el.scrollIntoView({behavior:'instant'});tick();setTimeout(tick,1000);if(!still.matches)main.animate([{transform:'translateY(-46vh)'},{transform:'translateY(5vh)',offset:.5},{transform:'translateY(-1.8vh)',offset:.76},{transform:'none'}],{duration:950,easing:'cubic-bezier(.3,.7,.4,1)'}).onfinish=()=>{tick();requestAnimationFrame(tick)}}else{scrollTo(0,0);tick();if(how=='ask')$('#home [data-ask]').click()}}})}
addEventListener('wheel',e=>{if(e.ctrlKey||went)return;const n=performance.now(),a=Math.abs(e.deltaY)*(e.deltaMode==1?33:e.deltaMode==2?innerHeight:1),gap=n-lastW;lastW=n;if(gap>160&&goal<=0)fresh=ready();if(e.deltaY<0){if(goal>0)goal=Math.max(0,goal-a/900);return}if(!fresh||!ready())return;
 if(gap>300)pad=e.deltaMode==0&&(a<40||e.deltaY%1!=0);else if(e.deltaMode==0&&e.deltaY%1!=0)pad=true;streak=a<prev-.01?streak+1:a>prev+.01?0:streak;prev=a;ask=pad?700:a>60&&gap>60?460:260;pull(goal+Math.min(a,110)*(pad?(streak>14?.55:1):streak>7?.25:1)*(goal>.55?.85:1)/(pad?1400:1600))},{passive:true}); // a flick that is only coasting barely counts
addEventListener('touchstart',e=>{finger=e.touches.length==1&&ready()?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
addEventListener('touchmove',e=>{if(!finger||went)return;const a=e.touches[0],d=finger.y-a.clientY;if(goal<=0&&(d<=0||d<Math.abs(a.clientX-finger.x))){if(d<-8)finger=null;return}if(e.cancelable)e.preventDefault();pull((d-12)/(innerHeight*FAR.touch))},{passive:false});
for(const n of['touchend','touchcancel'])addEventListener(n,()=>{finger=null;goal=0},{passive:true});
addEventListener('keydown',e=>{if((e.key=='ArrowDown'||e.key=='PageDown')&&!went&&ready()&&!e.target.matches('input,textarea')){ask=420;pull(goal+(e.key=='PageDown'?.06:.022))}})}
tick();document.fonts?.ready.then(tick);
{const go=()=>{for(const n of['pointerdown','keydown','touchend'])removeEventListener(n,go,true);try{const A=window.AudioContext||window.webkitAudioContext;if(A&&!window.__ac){window.__ac=new A();window.__ac.resume()}const s=window.__song||=new Audio('breathless.mp3');s.loop=true;s.preload='none';s.muted=true;const p=s.play();p&&p.then(()=>{if(!s.__want){s.pause();s.currentTime=0}s.muted=false}).catch(()=>{s.muted=false})}catch{}};for(const n of['pointerdown','keydown','touchend'])addEventListener(n,go,{capture:true,passive:true})}
}
