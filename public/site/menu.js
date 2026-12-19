{const r=document.documentElement,b=document.querySelector('.mm'),sh=document.getElementById('sheet');if(b&&sh){sh.hidden=false;
const set=o=>{r.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Close menu':'Menu');sh.setAttribute('aria-hidden',!o);sh.inert=!o;if(o){const cur=document.querySelector('#nav .lk.on')?.dataset.to;sh.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.to==cur));if(kb)sh.querySelector('button')?.focus({preventScroll:true})}};let kb=0;
set(false);b.addEventListener('click',e=>{kb=e.detail==0;set(!r.classList.contains('open'))});
sh.querySelectorAll('button').forEach(x=>x.addEventListener('click',()=>set(false)));
sh.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});sh.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{if(e.key=='Escape'&&r.classList.contains('open')){e.stopPropagation();set(false);b.focus()}},true);
matchMedia('(max-width:639px)').addEventListener('change',e=>{if(!e.matches)set(false)})}}