// Flipenny early access page: email sign-up (Netlify Forms, form "flipenny-early-access") and the demo video.
// No track.js, site.js or draft saving here: the privacy policy promises that only GoatCounter counts visits.
// The email goes to Netlify Forms only. GoatCounter just learns that someone joined, never who.
(function(){
  const form=document.getElementById('join'),done=document.getElementById('done'),status=document.getElementById('joinStatus');
  const count=path=>{try{if(window.goatcounter&&window.goatcounter.count)window.goatcounter.count({path,event:true})}catch(e){}};
  const btn=form.querySelector('button');
  function joined(focus){form.hidden=true;done.hidden=false;document.documentElement.classList.add('joined');if(focus)done.focus({preventScroll:true})}
  // Without JavaScript's fetch the form posts normally and comes back here.
  if(new URLSearchParams(location.search).get('joined')==='1')joined(false);
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    btn.disabled=true;btn.textContent='Sending…';status.textContent='';
    try{
      const res=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form)).toString()});
      if(!res.ok)throw new Error(res.status);
      count('flipenny-early-access-joined');
      joined(true);
    }catch(err){
      status.textContent='That didn’t go through. Check your connection and try again.';
    }finally{btn.disabled=false;btn.textContent='Get early access'}
  });
  // "Get early access" further down goes back to the form, ready to type.
  document.querySelector('.again').addEventListener('click',()=>setTimeout(()=>document.getElementById('email').focus({preventScroll:true}),600));
  // YouTube loads only after a tap.
  const play=document.querySelector('[data-yt]');
  if(play)play.addEventListener('click',()=>{
    const f=document.createElement('iframe');
    f.src='https://www.youtube-nocookie.com/embed/'+play.dataset.yt+'?autoplay=1&rel=0&playsinline=1';
    f.title='Flipenny demo video';f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;
    play.replaceWith(f);
    count('flipenny-early-access-video');
  });
})();
