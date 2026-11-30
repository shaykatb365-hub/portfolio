// Career map: two "transit lines" (brand & visual design, product & UX design)
// that branch at OMAF in 2022 and merge at VIXII in 2026. Each stop is a button;
// picking one moves the glowing marker there and shows its story in the card below.
//
// To add a stop: add an entry to STOPS (slot = column 0-6, line = v | p | m).
(function(){
  const map=document.getElementById('careerMap'),card=document.getElementById('careerCard');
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
     chips:['20+ daily users','3,500+ invoices','3B+ UZS tracked'],cases:['omaf','byfn']},
    {id:'brand24',slot:3,line:'v',year:'2024',label:'Upsilon · Forus',title:'International identity systems',org:'Upsilon Estate, Bali · Forus Logistics, Germany',
     text:'A timeless luxury identity rooted in Balinese heritage, and a kinetic identity built for motion for a transport brand operating across Europe.',
     chips:['Luxury real estate','Logistics','Motion-ready'],cases:['upsilon','forus']},
    {id:'studies',slot:4,line:'v',year:'2025 – 26',label:'Skill studies',title:'Self-initiated skill studies',org:'Prism Pop · Art in Context (MeMeraki)',
     text:'Not client work: exercises to show range. Structural packaging for a toy brand from dieline to shelf, and a research-based presentation and social media series placing Indian folk art into interiors.',
     chips:['Packaging','Research presentation','Social media'],cases:['prism','memeraki']},
    {id:'deep',slot:4,line:'p',year:'2025 – 26',label:'Case studies',title:'Product design case studies',org:'Serene · Hoomanely · Smart Food Safe · Sahi',
     text:'Self-initiated and assignment work, not paid projects: a wellness-app UI study (Serene), activation and community for a pet-health platform, a supplier food-safety portal designed in seven days, and a 20+ screen school-review PWA.',
     chips:['Onboarding','Activation','B2B SaaS','Trust & safety'],cases:['serene','hoomanely','smart','sahi']},
    {id:'vixii',slot:5,line:'x',year:'Jun – Oct 2026',label:'VIXII',title:'UI/UX & Graphic Designer',org:'VIXII (Dawn Haven Jewellery) · UK · Remote',
     text:'Both lines in one role: mobile and web UI, an AI shopping concierge and post-sales support, plus packaging, pop-up store, emailers and e-vites for a UK demi-fine jewellery brand.',
     chips:['AI experiences','E-commerce','Brand system'],cases:['vixii']},
    {id:'next',slot:6,line:'m',year:'2027',label:'Next stop',title:'Your team?',org:'Open to on-site, hybrid and remote product design roles',
     text:'Looking for a team where research, structure and visual craft all matter. Finishing a BCA in January 2027.',
     chips:['Product design','UI/UX'],cases:[],cta:true}
  ];
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const byId=id=>typeof projects!=='undefined'?projects.find(p=>p.id===id):null;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pin=document.getElementById('careerPin');
  const N=STOPS.length;let active=-1,W=0,H=0,prog=0;

  // Faint full track underneath, bright "built" line on top, revealed up to the marker.
  map.innerHTML=`<svg class="cm-svg" aria-hidden="true"><defs><linearGradient id="cmMerge" x1="0" x2="1"><stop offset="0" stop-color="#f88400"/><stop offset="1" stop-color="#f1eee8" stop-opacity=".7"/></linearGradient><clipPath id="cmReveal"><rect class="cm-reveal" x="0" y="0" width="0" height="2000"/></clipPath></defs>
    <path class="cm-track cm-tv"/><path class="cm-track cm-tp"/><path class="cm-track cm-tm"/>
    <g clip-path="url(#cmReveal)"><path class="cm-line cm-v"/><path class="cm-line cm-p"/><path class="cm-line cm-m"/></g></svg>
    <span class="cm-marker" aria-hidden="true"></span>
    <div class="cm-stops" role="tablist" aria-label="Career stops">${STOPS.map((s,i)=>`<button type="button" role="tab" class="cm-stop cm-${s.line}${s.cta?' cm-next':''}" data-i="${i}" aria-label="${esc(s.year+': '+s.label)}"><i></i><span><b>${esc(s.year)}</b>${esc(s.label)}</span></button>`).join('')}</div>`;
  const svg=map.querySelector('svg'),reveal=svg.querySelector('.cm-reveal'),marker=map.querySelector('.cm-marker'),btns=[...map.querySelectorAll('.cm-stop')];

  // Phones: the same story as an animated staircase. One ball climbs the steps, splits in two
  // at OMAF (brand + product), the two hop side by side, then merge into one ball at VIXII.
  const stairs=document.createElement('div');stairs.className='cm-stairs';stairs.setAttribute('aria-hidden','true');
  const NSTEP=7;
  stairs.innerHTML=Array.from({length:NSTEP},(_,i)=>`<div class="st-step sk-${i<2?'v':i<5?'split':'m'}${i===NSTEP-1?' st-next':''}"><em>${esc(i===NSTEP-1?'Next':STOPS.find(s=>s.slot===i).year.replace(' – ','–'))}</em></div>`).join('')+
    ['v','p','m'].map(k=>`<span class="st-shadow st-sh-${k}"></span><span class="st-ball st-${k}"></span>`).join('');
  map.appendChild(stairs);
  const steps=[...stairs.querySelectorAll('.st-step')],balls={},shadows={};
  ['v','p','m'].forEach(k=>{balls[k]=stairs.querySelector('.st-ball.st-'+k);shadows[k]=stairs.querySelector('.st-sh-'+k)});
  let SG=null;
  function stairsLayout(){
    const w=stairs.clientWidth,h=stairs.clientHeight;if(!w)return;
    const pad=14,dx=(w-2*pad)/NSTEP,base=h-8,rise=(h-64)/NSTEP,r=Math.max(8,Math.min(12,dx*.17));
    SG={pad,dx,base,rise,r};
    steps.forEach((el,i)=>{const top=base-(i+1)*rise;el.style.left=(pad+i*dx)+'px';el.style.width=(dx+1)+'px';el.style.top=top+'px';el.style.height=(base-top)+'px'});
    Object.values(balls).forEach(b=>{b.style.width=b.style.height=2*r+'px';b.style.margin=`${-r}px 0 0 ${-r}px`});
  }
  // Where each ball rests at stop i: left / right half of a step while split, centre otherwise.
  function rest(i,k){
    const s=STOPS[i],{pad,dx,base,rise,r}=SG,split=i>=2&&i<=5;
    const fx=split?(k==='v'?.3:k==='p'?.7:.5):.5;
    return {x:pad+(s.slot+fx)*dx,y:base-(s.slot+1)*rise-r};
  }
  function stairsUpdate(f){
    if(!SG)return;
    const i=Math.min(N-2,Math.floor(f)),t=Math.min(1,f-i),{rise,r}=SG;
    const sameStep=STOPS[i].slot===STOPS[i+1].slot,hop=sameStep?rise*.9:rise*1.7;
    const lift=Math.sin(Math.PI*t)*hop;
    const land=Math.max(0,1-Math.abs(t-.95)/.07);   // squash just before touching down
    const sq=`scale(${1+.22*land},${1-.22*land})`;
    ['v','p','m'].forEach(k=>{
      const a=rest(i,k),b=rest(i+1,k),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t-lift;
      balls[k].style.transform=`translate(${x}px,${y+r*.22*land}px) ${sq}`;
      const sh=shadows[k],floor=a.y+(b.y-a.y)*t+r;sh.style.transform=`translate(${x}px,${floor}px) scale(${1-Math.min(.6,lift/(rise*3))})`;
    });
    // Visibility: one cream ball until OMAF, two balls after the split, one merged ball from VIXII.
    const split=f<=1?0:f<2?f-1:1,merged=f<5?0:f<6?f-5:1;
    const vis={v:1-merged,p:split*(1-merged),m:merged};
    for(const k in vis){balls[k].style.opacity=vis[k];shadows[k].style.opacity=vis[k]*.5}
    steps.forEach((el,k)=>{el.classList.toggle('reached',STOPS.some((s,n)=>s.slot===k&&n<=f+.001));el.classList.toggle('on',STOPS[Math.min(N-1,Math.round(f))].slot===k)});
  }
  // Tap a step to jump there (left half = brand stop, right half = product stop where a step has both).
  stairs.addEventListener('click',e=>{const st=e.target.closest('.st-step');if(!st)return;const k=steps.indexOf(st),r=st.getBoundingClientRect(),right=e.clientX>r.left+r.width/2;
    const cands=STOPS.map((s,n)=>({s,n})).filter(o=>o.s.slot===k);const pick=cands.find(o=>o.s.line===(right?'p':'v'))||cands[0];if(pick)goTo(pick.n)});
  const paths={v:svg.querySelectorAll('.cm-v,.cm-tv'),p:svg.querySelectorAll('.cm-p,.cm-tp'),m:svg.querySelectorAll('.cm-m,.cm-tm')};

  function layout(){
    W=map.clientWidth;H=map.clientHeight;const phone=W<560,padL=phone?24:Math.min(70,W*.06),padR=phone?72:padL,dx=(W-padL-padR)/6;
    const X=s=>padL+s*dx,yv=H*.3,yp=H*.72,ym=H*.51;
    svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const d={v:`M${X(0)},${yv} L${X(4)},${yv} C${X(4)+dx/2},${yv} ${X(4)+dx/2},${ym} ${X(5)},${ym}`,
      p:`M${X(2)},${yv} C${X(2)+dx*.4},${yv} ${X(2)+dx*.4},${yp} ${X(2)+dx*.85},${yp} L${X(4)},${yp} C${X(4)+dx/2},${yp} ${X(4)+dx/2},${ym} ${X(5)},${ym}`,
      m:`M${X(5)},${ym} L${X(6)},${ym}`};
    for(const k in paths)paths[k].forEach(el=>el.setAttribute('d',d[k]));
    STOPS.forEach((s,i)=>{s._x=X(s.slot);s._y=s.line==='p'?yp:s.line==='m'||s.slot===5?ym:yv;btns[i].style.left=s._x+'px';btns[i].style.top=s._y+'px';
      btns[i].classList.toggle('cm-below',s.line==='p'||s.slot>=5)});
    // The pinned stretch is long enough for each stop to get a comfortable scroll.
    if(pin)pin.style.height=`calc(${N*(phone?62:55)}vh + ${pin.firstElementChild.offsetHeight}px)`;
    stairsLayout();
    update(true);
  }

  // Scroll position -> progress f (0 ... N-1) along the stops.
  function progress(){
    if(!pin)return active<0?0:active;
    const r=pin.getBoundingClientRect(),st=pin.firstElementChild,top=parseFloat(getComputedStyle(st).top)||0;
    const run=pin.offsetHeight-st.offsetHeight;if(run<=0)return 0;
    return Math.max(0,Math.min(1,(top-r.top)/run))*(N-1);
  }
  function update(force){
    const f=progress();prog=f;
    // While the map is pinned, the phone's floating buttons step aside so they don't cover the card.
    if(pin){const r=pin.getBoundingClientRect();document.body.classList.toggle('career-pinned',r.top<innerHeight*.4&&r.bottom>innerHeight*.6)}
    const i=Math.floor(f),t=f-i,a=STOPS[i],b=STOPS[Math.min(N-1,i+1)];
    const x=a._x+(b._x-a._x)*t,y=a._y+(b._y-a._y)*t;
    marker.style.transform=`translate(${x}px,${y}px)`;
    reveal.setAttribute('width',Math.max(0,x+2));
    stairsUpdate(f);
    btns.forEach((el,k)=>el.classList.toggle('reached',k<=f+.001));
    const now=Math.min(N-1,Math.round(f));
    if(now!==active||force){active=now;render()}
  }
  function render(){
    const s=STOPS[active];
    btns.forEach((b,i)=>{b.classList.toggle('on',i===active);b.setAttribute('aria-selected',i===active);b.tabIndex=i===active?0:-1});
    const cases=s.cases.map(byId).filter(Boolean);
    card.classList.remove('cc-in');void card.offsetWidth;card.classList.add('cc-in');
    card.innerHTML=`<div class="cc-top"><div><p class="cc-year">${esc(s.year)} <span>· ${s.line==='p'?'Product & UX':s.line==='v'?'Brand & visual':'Both lines'}</span></p><h3>${esc(s.title)}</h3><p class="cc-org">${esc(s.org)}</p></div></div>
      <p class="cc-text">${esc(s.text)}</p>
      <div class="cc-chips">${s.chips.map(c=>`<span>${esc(c)}</span>`).join('')}</div>
      ${cases.length?`<div class="cc-cases">${cases.map(p=>`<button type="button" class="cc-case" data-case="${esc(p.id)}"><img src="thumbs/reel/${esc(p.id)}.webp" onerror="this.onerror=null;this.src='${esc(p.img)}'" alt="" loading="lazy"><span>${esc(p.title.split(/\s[—–-]\s/)[0])}<small>View case study →</small></span></button>`).join('')}</div>`:''}
      ${s.cta?`<button type="button" class="cc-cta" data-contact-open>Let's talk <span aria-hidden="true">→</span></button>`:''}
      <div class="cc-nav"><button type="button" data-step="-1" aria-label="Previous stop" ${active===0?'disabled':''}>←</button><span>${active+1} / ${N}</span><button type="button" data-step="1" aria-label="Next stop" ${active===N-1?'disabled':''}>→</button></div>`;
  }
  // Clicking a stop (or an arrow) scrolls the page to that stop's spot.
  function goTo(i,focus){
    i=Math.max(0,Math.min(N-1,i));
    if(!pin){active=i;render();return}
    const st=pin.firstElementChild,top=parseFloat(getComputedStyle(st).top)||0,run=pin.offsetHeight-st.offsetHeight;
    const y=pin.getBoundingClientRect().top+scrollY-top+run*(i/(N-1))+1;
    scrollTo({top:y,behavior:reduce?'auto':'smooth'});
    if(focus)btns[i].focus({preventScroll:true});
  }

  map.addEventListener('click',e=>{const b=e.target.closest('.cm-stop');if(b)goTo(+b.dataset.i)});
  map.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();goTo(active+1,true)}if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();goTo(active-1,true)}});
  card.addEventListener('click',e=>{const st=e.target.closest('[data-step]');if(st)return goTo(active+ +st.dataset.step);const c=e.target.closest('[data-case]');if(c&&typeof openCase==='function')openCase(c.dataset.case)});

  let ticking=false;
  addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{ticking=false;update()})}},{passive:true});
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(layout,120)},{passive:true});
  layout();
})();
