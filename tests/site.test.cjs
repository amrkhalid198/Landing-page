const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const {createServer}=require('../scripts/preview.cjs');
const ORIGIN='https://landing-page-five-pied-29.vercel.app/';
const PAGES=[
 {lang:'ar',dir:'rtl',path:'',canonical:ORIGIN,plan:'الباقة',amount:'المبلغ',currency:'جنيه',copied:'اتنسخ',manual:'انسخه يدوي',copy:'نسخ'},
 {lang:'en',dir:'ltr',path:'en',canonical:ORIGIN+'en',plan:'Plan',amount:'Amount',currency:'EGP',copied:'Copied',manual:'Copy it by hand',copy:'Copy'}
];
let server,browser,url;
before(async()=>{server=createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));url=process.env.RELEASE_URL||`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch({headless:true,...(process.env.BROWSER_CHANNEL?{channel:process.env.BROWSER_CHANNEL}:{})});});
after(async()=>{await browser?.close();await new Promise(r=>server.close(r));});
async function open(where='',{width=390,...extra}={}){
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',...extra});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(url+where,{waitUntil:'networkidle'});return {context,page,errors};
}
const receipt=async page=>decodeURIComponent(await page.locator('[data-wa=receipt]').getAttribute('href'));

test('both pages have the same structure, links and order',async()=>{
 const shape=async where=>{const {context,page}=await open(where,{javaScriptEnabled:false});try{
  return await page.evaluate(()=>[...document.querySelectorAll('body *')].map(e=>[e.tagName,e.id,e.className.baseVal??e.className,e.matches('[hreflang]')?'':e.getAttribute('href')||e.getAttribute('src')||''].join('|')));
 }finally{await context.close();}};
 assert.deepEqual(await shape('en'),await shape(''));
});

for(const P of PAGES){
 test(`${P.lang}: wording matches the approved copy`,async()=>{
  const {context,page}=await open(P.path,{javaScriptEnabled:false});try{
   const text=await page.evaluate(()=>{const b=document.body.cloneNode(true);b.querySelectorAll('script,style').forEach(e=>e.remove());return b.textContent.replace(/\s+/g,' ').trim();});
   const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'original-copy.json'),'utf8'));
   assert.equal(crypto.createHash('sha256').update(text).digest('hex'),expected.sha256[P.lang]);
   assert.equal(/[—–]/.test(text),false);
   if(P.lang==='en')assert.equal(text.replaceAll('عربي','').match(/[\u0600-\u06ff]/),null);
  }finally{await context.close();}
 });
 test(`${P.lang}: language, sharing metadata and fonts`,async()=>{
  const external=[];const context=await browser.newContext();const page=await context.newPage();
  page.on('request',r=>{if(!r.url().startsWith(url))external.push(r.url());});
  try{
   await page.goto(url+P.path,{waitUntil:'networkidle'});assert.deepEqual(external,[]);
   assert.deepEqual(await page.evaluate(()=>[document.documentElement.lang,document.documentElement.dir]),[P.lang,P.dir]);
   assert.equal(await page.locator('[rel=canonical]').getAttribute('href'),P.canonical);
   assert.equal(await page.locator('[property="og:url"]').getAttribute('content'),P.canonical);
   assert.equal(await page.locator('link[hreflang=en]').getAttribute('href'),ORIGIN+'en');
   for(const s of ['[property="og:image"]','[name="twitter:image"]'])assert.equal(await page.locator(s).getAttribute('content'),ORIGIN+'hero-ankle-aligned.jpg');
   assert.equal((await page.request.get(url+'hero-ankle-aligned.jpg')).status(),200);
   assert.ok(await page.evaluate(()=>document.fonts.check('600 16px "IBM Plex Sans Arabic"')&&document.fonts.check('20px "Bebas Neue"')));
   assert.match(await page.locator('#hero h1').evaluate(e=>getComputedStyle(e).fontFamily),P.lang==='ar'?/^"?Alexandria/:/^"?Bebas Neue/);
   if(P.lang==='ar')assert.ok(await page.evaluate(()=>[...document.fonts].some(f=>/Alexandria/.test(f.family)&&f.status==='loaded')));
   assert.equal(await page.locator('a[href^="http:"]').count(),0);
  }finally{await context.close();}
 });
 test(`${P.lang}: plan choice reaches the receipt, survives reload and is logged`,async()=>{
  const {context,page,errors}=await open(P.path);const events=[];page.on('request',r=>{if(r.url().endsWith('/api/events'))events.push(r.postDataJSON());});try{
   const has=(name,price)=>new RegExp(`${P.plan}: ${name}\\n${P.amount}: ${price} ${P.currency}`);
   assert.match(await receipt(page),has('Standard',900));
   assert.equal(await page.locator('[data-pay=card]').getAttribute('href'),'https://paymob.link/E9YIw');
   await page.locator('[data-plan=vip]').click();assert.match(page.url(),/#pay$/);assert.match(await receipt(page),has('VIP',2500));
   assert.equal(await page.locator('[data-pay=card]').getAttribute('href'),'https://paymob.link/gIAdl');
   await page.reload({waitUntil:'networkidle'});assert.equal(await page.locator('[data-set=vip]').getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('[data-pay=card]').getAttribute('href'),'https://paymob.link/gIAdl');
   await page.locator('[data-set=standard]').click();assert.match(await receipt(page),has('Standard',900));
   assert.equal(await page.locator('[data-pay=card]').getAttribute('href'),'https://paymob.link/E9YIw');
   // the switch above the cards moves between them and does not choose
   await page.locator('[data-go=vip]').click();assert.match(await receipt(page),has('Standard',900));
   await context.route(/paymob|wa\.me/,r=>r.fulfill({body:''}));
   await page.locator('[data-pay=card]').click();await page.locator('[data-wa=receipt]').click();
   assert.deepEqual(events,[{name:'plan_select',plan:'vip'},{name:'plan_select',plan:'standard'},{name:'payment_click',plan:'standard',method:'card'},{name:'receipt_click',plan:'standard'}]);
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 });
 test(`${P.lang}: campaign parameters, plan links and the language link`,async()=>{
  const {context,page}=await open(P.path+'?utm_source=check&plan=vip#plans');try{
   assert.match(page.url(),/utm_source=check&plan=vip#plans$/);assert.ok(await page.evaluate(()=>scrollY>0));
   assert.equal(await page.locator('[data-set=vip]').getAttribute('aria-pressed'),'true');
   await page.locator('#hero .lng').click();await page.waitForLoadState();
   assert.equal(await page.evaluate(()=>document.documentElement.lang),P.lang==='ar'?'en':'ar');
   assert.match(page.url(),/utm_source=check&plan=vip/);
  }finally{await context.close();}
 });
 test(`${P.lang}: every in-page link lands on its section`,async()=>{
  const {context,page,errors}=await open(P.path,{width:1440});try{
   const links=page.locator('a[href^="#"]:not(#skip)');assert.ok(await links.count()>=20);
   for(const a of await links.all()){
    // the top bar is hidden at the top of the page, so follow the link itself instead of a pointer click
    const id=(await a.getAttribute('href')).slice(1);
    await page.evaluate(()=>scrollTo(0,0));await a.evaluate(el=>el.click());
    const [top,atEnd]=await page.evaluate(i=>[document.getElementById(i).getBoundingClientRect().top,scrollY+innerHeight>=document.documentElement.scrollHeight-2],id);
    assert.ok(Math.abs(top)<200||atEnd,`#${id} landed at ${top}`);
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 });
 test(`${P.lang}: copy buttons report success and failure truthfully`,async()=>{
  const {context,page,errors}=await open(P.path);try{
   const wallet=page.locator('[data-copy="01017201075"]'),insta=page.locator('[data-copy="amrkh41462@instapay"]');
   await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{window.copied=t;}}}));
   await wallet.click();assert.equal(await page.evaluate(()=>window.copied),'01017201075');assert.equal(await wallet.textContent(),P.copied);
   for(const mode of ['absent','sync','async']){
    await page.evaluate(mode=>{Object.defineProperty(navigator,'clipboard',{configurable:true,value:mode==='absent'?undefined:{writeText:mode==='sync'?()=>{throw Error('denied');}:async()=>{throw Error('denied');}}});document.execCommand=()=>false;},mode);
    await insta.click();assert.equal(await insta.textContent(),P.manual);
   }
   await page.waitForFunction(t=>document.querySelector('[data-copy="amrkh41462@instapay"]').textContent===t,P.copy);
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 });
 test(`${P.lang}: FAQs work from the keyboard and app screens enlarge`,async()=>{
  const {context,page,errors}=await open(P.path);try{
   assert.equal(await page.locator('#faq details').count(),11);
   for(const d of await page.locator('#faq details').all()){
    const was=await d.evaluate(e=>e.open);await d.locator('summary').focus();
    await page.keyboard.press('Enter');assert.equal(await d.evaluate(e=>e.open),!was);
    await page.keyboard.press('Space');assert.equal(await d.evaluate(e=>e.open),was);
   }
   const shot=page.locator('#inside figure:not([aria-hidden]) .zo').first();
   await shot.focus();await page.keyboard.press('Enter');assert.equal(await page.locator('#inside dialog').evaluate(e=>e.open),true);
   await page.keyboard.press('Escape');assert.equal(await page.locator('#inside dialog').evaluate(e=>e.open),false);
   assert.equal(await shot.evaluate(e=>e===document.activeElement),true);
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 });
 test(`${P.lang}: phases and app screens advance by themselves, the video can be paused`,async()=>{
  const {context,page,errors}=await open(P.path,{width:1440,reducedMotion:'no-preference'});try{
   await page.locator('#how .ph').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   for(const n of [2,3])await page.waitForFunction(n=>document.querySelector(`#how .ph li:nth-child(${n})`).classList.contains('on'),n,{timeout:6000});
   await page.locator('#inside .row').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
   await page.waitForFunction(()=>document.querySelector('#inside .c').textContent==='2',null,{timeout:8000});
   for(const id of ['dunk','football']){
    const video=page.locator(`#${id}`),toggle=page.locator(`#${id} + .pp`);
    await video.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    await page.waitForFunction(i=>!document.getElementById(i).paused,id);
    await toggle.click();assert.equal(await video.evaluate(e=>e.paused),true);
    await toggle.click();await page.waitForFunction(i=>!document.getElementById(i).paused,id);
   }
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 });
 test(`${P.lang}: plan name and price start from the reading side, with EGP on the right of the number`,async()=>{
  for(const width of [390,1440]){
   const {context,page}=await open(P.path,{width});try{
    for(const card of await page.locator('.plan').all()){
     const m=await card.evaluate(c=>{const box=n=>{const r=document.createRange();r.selectNodeContents(n);return r.getBoundingClientRect();},pr=c.querySelector('.pr'),top=c.querySelector('.top').getBoundingClientRect();
      return {top:[top.left,top.right],name:box(c.querySelector('h3').firstChild),num:box(pr.firstChild),cur:box(pr.querySelector('small'))};});
     assert.ok(m.cur.left>=m.num.right-4);
     const edge=P.dir==='rtl'?[m.top[1],m.name.right,m.cur.right]:[m.top[0],m.name.left,m.num.left];
     for(const x of edge.slice(1))assert.ok(Math.abs(x-edge[0])<8,`${width}px ${edge}`);
    }
   }finally{await context.close();}
  }
 });
 test(`${P.lang}: on phones the first screen is all hero, with the bar apart from the title and the button in view`,async()=>{
  for(const [width,height] of [[375,553],[390,664],[430,740]]){
   const {context,page}=await open(P.path,{viewport:{width,height}});try{
    const m=await page.evaluate(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();return {hero:r('#hero').bottom,bar:r('#hero header').bottom,title:r('#hero .wm'),pic:r('#hero .pic').top,btn:r('#hero .btn').bottom};});
    assert.ok(m.hero>=height,`light section shows at ${width}x${height}`);
    assert.ok(m.title.top-m.bar>=10&&m.pic>=m.title.bottom,`crowded at ${width}x${height}: ${JSON.stringify(m)}`);
    if(P.lang==='ar'||width>375)assert.ok(m.btn<=height,`button below the screen at ${width}x${height}`);
   }finally{await context.close();}
  }
 });
 test(`${P.lang}: in-page links glide calmly, and a touch or wheel stops them`,async()=>{
  const {context,page,errors}=await open(P.path,{reducedMotion:'no-preference'});try{
   const cta=page.locator('#hero .btn');
   await cta.click();await page.waitForTimeout(300);
   const early=await page.evaluate(()=>[scrollY,document.getElementById('plans').getBoundingClientRect().top]);
   assert.ok(early[0]>0&&early[1]>1000,`already near the plans after 0.3 s: ${early}`);
   await page.waitForFunction(()=>document.activeElement.id==='plans',null,{timeout:4000});
   assert.match(page.url(),/#plans$/);
   const hTop=await page.evaluate(()=>document.querySelector('#plans .hd h2').getBoundingClientRect().top);
   assert.ok(hTop>=0&&hTop<60,`#plans heading landed at ${hTop}`);
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   await cta.click();await page.waitForTimeout(300);await page.mouse.wheel(0,1);await page.waitForTimeout(300);
   const y=await page.evaluate(()=>scrollY);await page.waitForTimeout(400);assert.ok(Math.abs(await page.evaluate(()=>scrollY)-y)<5);
   assert.deepEqual(errors,[]);
  }finally{await context.close();}
 });
 test(`${P.lang}: contact and payment links work without JavaScript`,async()=>{
  const {context,page}=await open(P.path,{javaScriptEnabled:false});try{
   for(const a of await page.locator('[data-wa]').all())assert.match(await a.getAttribute('href'),/^https:\/\/wa\.me\/201017201075$/);
   assert.deepEqual(await page.locator('[data-pay]').evaluateAll(as=>as.map(a=>a.getAttribute('href'))),['https://accept.paymob.com/payme/behind-the-injury','https://vf.eg/vfcash?id=mt&qrId=AlTpBf','https://ipn.eg/S/amrkh41462/instapay/4ZKucQ']);
   await page.locator('[data-plan=vip]').click();assert.match(page.url(),/#pay$/);
  }finally{await context.close();}
 });
 test(`${P.lang}: all images load and nothing overflows from phone to desktop`,async()=>{
  for(const width of [320,390,768,1024,1440]){
   const {context,page,errors}=await open(P.path,{width});try{
    await page.evaluate(async()=>{for(const i of document.images)if(i.getAttribute('src')){i.loading='eager';await i.decode();}});
    // body clips sideways overflow, so compare the real right and left edges of the text blocks
    const out=await page.evaluate(()=>{const w=document.documentElement.clientWidth;return [...document.querySelectorAll('h1,h2,h3,p,li,.btn,summary')].filter(e=>!e.closest('#inside .row,#bar,dialog')&&e.offsetWidth).filter(e=>{const r=e.getBoundingClientRect();return r.left<-1||r.right>w+1;}).map(e=>e.textContent.trim().slice(0,40));});
    assert.deepEqual(out,[],`overflow at ${width}px`);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(process.env.SCREENSHOT_DIR){fs.mkdirSync(process.env.SCREENSHOT_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,`${P.lang}-${width}.png`),fullPage:true});}
    assert.deepEqual(errors,[]);
   }finally{await context.close();}
  }
 });
}
