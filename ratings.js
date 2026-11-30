// Project ratings: a quiet 5-star "Was this useful?" block at the end of every
// case study, plus the average on cards once a project has 3+ ratings.
// Written notes only appear publicly after you approve them on /stats.html.
(function(){
  const API='/api/ratings';
  const local=/^(localhost|127\.)/.test(location.hostname)||location.protocol==='file:';
  const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  const esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  let vid=store.get('pf_vid');if(!vid){vid=Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);store.set('pf_vid',vid)}
  let summary={};
  const star='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>';

  // Average badges on reel cards and project cards.
  function badges(){
    document.querySelectorAll('[data-rating-for]').forEach(el=>{const s=summary[el.dataset.ratingFor];el.innerHTML=s&&s.avg?`<b>★</b> ${s.avg.toFixed(1)} <span>(${s.count})</span>`:''});
    document.querySelectorAll('.project-card[data-id]').forEach(c=>{
      const s=summary[c.dataset.id];let b=c.querySelector('.project-rating');
      if(!(s&&s.avg)){if(b)b.remove();return}
      if(!b){b=document.createElement('span');b.className='project-rating';const top=c.querySelector('.project-top');if(top)top.appendChild(b)}
      b.innerHTML=`<b>★</b> ${s.avg.toFixed(1)} <span>(${s.count})</span>`;
    });
  }
  const grid=document.getElementById('projectGrid');
  if(grid)new MutationObserver(badges).observe(grid,{childList:true});
  if(!local)fetch(API).then(r=>r.ok?r.json():null).then(d=>{if(d&&d.projects){summary=d.projects;badges()}}).catch(()=>{});

  // The rating block inside an open case study.
  const overlay=document.getElementById('caseOverlay'),scroller=document.getElementById('caseScroll');
  if(!overlay||!scroller)return;
  const box=document.createElement('section');box.className='case-rate';box.id='caseRate';scroller.appendChild(box);
  let openedAt=0,current=null;
  const caseId=()=>{try{return typeof activeCaseId!=='undefined'?activeCaseId:null}catch(e){return null}};

  function render(id){
    const mine=store.get('pf_rated_'+id),s=summary[id]||{};
    const reviews=(s.reviews||[]).map(r=>`<figure class="case-review"><div class="case-review-stars" aria-label="${r.stars} out of 5">${'★'.repeat(r.stars)}<span>${'★'.repeat(5-r.stars)}</span></div><blockquote>${esc(r.text)}</blockquote>${r.name?`<figcaption>${esc(r.name)}</figcaption>`:''}</figure>`).join('');
    box.innerHTML=`<div class="case-rate-inner">
      <div class="case-rate-head"><div><p class="eyebrow">YOUR TAKE</p><h3>How did this case study land?</h3></div>${s.avg?`<p class="case-rate-avg"><b>★ ${s.avg.toFixed(1)}</b> from ${s.count} ratings</p>`:''}</div>
      <form class="case-rate-form" novalidate>
        <div class="case-stars" role="radiogroup" aria-label="Rate from 1 to 5 stars">${[1,2,3,4,5].map(n=>`<button type="button" role="radio" aria-checked="${mine==n}" aria-label="${n} star${n>1?'s':''}" data-n="${n}" class="${mine>=n?'on':''}">${star}</button>`).join('')}</div>
        <div class="case-rate-more" ${mine?'':'hidden'}>
          <textarea name="text" rows="2" maxlength="400" placeholder="Anything that stood out? (optional)"></textarea>
          <div class="case-rate-row"><input name="name" maxlength="40" placeholder="Your name or role (optional)"><input name="website" class="case-rate-hp" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="case-rate-send">Send</button></div>
        </div>
        <p class="case-rate-status" role="status" aria-live="polite">${mine?`You rated this ${mine}★. Thanks! You can change it anytime.`:''}</p>
      </form>
      ${reviews?`<div class="case-reviews">${reviews}</div>`:''}
    </div>`;
    const form=box.querySelector('form'),btns=[...box.querySelectorAll('.case-stars button')],more=box.querySelector('.case-rate-more'),status=box.querySelector('.case-rate-status');
    let chosen=+mine||0;
    const paint=n=>btns.forEach(b=>b.classList.toggle('on',+b.dataset.n<=n));
    btns.forEach(b=>{
      b.onmouseenter=()=>paint(+b.dataset.n);b.onmouseleave=()=>paint(chosen);
      b.onclick=()=>{chosen=+b.dataset.n;btns.forEach(x=>x.setAttribute('aria-checked',x===b));paint(chosen);more.hidden=false;submit(true)};
    });
    form.onsubmit=e=>{e.preventDefault();submit(false)};
    async function submit(starOnly){
      if(!chosen)return;
      const text=starOnly?'':form.text.value.trim(),name=starOnly?'':form.name.value.trim();
      if(!starOnly&&!text){status.textContent='Saved your rating. Add a note above if you like.';return}
      status.textContent='Saving…';
      store.set('pf_rated_'+id,String(chosen));
      if(window.pfTrack&&starOnly)window.pfTrack('rate',{project:id,stars:chosen});
      if(local){status.textContent=`Thanks! You rated this ${chosen}★.`;return}
      try{
        const r=await fetch(API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({project:id,stars:chosen,text,name,vid,website:form.website.value,ms:Date.now()-openedAt})});
        const d=await r.json().catch(()=>({}));
        if(!r.ok)throw new Error(d.error||'');
        status.textContent=text?'Thank you! Your note will appear once it’s reviewed.':`Thanks! You rated this ${chosen}★.`;
        if(text){form.text.value='';form.name.value=''}
      }catch(err){status.textContent=err.message||'Couldn’t save that. Please try again.'}
    }
  }
  new MutationObserver(()=>{
    const open=overlay.classList.contains('open'),id=caseId();
    if(open&&id&&id!==current){current=id;openedAt=Date.now();render(id)}
    if(!open){current=null}
  }).observe(overlay,{attributes:true,attributeFilter:['class']});
  if(overlay.classList.contains('open')&&caseId()){current=caseId();openedAt=Date.now();render(current)}
})();
