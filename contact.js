// Contact form: submitted to Netlify Forms (saved in the Netlify dashboard and
// emailed to you if notifications are on). Sent in the background so the visitor
// stays on the page; falls back to a normal form post if JavaScript fails.
(function(){
  const form=document.getElementById('contactForm');if(!form)return;
  const status=document.getElementById('contactStatus'),btn=document.getElementById('contactSend'),ref=document.getElementById('contactRef');
  if(ref&&window.pfRef)ref.value=window.pfRef;

  // The form lives in an overlay. "Let's talk", the Contact nav link and the
  // "Write a message" button all open it, on desktop and mobile.
  const overlay=document.getElementById('contactOverlay');let lastFocus=null;
  function open(){if(!overlay)return;lastFocus=document.activeElement;overlay.classList.add('open');overlay.setAttribute('aria-hidden','false');document.body.classList.add('lock');
    if(matchMedia('(hover:hover) and (pointer:fine)').matches)setTimeout(()=>{const f=form.querySelector('input[name=name]');if(f)f.focus({preventScroll:true})},260)}
  function close(){if(!overlay||!overlay.classList.contains('open'))return;overlay.classList.remove('open');overlay.setAttribute('aria-hidden','true');
    if(!document.querySelector('.case-overlay.open,.resume-overlay.open'))document.body.classList.remove('lock');if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true})}
  window.pfOpenContact=open;
  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-contact-open],a[href="#contact"]');
    if(t){e.preventDefault();open();return}
    if(e.target.closest('[data-contact-close]'))close();
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  const q=new URLSearchParams(location.search);
  if(q.get('sent')==='1'&&status){status.textContent='Thanks! Your message is on its way.';status.className='contact-form-status ok';open()}
  else if(location.hash==='#contact'||q.get('contact')==='1')open();
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(!form.reportValidity())return;
    btn.disabled=true;status.className='contact-form-status';status.textContent='Sending…';
    try{
      const res=await fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(new FormData(form)).toString()});
      if(!res.ok)throw new Error(res.status);
      form.reset();if(ref&&window.pfRef)ref.value=window.pfRef;
      status.textContent='Thanks! Your message is on its way. I’ll get back to you soon.';status.className='contact-form-status ok';
      if(window.pfTrack)window.pfTrack('contact_sent');
    }catch(err){
      status.innerHTML='Sorry, that didn’t go through. Please email <a href="mailto:shaikatb365@gmail.com">shaikatb365@gmail.com</a>.';status.className='contact-form-status err';
    }finally{btn.disabled=false}
  });
})();
