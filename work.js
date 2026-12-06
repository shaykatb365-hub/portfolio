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
  // YouTube: same as the home popup. Opened from a project tap on the home page, the video starts by
  // itself (with sound where the browser allows it, else muted with a "Tap for sound" button).
  let ytApi;const loadYT=()=>ytApi||(ytApi=new Promise((res,rej)=>{if(window.YT&&YT.Player)return res(YT);const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();res(YT)};const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';sc.async=true;sc.onerror=()=>rej();document.head.appendChild(sc);setTimeout(rej,6000)}).catch(e=>{ytApi=null;throw e}));
  const iframe=(box,yt)=>{box.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1&modestbranding=1" title="Case study video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`};
  function startYT(box,auto){
    if(!box||box.dataset.started)return;box.dataset.started='1';const yt=box.dataset.yt,b=box.querySelector('.case-yt-play');if(b)b.classList.add('loading');
    const mount=document.createElement('div');mount.className='case-yt-mount';box.appendChild(mount);let muted=false;
    const offerSound=pl=>{if(muted)return;muted=true;pl.mute();pl.playVideo();const u=document.createElement('button');u.type='button';u.className='case-yt-unmute';u.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Tap for sound';u.onclick=()=>{pl.unMute();pl.setVolume(100);u.remove()};box.appendChild(u)};
    loadYT().then(YT=>{const pl=new YT.Player(mount,{host:'https://www.youtube-nocookie.com',videoId:yt,playerVars:{autoplay:1,rel:0,modestbranding:1,playsinline:1},
      events:{onReady:ev=>{ev.target.unMute();ev.target.playVideo();setTimeout(()=>{const s=pl.getPlayerState&&pl.getPlayerState();if(s===-1||s===5)offerSound(pl)},3500)},
        onAutoplayBlocked:()=>offerSound(pl),onStateChange:ev=>{if(ev.data===1||ev.data===3){b&&b.remove()}}}})}).catch(()=>iframe(box,yt));
    if(window.pfTrack)pfTrack('video_play',{project:id,detail:auto?'youtube_page_auto':'youtube_page'});
  }
  window.pfStartYT=startYT;
  document.addEventListener('click',e=>{const b=e.target.closest('.case-yt-play');if(!b)return;startYT(b.parentElement,false)});
  let fromTap=false;try{fromTap=sessionStorage.getItem('pfAutoVid')===id;sessionStorage.removeItem('pfAutoVid')}catch(e){}
  if(fromTap){const go=(n=0)=>{const box=document.querySelector('.case-yt');if(box)startYT(box,true);else if(n<4)setTimeout(()=>go(n+1),600)};if(document.readyState==='complete')go();else window.addEventListener('load',go)}
  else if(document.querySelector('.case-yt'))(window.requestIdleCallback||(f=>setTimeout(f,2500)))(()=>loadYT().catch(()=>{}));
  document.querySelectorAll('.case-media video').forEach(v=>v.addEventListener('play',()=>{if(window.pfTrack)pfTrack('video_play',{project:id,detail:'mp4_page'})},{once:true}));
  // Slides: tap to enlarge.
  document.addEventListener('click',e=>{const b=e.target.closest('.case-slide');if(!b)return;const img=b.querySelector('img');const lb=document.createElement('div');lb.className='slide-lightbox';
    lb.innerHTML=`<button type="button" aria-label="Close enlarged slide">×</button><img src="${img.src}" alt="${img.alt}">`;lb.onclick=()=>lb.remove();document.body.appendChild(lb)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.slide-lightbox').forEach(l=>l.remove())});
  // Tracking: track.js reports this page as a case study (open, time, scroll, slides, sliders).
})();

// Reviews block above the next-step card.
(function(){const end=document.querySelector('.wp-end'),id=document.body.dataset.project||(document.querySelector('[data-project]')||{}).dataset?.project;if(end&&window.pfKindWords&&id)window.pfKindWords(end.parentNode,id,end)})();
