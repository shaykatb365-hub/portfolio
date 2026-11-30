// "The full archive" reel: every project from the `projects` list in script.js,
// shown as two slowly drifting rows of cards under Selected Work.
//
// To add a new case study: add it to `projects` in script.js and drop a 560x420
// image at thumbs/reel/<id>.webp (falls back to the project's normal image).
// It appears here automatically. Order in the reel = order in `projects`.
//
// Performance: pure CSS transform animation (GPU, no JS per frame), images are
// small lazy-loaded webp, and the animation pauses whenever the reel is off-screen,
// the tab is hidden, or the visitor prefers reduced motion.
(function(){
  const reel=document.getElementById('reel');
  if(!reel||typeof projects==='undefined')return;
  const rows=[...reel.querySelectorAll('.reel-track')];
  const catName=Object.fromEntries((typeof cats!=='undefined'?cats:[]).map(c=>[c[0],c[1]]));
  const year=p=>(String(p.meta||'').match(/\d{4}/)||[''])[0];
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  const card=(p,clone)=>`<button type="button" class="reel-card" data-id="${esc(p.id)}"${clone?' tabindex="-1" aria-hidden="true"':''} aria-label="Open ${esc(p.title)}">
    <span class="reel-img"><img src="thumbs/reel/${esc(p.id)}.webp" data-fallback="${esc(p.img)}" alt="" loading="lazy" decoding="async" width="560" height="420"></span>
    <span class="reel-info"><span class="reel-kicker">${esc(catName[p.cat]||'')}${year(p)?' · '+year(p):''}</span><span class="reel-title">${esc(p.title)}</span></span>
    <span class="reel-rating" data-rating-for="${esc(p.id)}"></span>
  </button>`;

  // Split into two rows (alternating, so each row mixes disciplines), then repeat
  // each row's cards until it is wide enough to loop seamlessly.
  const split=[[],[]];projects.forEach((p,i)=>split[i%2].push(p));
  rows.forEach((track,i)=>{
    const list=split[i]||[];if(!list.length){track.parentElement.remove();return}
    let set=list;while(set.length<6)set=set.concat(list);
    track.innerHTML=set.map(p=>card(p,false)).join('')+set.map(p=>card(p,true)).join('');
    track.style.setProperty('--reel-duration',(set.length*7)+'s');
  });
  const count=document.getElementById('reelCount');if(count)count.textContent=projects.length;

  reel.addEventListener('error',e=>{const img=e.target;if(img.tagName==='IMG'&&img.dataset.fallback&&img.src.indexOf(img.dataset.fallback)<0)img.src=img.dataset.fallback},true);
  reel.addEventListener('click',e=>{const c=e.target.closest('.reel-card');if(c&&typeof openCase==='function')openCase(c.dataset.id)});

  // Pause when off-screen or when the visitor presses Pause.
  const toggle=document.getElementById('reelToggle');let userPaused=false;
  const setRunning=on=>reel.classList.toggle('reel-paused',!on||userPaused);
  if('IntersectionObserver' in window){new IntersectionObserver(es=>es.forEach(e=>setRunning(e.isIntersecting)),{rootMargin:'100px'}).observe(reel)}
  if(toggle)toggle.addEventListener('click',()=>{userPaused=!userPaused;toggle.setAttribute('aria-pressed',userPaused);toggle.querySelector('span').textContent=userPaused?'Play':'Pause';reel.classList.toggle('reel-paused',userPaused)});
  // "See them all": show every project in the grid above.
  const all=document.getElementById('reelAll');
  if(all)all.addEventListener('click',()=>{if(typeof renderProjects==='function'){renderProjects('all');document.getElementById('projectGrid').scrollIntoView({behavior:'smooth',block:'start'})}});
})();

