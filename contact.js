// Contact form: submitted to Netlify Forms (saved in the Netlify dashboard and
// emailed to you if notifications are on). Sent in the background so the visitor
// stays on the page; falls back to a normal form post if JavaScript fails.
(function(){
  const form=document.getElementById('contactForm');if(!form)return;
  const status=document.getElementById('contactStatus'),btn=document.getElementById('contactSend'),ref=document.getElementById('contactRef');
  if(ref&&window.pfRef)ref.value=window.pfRef;

  // The form lives in an overlay. "Let's talk", the Contact nav link and the
  // "Write a message" button all open it, on desktop and mobile.
  const overlay=document.getElementById('contactOverlay'),slot=document.getElementById('contactSlot'),home=document.createComment('contact-form-home');let lastFocus=null;
  // One form: it sits open in the Contact section and moves into the overlay while that is open.
  form.parentNode.insertBefore(home,form);
  function open(){if(!overlay)return;lastFocus=document.activeElement;if(slot)slot.appendChild(form);overlay.classList.add('open');overlay.setAttribute('aria-hidden','false');document.body.classList.add('lock');
    if(matchMedia('(hover:hover) and (pointer:fine)').matches)setTimeout(()=>{const f=form.querySelector('input[name=name]');if(f)f.focus({preventScroll:true})},260)}
  function close(){if(!overlay||!overlay.classList.contains('open'))return;overlay.classList.remove('open');overlay.setAttribute('aria-hidden','true');setTimeout(()=>{if(!overlay.classList.contains('open'))home.parentNode.insertBefore(form,home)},320);
    if(!document.querySelector('.case-overlay.open,.resume-overlay.open'))document.body.classList.remove('lock');if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true})}
  window.pfOpenContact=open;
  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-contact-open],a[href="#contact"]');if(t&&overlay&&overlay.contains(t))return;
    if(t){e.preventDefault();const tp=t.dataset&&t.dataset.topic,sel=form.querySelector('select[name=topic]');if(tp&&sel)sel.value=tp;open();return}
    if(e.target.closest('[data-contact-close]'))close();
  });
  // Escape closes only the contact form when it sits on top of a project page.
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&overlay&&overlay.classList.contains('open')){e.stopImmediatePropagation();e.preventDefault();close()}},true);
  const q=new URLSearchParams(location.search);
  if(q.get('sent')==='1'&&status){status.textContent='Thanks! Your message is on its way.';status.className='contact-form-status ok';open()}
  else if(location.hash==='#contact'||q.get('contact')==='1')open();
  // Optional attachment: one file, max 8 MB (Netlify's limit per submission).
  const file=document.getElementById('contactFile'),fname=document.getElementById('contactFileName'),fclear=document.getElementById('contactFileClear');
  const MAXB=8*1024*1024;
  function fileUI(){const f=file&&file.files[0];if(!fname)return;
    if(f&&f.size>MAXB){file.value='';fname.textContent='Too big, keep it under 8 MB';fclear.hidden=true;file.closest('label').classList.add('bad');return}
    file.closest('label').classList.remove('bad');fname.textContent=f?`${f.name} · ${(f.size/1048576).toFixed(1)} MB`:'Attach a file';fclear.hidden=!f;file.closest('label').classList.toggle('has',!!f)}
  if(file){file.addEventListener('change',fileUI);fclear.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();file.value='';fileUI()})}
  // Unsent drafts: what they've typed is saved a few seconds after they stop typing
  // (and when they leave), so a message that never gets sent isn't lost. The note
  // under the Send button says so. Not on localhost or with ?notrack=1.
  const draft=(()=>{
    let off=false;try{off=localStorage.getItem('pf_notrack')==='1'||/^(localhost|127\.)/.test(location.hostname)&&!/[?&]trackdev/.test(location.search)}catch(e){}
    if(off)return{save(){},sent(){}};
    let id='';try{id=sessionStorage.getItem('pf_draft')||''}catch(e){}
    if(!id){id=Math.random().toString(36).slice(2,10)+Date.now().toString(36);try{sessionStorage.setItem('pf_draft',id)}catch(e){}}
    let last='',t=0,typed=false;
    const post=body=>{const s=JSON.stringify(body);try{if(navigator.sendBeacon&&navigator.sendBeacon('/api/draft',new Blob([s],{type:'application/json'})))return}catch(e){}fetch('/api/draft',{method:'POST',body:s,headers:{'content-type':'application/json'},keepalive:true}).catch(()=>{})};
    function save(){if(!typed)return;const f=new FormData(form),v=k=>String(f.get(k)||'').trim();
      const d={id,name:v('name'),email:v('email'),company:v('company'),topic:v('topic'),message:v('message'),ref:window.pfRef||'',mode:window.pfMode||'freelance',page:location.pathname};
      if(!/.+@.+\..+/.test(d.email)&&d.message.length<20)return;
      const k=JSON.stringify(d);if(k===last)return;last=k;post(d)}
    form.addEventListener('input',e=>{if(e.target.type==='file')return;typed=true;clearTimeout(t);t=setTimeout(save,3000)});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){clearTimeout(t);save()}});
    return{save,sent(){clearTimeout(t);if(last)post({id,sent:true});typed=false;last='';id=Math.random().toString(36).slice(2,10)+Date.now().toString(36);try{sessionStorage.setItem('pf_draft',id)}catch(e){}}};
  })();
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(!form.reportValidity())return;
    btn.disabled=true;status.className='contact-form-status';status.textContent='Sending…';
    try{
      const res=await fetch('/',{method:'POST',body:new FormData(form)}); // multipart, so the attachment goes too
      if(!res.ok)throw new Error(res.status);
      form.reset();fileUI();if(ref&&window.pfRef)ref.value=window.pfRef;
      status.textContent='Thanks! Your message is on its way. I’ll get back to you soon.';status.className='contact-form-status ok';
      if(window.pfTrack)window.pfTrack('contact_sent');
      draft.sent();
    }catch(err){
      status.innerHTML='Sorry, that didn’t go through. Please email <a href="mailto:shaikatb365@gmail.com">shaikatb365@gmail.com</a>.';status.className='contact-form-status err';
    }finally{btn.disabled=false}
  });
})();
// Phone quick-action buttons forward to the existing resume / certificate triggers.
document.addEventListener('click',e=>{const b=e.target.closest('.m-fab[data-proxy]');if(b){const t=document.getElementById(b.dataset.proxy);if(t)t.click()}});
// Service cards link to the projects that prove them: open the case in place (the ?project= link is the no-JS fallback).
document.addEventListener('click',e=>{const a=e.target.closest('a[data-case]');if(a&&typeof openCase==='function'&&!e.metaKey&&!e.ctrlKey){e.preventDefault();openCase(a.dataset.case)}});
// Service icons animate only while their card is on screen.
(function(){const cards=document.querySelectorAll('.service-card');if(!cards.length)return;if(!('IntersectionObserver'in window)){cards.forEach(c=>c.classList.add('in'));return}
  const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('in',e.isIntersecting)),{threshold:.25});cards.forEach(c=>io.observe(c))})();
