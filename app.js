'use strict';
// Shared by index.html (Arabic) and en.html (English).
// After changing the number here, change the wa.me links in both pages too: they are the fallback without JavaScript.
const WHATSAPP_NUMBER='201017201075';
const tx=(ar,en)=>document.documentElement.lang==='en'?en:ar;
// Aggregate interaction logs only, see api/events.js
function track(name,data){
  if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return;
  try{fetch('/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,...data}),keepalive:true,credentials:'omit'}).catch(()=>{})}catch{}
}
// the language link keeps campaign parameters
if(location.search)for(const a of document.querySelectorAll('a[hreflang]'))a.search=location.search;

// Links inside the page glide at an even, calm pace (the browser's own smooth scroll rushes long distances).
// Any touch, wheel or key press hands the page straight back to the visitor.
{
const calm=matchMedia('(prefers-reduced-motion:reduce)');let raf=0;
const to=y=>scrollTo({top:y,behavior:'instant'});
const stop=()=>{cancelAnimationFrame(raf);raf=0};
for(const n of['wheel','touchstart','keydown','mousedown'])addEventListener(n,stop,{passive:true});
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]:not(#skip)');if(!a||calm.matches||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const el=document.getElementById(a.hash.slice(1));if(!el)return;
  e.preventDefault();stop();
  const from=scrollY;
  const goal=()=>{const y=scrollY;el.scrollIntoView({behavior:'instant'});const g=scrollY;to(y);return g};
  const end=goal(),time=Math.min(1300,320+Math.sqrt(Math.abs(end-from))*11);
  if(location.hash!==a.hash)history.pushState(null,'',a.hash);
  let t0;const tick=t=>{t0??=t;const p=Math.min(1,(t-t0)/time);
    if(p<1){to(from+(end-from)*(1-Math.cos(Math.PI*p))/2);raf=requestAnimationFrame(tick)}
    else{raf=0;to(goal());if(!el.hasAttribute('tabindex'))el.tabIndex=-1;el.focus({preventScroll:true})}};
  raf=requestAnimationFrame(tick);
});
}

