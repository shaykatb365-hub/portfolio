// Visitor insights: a tiny, cookie-free tracker that reports what visitors do on the
// portfolio (case studies opened and how far they got, resume downloads, outbound
// clicks) to /.netlify/functions/track. No IP addresses or personal data are sent.
//
// Per-application links: share the site as  https://<site>/?ref=company-name
// and every event from that visitor is tagged with that ref (kept for 30 days).
//
// To stop counting your own visits, open the site once with ?notrack=1
// (and ?notrack=0 to turn counting back on) in each browser you use.
(function(){
  const ENDPOINT='/.netlify/functions/track';
  const store={
    get(k){try{return localStorage.getItem(k)}catch(e){return null}},
    set(k,v){try{localStorage.setItem(k,v)}catch(e){}},
    del(k){try{localStorage.removeItem(k)}catch(e){}}
  };
  const url=new URL(location.href);

  const nt=url.searchParams.get('notrack');
  if(nt==='1')store.set('pf_notrack','1');
  if(nt==='0')store.del('pf_notrack');
  if(nt!==null){url.searchParams.delete('notrack');history.replaceState(history.state,'',url)}
  if(nt==='1'||store.get('pf_notrack')==='1'||/^(localhost|127\.)/.test(location.hostname)&&!url.searchParams.has('trackdev'))return;

  const clean=s=>String(s||'').toLowerCase().trim().replace(/[^a-z0-9._-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
  const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);

  // Ref: from the URL, else remembered from an earlier visit within 30 days.
  let ref=clean(url.searchParams.get('ref'));
  const DAY=864e5;
  if(ref){store.set('pf_ref',JSON.stringify({ref,at:Date.now()}))}
  else{try{const r=JSON.parse(store.get('pf_ref')||'null');if(r&&Date.now()-r.at<30*DAY)ref=r.ref}catch(e){}}

  let vid=store.get('pf_vid');if(!vid){vid=rid();store.set('pf_vid',vid)}
  const sid=rid();
  const firstVisit=!store.get('pf_seen');store.set('pf_seen','1');

  function send(type,data={}){
    const body=JSON.stringify(Object.assign({type,ref,vid,sid,t:Date.now(),mode:window.pfMode||'freelance'},data));
    try{
      if(navigator.sendBeacon&&navigator.sendBeacon(ENDPOINT,new Blob([body],{type:'application/json'})))return;
    }catch(e){}
    try{fetch(ENDPOINT,{method:'POST',body,headers:{'content-type':'application/json'},keepalive:true}).catch(()=>{})}catch(e){}
  }
  window.pfTrack=send;

  // 1. Page view
  let referrer='';
  try{if(document.referrer){const r=new URL(document.referrer);if(r.hostname!==location.hostname)referrer=r.hostname}}catch(e){}
  // Campaign tags (?utm_source=linkedin&utm_campaign=jobs...), visit number, language,
  // time zone and screen size. Nothing here identifies a person.
  const utm=['source','medium','campaign'].map(k=>clean(url.searchParams.get('utm_'+k))).join('|').replace(/^\|+$/,'');
  const visits=(parseInt(store.get('pf_visits')||'0',10)||0)+1;store.set('pf_visits',String(visits));
  let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
  send('pageview',{referrer,firstVisit,project:url.searchParams.get('project')||'',w:innerWidth,sh:screen.height,utm,visits,lang:(navigator.language||'').slice(0,12),tz,page:location.pathname,wd:navigator.webdriver?1:0});
  // Real input (tap, click, key, wheel). Link scanners and bots never produce any.
  let acts=0;['pointerdown','keydown','wheel','touchstart'].forEach(t=>addEventListener(t,()=>{acts++},{passive:true,capture:true}));

  // Home page: how far down people scroll and which sections they actually see.
  let maxScroll=0;const seen=new Set();
  addEventListener('scroll',()=>{const max=document.documentElement.scrollHeight-innerHeight;if(max>0){const d=Math.min(100,Math.round(scrollY/max*100));if(d>maxScroll)maxScroll=d}},{passive:true});
  if('IntersectionObserver' in window){
    // A section counts as reached once it fills the middle of the screen (works for sections taller than the screen too).
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){seen.add(e.target.id);io.unobserve(e.target)}}),{rootMargin:'-45% 0px -45% 0px'});
    ['work','services','career','about','reviews','faq','contact'].forEach(id=>{const el=document.getElementById(id);if(el)io.observe(el)});
  }
  // Time the tab was actually in front of them (not just open in the background).
  let engaged=0,since=document.visibilityState==='visible'?Date.now():0;
  // First interaction with the contact form (shows interest even without sending).
  const cf=document.getElementById('contactForm');
  // Counted on the first typed character, not on focus: some link scanners focus form fields.
  if(cf)cf.addEventListener('input',()=>send('contact_start'),{once:true});

  // 2. Case studies: open, how far they got, how long they stayed
  const overlay=document.getElementById('caseOverlay');
  const scroller=document.getElementById('caseScroll');
  let current=null;
  function caseId(){try{return typeof activeCaseId!=='undefined'&&activeCaseId?activeCaseId:null}catch(e){return null}}
  // Case-study pages (/work/<slug>/) are measured like the popup: the page itself is the case.
  const pageId=document.body&&document.body.dataset.project||'';
  const pageMedia=pageId?document.querySelector('.wp-media'):null;
  const mediaEl=()=>pageMedia||document.getElementById('caseMedia');
  const inMedia=sel=>{const m=mediaEl();return m?[...m.querySelectorAll(sel)]:[]};
  const caseRoot=()=>pageMedia?null:scroller;
  function openCurrent(id,silent){
    const media=mediaEl();
    const layout=pageMedia?'page':(media&&media.dataset.layout)||'';
    current={id,layout,start:Date.now(),depth:0,maxSlide:0,slides:0,video:0,used:new Set(),tabs:0,zooms:0,chapters:new Set(),nChapters:0};
    if(!silent)send('case_open',{project:id,layout});
    // Interactive screens (chapters layout): how many of them scrolled into view
    const chs=inMedia('.case-chapter');
    current.nChapters=chs.length;
    if(chs.length&&'IntersectionObserver' in window){
      const c=current;
      c.cio=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)c.chapters.add(chs.indexOf(e.target))}),{root:caseRoot(),threshold:.4});
      chs.forEach(s=>c.cio.observe(s));
    }
    // Slides seen (Hoomanely-style decks)
    const slides=inMedia('.case-slide');
    current.slides=slides.length;
    if(slides.length&&'IntersectionObserver' in window){
      const c=current;
      c.io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){const n=slides.indexOf(e.target)+1;if(n>c.maxSlide)c.maxSlide=n}}),{root:caseRoot(),threshold:.5});
      slides.forEach(s=>c.io.observe(s));
    }
    // Walkthrough video progress
    const v=inMedia('video')[0];
    if(v){
      const c=current;
      v.addEventListener('play',()=>{if(!c.video){c.video=1;if(!pageMedia)send('video_play',{project:c.id})}});
      v.addEventListener('timeupdate',()=>{if(v.duration){const p=Math.floor(v.currentTime/v.duration*4)*25;if(p>c.video)c.video=p}});
    }
  }
  function closeCurrent(){
    if(!current)return;
    const c=current;current=null;
    if(c.io)c.io.disconnect();
    if(c.cio)c.cio.disconnect();
    send('case_close',{project:c.id,layout:c.layout,seconds:Math.round((Date.now()-c.start)/1000),depth:c.depth,maxSlide:c.maxSlide,slides:c.slides,video:c.video>1?c.video:(c.video?1:0),sliders:c.used.size,tabs:c.tabs,zooms:c.zooms,chapters:c.chapters.size,nChapters:c.nChapters});
  }
  if(scroller)scroller.addEventListener('scroll',()=>{
    if(!current)return;
    const max=scroller.scrollHeight-scroller.clientHeight;
    const d=max>0?Math.min(100,Math.round(scroller.scrollTop/max*100)):100;
    if(d>current.depth)current.depth=d;
  },{passive:true});
  if(pageMedia){
    addEventListener('scroll',()=>{
      if(!current)return;
      const max=document.documentElement.scrollHeight-innerHeight;
      const d=max>0?Math.min(100,Math.round(scrollY/max*100)):100;
      if(d>current.depth)current.depth=d;
    },{passive:true});
    // YouTube on a page: count the play in the case summary too (work.js sends video_play).
    document.addEventListener('click',e=>{if(current&&e.target.closest('.case-yt-play')&&!current.video)current.video=1},true);
    openCurrent(pageId);
  }
  if(overlay){
    let wasOpen=overlay.classList.contains('open');
    new MutationObserver(()=>{
      const open=overlay.classList.contains('open');
      const id=caseId();
      if(open&&(!wasOpen||(current&&id&&current.id!==id))){closeCurrent();if(id)setTimeout(()=>openCurrent(id),0)}
      if(!open&&wasOpen)closeCurrent();
      wasOpen=open;
    }).observe(overlay,{attributes:true,attributeFilter:['class']});
    // A shared ?project= link opens the case on load, before this observer existed.
    if(wasOpen&&caseId())openCurrent(caseId());
  }
  // Before/after sliders, screen tabs and enlarged slides inside a case study.
  // Each slider is reported once per case visit (the first drag), tabs and zooms every time.
  document.addEventListener('input',e=>{
    const inp=e.target.closest&&e.target.closest('.cmp-frame input');if(!inp||!current)return;
    const label=(inp.getAttribute('aria-label')||'').split(':')[0];
    if(current.used.has(label))return;current.used.add(label);
    send('interact',{project:current.id,layout:current.layout,detail:'slider:'+label});
  },true);
  document.addEventListener('click',e=>{
    if(!current)return;
    const tab=e.target.closest('[data-cmp-tab]');
    if(tab){current.tabs++;return send('interact',{project:current.id,layout:current.layout,detail:'tab:'+tab.textContent.trim()})}
    const sl=e.target.closest('.case-slide');
    if(sl&&mediaEl()&&mediaEl().contains(sl)){current.zooms++;const n=inMedia('.case-slide').indexOf(sl)+1;send('interact',{project:current.id,layout:current.layout,detail:'zoom:slide '+n})}
  },true);
  // Category browsing
  document.addEventListener('click',e=>{
    const cat=e.target.closest('[data-cat]');
    if(cat)send('category',{detail:cat.dataset.cat});
  },true);

  // 3. Resume, certificates and outbound clicks
  document.addEventListener('click',e=>{
    const el=e.target.closest('a,button');if(!el)return;
    const id=el.id||'';
    const href=el.getAttribute('href')||'';
    const where=current?current.id:'';
    if(/^resumeTrigger/.test(id))return send('resume_open',{detail:id.replace('resumeTrigger','').toLowerCase()||'nav'});
    if(/^certsTrigger/.test(id))return send('certs_open');
    if(el.matches('a[download]')&&/resume/i.test(href))return send('resume_download');
    if(el.matches('a[download]'))return send('cert_download',{detail:href.split('/').pop()});
    if(id==='caseShare')return send('share',{project:where});
    if(el.matches('[data-contact-open]'))return send('contact_open',{project:where,detail:el.dataset.contactFrom||(where?'case':'page')});
    if(/^mailto:/i.test(href))return send('click',{detail:'email',project:where});
    if(/behance\.net/i.test(href))return send('click',{detail:'behance',project:where});
    if(/linkedin\.com/i.test(href))return send('click',{detail:'linkedin',project:where});
    if(/^https?:/i.test(href)){try{const h=new URL(href).hostname;if(h!==location.hostname)return send('click',{detail:h,project:where})}catch(_){}}
    // Service cards: which proof project people open from which service.
    if(el.matches('a[data-case]')){const svc=(el.closest('.service-card')?.querySelector('h3')?.textContent||'').trim();return send('service_click',{project:el.dataset.case,detail:svc})}
    // Everything else people click (nav links, buttons, toggles), by label.
    if(el.closest('#contactForm,#reviewForm .review-form-grid'))return;
    const label=(el.dataset.track||el.getAttribute('aria-label')||el.textContent||id||href).replace(/\s+/g,' ').trim().slice(0,50);
    if(label)send('ui',{detail:label,project:where});
  },true);
  // FAQ questions opened.
  document.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('.faq-item')&&d.open)send('faq_open',{detail:(d.querySelector('summary')?.textContent||'').trim().slice(0,80)})},true);

  // 4. Time on site (sent when the tab is hidden or closed)
  const started=Date.now();let lastSent=0;
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState!=='hidden'){
      since=Date.now();
      // Back on the tab with a case study still open: keep measuring it.
      if(!current&&overlay&&overlay.classList.contains('open')&&caseId())openCurrent(caseId(),true);
      if(!current&&pageMedia)openCurrent(pageId,true);
      return;
    }
    closeCurrent();
    if(since){engaged+=Date.now()-since;since=0}
    const s=Math.round((Date.now()-started)/1000);
    if(s-lastSent>=5){lastSent=s;send('leave',{seconds:s,engaged:Math.round(engaged/1000),depth:maxScroll,acts,detail:[...seen].join(',')})}
  });

  // Closing or leaving a case-study page (some browsers skip visibilitychange on unload).
  addEventListener('pagehide',closeCurrent);

  // Expose the ref so the contact form can attach it to inquiries.
  window.pfRef=ref;
})();
