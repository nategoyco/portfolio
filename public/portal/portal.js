// The client portal's public page. Nothing here talks to the portal's data.
const $=(q,e=document)=>e.querySelector(q),$$=(q,e=document)=>[...e.querySelectorAll(q)],still=matchMedia('(prefers-reduced-motion:reduce)').matches,coarse=matchMedia('(pointer:coarse)').matches,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));

// labels that roll letter by letter on hover
const label=(b,t)=>{const cut=x=>[...x].map((c,i)=>`<s style="--i:${i}">${c}</s>`).join('');b.classList.add('roll');b.innerHTML=`<l-t>${t}</l-t><l-a aria-hidden="true">${cut(t)}</l-a><l-b aria-hidden="true">${cut(b.dataset.next||t)}</l-b>`;const set=v=>b.classList.toggle('on-roll',v);b.addEventListener('pointerenter',e=>{if(e.pointerType!='touch')set(true)});b.addEventListener('pointerleave',()=>set(false));b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))set(true)});b.addEventListener('blur',()=>set(false))};
$$('.btn,.lk').forEach(b=>label(b,b.textContent));

// real covers, dealt around the portal
$('.fan').innerHTML=[['rts',-1,2],['hs',1,0],['noche',-1.06,34],['grad',1.06,36]].map(([p,k,y],n)=>`<img src="/img/${p}.webp" alt="" style="--k:${k};--y:${y};--n:${n}">`).join('');
$$('.step').forEach(s=>{const g=$('.stage',s);s.dataset.art.split(',').forEach((p,i)=>{const m=new Image();m.src=`/img/${p}.webp`;m.alt='';m.loading='lazy';m.decoding='async';i?g.append(m):g.prepend(m)})});

// words come into focus once
$$('.say,.hd,.list,#end .in').forEach(w=>{const L=w.matches('.hd')?[w]:w.matches('.say')?[...w.children].flatMap(e=>e.matches('.ways')?[...e.children]:[e]):[...w.children];L.forEach((e,i)=>{e.classList.add('f');e.style.setProperty('--n',i)})});
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');seen.unobserve(e.target)}}),{rootMargin:'0px 0px -12% 0px'});$$('.f').forEach(e=>seen.observe(e));
const deal=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');deal.unobserve(e.target)}}),{threshold:.3});$$('.stage').forEach(e=>deal.observe(e));

// clips load when they're close, and only play while you can see them
const near=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting&&!v.src&&v.offsetWidth&&!still){v.src=v.dataset.src;v.load()}}),{rootMargin:'70% 0px'}),play=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(still)return;if(e.isIntersecting){if(!v.src)v.src=v.dataset.src;if(!v.dataset.ran){v.dataset.ran=1;v.currentTime=0}v.play().catch(()=>{})}else v.pause()}),{threshold:.3});
$$('video').forEach(v=>{v.muted=true;near.observe(v);play.observe(v)});

// signing up: the three steps follow the clip, and jump it when tapped
{const v=$('#join video'),L=$$('.ways button'),at=()=>{const t=v.currentTime,i=L.reduce((n,b,j)=>t>=+b.dataset.t-.05?j:n,0);L.forEach((b,j)=>{b.parentNode.classList.toggle('now',j==i);b.setAttribute('aria-pressed',j==i)})};v.addEventListener('timeupdate',at);v.addEventListener('seeked',at);at();L.forEach((b,j)=>b.onclick=()=>{if(!v.src)v.src=v.dataset.src;const go=()=>{v.currentTime=+b.dataset.t+.02;if(!still)v.play().catch(()=>{})};v.readyState?go():v.addEventListener('loadedmetadata',go,{once:true});L.forEach((q,i)=>q.parentNode.classList.toggle('now',i==j))})}

// scroll: sections leave by tilting back and losing focus. The first screen leans back, then sits up
{const S=$$('.sec').filter(s=>s.id!='all').map(s=>({s,b:$('.in',s)})),show=$('.show');let run=0,lean=1,want=1;
const frame=()=>{run=0;const H=innerHeight,r=show.getBoundingClientRect();want=clamp((r.top-H*.12)/(H*.5));lean+=(want-lean)*.16;show.style.setProperty('--lean',lean.toFixed(4));
S.forEach(({s,b})=>{const q=s.getBoundingClientRect(),c=H/2,p=q.top>c?(q.top-c)/c:q.bottom<c?(q.bottom-c)/c:0,a=Math.abs(p),n=clamp((a-.25)/.75);if(!n||s.id=='top'&&p>0){if(b.style.transform)b.style.transform=b.style.filter=b.style.opacity='';return}
b.style.transformOrigin=p>0?'50% 0':'50% 100%';b.style.transform=`perspective(900px) rotateX(${(-Math.sign(p)*n*(coarse?3:7)).toFixed(2)}deg)`;b.style.opacity=(1-n*.75).toFixed(3);b.style.filter=coarse||n<.02?'':`blur(${(n*n*14).toFixed(1)}px)`});
if(Math.abs(want-lean)>.001)run=requestAnimationFrame(frame)};
if(still)show.style.setProperty('--lean',0);else{const go=()=>run||=requestAnimationFrame(frame);addEventListener('scroll',go,{passive:true});addEventListener('resize',go);go()}}