// ---- top of the page: bar, loop, results video ----
{
const $=s=>document.querySelector(s),bar=$('#bar'),nav=bar.querySelector('nav'),seen={};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* bar: after the hero, away while prices or payment are on screen */
const vis=new IntersectionObserver(es=>{es.forEach(e=>seen[e.target.id]=e.isIntersecting);bar.classList.toggle('on',!seen.hero&&!seen.plans&&!seen.pay)},{rootMargin:'-116px 0px -15% 0px'});
['hero','plans','pay'].forEach(i=>{const e=document.getElementById(i);e&&vis.observe(e)});
/* current section */
const of={hero:'',loop:'',results:'results',how:'how',inside:'how',coach:'',fit:'fit',plans:'plans',pay:'plans',faq:'faq',close:''};
const cur=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;
nav.querySelectorAll('a').forEach(a=>{const on=a.hash==='#'+of[e.target.id];on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current');
if(on){const r=a.getBoundingClientRect(),n=nav.getBoundingClientRect();nav.scrollBy({left:r.left+r.width/2-n.left-n.width/2,behavior:calm?'auto':'smooth'})}})}),{rootMargin:'-40% 0px -59% 0px'});
Object.keys(of).forEach(i=>{const e=document.getElementById(i);e&&cur.observe(e)});
/* loop runner */
{const tr=$('#loop .track'),ol=tr.querySelector('ol'),li=[...ol.children],[base,on]=tr.querySelectorAll('.path>path'),g=tr.querySelector('.path g');let len=0,at=[],rad=33,raf=0,t0=0,see=false;
const ltr=document.documentElement.dir==='ltr';
const build=()=>{const R=tr.getBoundingClientRect(),c=li.map(l=>{const r=l.firstElementChild.getBoundingClientRect(),x=r.left+r.width/2-R.left;return[ltr?R.width-x:x,r.top+r.height/2-R.top]}),W=R.width,H=R.height,r=34;rad=li[0].firstElementChild.offsetWidth/2||33;let d,run;
if(innerWidth<768){const x=c[0][0],y=c[0][1],l=2,b=H-1,t=2;d=`M${x} ${y}V${b-r}Q${x} ${b} ${x-r} ${b}H${l+r}Q${l} ${b} ${l} ${b-r}V${t+r}Q${l} ${t} ${l+r} ${t}H${x-r}Q${x} ${t} ${x} ${t+r}V${y}`;run=c.map(p=>p[1]-y)}
else{const x=c[0][0],y=c[0][1],e=c[4][0],b=H-1,l=2,q=W-2;d=`M${x} ${y}H${l+r}Q${l} ${y} ${l} ${y+r}V${b-r}Q${l} ${b} ${l+r} ${b}H${q-r}Q${q} ${b} ${q} ${b-r}V${y+r}Q${q} ${y} ${q-r} ${y}H${x}`;run=c.map(p=>x-p[0])}
base.setAttribute('d',d);on.setAttribute('d',d);len=base.getTotalLength();at=run;on.style.strokeDasharray=len;draw(calm?at[4]/len:rad/len)};
const draw=p=>{const s=p*len,a=base.getPointAtLength(Math.max(0,s-2)),z=base.getPointAtLength(Math.min(len,s+2));on.style.strokeDashoffset=len-s;
g.setAttribute('transform',`translate(${(a.x+z.x)/2} ${(a.y+z.y)/2}) rotate(${Math.atan2(z.y-a.y,z.x-a.x)*180/Math.PI})`);
let k=-1;at.forEach((v,i)=>{if(s>=v-30)k=i});li.forEach((l,i)=>{l.classList.toggle('lit',i<=k);l.classList.toggle('now',i===k&&s<at[k]+rad+26)})};
/* 0-65% of the lap passes the five stops, 65-100% returns straight to stop 1 and resets immediately with zero pause */
const tick=n=>{if(!see){raf=0;return}t0||=n;const q=((n-t0)%8000)/8000,s0=rad,s1=Math.max(at[4],len-rad),m=at[4];const s=q<.65?s0+(m-s0)*q/.65:m+(s1-m)*(q-.65)/.35;draw(s/len);raf=requestAnimationFrame(tick)};
new ResizeObserver(build).observe(tr);document.fonts?.ready.then(build);
if(!calm)new IntersectionObserver(e=>{see=e[e.length-1].isIntersecting;if(see&&!raf){t0=0;raf=requestAnimationFrame(tick)}},{threshold:.15}).observe(tr)}
/* results videos */
for(const v of document.querySelectorAll('#results video')){
  const b=v.parentElement.querySelector('.pp');let stop=calm;v.muted=true;
  const play=()=>{const p=v.play();p&&p.catch(()=>{})};
  const ui=()=>{b.classList.toggle('playing',!v.paused);b.setAttribute('aria-label',v.paused?tx('شغّل الفيديو','Play the video'):tx('وقّف الفيديو','Pause the video'))};
  v.addEventListener('play',ui);v.addEventListener('pause',ui);
  b.addEventListener('click',()=>{if(v.paused){stop=false;play()}else{stop=true;v.pause()}});
  new IntersectionObserver(es=>{const e=es[es.length-1];if(!e.isIntersecting)v.pause();else if(!stop)play()},{threshold:.35}).observe(v);
}
}

