// Unique views and likes per project, shown on project cards and in the open case study.
// The server counts each person once (browser id + a hashed device/network fingerprint),
// so refreshing, reopening or a private window on the same device doesn't add more.
// ?notrack=1 browsers (yours) never add views.
(function(){
  const API='/api/views';
  const local=/^(localhost|127\.)/.test(location.hostname)||location.protocol==='file:';
  const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
  let vid=store.get('pf_vid');if(!vid){vid=Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);store.set('pf_vid',vid)}
  const notrack=()=>store.get('pf_notrack')==='1'||/[?&]notrack=1/.test(location.search);
  let views={},likes={};
  const eye='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const heart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 3.9 4.5 7.2 4.5c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.6 3.1 4.4 6.6-1.7 4.8-9.2 9.4-9.2 9.4z"/></svg>';
  const fmt=n=>n>=1000?(n/1000).toFixed(n>=10000?0:1).replace(/\.0$/,'')+'k':String(n);
  const post=b=>fetch(API,{method:'POST',body:JSON.stringify(Object.assign({vid},b)),headers:{'content-type':'application/json'},keepalive:true}).then(r=>r.ok?r.json():null).catch(()=>null);
  const current=()=>{try{return typeof activeCaseId!=='undefined'?activeCaseId:null}catch(e){return null}};
  const isLiked=id=>store.get('pf_liked_'+id)==='1';

  function paint(){
    document.querySelectorAll('.project-card[data-id]').forEach(c=>{
      const id=c.dataset.id,v=views[id]||0,l=likes[id]||0;let b=c.querySelector('.project-views');
      if(!v&&!l){if(b)b.remove();return}
      if(!b){b=document.createElement('span');b.className='project-views';const m=c.querySelector('.project-meta');if(m)m.appendChild(b)}
      b.innerHTML=(v?`<i>${eye}${fmt(v)} ${v===1?'view':'views'}</i>`:'')+(l?`<i class="pv-like">${heart}${fmt(l)}</i>`:'');
    });
    const k=document.getElementById('caseKicker'),id=current();let box=document.getElementById('caseStats');
    if(!k||!id){if(box)box.remove();return}
    if(!box){box=document.createElement('div');box.id='caseStats';box.className='case-stats'}
    // Phones: the header is too tight, so the stats sit at the top of the case intro instead.
    const intro=document.getElementById('caseIntro'),phone=innerWidth<=600;
    if(phone&&intro){if(box.parentNode!==intro)intro.prepend(box)}else if(box.previousElementSibling!==k)k.after(box);
    const v=views[id]||0,l=likes[id]||0,on=isLiked(id);
    box.innerHTML=(v?`<span class="cs-views">${eye}${fmt(v)} ${v===1?'view':'views'}</span>`:'')+
      `<button type="button" class="cs-like${on?' on':''}" aria-pressed="${on}" aria-label="${on?'Unlike':'Like'} this project">${heart}<span>${l?fmt(l):'Like'}</span></button>`;
  }

  document.addEventListener('click',async e=>{
    const b=e.target.closest('.cs-like');if(!b)return;
    const id=current();if(!id)return;
    const on=!isLiked(id);
    // Optimistic update, then settle with the server's answer.
    if(on)store.set('pf_liked_'+id,'1');else store.del('pf_liked_'+id);
    likes[id]=Math.max(0,(likes[id]||0)+(on?1:-1));paint();
    const btn=document.querySelector('.cs-like');if(btn&&on){btn.classList.remove('pop');void btn.offsetWidth;btn.classList.add('pop')}
    if(local)return;
    const r=await post({project:id,action:on?'like':'unlike'});
    if(r&&!r.changed){likes[id]=Math.max(0,(likes[id]||0)+(on?-1:1));if(r.liked)store.set('pf_liked_'+id,'1');else store.del('pf_liked_'+id);paint()}
    else if(r&&typeof r.likes==='number'){likes[id]=r.likes;paint()}
    if(window.pfTrack&&on)window.pfTrack('click',{project:id,detail:'like'});
  });

  const grid=document.getElementById('projectGrid');
  if(grid)new MutationObserver(paint).observe(grid,{childList:true});
  if(!local)fetch(API).then(r=>r.ok?r.json():null).then(d=>{if(d){views=d.views||{};likes=d.likes||{};paint()}}).catch(()=>{});
  // Count a case study the first time this person opens it.
  const overlay=document.getElementById('caseOverlay');
  if(overlay)new MutationObserver(()=>{
    if(!overlay.classList.contains('open'))return;
    const id=current();if(!id)return;
    if(!local&&!notrack()&&!store.get('pf_viewed_'+id)){
      store.set('pf_viewed_'+id,'1');
      post({project:id,action:'view'}).then(r=>{if(r&&r.counted){views[id]=(views[id]||0)+1;paint()}});
    }
    paint();
  }).observe(overlay,{attributes:true,attributeFilter:['class']});
  window.pfViews={set(v,l){views=v||{};likes=l||{};paint()}}; // for local previews
})();