// slow grainy colour, the same one behind the main site's covers
const toneOn=new Map();$$('.tone').forEach((c,end)=>{const g=c.getContext('webgl',{premultipliedAlpha:true,antialias:false,powerPreference:'low-power'});if(!g)return;let mx=.5,my=.4,x=.5,y=.4,last=0,t=40;
const sh=(k,q)=>{const o=g.createShader(k);g.shaderSource(o,q);g.compileShader(o);return o},P=g.createProgram();g.attachShader(P,sh(g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
g.attachShader(P,sh(g.FRAGMENT_SHADER,`precision highp float;uniform vec2 R,M;uniform float T,E;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=gl_FragCoord.xy/R,a=vec2(R.x/R.y,1.);vec2 q=u*a*1.5;float t=T*.05;
vec2 w=vec2(n(q+vec2(t,-t*.7)),n(q*1.1+vec2(5.2-t*.8,1.3+t)));float f=n(q*1.2+w*2.2+vec2(0.,-t*1.2)),k=n(q*.9-w*1.6+vec2(3.1+t,7.));
float m=1.-smoothstep(0.,.55,length((u-M)*a*vec2(.8,1.)));
float al=smoothstep(.56-E*.06,.1-E*.16,u.y+(f-.5)*.42-m*.07)*smoothstep(.1,.7,f+m*.2);
vec3 c=mix(vec3(1.,.27,.06),vec3(1.,.66,.36),smoothstep(.35,.75,k));c=mix(c,vec3(.74,.1,.05),smoothstep(.55,.85,w.x)*.8);
float s=h(gl_FragCoord.xy+fract(floor(T*9.)*.137)*91.);al=clamp(al*.62+(s-.5)*(.16+al)*smoothstep(0.,.25,al)*.95,0.,1.);gl_FragColor=vec4(c*al,al);}`));
g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))return;g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.bindAttribLocation(P,0,'p');g.vertexAttribPointer(g.getAttribLocation(P,'p'),2,g.FLOAT,false,0,0);const U=k=>g.getUniformLocation(P,k),uR=U('R'),uM=U('M'),uT=U('T'),uE=U('E');
const paint=()=>{g.uniform2f(uR,c.width,c.height);g.uniform2f(uM,x,1-y);g.uniform1f(uT,t+end*60);g.uniform1f(uE,end);g.drawArrays(g.TRIANGLES,0,3)},size=()=>{const d=coarse?.5:1;c.width=Math.max(1,c.offsetWidth*d);c.height=Math.max(1,c.offsetHeight*d);g.viewport(0,0,c.width,c.height);paint()};
size();addEventListener('resize',size);let on=false,raf=0;const loop=n=>{raf=0;if(!on||document.hidden)return;raf=requestAnimationFrame(loop);if(n-last<(coarse?48:32)||$('dialog[open]'))return;t+=Math.min(.1,(n-last)/1000);last=n;x+=(mx-x)*.05;y+=(my-y)*.05;paint()};
if(!still){new IntersectionObserver(([e])=>{on=e.isIntersecting;if(on)raf||=requestAnimationFrame(loop)}).observe(c);document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on)raf||=requestAnimationFrame(loop)})}
if(!coarse)addEventListener('pointermove',e=>{mx=e.clientX/innerWidth;my=e.clientY/innerHeight},{passive:true})});

// "I'm interested" goes to the same Tally form as Start a project, marked as being about the portal
const FORM='o9yg65',ask=$('#ask'),box=$('#tally'),head=$('#askh');let lib,slow;
const ready=()=>window.Tally?Promise.resolve():lib||=new Promise((y,n)=>{const t=document.createElement('script');t.src='https://tally.so/widgets/embed.js';t.onload=y;t.onerror=()=>{lib=null;t.remove();n()};document.head.append(t)});
function want(){head.textContent='Where should I reply?';const f=document.createElement('iframe'),u=new URLSearchParams({alignLeft:1,hideTitle:1,transparentBackground:1,dynamicHeight:1,Needs:'Interested in the client portal',Plan:'From nategoyco.com/client'});box.className='';box.innerHTML='<p class="wt" role="status">One second</p>';f.title='Your details';f.height=430;f.dataset.tallySrc=`https://tally.so/embed/${FORM}?${u}`;box.append(f);
ready().then(()=>window.Tally.loadEmbeds()).catch(()=>{f.src=f.dataset.tallySrc});clearTimeout(slow);slow=setTimeout(()=>{if(box.className!='on'){$('.wt',box).innerHTML='Taking a while? Email me at <a href="mailto:nategoyco@gmail.com?subject=Client%20portal">nategoyco@gmail.com</a>.'}},7000);ask.showModal()}
$$('[data-want]').forEach(b=>b.onclick=want);$('.x',ask).onclick=()=>ask.close();ask.addEventListener('click',e=>{if(e.target==ask)ask.close()});ask.addEventListener('close',()=>{clearTimeout(slow);box.textContent='';box.className=''});
addEventListener('message',e=>{if(e.origin!='https://tally.so'||typeof e.data!='string'||!e.data.includes('Tally.'))return;let m;try{m=JSON.parse(e.data)}catch{return}if(m.payload?.formId!=FORM||!ask.open)return;
if(m.event=='Tally.FormLoaded'){clearTimeout(slow);box.className='on'}
if(m.event=='Tally.FormSubmitted'){clearTimeout(slow);const n=String(m.payload.fields?.find(q=>q.title=='Name')?.answer?.value||'').trim().split(' ')[0];head.textContent=n?`Got it, ${n}`:'Got it';box.className='';box.innerHTML='<p>Thanks for reaching out. I’ll reply by email.</p><button class="btn solid" type="button">Done</button>';$('.btn',box).onclick=()=>ask.close();head.focus()}});
