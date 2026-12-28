// Career map: an animated staircase driven by scroll. One ball climbs the years,
// splits in two at OMAF (brand & visual in cream, product & UX in orange), the two
// hop side by side, then merge into one ball at VIXII and land on the current role (Appsotix).
// The card below shows each stop and its case studies.
// Since 23 Dec (owner) the climb plays by itself once the map is on screen (a stop every
// few seconds, then it starts over). Any tap, click, swipe or arrow key takes over and
// pauses it; it carries on after a quiet spell. Hover holds it, the pause button stops it,
// reduced motion never autoplays. The old scroll-pinned climb is off (pinned() is false).
//
// To add a stop: add an entry to STOPS (slot = step 0-6, line = v | p | x | m).
(function(){
  const nextCue=document.getElementById('careerNext');
  const map=document.getElementById('careerMap'),card=document.getElementById('careerCard'),pin=document.getElementById('careerPin');
  if(!map||!card)return;
  const STOPS=[
    {id:'inkdec',slot:0,line:'v',year:'2017',label:'Inkdec',title:'Started Inkdec',org:'Independent brand studio · Kolkata, India',
     text:'Brand identity and graphic design for 50+ international clients across luxury real estate, premium F&B, logistics and consumer goods. This is where typography, colour and hierarchy became second nature.',
     chips:['50+ clients','Branding','Print','Packaging'],cases:[]},
    {id:'tfs',slot:1,line:'v',year:'2019',label:'Time For Salad',title:'A flagship brand in Brooklyn',org:'Time For Salad · Brooklyn, NY',
     text:'Brand identity, sub-brand architecture, packaging and environmental signage for a healthy salad and cold-pressed juice bar.',
     chips:['Identity','Packaging','Signage'],cases:['tfs']},
    {id:'omaf',slot:2,line:'x',year:'2022',label:'OMAF Water',title:'Product Designer & Systems Lead',org:'OMAF Water · Uzbekistan · 2022 – 2025, continued into 2026',
     text:'The product line starts here. As the sole designer, I helped digitise a drinking-water plant: floor research, workflow mapping, product logic and wireframes for a live ERP, then rollout and staff training.',
     chips:['20+ daily users','4,900+ invoices','3B+ UZS tracked'],cases:['omaf','byfn']},
    {id:'brand24',slot:3,line:'v',year:'2024',label:'Upsilon · Forus',title:'International identity systems',org:'Upsilon Estate, Bali · Forus Logistics, Germany',
     text:'A timeless luxury identity rooted in Balinese heritage, and a kinetic identity built for motion for a transport brand operating across Europe.',
     chips:['Luxury real estate','Logistics','Motion-ready'],cases:['upsilon','forus']},
    {id:'studies',slot:4,line:'v',year:'2025 – 26',label:'Skill studies',title:'Self-initiated skill studies',org:'Prism Pop · Art in Context (MeMeraki)',
     text:'Not client work: exercises to show range. Structural packaging for a toy brand from dieline to shelf, and a research-based presentation and social media series placing Indian folk art into interiors.',
     chips:['Packaging','Research presentation','Social media'],cases:['prism','memeraki']},
    {id:'deep',slot:4,line:'p',year:'2025 – 26',label:'Case studies',title:'Product design case studies',org:'Flipenny · Easy Order · Helium Air · Hoomanely · Sahi · Smart Food Safe · Serene',
     text:'Self-initiated and assignment work, not paid projects: a personal finance tracker with a working Android build, a QR ordering system for dine-in and hotel room service with five staff and guest roles, an e-commerce Book Now redesign with a UX and WCAG audit, activation and community for a pet-health platform, a supplier food-safety portal designed in seven days, a 20+ screen school-review PWA and a wellness-app UI study.',
     chips:['Service design','UX audit','E-commerce','Activation'],cases:['flipenny','easyorder','helium','hoomanely','sahi']},
    {id:'vixii',slot:5,line:'x',year:'Jun – Oct 2026',label:'VIXII',title:'UI/UX & Graphic Designer',org:'VIXII (Dawn Haven Jewellery) · UK · Remote',
     text:'Both lines in one role: mobile and web UI, an AI shopping concierge and post-sales support, plus packaging, pop-up store, emailers and e-vites for a UK demi-fine jewellery brand.',
     chips:['AI experiences','E-commerce','Brand system'],cases:['vixii']},
    {id:'appsotix',slot:6,line:'m',year:'Dec 2026',label:'Appsotix · Bharat Cliq',title:'Senior Product Designer',org:'Bharat Cliq by Appsotix IT Hub · Pune, India · Full-time on-site · Dec 2026 – present',
     text:'Sole product designer on Bharat Cliq, a B2B SaaS business management app, revamping the mobile app, desktop web app and landing pages before launch. Simpler billing, invoicing and payment flows for busy counters at small and medium businesses, a reusable component library with a design system migration plan, and data-heavy screens that work for low-literacy users.',
     chips:['B2B SaaS','Billing & invoicing','Design system'],cases:[],cta:true}
  ];
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const byId=id=>typeof projects!=='undefined'?projects.find(p=>p.id===id):null;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N=STOPS.length,NSTEP=7;let active=-1,SG=null,cur=0,tw=0;
  const phoneQ=matchMedia('(max-width:600px)'),pinned=()=>false;
  // Autoplay state: inView = map on screen, hold = pointer over it, stopped = pause button, idle = taken over by the visitor.
  let inView=false,hold=false,stopped=reduce,taken=false,timer=0,idleT=0;

  const stepStops=k=>STOPS.map((s,n)=>({s,n})).filter(o=>o.s.slot===k);
  map.innerHTML=`<div class="cm-stairs" role="tablist" aria-label="Career stops">${Array.from({length:NSTEP},(_,k)=>{
      const list=stepStops(k),kind=k<2?'v':k<5?'split':'m';
      return `<div class="st-step sk-${kind}${k===NSTEP-1?' st-next':''}" data-step="${k}"><em>${esc(list[0].s.year.replace(' – ','–'))}</em><span class="st-names">${list.map(o=>`<button type="button" role="tab" data-i="${o.n}" class="st-name st-l-${o.s.line}">${esc(o.s.label)}</button>`).join('')}</span></div>`}).join('')}
    ${['v','p','m'].map(k=>`<span class="st-shadow st-sh-${k}" aria-hidden="true"></span><span class="st-ball st-${k}" aria-hidden="true"></span>`).join('')}</div>`;
  const stairs=map.firstElementChild,steps=[...stairs.querySelectorAll('.st-step')],names=[...stairs.querySelectorAll('.st-name')],balls={},shadows={};
  ['v','p','m'].forEach(k=>{balls[k]=stairs.querySelector('.st-ball.st-'+k);shadows[k]=stairs.querySelector('.st-sh-'+k)});

  function layout(){
    const w=stairs.clientWidth,h=stairs.clientHeight;if(!w)return;
    const phone=w<560,pad=phone?14:28,dx=(w-2*pad)/NSTEP,base=h-(phone?8:14),minH=phone?30:58,rise=(base-minH-(phone?56:80))/(NSTEP-1),r=phone?Math.max(8,Math.min(11,dx*.17)):Math.min(16,dx*.1);
    SG={pad,dx,base,rise,r,minH};
    steps.forEach((el,i)=>{const top=base-minH-i*rise;el.style.left=(pad+i*dx)+'px';el.style.width=(dx+1)+'px';el.style.top=top+'px';el.style.height=(base-top)+'px'});
    Object.values(balls).forEach(b=>{b.style.width=b.style.height=2*r+'px';b.style.margin=`${-r}px 0 0 ${-r}px`});
    Object.values(shadows).forEach(sh=>{sh.style.width=2.2*r+'px';sh.style.marginLeft=-1.1*r+'px'});
    // Keep the whole pinned block (headline, legend, staircase, card) centred on screen.
    if(pin){const st=pin.firstElementChild;
      if(pinned()){st.style.position='';st.style.top=phone?'14px':'96px';pin.style.height=`calc(${N*45}vh + ${st.offsetHeight}px)`}
      else{st.style.position='static';st.style.top='';pin.style.height=''}}
    update(true);
  }
  // Where each ball rests at stop i: left / right half of a step while split, centre otherwise.
  function rest(i,k){
    const s=STOPS[i],{pad,dx,base,rise,r,minH}=SG,split=i>=2&&i<=5;
    const fx=split?(k==='v'?.3:k==='p'?.7:.5):.5;
    return {x:pad+(s.slot+fx)*dx,y:base-minH-s.slot*rise-r};
  }
  // Scroll position -> progress f (0 ... N-1) along the stops.
  function progress(){
    if(!pinned())return cur;
    const r=pin.getBoundingClientRect(),st=pin.firstElementChild,top=parseFloat(getComputedStyle(st).top)||0,run=pin.offsetHeight-st.offsetHeight;
    return run>0?Math.max(0,Math.min(1,(top-r.top)/run))*(N-1):0;
  }
  function update(force){
    if(!SG)return;
    const f=progress();
    if(pinned()){const r=pin.getBoundingClientRect();document.body.classList.toggle('career-pinned',r.top<innerHeight*.4&&r.bottom>innerHeight*.6)}else{const r=card.getBoundingClientRect();document.body.classList.toggle('career-pinned',r.top<innerHeight*.9&&r.bottom>innerHeight*.1)} // hide the floating buttons over the card's arrows
    const i=Math.min(N-2,Math.floor(f)),t=Math.min(1,f-i),{rise,r}=SG;
    const hop=(STOPS[i].slot===STOPS[i+1].slot?.9:1.7)*rise,lift=reduce?0:Math.sin(Math.PI*t)*hop;
    const land=reduce?0:Math.max(0,1-Math.abs(t-.95)/.07);   // squash just before touching down
    ['v','p','m'].forEach(k=>{
      const a=rest(i,k),b=rest(i+1,k),x=a.x+(b.x-a.x)*t,fy=a.y+(b.y-a.y)*t;
      balls[k].style.transform=`translate(${x}px,${fy-lift+r*.22*land}px) scale(${1+.22*land},${1-.22*land})`;
      shadows[k].style.transform=`translate(${x}px,${fy+r}px) scale(${1-Math.min(.6,lift/(rise*3))})`;
    });
    // One cream ball until OMAF, two after the split, one merged ball from VIXII.
    const split=f<=1?0:f<2?f-1:1,merged=f<5?0:f<6?f-5:1,vis={v:1-merged,p:split*(1-merged),m:merged};
    for(const k in vis){balls[k].style.opacity=vis[k];shadows[k].style.opacity=vis[k]*.5}
    const now=Math.min(N-1,Math.round(f));
    steps.forEach((el,k)=>{el.classList.toggle('reached',STOPS.some((s,n)=>s.slot===k&&n<=f+.001));el.classList.toggle('on',STOPS[now].slot===k)});
    if(nextCue){nextCue.querySelector('i').style.transform=`scaleX(${f/(N-1)})`;const end=f>N-1.35;nextCue.classList.toggle('cn-end',end);const tx=end&&(stopped||taken)?'Up next: a little about me':`${stopped||taken?'Tap a step or → to climb':'Climbing'} · ${now+1} / ${N}`;const el=nextCue.querySelector('.cn-text');if(el.textContent!==tx)el.textContent=tx}
    if(now!==active||force){active=now;render()}
  }
  function render(){
    const s=STOPS[active];
    names.forEach(b=>{const on=+b.dataset.i===active;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
    const cases=s.cases.map(byId).filter(Boolean);
    card.classList.remove('cc-in');void card.offsetWidth;card.classList.add('cc-in');
    card.innerHTML=`<div class="cc-top"><div><p class="cc-year">${esc(s.year)} <span>· ${s.line==='p'?'Product & UX':s.line==='v'?'Brand & visual':'Both lines'}</span></p><h3>${esc(s.title)}</h3><p class="cc-org">${esc(s.org)}</p></div></div>
      <p class="cc-text">${esc(s.text)}</p>
      <div class="cc-chips">${s.chips.map(c=>`<span>${esc(c)}</span>`).join('')}</div>
      ${cases.length?`<div class="cc-cases">${cases.map(p=>`<button type="button" class="cc-case" data-case="${esc(p.id)}"><img src="thumbs/reel/${esc(p.id)}.webp" onerror="this.onerror=null;this.src='${esc(p.img)}'" alt="" loading="lazy"><span>${esc(p.title.split(/\s[—–-]\s/)[0])}<small>View case study →</small></span></button>`).join('')}</div>`:''}
      ${s.cta?`<button type="button" class="cc-cta" data-contact-open>Let's talk <span aria-hidden="true">→</span></button>`:''}
      <div class="cc-nav"><button type="button" class="cc-play" data-play aria-label="${stopped?'Play the career climb':'Pause the career climb'}" title="${stopped?'Play':'Pause'}">${stopped?'▶':'❚❚'}</button><button type="button" data-step="-1" aria-label="Previous stop" ${active===0?'disabled':''}>←</button><span>${active+1} / ${N}</span><button type="button" data-step="1" aria-label="Next stop" ${active===N-1?'disabled':''}>→</button></div>`;
  }
  // Tapping a step, a name or an arrow scrolls the page to that stop.
  function goTo(i,focus){
    i=Math.max(0,Math.min(N-1,i));
    if(!pinned()){ // animate the ball to stop i without scrolling the page
      cancelAnimationFrame(tw);const from=cur,t0=performance.now(),d=reduce?1:420*Math.min(3,Math.abs(i-from)||1);
      const step=now=>{const k=Math.min(1,(now-t0)/d),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;cur=from+(i-from)*e;update();if(k<1)tw=requestAnimationFrame(step)};
      tw=requestAnimationFrame(step);return}
    const st=pin.firstElementChild,top=parseFloat(getComputedStyle(st).top)||0,run=pin.offsetHeight-st.offsetHeight;
    scrollTo({top:pin.getBoundingClientRect().top+scrollY-top+run*(i/(N-1))+1,behavior:reduce?'auto':'smooth'});
    if(focus){const b=names.find(x=>+x.dataset.i===i);if(b)b.focus({preventScroll:true})}
  }
    // Autoplay: next stop every few seconds while the map is on screen.
  function schedule(delay){
    clearTimeout(timer);
    if(stopped||taken||hold||!inView||document.hidden)return;
    timer=setTimeout(()=>{goTo(active>=N-1?0:active+1);schedule()},delay||(active>=N-1?6000:3400));
  }
  function takeOver(){ // the visitor is driving: pause, then carry on after 12 s of nothing
    taken=true;clearTimeout(timer);clearTimeout(idleT);
    idleT=setTimeout(()=>{taken=false;update(true);schedule()},12000);
  }
  function setStopped(v){stopped=v;taken=false;clearTimeout(idleT);render();update(true);schedule(900)}
  if('IntersectionObserver' in window)new IntersectionObserver(es=>{const was=inView;inView=es[0].isIntersecting;if(inView&&!was)schedule(active<=0?900:2000);else if(!inView)clearTimeout(timer)},{threshold:.55}).observe(map);
  document.addEventListener('visibilitychange',()=>schedule());
  [map,card].forEach(el=>{el.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse')return;hold=true;clearTimeout(timer)});el.addEventListener('pointerleave',e=>{if(e.pointerType!=='mouse')return;hold=false;schedule(1800)})}); // mouse only: a phone tap would never 'leave'
  if(nextCue)nextCue.addEventListener('click',()=>{if(!nextCue.classList.contains('cn-end'))takeOver();if(nextCue.classList.contains('cn-end')){const a=document.getElementById('about');if(a)a.scrollIntoView({behavior:reduce?'auto':'smooth'})}else goTo(active+1)});
  stairs.addEventListener('click',e=>{
    takeOver();
    const nm=e.target.closest('.st-name');if(nm)return goTo(+nm.dataset.i);
    const st=e.target.closest('.st-step');if(!st)return;
    const list=stepStops(+st.dataset.step),r=st.getBoundingClientRect(),right=e.clientX>r.left+r.width/2;
    const pick=list.find(o=>o.s.line===(right?'p':'v'))||list[0];goTo(pick.n);
  });
  stairs.addEventListener('keydown',e=>{if(/^Arrow/.test(e.key))takeOver();if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();goTo(active+1,true)}if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();goTo(active-1,true)}});
  card.addEventListener('click',e=>{if(e.target.closest('[data-play]'))return setStopped(!stopped);const st=e.target.closest('[data-step]');if(st){takeOver();return goTo(active+ +st.dataset.step)}const c=e.target.closest('[data-case]');if(c&&typeof pfGo==='function')pfGo(c.dataset.case)});

  // Phones: swipe left or right on the staircase or the card.
  let sx=0,sy=0;
  [map,card].forEach(el=>{
    el.addEventListener('touchstart',e=>{const t=e.touches[0];sx=t.clientX;sy=t.clientY},{passive:true});
    el.addEventListener('touchend',e=>{if(pinned())return;const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4){takeOver();goTo(active+(dx<0?1:-1))}},{passive:true});
  });
  phoneQ.addEventListener&&phoneQ.addEventListener('change',()=>{cur=Math.max(0,active);layout()});

  let ticking=false;
  addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;update()})}},{passive:true});
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(layout,120)},{passive:true});
  layout();
})();
