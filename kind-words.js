// Reviews on case studies (case pages and the home-page popup) + the hand-added reviews list.
// Shows this project's approved reviews first, then general client reviews, each tagged so a
// general review never reads as a review of this particular project.
//
// PF_CURATED: real reviews and LinkedIn recommendations added by hand (real ones only).
//   {name:'Full name',role:'Role, Company',relation:'client',stars:5,text:'…',source:'LinkedIn recommendation',at:'2026-01-15'}
window.PF_CURATED=[
];
// Spelling fix for the owner's name only (reviewers sometimes type "Shaikat"); the rest of a review is shown as written.
window.pfReviewText=t=>String(t||'').replace(/\bShaikat\b/g,'Shaykat');
// Long reviews: clamp to a few lines with a "Read more" toggle. Call after cards are on the page.
window.pfClamp=function(root){
  if(!root)return;
  root.querySelectorAll('.rv-card blockquote').forEach(q=>{
    if(q.dataset.clamp)return;q.dataset.clamp='1';q.classList.add('rv-clamp');
    if(q.scrollHeight<=q.clientHeight+4){q.classList.remove('rv-clamp');return}
    const b=document.createElement('button');b.type='button';b.className='rv-more';b.textContent='Read more';
    b.addEventListener('click',e=>{e.stopPropagation();const open=q.classList.toggle('rv-clamp');b.textContent=open?'Read more':'Show less'});
    q.after(b);
  });
};
(function(){
  const API='/api/ratings',local=/^(localhost|127\.)/.test(location.hostname)||location.protocol==='file:';
  let wait=null;
  const load=()=>wait||(wait=(local?Promise.resolve(window.PF_RATINGS_DEMO||null):fetch(API).then(r=>r.ok?r.json():null).catch(()=>null)));
  const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const REL={client:'Client',colleague:'Colleague',manager:'Manager',recruiter:'Recruiter',other:''};
  const stars=n=>`<span class="rv-stars" aria-label="${n} out of 5">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`;
  const initials=n=>(n||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const card=(r,tag)=>{const who=[r.role,REL[r.relation]].filter(Boolean).join(' · ');
    return `<figure class="rv-card">${stars(r.stars||5)}<blockquote>${esc(window.pfReviewText(r.text))}</blockquote><figcaption><span class="rv-avatar" aria-hidden="true">${esc(initials(r.name))}</span><span><strong>${esc(r.name||'Anonymous')}</strong>${who?`<small>${esc(who)}</small>`:''}</span><span class="rv-on">${esc(tag)}</span></figcaption></figure>`};
  window.pfKindWords=function(host,id,before){
    if(!host)return;
    load().then(d=>{
      const ps=(d&&d.projects)||{},by=(a,b)=>(a.at<b.at?1:-1);
      const own=((ps[id]||{}).reviews||[]).slice().sort(by).map(r=>card(r,'On this project'));
      const general=(window.PF_CURATED||[]).concat((ps.client||{}).reviews||[]).sort(by).map(r=>card(r,r.source||'General review'));
      const cards=own.concat(general).slice(0,6);
      const old=host.querySelector('.kw-block');if(old)old.remove();
      if(!cards.length)return;
      const sec=document.createElement('section');sec.className='kw-block';
      sec.innerHTML=`<p class="eyebrow">KIND WORDS</p><h3>What people say about working with me</h3><div class="reviews-grid kw-grid">${cards.join('')}</div>`;
      host.insertBefore(sec,before&&before.parentNode===host?before:null);
      if(window.pfDots)window.pfDots(sec.querySelector('.kw-grid'));
      requestAnimationFrame(()=>window.pfClamp(sec));
    });
  };
})();
