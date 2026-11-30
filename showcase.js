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

// Hero fan: tall project cards fanned out behind the avatar. After the avatar's
// entrance they spread out, then slowly deal through every project (hover pauses,
// click opens the case study). Built from `projects`, so new work appears here too.
(function(){
  const fan=document.getElementById('heroFan');
  if(!fan||typeof projects==='undefined')return;
  const short={uiux:'UI / UX',brand:'Branding',packaging:'Packaging',social:'Marketing'};
  const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const n=projects.length,small=matchMedia('(max-width:600px)');let SPAN=small.matches?1:2; // cards shown each side of the centre
  fan.innerHTML=projects.map(p=>`<button type="button" class="fan-card fan-${p.cat}" tabindex="-1" data-id="${esc(p.id)}" aria-label="${esc(p.title)}"><span class="fan-face"><span class="fan-top"><em>${short[p.cat]||''}</em><strong>${esc(p.title.split(/\s[—–-]\s/)[0])}</strong></span><span class="fan-shot"><img src="thumbs/reel/${esc(p.id)}.webp" onerror="this.onerror=null;this.src='${esc(p.img)}'" alt="" decoding="async" loading="lazy"></span><span class="fan-meta">${esc((String(p.meta||'').match(/\d{4}(–\d{4})?/)||[''])[0])}</span></span></button>`).join('');
  const cards=[...fan.children];let offset=0,hover=false,visible=true;
  function layout(){
    cards.forEach((c,i)=>{
      let k=((i-offset)%n+n)%n;if(k>n/2)k-=n;
      const on=Math.abs(k)<=SPAN;
      c.style.setProperty('--k',Math.max(-SPAN-1,Math.min(SPAN+1,k)));
      c.classList.toggle('fan-off',!on);c.style.zIndex=String(10-Math.abs(k));
    });
  }
  layout();
  small.addEventListener&&small.addEventListener('change',()=>{SPAN=small.matches?1:2;layout()});
  // Cards only load their images once the hero is ready, so they never slow the first paint.
  // Hover (mouse only): the card steps forward and a landscape preview card appears.
  const stage=fan.parentElement,prev=document.createElement('a');
  prev.className='fan-preview';prev.href='#';prev.setAttribute('aria-hidden','true');prev.tabIndex=-1;stage.appendChild(prev);
  let hot=null,hideT=0;
  const canHover=matchMedia('(hover:hover) and (pointer:fine)');
  function show(card){
    clearTimeout(hideT);if(hot===card)return;
    if(hot)hot.classList.remove('fan-hot');hot=card;card.classList.add('fan-hot');hover=true;
    const p=projects.find(x=>x.id===card.dataset.id);if(!p)return;
    prev.dataset.id=p.id;prev.className='fan-preview fan-'+p.cat;
    prev.innerHTML=`<span class="fp-img"><img src="thumbs/reel/${esc(p.id)}.webp" onerror="this.onerror=null;this.src='${esc(p.img)}'" alt=""></span><span class="fp-body"><em>${short[p.cat]||''} · ${esc(p.meta||'')}</em><strong>${esc(p.title)}</strong><span>${esc(p.desc||'')}</span><b>Open case study →</b></span>`;
    // Always centred over the avatar, in the lower half of the stage.
    const sr=stage.getBoundingClientRect(),w=Math.min(480,sr.width-24);
    prev.style.width=w+'px';prev.style.left=(sr.width-w)/2+'px';prev.style.top=Math.round(sr.height*.5)+'px';
    requestAnimationFrame(()=>prev.classList.add('on'));
  }
  function hide(){hideT=setTimeout(()=>{prev.classList.remove('on');if(hot)hot.classList.remove('fan-hot');hot=null;hover=false},160)}
  fan.addEventListener('mouseover',e=>{const c=e.target.closest('.fan-card');if(c&&canHover.matches&&!c.classList.contains('fan-off'))show(c)});
  fan.addEventListener('mouseout',e=>{if(!e.relatedTarget||(!fan.contains(e.relatedTarget)&&!prev.contains(e.relatedTarget)))hide()});
  prev.addEventListener('mouseenter',()=>clearTimeout(hideT));prev.addEventListener('mouseleave',hide);
  prev.addEventListener('click',e=>{e.preventDefault();if(typeof openCase==='function')openCase(prev.dataset.id)});
  fan.addEventListener('click',e=>{const t=e.target.closest('.fan-card');if(t&&typeof openCase==='function')openCase(t.dataset.id)});
  if('IntersectionObserver' in window)new IntersectionObserver(es=>es.forEach(e=>visible=e.isIntersecting)).observe(fan);
  setTimeout(()=>fan.classList.add('fan-open'),3000);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setTimeout(()=>setInterval(()=>{if(!hover&&visible&&!document.hidden){offset=(offset+1)%n;layout()}},3200),6000);
})();