// ---- app screens and the four phases ----
{
const s=document.getElementById('inside'),r=s.querySelector('.row'),f=[...r.children],b=[...s.querySelectorAll('[data-d]')],d=s.querySelector('dialog'),p=s.querySelector('.pan'),im=p.firstElementChild;
const N=f.length,rm=matchMedia('(prefers-reduced-motion:reduce)'),pp=s.querySelector('.pp');
// three copies of the slides, so the row has no end
for(const at of['prepend','append'])r[at](...f.map(x=>{const c=x.cloneNode(true);c.setAttribute('aria-hidden','true');c.querySelector('.zo').tabIndex=-1;return c}));
const step=()=>f[0].offsetWidth+16,way=getComputedStyle(r).direction==='rtl'?-1:1,at=()=>Math.round(way*r.scrollLeft/step());
const jump=i=>{r.scrollTo({left:way*i*step(),behavior:'instant'})};
let off=rm.matches,seen=false,over=false,down=false,key=false,next,idle;
// every picture stays 2.8 s, then the next one slides in
const plan=()=>{clearTimeout(next);if(!off&&seen&&!over&&!down&&!key&&!d.open)next=setTimeout(()=>go(1),2800)};
const go=n=>{clearTimeout(next);r.scrollTo({left:way*(at()+n)*step(),behavior:rm.matches?'instant':'smooth'});rest()};
const rest=()=>{clearTimeout(idle);idle=setTimeout(()=>{if(down)return;const i=at();if(i<N||i>=2*N)jump(i<N?i+N:i-N);s.querySelector('.c').textContent=i%N+1;plan()},160)};
const label=()=>{pp.setAttribute('aria-label',off?tx('شغّل الحركة','Start the slides'):tx('وقّف الحركة','Pause the slides'));pp.classList.toggle('off',off)};
new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;plan()},{threshold:.3}).observe(r);
r.addEventListener('scroll',rest,{passive:true});
r.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){over=true;plan()}});r.addEventListener('pointerleave',()=>{over=false;plan()});
r.addEventListener('touchstart',()=>{down=true;plan()},{passive:true});for(const n of['touchend','touchcancel'])r.addEventListener(n,()=>{down=false;rest()},{passive:true});
r.addEventListener('focusin',e=>{key=e.target.matches(':focus-visible');plan()});r.addEventListener('focusout',()=>{key=false;plan()});
let i0=N;r.addEventListener('scrollend',()=>{i0=at()});addEventListener('resize',()=>{jump(i0)});
pp.addEventListener('click',()=>{off=!off;label();plan()});
b.forEach(e=>e.addEventListener('click',()=>go(+e.dataset.d)));
jump(N);label();
r.addEventListener('keydown',e=>{const n={ArrowLeft:-way,ArrowRight:way}[e.key];if(n){e.preventDefault();go(n)}});
let sb;r.addEventListener('click',e=>{const z=e.target.closest('.zo');if(!z)return;const i=z.querySelector('img');im.src=i.src;im.alt=i.alt;im.width=i.getAttribute('width');im.height=i.getAttribute('height');s.querySelector('#zt').textContent=z.dataset.z;
sb=document.documentElement.style.overflow;document.documentElement.style.overflow='hidden';d.showModal();plan();p.scrollTop=0;const from=im.offsetWidth*(i.style.objectPosition.startsWith('100')?0:i.style.objectPosition.startsWith('0')?.25:.14);p.scrollLeft=way<0?-from:p.scrollWidth-p.clientWidth-from});
s.querySelector('.x').addEventListener('click',()=>d.close());
d.addEventListener('close',()=>{document.documentElement.style.overflow=sb||'';plan()});
const how=document.querySelector('#how .ph'),ph=[...how.children];let now=0,go4,vis4=false,hov4=false;
const open4=i=>{now=i;ph.forEach((l,k)=>{l.classList.toggle('on',k===i);l.firstElementChild.setAttribute('aria-pressed',k===i)})};
// next phase every 3 s; a tap keeps the chosen one for 9 s
const run4=(wait=3000)=>{clearTimeout(go4);if(!rm.matches&&vis4&&!hov4)go4=setTimeout(()=>{open4((now+1)%ph.length);run4()},wait)};
ph.forEach((l,i)=>l.firstElementChild.addEventListener('click',()=>{open4(i);run4(9000)}));
how.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hov4=true;run4()}});how.addEventListener('pointerleave',()=>{hov4=false;run4()});
how.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible')){hov4=true;run4()}});how.addEventListener('focusout',()=>{hov4=false;run4()});
new IntersectionObserver(e=>{vis4=e[e.length-1].isIntersecting;run4()},{threshold:.5}).observe(how);
}