// Hero fan: tall project cards fanned out behind the avatar, drifting in one smooth,
// continuous motion through every project.
//  - hover a card: it comes to the front, grows slightly, and the motion pauses
//  - click a card: a frosted preview opens over the avatar (click it to open the case study)
// Built from `projects`, so new work appears here automatically.
(function(){
  const fan=document.getElementById('heroFan');
  if(!fan||typeof projects==='undefined')return;
  const short={uiux:'UI / UX',brand:'Branding',packaging:'Packaging',social:'Marketing'};
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const n=projects.length,small=matchMedia('(max-width:600px)');
  fan.innerHTML=projects.map(p=>`<button type="button" class="fan-card fan-${p.cat}" tabindex="-1" data-id="${esc(p.id)}" aria-label="${esc(p.title)}"><span class="fan-face"><span class="fan-top"><em>${short[p.cat]||''}</em><strong>${esc(p.title.split(/\s[—–-]\s/)[0])}</strong></span><span class="fan-shot"><img src="thumbs/reel/${esc(p.id)}.webp" onerror="this.onerror=null;this.src='${esc(p.img)}'" alt="" decoding="async" loading="lazy"></span><span class="fan-meta">${esc((String(p.meta||'').match(/\d{4}(–\d{4})?/)||[''])[0])}</span></span></button>`).join('');
  const cards=[...fan.children];
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SECONDS_PER_CARD=3.6;
  let offset=0,spread=0,hot=null,previewOpen=false,visible=true,last=0;

  let step=15;const readStep=()=>{step=parseFloat(getComputedStyle(fan).getPropertyValue('--step'))||15};readStep();addEventListener('resize',readStep,{passive:true});
  function draw(){
    const span=small.matches?1:2;
    cards.forEach((c,i)=>{
      let k=((i-offset)%n+n)%n;if(k>n/2)k-=n;
      const a=Math.abs(k),o=Math.max(0,Math.min(1,(span+.75-a)/.75));
      const isHot=c===hot;
      const kk=k*spread;
      c.style.transform=`rotate(${kk*step}deg) translateY(${kk*kk*4+(isHot?-18:0)}px) scale(${(1-kk*kk*.025)*(isHot?1.1:1)*(.86+.14*spread)})`;
      c.style.opacity=String(o*Math.min(1,spread*1.4));
      c.style.zIndex=String(isHot?40:Math.round(30-a*4));
      c.style.pointerEvents=o>.5?'auto':'none';
    });
  }
  function frame(t){
    const dt=last?Math.min(64,t-last):0;last=t;
    if(spread<1)spread=Math.min(1,spread+dt/1100);
    const paused=hot||previewOpen||!visible||document.hidden||reduce;
    if(!paused&&spread>=1)offset=(offset+dt/1000/SECONDS_PER_CARD)%n;
    draw();
    if(visible&&!document.hidden)requestAnimationFrame(frame);else last=0;
  }
  draw();
  setTimeout(()=>{fan.classList.add('fan-open');requestAnimationFrame(frame)},3000);
  if('IntersectionObserver' in window)new IntersectionObserver(es=>es.forEach(e=>{const was=visible;visible=e.isIntersecting;if(visible&&!was&&fan.classList.contains('fan-open'))requestAnimationFrame(frame)})).observe(fan);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&visible&&fan.classList.contains('fan-open'))requestAnimationFrame(frame)});

  // Hover selects (mouse only).
  const canHover=matchMedia('(hover:hover) and (pointer:fine)');
  fan.addEventListener('mouseover',e=>{const c=e.target.closest('.fan-card');if(c&&canHover.matches&&!previewOpen){hot=c;fan.classList.add('fan-paused')}});
  fan.addEventListener('mouseleave',()=>{if(!previewOpen){hot=null;setTimeout(()=>{if(!hot)fan.classList.remove('fan-paused')},380)}});

  // Click opens the frosted preview over the avatar; clicking the preview opens the case study.
  const stage=fan.parentElement,prev=document.createElement('div');
  prev.className='fan-preview';prev.setAttribute('role','dialog');prev.setAttribute('aria-label','Project preview');stage.appendChild(prev);
  function openPreview(card){
    const p=projects.find(x=>x.id===card.dataset.id);if(!p)return;
    hot=card;previewOpen=true;fan.classList.add('fan-paused');
    prev.dataset.id=p.id;prev.className='fan-preview fan-'+p.cat;
    prev.innerHTML=`<span class="fp-img"><img src="thumbs/reel/${esc(p.id)}.webp" onerror="this.onerror=null;this.src='${esc(p.img)}'" alt=""></span><span class="fp-body"><em>${short[p.cat]||''} · ${esc(p.meta||'')}</em><strong>${esc(p.title)}</strong><span>${esc(p.desc||'')}</span><b>Open case study →</b></span><button type="button" class="fp-close" aria-label="Close preview">×</button>`;
    const sr=stage.getBoundingClientRect(),w=Math.min(480,sr.width-24);
    prev.style.width=w+'px';prev.style.left=(sr.width-w)/2+'px';prev.style.top=Math.round(sr.height*(small.matches?.46:.5))+'px';
    requestAnimationFrame(()=>prev.classList.add('on'));
  }
  function closePreview(){prev.classList.remove('on');previewOpen=false;hot=null;setTimeout(()=>{if(!hot)fan.classList.remove('fan-paused')},380)}
  fan.addEventListener('click',e=>{const c=e.target.closest('.fan-card');if(c){e.stopPropagation();openPreview(c)}});
  prev.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(e.target.closest('.fp-close'))return closePreview();closePreview();if(typeof openCase==='function')openCase(prev.dataset.id)});
  document.addEventListener('click',e=>{if(previewOpen&&!prev.contains(e.target))closePreview()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&previewOpen)closePreview()});
})();
