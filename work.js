// Case-study pages (/work/<slug>/): the same interactions as the home-page popup.
(function(){
  const id=document.body.dataset.project;
  // Recruiter version: take freelance-only bits out of the page.
  if(window.pfMode==='recruiter')document.querySelectorAll('[data-mode="client"]').forEach(el=>el.remove());
  // Before / after slider and its tabs.
  document.addEventListener('input',e=>{if(e.target.matches('.cmp-frame input'))e.target.parentElement.style.setProperty('--pos',e.target.value+'%')});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-cmp-tab]');if(!b)return;const s=b.closest('.case-compare'),i=b.dataset.cmpTab;
    s.querySelectorAll('.cmp-tab').forEach(x=>{const on=x===b;x.classList.toggle('is-on',on);x.setAttribute('aria-selected',on)});
    s.querySelectorAll('.cmp').forEach(f=>f.classList.toggle('cmp-off',f.dataset.cmp!==i))});
  // YouTube: load the player only when the visitor presses play.
  document.addEventListener('click',e=>{const b=e.target.closest('.case-yt-play');if(!b)return;const box=b.parentElement,yt=box.dataset.yt;
    box.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1&modestbranding=1" title="Case study video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    if(window.pfTrack)pfTrack('video_play',{project:id,detail:'youtube_page'})});
  document.querySelectorAll('.case-media video').forEach(v=>v.addEventListener('play',()=>{if(window.pfTrack)pfTrack('video_play',{project:id,detail:'mp4_page'})},{once:true}));
  // Slides: tap to enlarge.
  document.addEventListener('click',e=>{const b=e.target.closest('.case-slide');if(!b)return;const img=b.querySelector('img');const lb=document.createElement('div');lb.className='slide-lightbox';
    lb.innerHTML=`<button type="button" aria-label="Close enlarged slide">×</button><img src="${img.src}" alt="${img.alt}">`;lb.onclick=()=>lb.remove();document.body.appendChild(lb)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.slide-lightbox').forEach(l=>l.remove())});
  // Tracking: a page visit counts as opening the case study.
  addEventListener('load',()=>{if(window.pfTrack)pfTrack('case_open',{project:id,layout:'page'})});
})();

// Reviews block above the next-step card.
(function(){const end=document.querySelector('.wp-end'),id=document.body.dataset.project||(document.querySelector('[data-project]')||{}).dataset?.project;if(end&&window.pfKindWords&&id)window.pfKindWords(end.parentNode,id,end)})();
