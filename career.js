// Career map: two "transit lines" (brand & visual design, product & UX design)
// that branch at OMAF in 2022 and merge at VIXII in 2026. Each stop is a button;
// picking one moves the glowing marker there and shows its story in the card below.
//
// To add a stop: add an entry to STOPS (slot = column 0-7, line = v | p | m).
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
    {id:'prism',slot:4,line:'v',year:'2025',label:'Prism Pop',title:'From dieline to shelf',org:'Prism Pop · Packaging',
     text:'Brand identity and structural packaging for a children’s magnetic tile toy, from dieline engineering to retail-ready shelf presence across SKUs.',
     chips:['Structural packaging','Multi-SKU'],cases:['prism']},
    {id:'serene',slot:4,line:'p',year:'2025',label:'Serene',title:'Decluttering a wellness app',org:'Serene Wellness · Personal UI/UX project',
     text:'A redesign exploration: simpler navigation, elevated cycle tracking and a streamlined onboarding flow.',
     chips:['Onboarding','Mobile UI'],cases:['serene']},
    {id:'deep',slot:5,line:'p',year:'2026',label:'Case studies',title:'Product design deep-dives',org:'Hoomanely · Smart Food Safe · Sahi',
     text:'Activation and community for a pet-health platform, a supplier food-safety portal designed in seven days, and a 20+ screen school-review PWA with four role contexts.',
     chips:['Activation','B2B SaaS','Trust & safety'],cases:['hoomanely','smart','sahi']},
    {id:'art',slot:5,line:'v',year:'2026',label:'Art in Context',title:'Curating folk art into interiors',org:'MeMeraki · Design exercise',
     text:'Placing Indian folk and craft artworks into three fully realised interior aesthetics.',
     chips:['Art direction','Curation'],cases:['memeraki']},
    {id:'vixii',slot:6,line:'x',year:'Jun – Oct 2026',label:'VIXII',title:'UI/UX & Graphic Designer',org:'VIXII (Dawn Haven Jewellery) · UK · Remote',
     text:'Both lines in one role: mobile and web UI, an AI shopping concierge and post-sales support, plus packaging, pop-up store, emailers and e-vites for a UK demi-fine jewellery brand.',
     chips:['AI experiences','E-commerce','Brand system'],cases:['vixii']},
    {id:'next',slot:7,line:'m',year:'2027',label:'Next stop',title:'Your team?',org:'Open to on-site, hybrid and remote product design roles',
     text:'Looking for a team where research, structure and visual craft all matter. Finishing a BCA in January 2027.',
     chips:['Product design','UI/UX'],cases:[],cta:true}
  ];
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const byId=id=>typeof projects!=='undefined'?projects.find(p=>p.id===id):null;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let active=0,W=0,H=0,drawn=false;

  map.innerHTML=`<svg class="cm-svg" aria-hidden="true"><defs><linearGradient id="cmMerge" x1="0" x2="1"><stop offset="0" stop-color="#f88400"/><stop offset="1" stop-color="#f1eee8" stop-opacity=".7"/></linearGradient></defs>
    <path class="cm-line cm-v"/><path class="cm-line cm-p"/><path class="cm-line cm-m"/></svg>
    <span class="cm-marker" aria-hidden="true"></span>
    <div class="cm-stops" role="tablist" aria-label="Career stops">${STOPS.map((s,i)=>`<button type="button" role="tab" class="cm-stop cm-${s.line}${s.cta?' cm-next':''}" data-i="${i}" style="--d:${i*90}ms" aria-label="${esc(s.year+': '+s.label)}"><i></i><span><b>${esc(s.year)}</b>${esc(s.label)}</span></button>`).join('')}</div>`;
  const svg=map.querySelector('svg'),pv=svg.querySelector('.cm-v'),pp=svg.querySelector('.cm-p'),pm=svg.querySelector('.cm-m'),marker=map.querySelector('.cm-marker'),btns=[...map.querySelectorAll('.cm-stop')];

  function geo(){
    W=map.clientWidth;H=map.clientHeight;const phone=W<560,padL=phone?24:Math.min(70,W*.06),padR=phone?72:padL,dx=(W-padL-padR)/7;
    const X=s=>padL+s*dx,yv=H*.3,yp=H*.72,ym=H*.51;
    const Y=l=>l==='p'?yp:l==='m'?ym:yv;
    return {X,dx,yv,yp,ym,Y};
  }
  function layout(){
    const g=geo();svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
    const {X,dx,yv,yp,ym}=g;
    pv.setAttribute('d',`M${X(0)},${yv} L${X(5)},${yv} C${X(5)+dx/2},${yv} ${X(5)+dx/2},${ym} ${X(6)},${ym}`);
    pp.setAttribute('d',`M${X(2)},${yv} C${X(2)+dx*.4},${yv} ${X(2)+dx*.4},${yp} ${X(2)+dx*.85},${yp} L${X(5)},${yp} C${X(5)+dx/2},${yp} ${X(5)+dx/2},${ym} ${X(6)},${ym}`);
    pm.setAttribute('d',`M${X(6)},${ym} L${X(7)},${ym}`);
    STOPS.forEach((s,i)=>{const y=s.line==='x'?(s.slot===6?ym:yv):g.Y(s.line);s._x=X(s.slot);s._y=y;btns[i].style.left=s._x+'px';btns[i].style.top=y+'px';
      btns[i].classList.toggle('cm-below',s.line==='p'||s.slot>=6)});
    [pv,pp].forEach(p=>{const L=p.getTotalLength();p.style.strokeDasharray=L;if(!drawn)p.style.strokeDashoffset=L});
    place(false);
  }
  function place(animate){const s=STOPS[active];marker.style.transition=animate&&!reduce?'':'none';marker.style.transform=`translate(${s._x}px,${s._y}px)`;}

  function render(){
    const s=STOPS[active];
    btns.forEach((b,i)=>{b.classList.toggle('on',i===active);b.setAttribute('aria-selected',i===active);b.tabIndex=i===active?0:-1});
    const cases=s.cases.map(byId).filter(Boolean);
    card.innerHTML=`<div class="cc-top"><div><p class="cc-year">${esc(s.year)} <span>· ${s.line==='p'?'Product & UX':s.line==='v'?'Brand & visual':'Both lines'}</span></p><h3>${esc(s.title)}</h3><p class="cc-org">${esc(s.org)}</p></div>
</div>
      <p class="cc-text">${esc(s.text)}</p>
      <div class="cc-chips">${s.chips.map(c=>`<span>${esc(c)}</span>`).join('')}</div>
      ${cases.length?`<div class="cc-cases">${cases.map(p=>`<button type="button" class="cc-case" data-case="${esc(p.id)}"><img src="thumbs/reel/${esc(p.id)}.webp" onerror="this.onerror=null;this.src='${esc(p.img)}'" alt="" loading="lazy"><span>${esc(p.title.split(/\s[—–-]\s/)[0])}<small>View case study →</small></span></button>`).join('')}</div>`:''}
      ${s.cta?`<button type="button" class="cc-cta" data-contact-open>Let's talk <span aria-hidden="true">→</span></button>`:''}
      <div class="cc-nav"><button type="button" data-step="-1" aria-label="Previous stop" ${active===0?'disabled':''}>←</button><span>${active+1} / ${STOPS.length}</span><button type="button" data-step="1" aria-label="Next stop" ${active===STOPS.length-1?'disabled':''}>→</button></div>`;
    place(true);
  }
  function select(i,focus){active=Math.max(0,Math.min(STOPS.length-1,i));render();if(focus)btns[active].focus({preventScroll:true});if(window.pfTrack)window.pfTrack('career_stop',{detail:STOPS[active].id})}

  map.addEventListener('click',e=>{const b=e.target.closest('.cm-stop');if(b)select(+b.dataset.i)});
  map.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowDown'){e.preventDefault();select(active+1,true)}if(e.key==='ArrowLeft'||e.key==='ArrowUp'){e.preventDefault();select(active-1,true)}});
  card.addEventListener('click',e=>{const st=e.target.closest('[data-step]');if(st)return select(active+ +st.dataset.step);const c=e.target.closest('[data-case]');if(c&&typeof openCase==='function')openCase(c.dataset.case)});
  // Swipe on the card (phones) moves between stops.
  let sx=null;card.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
  card.addEventListener('touchend',e=>{if(sx===null)return;const d=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(d)>50)select(active+(d<0?1:-1))},{passive:true});

  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(layout,120)},{passive:true});
  layout();render();
  function draw(){if(drawn)return;drawn=true;map.classList.add('cm-drawn');[pv,pp].forEach(p=>{p.style.strokeDashoffset=0})}
  if(reduce||!('IntersectionObserver' in window))draw();
  else new IntersectionObserver((es,o)=>es.forEach(e=>{if(e.isIntersecting){draw();o.disconnect()}}),{threshold:.35}).observe(map);
})();
