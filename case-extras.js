/* Interactive extras shown inside a case study, above the slides.
   PROJECT_EXTRAS[id] returns HTML; listeners are delegated so they work after innerHTML renders. */
// Animated logo marks (LOGO_MARKS comes from logo-marks.js, built by tools/build-logo-marks.py).
// The mark plays when it scrolls into view, again each time it comes back, and on Replay.
function lmStage(id,bg){const m=typeof LOGO_MARKS!=='undefined'&&LOGO_MARKS[id];return m?`<div class="lm-stage ${bg}" data-mark="${id}">${m}<button type="button" class="lm-replay" data-mark-replay aria-label="Replay the logo animation"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg>Replay</button></div>`:''}
function lmSection(id,bg,eyebrow,title,text){return `<section class="cx cx-mark" aria-label="${title}"><div class="cx-head"><p class="eyebrow">${eyebrow}</p><h3>${title}</h3><p>${text}</p></div>${lmStage(id,bg)}</section>`}
const PROJECT_EXTRAS={
  upsilon:()=>lmSection('upsilon','lm-gold','LOGO IN MOTION','A lotus that turns.','The mark draws itself in gold and settles into its pinwheel: a lotus-star rooted in Balinese heritage, made to feel calm and timeless.'),
  forus:()=>lmSection('forus','lm-light','LOGO IN MOTION','Built to move.','Every letter leans forward, the O is machined like an engine part and the stripes read as speed, so the logo looks in motion even when it stands still.'),
  tfs:()=>lmSection('tfs','lm-dark','LOGO IN MOTION','Time, turned.','The S doubles as an hourglass, so the mark turns like one while the name wraps around it: a healthy break, on the clock.'),
  prism:()=>`<section class="cx cx-box" aria-label="Prism Pop box, rotate in 3D">
    <div class="cx-head"><p class="eyebrow">INTERACTIVE · 3D BOX</p><h3>Turn the box.</h3><p>Drag to rotate the real dieline artwork folded into a box. Every side carries a job: shelf impact on the front, safety and contents on the back, skills on the sides.</p></div>
    <div class="cx-stage" data-box><div class="cx-cube">
      <img class="f-front" src="assets/prism-box/front.webp" alt="Prism Pop box front: Deluxe 60 pieces, rocket built from magnetic tiles">
      <img class="f-back" src="assets/prism-box/back.webp" alt="Prism Pop box back: manufacturer details, safety marks and tile counts">
      <img class="f-left" src="assets/prism-box/left.webp" alt="Prism Pop box side: skills it develops">
      <img class="f-right" src="assets/prism-box/right.webp" alt="Prism Pop box side: rocket line drawing and logo">
      <img class="f-top" src="assets/prism-box/top.webp" alt="Prism Pop box top flap: building brighter minds">
      <img class="f-bottom" src="assets/prism-box/bottom.webp" alt="Prism Pop box bottom flap: unleash the snap">
    </div></div>
    <div class="cx-btns" role="group" aria-label="Show a side"><button type="button" data-face="-20,-28">Front</button><button type="button" data-face="-20,152">Back</button><button type="button" data-face="-20,62">Side</button><button type="button" data-face="-70,-20">Top</button></div>
  </section>`,
  byfn:()=>`<section class="cx cx-logo" aria-label="B.Y.F.N. logo versions">
    <div class="cx-head"><p class="eyebrow">LOGO IN MOTION · LOGO SYSTEM</p><h3>Every letter builds something.</h3><p>The B is a stack of book pages, the Y climbs a staircase, the F is a building block and the N carries a ladder: learning as a way up. Switch versions to see the mark hold up in colour and in one colour.</p></div>
    <div class="cx-logo-view" data-bg="dark">${lmStage('byfn','lm-dark')}<img src="assets/byfn-logo/primary.webp" alt="B.Y.F.N. Build Your Future Now logo, yellow and white on black" data-logo hidden></div>
    <div class="cx-btns" role="group" aria-label="Logo version">
      <button type="button" class="on" data-logo-src="anim" data-bg="dark" data-alt="B.Y.F.N. logo, yellow and white on black">Primary</button>
      <button type="button" data-logo-src="assets/byfn-logo/mono-white.webp" data-bg="dark" data-alt="B.Y.F.N. logo, one-colour white on black">Mono white</button>
      <button type="button" data-logo-src="assets/byfn-logo/mono-black.webp" data-bg="light" data-alt="B.Y.F.N. logo, one-colour black on white">Mono black</button>
    </div>
  </section>`
};
function caseExtra(p){const f=PROJECT_EXTRAS[p.id];return f?f():''}
(function(){
  // Prism box: drag to rotate, buttons snap to a side, gentle idle spin.
  let drag=null;
  const cube=st=>st.querySelector('.cx-cube');
  const set=(st,x,y)=>{st._x=x;st._y=y;cube(st).style.transform=`rotateX(${x}deg) rotateY(${y}deg)`};
  const init=st=>{if(st._init)return;st._init=1;set(st,-20,-28);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const tick=()=>{if(!document.body.contains(st))return;if(!drag&&!st._hold)set(st,st._x,st._y+.12);requestAnimationFrame(tick)};requestAnimationFrame(tick)}};
  const sweep=()=>document.querySelectorAll('[data-box]').forEach(init);
  new MutationObserver(sweep).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('pointerdown',e=>{const st=e.target.closest('[data-box]');if(!st)return;init(st);drag={st,x:e.clientX,y:e.clientY,ox:st._x,oy:st._y};st.setPointerCapture&&st.setPointerCapture(e.pointerId);st.classList.add('grab');st._hold=1;if(window.pfTrack)pfTrack('interact',{project:'prism',detail:'box_drag'})});
  document.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;set(drag.st,Math.max(-85,Math.min(85,drag.ox-dy*.4)),drag.oy+dx*.5)});
  document.addEventListener('pointerup',()=>{if(!drag)return;drag.st.classList.remove('grab');const st=drag.st;drag=null;setTimeout(()=>st._hold=0,2500)});
  document.addEventListener('click',e=>{
    const fb=e.target.closest('[data-face]');
    if(fb){const st=fb.closest('.cx').querySelector('[data-box]');init(st);const [x,y]=fb.dataset.face.split(',').map(Number);st._hold=1;cube(st).classList.add('snap');set(st,x,y);setTimeout(()=>{cube(st).classList.remove('snap')},700);setTimeout(()=>st._hold=0,4000);if(window.pfTrack)pfTrack('interact',{project:'prism',detail:'box_'+fb.textContent.toLowerCase()});return}
    const lb=e.target.closest('[data-logo-src]');
    if(lb){const sec=lb.closest('.cx');const v=sec.querySelector('.cx-logo-view'),img=v.querySelector('[data-logo]'),st=v.querySelector('[data-mark]'),anim=lb.dataset.logoSrc==='anim';v.dataset.bg=lb.dataset.bg;if(st)st.hidden=!anim;img.hidden=anim&&!!st;if(anim&&st)lmPlay(st);else{img.src=lb.dataset.logoSrc;img.alt=lb.dataset.alt}sec.querySelectorAll('[data-logo-src]').forEach(b=>b.classList.toggle('on',b===lb));if(window.pfTrack)pfTrack('interact',{project:'byfn',detail:'logo_'+lb.textContent.toLowerCase().replace(' ','_')})}
  });
})();
// Logo marks: play when 40% visible, reset when fully out of view, Replay button.
function lmPlay(st){st.classList.remove('play');void st.offsetWidth;st.classList.add('play')}
(function(){
  const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.intersectionRatio>=.4){if(!e.target.classList.contains('play'))lmPlay(e.target)}else if(!e.isIntersecting)e.target.classList.remove('play')}),{threshold:[0,.4]}):null;
  const sweep=()=>document.querySelectorAll('[data-mark]:not([data-lm])').forEach(st=>{st.dataset.lm=1;if(io)io.observe(st);else st.classList.add('play')});
  sweep();new MutationObserver(sweep).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-mark-replay]');if(!b)return;const st=b.closest('[data-mark]');lmPlay(st);if(window.pfTrack)pfTrack('interact',{project:st.dataset.mark,detail:'logo:replay'})});
})();
