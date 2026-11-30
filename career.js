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
