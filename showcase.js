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

// Hero halo: small project tiles slowly orbiting the avatar. Built from the same
// `projects` list, so it stays in sync. Clicking a tile opens that case study.
(function(){
  const spin=document.getElementById('haloSpin');
  if(!spin||typeof projects==='undefined')return;
  const list=projects.slice(0,12),n=list.length;
  spin.innerHTML=list.map((p,i)=>`<button type="button" class="halo-tile" tabindex="-1" data-id="${p.id}" title="${p.title.replace(/"/g,'&quot;')}" style="--a:${(360/n)*i}deg;--d:${(i*0.12).toFixed(2)}s"><span><img src="thumbs/reel/${p.id}.webp" onerror="this.onerror=null;this.src='${p.img}'" alt="" loading="lazy" decoding="async"></span></button>`).join('');
  spin.addEventListener('click',e=>{const t=e.target.closest('.halo-tile');if(t&&typeof openCase==='function')openCase(t.dataset.id)});
  const halo=document.getElementById('heroHalo');
  if('IntersectionObserver' in window)new IntersectionObserver(es=>es.forEach(e=>halo.classList.toggle('halo-paused',!e.isIntersecting))).observe(halo);
})();
