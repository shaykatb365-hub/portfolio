// Blog pages (/blog/...): audience mode clean-up and click-to-play YouTube embeds.
(function(){
  if(window.pfMode==='recruiter')document.querySelectorAll('[data-mode="client"]').forEach(el=>el.remove());
  document.addEventListener('click',e=>{const b=e.target.closest('.bp-yt-btn');if(!b)return;const id=b.dataset.yt;
    b.outerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    if(window.pfTrack)pfTrack('video_play',{detail:'blog:'+id})});
})();
