// "How I work": the Double Diamond, in my own context. Four phases; the active one
// lights up and its rays fan out (diverge) or pull together (converge). It steps
// through the phases on its own while on screen, and stops once someone picks one.
(function(){
  const dd=document.getElementById('dd'),panel=document.getElementById('ddPanel');
  if(!dd||!panel)return;
  const P=[
    {k:'Discover',verb:'Understand',mode:'Open up',q:'What are we actually trying to solve?',
     do:'Talk to the people doing the work, watch the floor, read the old logs and look at what others do. Collect more than I need.',
     ai:'Brainstorm research questions, summarise interview notes, map competitors fast.',
     eg:'OMAF: worker conversations, floor observation and paper-log reviews before a single screen.'},
    {k:'Define',verb:'Structure',mode:'Narrow down',q:'What is the real problem, and for whom?',
     do:'Frame the problem, map each role’s workflow, information architecture and user flows. Decide what matters most.',
     ai:'Stress-test assumptions and surface edge cases before they reach design.',
     eg:'OMAF: separate flows for plant managers, supervisors, sales and accountants.'},
    {k:'Develop',verb:'Design',mode:'Open up',q:'What are the ways this could work?',
     do:'Explore directions, wireframe, then build high-fidelity UI and reusable components. Test with real users where I can.',
     ai:'Generate alternative directions and scaffold quick prototypes to test ideas early.',
     eg:'Hoomanely: four hypotheses, five high-fidelity screens, three user test sessions.'},
    {k:'Deliver',verb:'Refine',mode:'Narrow down',q:'What can be removed, simplified or made better?',
     do:'Polish, hand off with clear specs, support rollout and training, then audit after launch and iterate.',
     ai:'Draft specs, handoff notes and documentation so engineers get answers faster.',
     eg:'OMAF: trained 20+ staff; 3,500+ invoices processed since launch.'}
  ];
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Two diamonds on a 1000 x 240 canvas. Each half is one phase.
  const Y=120,T=16,B=224,xs=[40,270,500,730,960];
  const halves=[0,1,2,3].map(i=>{const a=xs[i],b=xs[i+1],div=i%2===0;
    return div?`${a},${Y} ${b},${T} ${b},${B}`:`${a},${T} ${b},${Y} ${a},${B}`});
  // Rays: from the point out to the wide edge (diverge) or from the wide edge into the point (converge).
  const rays=i=>{const a=xs[i],b=xs[i+1],div=i%2===0,out=[];
    for(let n=0;n<7;n++){const y=T+14+(B-T-28)*n/6;out.push(div?`M${a},${Y} L${b-6},${y}`:`M${a+6},${y} L${b},${Y}`)}return out};
  dd.innerHTML=`<svg viewBox="0 0 1000 240" role="img" aria-label="Double Diamond: Discover, Define, Develop, Deliver">
    <defs><linearGradient id="ddFill" x1="0" x2="1"><stop offset="0" stop-color="#f88400" stop-opacity=".28"/><stop offset="1" stop-color="#f88400" stop-opacity=".06"/></linearGradient></defs>
    ${P.map((p,i)=>`<g class="dd-half" data-i="${i}"><polygon points="${halves[i]}"/>${rays(i).map((d,n)=>`<path class="dd-ray" d="${d}" style="--n:${n}"/>`).join('')}
      <text x="${(xs[i]+xs[i+1])/2+(i%2?-30:30)}" y="${Y+5}" text-anchor="middle">${esc(p.k)}</text></g>`).join('')}
    <path class="dd-outline" d="M40,${Y} L270,${T} L500,${Y} L730,${T} L960,${Y} L730,${B} L500,${Y} L270,${B} Z"/>
    <circle class="dd-dot" r="9" cx="40" cy="${Y}"/>
  </svg>
  <div class="dd-tabs" role="tablist" aria-label="Design phases">${P.map((p,i)=>`<button type="button" role="tab" data-i="${i}"><b>0${i+1}</b>${esc(p.k)}<small>${esc(p.verb)}</small></button>`).join('')}</div>`;
  const halvesEl=[...dd.querySelectorAll('.dd-half')],tabs=[...dd.querySelectorAll('.dd-tabs button')],dot=dd.querySelector('.dd-dot');
  let cur=-1,auto=!reduce,timer=null,visible=false;

  function show(i){
    cur=i;const p=P[i];
    halvesEl.forEach((g,k)=>{g.classList.toggle('on',k===i);g.classList.toggle('done',k<i)});
    tabs.forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-selected',k===i)});
    dot.setAttribute('cx',xs[i+1]);
    panel.classList.remove('dd-in');void panel.offsetWidth;panel.classList.add('dd-in');
    panel.innerHTML=`<div class="dd-main"><p class="dd-kicker">0${i+1} · ${esc(p.k)} <span>· ${esc(p.mode)}</span></p><h4>${esc(p.q)}</h4><p>${esc(p.do)}</p></div>
      <div class="dd-side"><div class="dd-ai"><span>With AI</span><p>${esc(p.ai)}</p></div><div class="dd-eg"><span>In practice</span><p>${esc(p.eg)}</p></div></div>`;
  }
  function tick(){if(!auto||!visible)return;show((cur+1)%P.length);timer=setTimeout(tick,4200)}
  function pick(i){auto=false;clearTimeout(timer);show(i)}
  dd.addEventListener('click',e=>{const t=e.target.closest('[data-i]');if(t)pick(+t.dataset.i)});
  dd.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();pick((cur+1)%4);tabs[cur].focus()}if(e.key==='ArrowLeft'){e.preventDefault();pick((cur+3)%4);tabs[cur].focus()}});
  show(0);
  if('IntersectionObserver' in window)new IntersectionObserver(es=>es.forEach(e=>{visible=e.isIntersecting;clearTimeout(timer);if(visible&&auto)timer=setTimeout(tick,3200)}),{threshold:.4}).observe(dd);
})();
