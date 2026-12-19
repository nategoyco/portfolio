
// Book a call: Cal.com's calendar, loaded when the section comes near
(()=>{const box=document.getElementById('cal');if(!box)return;const LINK='nate-goyco-ofgbsv/15min';
 let go=()=>{go=null;(function(C,A,L){let p=function(a,ar){a.q.push(ar)};let d=C.document;C.Cal=C.Cal||function(){let cal=C.Cal;let ar=arguments;if(!cal.loaded){cal.ns={};cal.q=cal.q||[];d.head.appendChild(d.createElement('script')).src=A;cal.loaded=true}if(ar[0]===L){const api=function(){p(api,arguments)};const namespace=ar[1];api.q=api.q||[];if(typeof namespace==='string'){cal.ns[namespace]=cal.ns[namespace]||api;p(cal.ns[namespace],ar);p(cal,['initNamespace',namespace])}else p(cal,ar);return}p(cal,ar)}})(window,'https://app.cal.com/embed/embed.js','init');
  const mount=document.createElement('div');mount.className='cal-mount';box.append(mount);
  Cal('init','book',{origin:'https://cal.com'});
  Cal.ns.book('inline',{elementOrSelector:mount,calLink:LINK,config:{layout:'month_view',theme:'light'}});
  Cal.ns.book('ui',{theme:'light',hideEventTypeDetails:false,layout:'month_view'});
  new MutationObserver((m,o)=>{if(mount.querySelector('iframe')){o.disconnect();setTimeout(()=>box.classList.add('on'),700)}}).observe(mount,{childList:true,subtree:true})};
 new IntersectionObserver((es,o)=>{if(es.some(e=>e.isIntersecting)&&go){go();o.disconnect()}},{rootMargin:'100% 0px'}).observe(box)})();
document.querySelectorAll('[data-book]').forEach(a=>a.addEventListener('click',e=>{const t=document.getElementById('book');if(!t)return;e.preventDefault();window.__goto?window.__goto(t):t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}));
