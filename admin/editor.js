// On-page editor. Open any page of the site with ?edit=1 in a browser where you are signed in
// to /admin/. Click a heading, paragraph, button or link to change it; hide what you don't
// want; press Save. Changes go live at once (no deploy) through site.js.
(function(){
  const H=window.pfSiteHelpers;if(!H||document.querySelector('.pf-edit-ui'))return;
  const KEY=localStorage.getItem('pf_admin_key')||'';
  const api=(body)=>fetch('/api/admin',{method:'POST',headers:{'content-type':'application/json','x-admin-key':KEY},body:JSON.stringify(body)}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||('Error '+r.status));return j});
  const pending=new Map(); // json key -> override
  const sig=o=>JSON.stringify([o.page,o.sec,o.tag,o.from,o.n]);
  const css=document.createElement('style');
  css.textContent=`
  html.pf-editing [data-pf-can]{outline:1px dashed rgba(248,132,0,.0);outline-offset:3px;cursor:text;transition:outline-color .15s}
  html.pf-editing [data-pf-can]:hover{outline-color:rgba(248,132,0,.9)}
  html.pf-editing [data-pf-on]{outline:2px solid #f88400!important;outline-offset:3px;background:rgba(248,132,0,.07)}
  html.pf-editing [data-pf-changed]{box-shadow:inset 3px 0 0 #f88400}
  html.pf-editing [data-pf-hidden-preview]{display:revert!important;opacity:.35;text-decoration:line-through}
  .pf-edit-ui{position:fixed;z-index:2147483000;font:500 13px/1.3 'DM Sans',system-ui,sans-serif;color:#111}
  .pf-edit-bar{left:50%;bottom:18px;transform:translateX(-50%);display:flex;gap:8px;align-items:center;padding:8px 8px 8px 16px;background:#fff;border-radius:999px;box-shadow:0 12px 40px rgba(0,0,0,.45)}
  .pf-edit-bar b{font-weight:700}.pf-edit-bar span{color:#555;white-space:nowrap}
  .pf-edit-ui button{font:inherit;border:0;border-radius:999px;padding:8px 14px;cursor:pointer;background:#eee;color:#111}
  .pf-edit-ui button.pf-primary{background:#f88400;font-weight:700}
  .pf-edit-ui button:disabled{opacity:.45;cursor:default}
  .pf-edit-pop{display:flex;gap:4px;padding:6px;background:#fff;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.4);flex-wrap:wrap;max-width:min(560px,94vw)}
  .pf-edit-pop button{border-radius:8px;padding:7px 10px}
  .pf-edit-pop .pf-sep{width:1px;background:#ddd;margin:2px 4px}
  .pf-edit-help{right:18px;top:18px;max-width:300px;padding:12px 14px;background:#fff;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.35);line-height:1.45}
  .pf-edit-help p{margin:0 0 6px}.pf-edit-help button{margin-top:4px}
  @media(max-width:640px){.pf-edit-bar{left:10px;right:10px;transform:none;border-radius:16px;flex-wrap:wrap;justify-content:center}.pf-edit-help{left:10px;right:10px;top:auto;bottom:110px}}
  `;
  document.head.appendChild(css);
  document.documentElement.classList.add('pf-editing');

  const bar=document.createElement('div');bar.className='pf-edit-ui pf-edit-bar';
  bar.innerHTML=`<b>Editing this page</b><span data-count>No changes yet</span><button type="button" data-undo disabled>Discard</button><button type="button" class="pf-primary" data-save disabled>Save &amp; publish</button><button type="button" data-exit>Exit</button>`;
  document.body.appendChild(bar);
  const help=document.createElement('div');help.className='pf-edit-ui pf-edit-help';
  help.innerHTML=`<p><b>Click any text to edit it.</b> Headings, paragraphs, buttons, FAQ answers and links all work. Hidden items show faded and crossed out, so you can bring them back.</p><p>Projects, reviews and the career map are edited in the admin panel.</p><button type="button">Got it</button>`;
  help.querySelector('button').onclick=()=>help.remove();
  document.body.appendChild(help);
  const pop=document.createElement('div');pop.className='pf-edit-ui pf-edit-pop';pop.hidden=true;
  document.body.appendChild(pop);

  function mark(){
    document.querySelectorAll('[data-pf-can]').forEach(e=>e.removeAttribute('data-pf-can'));
    H.candidates().forEach(el=>el.setAttribute('data-pf-can',''));
    // Show hidden overrides faded so they can be restored.
    document.querySelectorAll('[data-pf-applied]').forEach(el=>{if(el.style.display==='none'){el.style.display='';el.setAttribute('data-pf-hidden-preview','')}});
  }
  mark();
  document.addEventListener('pf:site',()=>setTimeout(mark,0));

  let active=null,before='';
  function count(){const n=pending.size;bar.querySelector('[data-count]').textContent=n?`${n} unsaved change${n>1?'s':''}`:'No changes yet';bar.querySelector('[data-save]').disabled=!n;bar.querySelector('[data-undo]').disabled=!n}
  function record(el,patch){
    H.remember(el);
    const o={...H.keyOf(el),...(el.__pfO||{}),...patch};
    el.__pfO=o;el.setAttribute('data-pf-changed','');
    pending.set(sig(o),o);count();
  }
  function place(el){
    const r=el.getBoundingClientRect();
    pop.hidden=false;
    const top=r.top>70?r.top-pop.offsetHeight-10:r.bottom+10;
    pop.style.top=Math.max(8,top)+'px';pop.style.left=Math.max(8,Math.min(innerWidth-pop.offsetWidth-8,r.left))+'px';
  }
  function finish(){
    if(!active)return;const el=active;active=null;pop.hidden=true;
    el.contentEditable='false';el.removeAttribute('data-pf-on');
    if(el.innerHTML!==before)record(el,{html:el.innerHTML,hide:false});
  }
  function open(el){
    finish();active=el;H.remember(el);before=el.innerHTML;
    el.setAttribute('data-pf-on','');el.contentEditable='true';el.focus();
    const isLink=el.matches('a')||!!el.closest('a');const link=el.matches('a')?el:el.closest('a');
    const hidden=el.hasAttribute('data-pf-hidden-preview');
    pop.innerHTML=`<button type="button" data-cmd="bold" title="Bold"><b>B</b></button><button type="button" data-cmd="italic" title="Italic"><i>I</i></button><button type="button" data-accent title="Orange accent colour" style="color:#f88400;font-weight:700">Orange</button><button type="button" data-br title="New line">↵ Line</button><span class="pf-sep"></span>${isLink?'<button type="button" data-href>Change link…</button>':'<button type="button" data-link>Add link…</button>'}<button type="button" data-hide>${hidden?'Show again':'Hide'}</button><button type="button" data-reset>Original</button><span class="pf-sep"></span><button type="button" class="pf-primary" data-done>Done</button>`;
    place(el);
    pop.onmousedown=e=>e.preventDefault();
    pop.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.cmd)document.execCommand(b.dataset.cmd);
      if(b.hasAttribute('data-br'))document.execCommand('insertLineBreak');
      if(b.hasAttribute('data-accent')){const s=getSelection();if(s.rangeCount&&!s.isCollapsed){const r=s.getRangeAt(0);const sp=document.createElement('span');sp.className='pf-accent';try{r.surroundContents(sp)}catch(_){}}}
      if(b.hasAttribute('data-link')){const u=prompt('Link address (https://… or /page)');if(u)document.execCommand('createLink',false,u)}
      if(b.hasAttribute('data-href')){const t=link;const u=prompt('Link address',t.getAttribute('href')||'');if(u!==null&&u.trim()){finish();t.setAttribute('href',u.trim());record(t,{href:u.trim()});return}}
      if(b.hasAttribute('data-hide')){const t=el;finish();if(t.hasAttribute('data-pf-hidden-preview')){t.removeAttribute('data-pf-hidden-preview');record(t,{hide:false})}else{t.setAttribute('data-pf-hidden-preview','');record(t,{hide:true})}return}
      if(b.hasAttribute('data-reset')){const t=el;finish();t.innerHTML=t.dataset.pfOrigHtml;if(t.dataset.pfOrigHref)t.setAttribute('href',t.dataset.pfOrigHref);t.removeAttribute('data-pf-hidden-preview');t.removeAttribute('data-pf-changed');const o={...H.keyOf(t)};t.__pfO=null;pending.set(sig(o),{...o,reset:true});count();return}
      if(b.hasAttribute('data-done'))finish();
    };
  }
  // Clicks: edit instead of following links or opening things.
  document.addEventListener('click',e=>{
    if(e.target.closest('.pf-edit-ui'))return;
    const el=e.target.closest('[data-pf-can]');
    if(!el){if(active&&!active.contains(e.target))finish();return}
    e.preventDefault();e.stopPropagation();
    if(el!==active)open(el);
  },true);
  document.addEventListener('keydown',e=>{
    if(!active)return;
    if(e.key==='Escape'){active.innerHTML=before;finish();e.preventDefault()}
    // Space would toggle FAQ items and press buttons: type it instead.
    if(e.key===' '){e.preventDefault();document.execCommand('insertText',false,' ')}
    if(e.key==='Enter'){e.preventDefault();if(e.shiftKey||!active.matches('p,li,dd,blockquote'))document.execCommand('insertLineBreak');else finish()}
  },true);
  document.addEventListener('paste',e=>{if(!active)return;e.preventDefault();document.execCommand('insertText',false,(e.clipboardData||window.clipboardData).getData('text/plain'))},true);

  bar.querySelector('[data-undo]').onclick=()=>{if(confirm('Discard unsaved changes?'))location.reload()};
  bar.querySelector('[data-exit]').onclick=()=>{if(pending.size&&!confirm('Leave without saving?'))return;const u=new URL(location.href);u.searchParams.delete('edit');location.href=u.href};
  window.addEventListener('beforeunload',e=>{if(pending.size){e.preventDefault();e.returnValue=''}});
  bar.querySelector('[data-save]').onclick=async()=>{
    finish();
    const btn=bar.querySelector('[data-save]');btn.disabled=true;btn.textContent='Saving…';
    try{
      const {site}=await api({action:'site'});
      const map=new Map((site.overrides||[]).map(o=>[sig(o),o]));
      for(const [k,o] of pending){
        const prev=map.get(k)||{};
        if(o.reset){map.delete(k);continue}
        const merged={...prev,...o};delete merged.reset;
        if(merged.hide===false)delete merged.hide;
        map.set(k,merged);
      }
      const saved=await api({action:'saveSite',site:{overrides:[...map.values()]}});
      pending.clear();count();
      try{const c=JSON.parse(localStorage.getItem('pf_site_cfg')||'{}');c.overrides=saved.site.overrides;localStorage.setItem('pf_site_cfg',JSON.stringify(c))}catch(_){}
      btn.textContent='Saved ✓';setTimeout(()=>{btn.textContent='Save & publish'},1800);
    }catch(err){alert('Could not save: '+err.message+(String(err.message).includes('password')?'\nSign in again at /admin/.':''));btn.textContent='Save & publish';btn.disabled=false}
  };
})();