// Recruiter version: take the freelance pitch out of the page entirely (not just hidden),
// and lead the contact form with "Full-time role".
(function(){if(window.pfMode!=='recruiter')return;
  document.querySelectorAll('[data-mode="client"]').forEach(el=>el.remove());
  const sel=document.querySelector('#contactForm select[name=topic]');
  if(sel){const ft=[...sel.options].find(o=>o.text==='Full-time role');if(ft)sel.insertBefore(ft,sel.options[1])}
  if(sel){const fl=[...sel.options].find(o=>o.text==='Freelance project');if(fl)fl.remove()}
  const ld=document.getElementById('schema');if(ld)ld.remove();
})();

// Phones: services and reviews are swipeable rows; dots under each show which card is in view.
// window.pfDots(row) can be called again after a row's cards change (reviews load later).
window.pfDots=function(g){
  if(!g)return;let dots=g.nextElementSibling;
  if(!dots||!dots.classList.contains('svc-dots')){dots=document.createElement('div');dots.className='svc-dots';dots.setAttribute('aria-hidden','true');g.after(dots)}
  const cards=[...g.children];dots.innerHTML=cards.length>1?cards.map(()=>'<i></i>').join(''):'';
  const ds=[...dots.children];
  const sync=()=>{if(!cards.length)return;const gap=parseFloat(getComputedStyle(g).columnGap)||12,w=cards[0].offsetWidth+gap;const i=Math.min(cards.length-1,Math.round(g.scrollLeft/w));ds.forEach((d,k)=>d.classList.toggle('on',k===i))};
  g.onscroll=()=>requestAnimationFrame(sync);sync();
};
document.querySelectorAll('.services-grid').forEach(window.pfDots);

// Sticky contact bar: shows once the hero is scrolled past, hides over the contact section and overlays.
(function(){
  const bar=document.getElementById('ctaBar');if(!bar)return;
  const hero=document.getElementById('hero')||document.querySelector('.hero'),contact=document.getElementById('contact');
  bar.hidden=false;
  bar.addEventListener('click',e=>{const p=e.target.closest('[data-proxy-click]');if(p){const t=document.getElementById(p.dataset.proxyClick);if(t)t.click()}});
  const set=()=>{
    const past=hero?hero.getBoundingClientRect().bottom<innerHeight*.35:scrollY>innerHeight;
    const atContact=contact?contact.getBoundingClientRect().top<innerHeight*.85:false;
    const on=past&&!atContact;bar.classList.toggle('on',on);document.body.classList.toggle('cta-bar-on',on);
  };
  set();addEventListener('scroll',()=>requestAnimationFrame(set),{passive:true});addEventListener('resize',set,{passive:true});
})();
