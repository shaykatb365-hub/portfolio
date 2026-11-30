// "How I work": a rounded Double Diamond with a feedback loop, in my own context.
// The same two balls as the career map run along it: they split around each diamond
// (cream on top, orange below), meet at the nodes, and a merged ball runs the
// feedback loop back into design. The card in each diamond cycles through what
// I'm doing at that moment; the panel below explains the current phase.
(function(){
  const dd=document.getElementById('dd'),panel=document.getElementById('ddPanel');
  if(!dd||!panel)return;
  const P=[
    {k:'Research',mode:'Open up',items:['User interviews','Field observation','Competitor scan'],
     q:'Who are we designing for, and what do they struggle with?',
     do:'Talk to users, watch them work, read the old logs and look at what others do. Collect more than I need.',
     ai:'Brainstorm research questions, summarise interview notes, map competitors fast.',
     eg:'OMAF: worker conversations, floor observation and paper-log reviews before a single screen.'},
    {k:'Define',mode:'Narrow down',items:['Journeys & personas','Problem framing','User flows'],
     q:'What is the real problem, and for whom?',
     do:'Frame the problem, map each role’s journey, information architecture and flows. Decide what matters most.',
     ai:'Stress-test assumptions and surface edge cases before they reach design.',
     eg:'OMAF: separate flows for plant managers, supervisors, sales and accountants.'},
    {k:'Design',mode:'Open up',items:['Wireframes','High-fidelity UI','Prototype'],
     q:'What are the ways this could work?',
     do:'Explore directions, wireframe, then build high-fidelity UI and reusable components.',
     ai:'Generate alternative directions and scaffold quick prototypes to test ideas early.',
     eg:'Hoomanely: four hypotheses turned into five high-fidelity screens.'},
    {k:'Test',mode:'Narrow down',items:['Usability tests','Friction found','Fix list'],
     q:'Where do people get stuck?',
     do:'Put prototypes in front of real users, watch where they hesitate, and log every friction point.',
     ai:'Draft test scripts and cluster findings into themes.',
     eg:'Hoomanely: three real-user test sessions shaped the final screens.'},
    {k:'Iterate',mode:'Feedback loop',items:['Feedback','Iterate','Ship & audit'],
     q:'What did we learn, and what changes?',
     do:'Feed findings back into the design, ship, then audit after launch and keep improving.',
     ai:'Draft specs, changelogs and handoff notes so fixes ship faster.',
     eg:'OMAF: post-launch audits and staff training; 3,500+ invoices processed since launch.'}
  ];
  // Line icons per phase: search, target, pen, user test, loop.
  const IC=[
    '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    '<path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 013 3L8 18.5z"/><path d="M13.5 7l3 3"/>',
    '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/><path d="M16.5 4.5l1.5 1.5 3-3"/>',
    '<path d="M20 12a8 8 0 01-13.7 5.6"/><path d="M4 12a8 8 0 0113.7-5.6"/><path d="M18 3v4h-4"/><path d="M6 21v-4h4"/>'
  ];
  const ico=i=>`<svg class="dd-ico" viewBox="0 0 24 24" aria-hidden="true">${IC[i]}</svg>`;
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const VW=1000,VH=360,Y=140;
  // Rounded diamond halves (top + bottom) and the feedback loop under diamond two.
  const half=(x0,dir)=>{const xa=x0+220,x1=x0+440;return `M${x0},${Y} L${xa-45},${Y+dir*88} Q${xa},${Y+dir*112} ${xa+45},${Y+dir*88} L${x1},${Y}`};
  const D={t1:half(60,-1),b1:half(60,1),t2:half(500,-1),b2:half(500,1),loop:`M940,${Y} C975,330 465,330 500,${Y}`};
  dd.innerHTML=`<div class="dd-stage"><svg viewBox="0 0 ${VW} ${VH}" aria-hidden="true">
      ${Object.entries(D).map(([k,d])=>`<path class="dd-path dd-${k}" d="${d}"/>`).join('')}
      <path class="dd-arrow" d="M728,274.5 L716,282.5 L728,290.5"/>
      ${[60,500,940].map(x=>`<circle class="dd-node" cx="${x}" cy="${Y}" r="13"/>`).join('')}
    </svg>
    <div class="dd-card dd-c1"></div><div class="dd-card dd-c2"></div><div class="dd-card dd-c3"></div>
    <span class="st-ball st-v dd-ball" data-b="v"></span><span class="st-ball st-p dd-ball" data-b="p"></span><span class="st-ball st-m dd-ball" data-b="m"></span>
  </div>
  <div class="dd-tabs" role="tablist" aria-label="Design process phases">${P.map((p,i)=>`<button type="button" role="tab" data-i="${i}">${ico(i)}<b>0${i+1}</b>${esc(p.k)}</button>`).join('')}</div>`;
  const stage=dd.querySelector('.dd-stage'),svg=stage.querySelector('svg'),tabs=[...dd.querySelectorAll('.dd-tabs button')];
  const path=k=>svg.querySelector('.dd-'+k),L={};for(const k in D)L[k]=path(k).getTotalLength();
  const balls={};stage.querySelectorAll('.dd-ball').forEach(b=>balls[b.dataset.b]=b);
  const cards=[stage.querySelector('.dd-c1'),stage.querySelector('.dd-c2'),stage.querySelector('.dd-c3')];

  const PHASE_S=3.6;let t=0,last=0,visible=false,cur=-1,item=-1,raf=0;
  const at=(k,f)=>{const p=path(k).getPointAtLength(L[k]*Math.max(0,Math.min(1,f)));return p};
  function place(b,p,o){const s=stage.clientWidth/VW;balls[b].style.transform=`translate(${p.x*s}px,${p.y*s}px)`;balls[b].style.opacity=o}
  function frame(){
    const n=P.length,ph=Math.floor(t)%n,f=t-Math.floor(t),e=f<.5?2*f*f:1-Math.pow(-2*f+2,2)/2; // ease in-out
    if(ph<4){const d=ph<2?'1':'2',g=(ph%2)*.5+e*.5;place('v',at('t'+d,g),1);place('p',at('b'+d,g),1);const m=at('t'+d,g);place('m',m,0)}
    else{const p=at('loop',e);place('m',p,1);place('v',p,0);place('p',p,0)}
    if(ph!==cur)show(ph);
    const it=Math.min(2,Math.floor(f*3));if(it!==item){item=it;cardText(ph,it)}
  }
  function cardText(ph,it){
    const c=cards[ph<2?0:ph<4?1:2],p=P[ph];
    cards.forEach(x=>x.classList.toggle('on',x===c));
    c.innerHTML=`${ico(ph)}<span>${esc(p.items[it])}</span><em>${it+1}/3</em>`;
    c.classList.remove('dd-swap');void c.offsetWidth;c.classList.add('dd-swap');
  }
  function show(i){
    cur=i;item=-1;const p=P[i];
    tabs.forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-selected',k===i);b.tabIndex=k===i?0:-1});
    svg.querySelectorAll('.dd-path').forEach(el=>el.classList.remove('lit'));
    (i<2?['t1','b1']:i<4?['t2','b2']:['loop']).forEach(k=>path(k).classList.add('lit'));
    panel.classList.remove('dd-in');void panel.offsetWidth;panel.classList.add('dd-in');
    panel.innerHTML=`<div class="dd-main"><p class="dd-kicker">${ico(i)}0${i+1} · ${esc(p.k)} <span>· ${esc(p.mode)}</span></p><h4>${esc(p.q)}</h4><p>${esc(p.do)}</p></div>
      <div class="dd-side"><div class="dd-ai"><span>With AI</span><p>${esc(p.ai)}</p></div><div class="dd-eg"><span>In practice</span><p>${esc(p.eg)}</p></div></div>`;
  }
  function loop(now){
    const dt=last?Math.min(80,now-last):0;last=now;
    if(!reduce)t=(t+dt/1000/PHASE_S)%P.length;
    frame();
    if(visible&&!document.hidden)raf=requestAnimationFrame(loop);else last=0;
  }
  function start(){cancelAnimationFrame(raf);last=0;raf=requestAnimationFrame(loop)}
  dd.addEventListener('click',e=>{const b=e.target.closest('.dd-tabs button');if(b){t=+b.dataset.i+.001;frame()}});
  dd.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const i=(cur+(e.key==='ArrowRight'?1:P.length-1))%P.length;t=i+.001;frame();tabs[i].focus()}});
  addEventListener('resize',frame,{passive:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible)start()});
  // Every card starts with its phase's first item, dimmed; the active one lights up.
  [0,2,4].forEach((ph,n)=>{cards[n].innerHTML=`${ico(ph)}<span>${esc(P[ph].items[0])}</span><em>1/3</em>`});
  frame();
  if('IntersectionObserver' in window)new IntersectionObserver(es=>es.forEach(e=>{visible=e.isIntersecting;if(visible)start()}),{threshold:.25}).observe(dd);
})();