// ---- plans and payment ----
{
const D=document,$=s=>D.querySelector(s),$$=s=>[...D.querySelectorAll(s)];
const PL={standard:{n:'Standard',p:900,t:tx('900 جنيه','900 EGP'),card:'https://paymob.link/E9YIw'},vip:{n:'VIP',p:2500,t:tx('2,500 جنيه','2,500 EGP'),card:'https://paymob.link/gIAdl'}},KEY='bp-selected-plan-v1';
const has=k=>Object.hasOwn(PL,k||'');
let cur='standard',tm;
const say=t=>{$('#say').textContent=t};
const wa=t=>'https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(t);
function render(){
  const p=PL[cur];
  $('#pay .tog').dataset.on=cur;
  for(const b of $$('[data-set]'))b.setAttribute('aria-pressed',b.dataset.set===cur);
  const card=$('[data-pay=card]');if(card)card.href=p.card;
  const plan=tx(`\nالباقة: ${p.n}\nالمبلغ: ${p.p} جنيه`,`\nPlan: ${p.n}\nAmount: ${p.p} EGP`);
  const T={
    receipt:tx(`السلام عليكم، عايز أفعّل اشتراكي في Bulletproof Ankle.${plan}\nهرفق إيصال الدفع للمراجعة.`,`Hello, I would like to activate my Bulletproof Ankle subscription.${plan}\nI am attaching the payment receipt.`),
    help:tx('السلام عليكم، عندي مشكلة في الدفع لبرنامج Bulletproof Ankle.','Hello, I have a problem paying for the Bulletproof Ankle program.')+plan,
    ask:tx('السلام عليكم، محتار بين باقة Standard وباقة VIP في Bulletproof Ankle. دي حالتي: ','Hello, I am not sure whether to choose Standard or VIP in Bulletproof Ankle. My situation: '),
    gen:tx('السلام عليكم، عايز أعرف Bulletproof Ankle مناسب ليا ولا لأ، وأنهي باقة أنسب. دي حالتي: ','Hello, I would like to know if Bulletproof Ankle is right for me, and which plan fits best. My situation: ')
  };
  for(const a of $$('[data-wa]'))a.href=wa(T[a.dataset.wa]);
}
function choose(k){if(!has(k))return;clearTimeout(tm);$('#receipt').classList.remove('go');cur=k;try{sessionStorage.setItem(KEY,k)}catch{}render();say(tx(`باقتك ${PL[k].n}، المطلوب ${PL[k].t}`,`Your plan is ${PL[k].n}, ${PL[k].t} to pay`));track('plan_select',{plan:k})}
async function copy(b){
  const t=b.dataset.copy;let ok=false;
  try{await navigator.clipboard.writeText(t);ok=true}catch{
    const a=D.createElement('textarea');a.value=t;a.readOnly=true;a.style.cssText='position:fixed;top:0;opacity:0';D.body.append(a);a.select();try{ok=D.execCommand('copy')}catch{}a.remove();b.focus({preventScroll:true})}
  if(!ok){const n=b.parentNode.querySelector('small');getSelection().selectAllChildren(n)}
  b.textContent=ok?tx('اتنسخ','Copied'):tx('انسخه يدوي','Copy it by hand');b.classList.toggle('ok',ok);say(b.textContent);
  clearTimeout(b._t);b._t=setTimeout(()=>{b.textContent=tx('نسخ','Copy');b.classList.remove('ok')},2000);
}
// the plans switch only moves between the two cards, it does not choose
const see=k=>{$('#plans .tog').dataset.on=k;for(const b of $$('[data-go]'))b.setAttribute('aria-pressed',b.dataset.go===k)};
let jump=0;
$('#plans .tog').addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const k=b.dataset.go;jump=Date.now()+900;see(k);$(`[data-card=${k}]`).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});
const io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting&&Date.now()>jump)see(e.target.dataset.card)},{rootMargin:'-50% 0px -50% 0px'});
for(const c of $$('[data-card]'))io.observe(c);
see('standard');
D.addEventListener('click',e=>{
  const b=e.target.closest('[data-plan],[data-set],[data-copy],[data-pay],[data-wa=receipt]');if(!b)return;
  if(b.dataset.plan)choose(b.dataset.plan); // the link itself then goes to #pay
  else if(b.dataset.set)choose(b.dataset.set);
  else if(b.dataset.copy)copy(b);
  else if(b.dataset.wa)track('receipt_click',{plan:cur});
  else{track('payment_click',{plan:cur,method:b.dataset.pay});clearTimeout(tm);tm=setTimeout(()=>{const r=$('#receipt');r.classList.add('go');r.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},900)}
});
// a link such as /?plan=vip opens with that plan, otherwise the last choice in this tab
const Q=new URLSearchParams(location.search).get('plan');
try{const s=has(Q)?Q:sessionStorage.getItem(KEY);if(has(s))cur=s}catch{if(has(Q))cur=Q}
render();
}
