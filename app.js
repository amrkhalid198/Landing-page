'use strict';
function scrollToPayment(event) {
  if (event) event.preventDefault();
  const target = document.getElementById('price') || document.getElementById('payment');
  if (target) target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
}
let statusTimer;
function announce(message) {
  const status=document.getElementById('action-status');clearTimeout(statusTimer);
  status.textContent=message;status.hidden=false;
  statusTimer=setTimeout(()=>{status.hidden=true;status.textContent='';},6000);
}
async function copyText(id,button) {
  const text=document.getElementById(id).textContent.trim();let copied=false;
  try {if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);copied=true;}}catch{}
  if(!copied){
    const previous=document.activeElement,field=document.createElement('textarea');
    field.value=text;field.style.cssText='position:fixed;opacity:0;pointer-events:none';
    document.body.append(field);field.select();
    try{copied=document.execCommand('copy')===true;}catch{copied=false;}
    field.remove();previous?.focus({preventScroll:true});
  }
  if(!copied){announce('تعذر النسخ تلقائيًا. انسخ يدويًا: '+text);return;}
  announce('تم نسخ: '+text);
  if(button.classList.contains('copied'))return;
  const original=button.innerHTML;
  button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> COPIED';
  button.classList.add('copied');
  setTimeout(()=>{button.innerHTML=original;button.classList.remove('copied');},2000);
}
(()=>{
  const plans={standard:{name:'Standard',price:900,display:'900 EGP'},vip:{name:'VIP',price:2500,display:'2,500 EGP'}};
  const waUrl=text=>'https://wa.me/'+WHATSAPP_NUMBER+'?text='+encodeURIComponent(text);
  const store={get(){try{return sessionStorage.getItem('bp-selected-plan-v1');}catch{return null;}},set(value){try{sessionStorage.setItem('bp-selected-plan-v1',value);}catch{}}};
  let selectedPlan=null;
  function track(name,metadata={}){
    if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl)return;
    try{fetch('/api/events',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,...metadata}),keepalive:true,credentials:'omit'}).catch(()=>{});}catch{}
  }
  function selectPlan(id){
    if(!Object.hasOwn(plans,id))return;
    selectedPlan=id;store.set(id);const plan=plans[id];
    for(const link of document.querySelectorAll('[data-select-plan]')){
      const active=link.dataset.selectPlan===id;
      const card=link.closest('.plan-card');
      if(active)link.setAttribute('aria-current','true');else link.removeAttribute('aria-current');
      if(card)card.classList.toggle('is-selected',active);
    }
    for(const btn of document.querySelectorAll('[data-quick-plan]')){
      btn.setAttribute('aria-pressed',String(btn.dataset.quickPlan===id));
    }
    const summary=document.getElementById('pay-selected-summary');
    if(summary){
      summary.innerHTML=`الباقة المختارة: <strong>${plan.name}</strong> (<strong class="en-term">${plan.display}</strong>)`;
      summary.classList.add('is-ready');
    }
    document.querySelector('[data-receipt-link]').href=waUrl(`السلام عليكم، عايز أفعّل اشتراكي في Bulletproof Ankle.\nالباقة: ${plan.name}\nالمبلغ: ${plan.price} جنيه\nهرفق إيصال الدفع للمراجعة.`);
  }
  selectPlan(new URLSearchParams(location.search).get('plan')||store.get());
  for(const link of document.querySelectorAll('[data-select-plan]'))link.addEventListener('click',()=>{
    selectPlan(link.dataset.selectPlan);announce(`${plans[selectedPlan].name}: ${plans[selectedPlan].price} EGP`);track('plan_select',{plan:selectedPlan});
  });
  for(const btn of document.querySelectorAll('[data-quick-plan]'))btn.addEventListener('click',()=>{
    selectPlan(btn.dataset.quickPlan);announce(`${plans[selectedPlan].name}: ${plans[selectedPlan].price} EGP`);track('plan_select',{plan:selectedPlan});
  });
  for(const link of document.querySelectorAll('[data-payment-method],[data-receipt-link]'))link.addEventListener('click',event=>{
    if(!selectedPlan){event.preventDefault();announce('اختار Standard أو VIP الأول عشان تتأكد من المبلغ الصحيح.');document.querySelector('[data-select-plan]').focus();return;}
    track(link.hasAttribute('data-receipt-link')?'receipt_click':'payment_click',{plan:selectedPlan,...(link.dataset.paymentMethod?{method:link.dataset.paymentMethod}:{})});
  });

  // Floating WhatsApp FAB & post-hero slim sticky navigation bar
  const fab=document.querySelector('.wa-fab'),payment=document.getElementById('payment'),hero=document.querySelector('.hero');
  const stickyNav=document.getElementById('sticky-nav'),progressBar=document.getElementById('scroll-progress');
  let heroPassed=false,paymentVisible=false;
  const syncFloating=()=>{
    const show=heroPassed&&!paymentVisible;
    if(fab)fab.classList.toggle('is-hidden',!show);
    if(stickyNav){
      stickyNav.classList.toggle('is-visible',show);
      stickyNav.setAttribute('aria-hidden',String(!show));
    }
  };
  syncFloating();
  if('IntersectionObserver'in window){
    if(payment)new IntersectionObserver(entries=>{paymentVisible=entries[0].isIntersecting;syncFloating();},{threshold:0}).observe(payment);
    if(hero)new IntersectionObserver(entries=>{heroPassed=!entries[0].isIntersecting;syncFloating();},{threshold:0.05}).observe(hero);
  }
  if(progressBar){
    let progTick=false;
    const updateProgress=()=>{
      progTick=false;
      const max=document.documentElement.scrollHeight-window.innerHeight;
      const pct=max>0?Math.min(1,Math.max(0,window.scrollY/max)):0;
      progressBar.style.transform=`scaleX(${pct})`;
    };
    addEventListener('scroll',()=>{if(!progTick){progTick=true;requestAnimationFrame(updateProgress);}},{passive:true});
    updateProgress();
  }

  // Accessible dark-themed image lightbox dialog
  if('HTMLDialogElement'in window){
    const dialog=document.createElement('dialog');dialog.id='image-dialog';dialog.setAttribute('aria-label','عرض الصورة بحجم أكبر');
    const close=document.createElement('button');close.type='button';close.className='dialog-close';close.textContent='إغلاق ✕';
    const expanded=document.createElement('img');expanded.id='expanded-image';
    dialog.append(close,expanded);document.body.append(dialog);
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
    let opener;dialog.addEventListener('close',()=>opener?.focus({preventScroll:true}));
    for(const img of document.querySelectorAll('.shot-card img, .proof-frame img')){
      img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-haspopup','dialog');img.style.cursor='zoom-in';img.dataset.imageOpen='';
      const open=()=>{opener=img;expanded.src=img.currentSrc||img.src;expanded.alt=img.alt;dialog.showModal();};
      img.addEventListener('click',open);img.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();open();}});
    }
  }

  // Dunk video play/pause control + reduced-motion respect
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const playSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="7,5 19,12 7,19"/></svg>';
  const pauseSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  for(const btn of document.querySelectorAll('[data-video-toggle]')){
    const video=btn.parentElement?.querySelector('video');
    if(!video)continue;
    let userPaused=false;
    const sync=()=>{
      const paused=video.paused;
      btn.innerHTML=paused?playSvg:pauseSvg;
      btn.setAttribute('aria-pressed',String(paused));
      btn.setAttribute('aria-label',paused?'تشغيل فيديو الدانك':'إيقاف فيديو الدانك مؤقتًا');
    };
    const toggle=()=>{if(video.paused){userPaused=false;const p=video.play();sync();if(p&&p.then)p.then(sync,()=>{});}else{userPaused=true;video.pause();sync();}};
    if(reduceMotion){video.pause();}
    else if('IntersectionObserver'in window){
      new IntersectionObserver(entries=>{
        if(entries[0].isIntersecting&&!userPaused&&video.paused)video.play().catch(()=>{});
      },{threshold:0.25}).observe(video);
    }
    sync();
    btn.addEventListener('click',toggle);
    video.addEventListener('click',toggle);
    video.addEventListener('play',sync);
    video.addEventListener('pause',sync);
  }

  // Fast-scroll-safe GPU scroll reveals
  if(!reduceMotion&&'IntersectionObserver'in window){
    const groups=[
      '.cycle-nodes','.dream-grid','.phases-list','.test-grid',
      '.deliv-grid','.proof-list','.shots-grid','.train-grid','.plans-grid'
    ];
    const items=[];
    for(const sel of groups){
      for(const parent of document.querySelectorAll(sel)){
        Array.from(parent.children).forEach((el,i)=>{
          el.dataset.reveal='';
          el.style.setProperty('--reveal-delay',Math.min(i*45,220)+'ms');
          items.push(el);
        });
      }
    }
    for(const el of document.querySelectorAll('.sec-head,.cycle-closing,.sys-block,.coach-card,.notfor-card,.forme-card')){
      if(!('reveal'in el.dataset)){el.dataset.reveal='';items.push(el);}
    }
    document.documentElement.classList.add('has-motion');
    const pending=new Set(items);
    const reveal=el=>{el.dataset.reveal='in';pending.delete(el);io.unobserve(el);};
    const sweep=()=>{
      const cutoff=window.innerHeight*0.98;
      for(const el of pending){if(el.getBoundingClientRect().top<cutoff)reveal(el);}
      if(!pending.size)removeEventListener('scroll',onScroll);
    };
    let ticking=false;
    const onScroll=()=>{if(ticking)return;ticking=true;requestAnimationFrame(()=>{ticking=false;sweep();});};
    const io=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting||entry.boundingClientRect.top<window.innerHeight)reveal(entry.target);
      }
      if(!pending.size)removeEventListener('scroll',onScroll);
    },{threshold:0.04,rootMargin:'0px 0px -16px 0px'});
    for(const el of items)io.observe(el);
    sweep();
    if(pending.size)addEventListener('scroll',onScroll,{passive:true});
  }
})();
