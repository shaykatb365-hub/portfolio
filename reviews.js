// "Kind words" section, shown on both the freelance and the recruiter version.
// Three sources, newest first:
//  1. PF_CURATED (kind-words.js): reviews and LinkedIn recommendations added by hand (real ones only).
//  2. Client / colleague reviews left with the form below (project "client"),
//     which appear once you approve them on /stats.html.
//  3. Approved written reviews left on individual case studies.
(function(){
  const CURATED=window.PF_CURATED||[]; // hand-added reviews live in kind-words.js
  const API='/api/ratings';
  const local=/^(localhost|127\.)/.test(location.hostname)||location.protocol==='file:';
  const grid=document.getElementById('reviewsGrid'),form=document.getElementById('reviewForm');if(!grid||!form)return;
  const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  const REL={client:'Client',colleague:'Colleague',manager:'Manager',recruiter:'Recruiter',other:''};
  const title=id=>{try{const p=projects.find(x=>x.id===id);return p?p.title.split(' — ')[0]:id}catch(e){return id}};
  const stars=n=>`<span class="rv-stars" aria-label="${n} out of 5">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`;
  const initials=n=>(n||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();

  function card(r){
    const who=[r.role,REL[r.relation]].filter(Boolean).join(' · ');
    const tag=r.project&&r.project!=='client'?`<button type="button" class="rv-on" data-case-open="${esc(r.project)}">on ${esc(title(r.project))}</button>`:r.source?`<span class="rv-on">${esc(r.source)}</span>`:'';
    return `<figure class="rv-card">${stars(r.stars||5)}<blockquote>${esc(window.pfReviewText?window.pfReviewText(r.text):r.text)}</blockquote><figcaption><span class="rv-avatar" aria-hidden="true">${esc(initials(r.name))}</span><span><strong>${esc(r.name||'Anonymous')}</strong>${who?`<small>${esc(who)}</small>`:''}</span>${tag}</figcaption></figure>`;
  }
  function render(summary){
    const list=CURATED.slice();
    const ps=(summary&&summary.projects)||{};
    for(const [id,p] of Object.entries(ps))for(const r of (p.reviews||[]))list.push(Object.assign({project:id},r));
    list.sort((a,b)=>(a.project==='client'||!a.project?0:1)-(b.project==='client'||!b.project?0:1)||(a.at<b.at?1:-1));
    grid.innerHTML=list.map(card).join('');
    document.getElementById('reviews').classList.toggle('empty',!list.length);
    if(window.pfDots)window.pfDots(grid);
    if(window.pfClamp)requestAnimationFrame(()=>window.pfClamp(grid));
    const o=summary&&summary.overall,el=document.getElementById('reviewsOverall');
    if(o&&o.avg&&el){el.innerHTML=`<b>★ ${o.avg.toFixed(1)}</b> average from ${o.count} ratings`;el.hidden=false}
  }
  render(null);
  if(!local)fetch(API).then(r=>r.ok?r.json():null).then(d=>{if(d)render(d)}).catch(()=>{});
  grid.addEventListener('click',e=>{const b=e.target.closest('[data-case-open]');if(b&&typeof openCase==='function')openCase(b.dataset.caseOpen)});

  // The form stays folded behind a button so the section stays short.
  const opener=document.getElementById('reviewOpen');
  if(opener)opener.addEventListener('click',()=>{const open=form.hidden;form.hidden=!open;opener.setAttribute('aria-expanded',String(open));const g=opener.querySelector('.ro-go');if(g)g.textContent=open?'Close':'Write a review →';if(open){form.querySelector('textarea').focus({preventScroll:true});form.scrollIntoView({block:'nearest',behavior:'smooth'})}});
  if(location.hash==='#reviews'&&opener){form.hidden=false;opener.setAttribute('aria-expanded','true');const g=opener.querySelector('.ro-go');if(g)g.textContent='Close'}

  // Leave-a-review form (same spam protection as case-study ratings).
  const starBox=form.querySelector('.review-stars'),status=document.getElementById('reviewStatus');
  const svg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>';
  starBox.innerHTML=[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="false" aria-label="${n} star${n>1?'s':''}" data-n="${n}">${svg}</button>`).join('');
  const btns=[...starBox.children];let chosen=0;const shownAt=Date.now();
  const paint=n=>btns.forEach(b=>b.classList.toggle('on',+b.dataset.n<=n));
  btns.forEach(b=>{b.onmouseenter=()=>paint(+b.dataset.n);b.onmouseleave=()=>paint(chosen);b.onclick=()=>{chosen=+b.dataset.n;btns.forEach(x=>x.setAttribute('aria-checked',x===b));paint(chosen)}});
  if(window.pfMode==='recruiter'){const rel=form.querySelector('select[name=relation]');if(rel)rel.value='recruiter'}
  form.addEventListener('focusin',()=>{if(window.pfTrack)window.pfTrack('review_start')},{once:true});
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(!chosen){status.textContent='Pick a star rating first.';return}
    if(!form.reportValidity())return;
    let vid=store.get('pf_vid');if(!vid){vid=Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);store.set('pf_vid',vid)}
    const body={project:'client',stars:chosen,text:form.text.value.trim(),name:form.name.value.trim(),role:form.role.value.trim(),relation:form.relation.value,vid,website:form.website.value,ms:Date.now()-shownAt};
    status.textContent='Sending…';
    if(window.pfTrack)window.pfTrack('review_sent',{stars:chosen,detail:body.relation});
    if(local){status.textContent='Thank you! (Local preview: not saved.)';return}
    try{const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'');
      form.reset();chosen=0;paint(0);status.textContent='Thank you! Your review will appear once it’s checked.'}
    catch(err){status.textContent=err.message||'Couldn’t send that. Please try again.'}
  });
})();
