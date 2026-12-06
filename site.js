// Applies what you change in /admin/ to the live page, with no deploy:
//  - text and links you edited on the page (open the site with ?edit=1 while signed in to /admin/)
//  - hidden sections, project order / hidden projects / edited project text
//  - the announcement bar and the "From the blog" section + Blog nav link
// Settings come from /api/site (kept at Netlify's CDN until you save) and are also
// remembered in the browser, so returning visitors see them instantly.
(function(){
  const PAGE=location.pathname.replace(/index\.html$/,'')||'/';
  const LS='pf_site_cfg';
  const ls={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  // Text blocks the on-page editor can change, and areas it leaves alone (built by scripts).
  const EDITABLE='h1,h2,h3,h4,h5,h6,p,li,summary,dt,dd,figcaption,blockquote,small,label,a,button,a span,button span,.eyebrow';
  const SKIP='#projectGrid,#reviewsGrid,#careerMap,#careerCard,#catBar,#categoryList,#caseOverlay,#dd,#ddPanel,.hero-stage,.contact-form,.review-form,.contact-overlay,.resume-overlay,.category-overlay,.home-blog,.pf-banner,.pf-edit-ui,script,noscript,svg';
  const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const secOf=el=>{const s=el.closest('section[id],header[id],footer[id],div[id=ctaBar],nav[id]');return s?s.id:'page'};
  const origText=el=>el.dataset.pfOrig!==undefined?el.dataset.pfOrig:norm(el.textContent);
  // An element can be edited when it is not inside a script-built area and (for links and
  // buttons) holds only text, so icons inside are never lost.
  function editable(el){
    if(!el.matches(EDITABLE)||el.closest(SKIP))return false;
    if(!norm(el.textContent))return false;
    if(el.matches('a,button')&&el.querySelector('svg,img,div,p,h1,h2,h3,h4,i,ul,ol'))return false;
    return true;
  }
  function candidates(){return [...document.querySelectorAll(EDITABLE)].filter(editable)}
  // Key for an element: page + section id + tag + original text + which copy of that text.
  function keyOf(el,all){
    const sec=secOf(el),tag=el.tagName.toLowerCase(),from=origText(el);
    const n=(all||candidates()).filter(x=>x!==el&&secOf(x)===sec&&x.tagName===el.tagName&&origText(x)===from&&(x.compareDocumentPosition(el)&Node.DOCUMENT_POSITION_FOLLOWING)).length;
    return {page:PAGE,sec,tag,from,n};
  }
  function find(o,all){
    const list=all.filter(x=>x.tagName.toLowerCase()===o.tag&&secOf(x)===o.sec&&origText(x)===o.from);
    return list[o.n]||null;
  }
  function remember(el){
    if(el.dataset.pfOrig===undefined){el.dataset.pfOrig=norm(el.textContent);el.dataset.pfOrigHtml=el.innerHTML;if(el.hasAttribute('href'))el.dataset.pfOrigHref=el.getAttribute('href')}
  }
  function applyOverrides(list){
    const all=candidates();
    // Undo anything applied earlier that is no longer in the settings.
    document.querySelectorAll('[data-pf-applied]').forEach(el=>{el.innerHTML=el.dataset.pfOrigHtml;if(el.dataset.pfOrigHref)el.setAttribute('href',el.dataset.pfOrigHref);el.style.display='';el.removeAttribute('data-pf-applied')});
    for(const o of list||[]){
      if((o.page||'/')!==PAGE)continue;
      const el=find(o,all);if(!el)continue;
      remember(el);el.setAttribute('data-pf-applied','');
      if(typeof o.html==='string')el.innerHTML=o.html;
      if(o.href&&el.matches('a'))el.setAttribute('href',o.href);
      if(o.hide)el.style.display='none';
    }
  }
  function applySections(s){
    if(PAGE!=='/')return;
    for(const [id,on] of Object.entries(s||{})){
      if(on!==false)continue;
      const sec=document.getElementById(id);if(sec&&sec.matches('section,div'))sec.remove();
      document.querySelectorAll(`a[href="#${id}"]`).forEach(a=>{if(a.closest('nav,.cta-bar'))a.remove()});
    }
  }
  let projectsBase=null;
  function applyProjects(p){
    try{
      if(typeof projects==='undefined'||!Array.isArray(projects)||!p)return;
      if(!projectsBase)projectsBase=projects.map(x=>({...x}));
      let list=projectsBase.map(x=>({...x,...((p.edits||{})[x.id]||{})})).filter(x=>!(p.hidden||[]).includes(x.id));
      const order=p.order||[];
      if(order.length)list.sort((a,b)=>{const ia=order.indexOf(a.id),ib=order.indexOf(b.id);return (ia<0?999:ia)-(ib<0?999:ib)});
      projects.splice(0,projects.length,...list);
      if(typeof renderProjects==='function'&&document.getElementById('projectGrid'))renderProjects(typeof activeCat!=='undefined'?activeCat:undefined);
      // A case study already open (e.g. from a ?project= link) re-opens with the edited slides/video.
      if(typeof openCase==='function'&&typeof activeCaseId!=='undefined'&&activeCaseId&&p.edits&&p.edits[activeCaseId])openCase(activeCaseId,{updateUrl:false});
    }catch(e){}
  }
  // Covers, videos and slides changed in /admin/ > Projects: the hero fan / reel thumbnails
  // and, on a case-study page (/work/<slug>/), the video and the slide stack.
  let reelObs=null;
  function applyMedia(p){
    const edits=(p&&p.edits)||{};
    const swap=root=>{for(const [id,e] of Object.entries(edits)){if(!e.img)continue;root.querySelectorAll&&root.querySelectorAll(`img[src="thumbs/reel/${id}.webp"],img[src="/thumbs/reel/${id}.webp"]`).forEach(i=>{i.src=e.img})}};
    swap(document);
    if(!reelObs&&Object.values(edits).some(e=>e.img)){reelObs=new MutationObserver(m=>m.forEach(r=>r.addedNodes.forEach(n=>{if(n.nodeType===1)swap(n.parentNode||n)})));reelObs.observe(document.body,{childList:true,subtree:true})}
    const id=document.body.dataset.project,e=id&&edits[id];
    if(!e||!document.body.classList.contains('work-page'))return;
    const media=document.querySelector('.wp-media');if(!media)return;
    const name=(document.querySelector('.wp-hero h1')||{}).textContent||'Case study';
    if(typeof e.youtube==='string'){
      let box=media.querySelector('.case-yt');
      if(!e.youtube){const sec=media.querySelector('.case-video-section');if(sec&&box)sec.remove()}
      else if(box){box.dataset.yt=e.youtube;if(e.poster){const im=box.querySelector('img');if(im)im.src=e.poster}}
      else{const sec=document.createElement('section');sec.className='case-video-section';sec.innerHTML=`<div class="case-video-heading"><div><p class="eyebrow">WATCH THE WALKTHROUGH</p><h3>${esc(name)}, in 90 seconds.</h3><p>A guided overview of the problem framing, design decisions and proposed experience.</p></div></div><div class="case-video-frame case-yt" data-yt="${esc(e.youtube)}"><button type="button" class="case-yt-play" aria-label="Play the ${esc(name)} video"><img src="${esc(e.poster||e.img||'')}" alt="" loading="lazy"><span class="case-yt-btn"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M36 24 L36 76 L80 50 Z"/></svg></span></button></div>`;media.prepend(sec)}
    } else if(e.poster){const im=media.querySelector('.case-yt img');if(im)im.src=e.poster}
    applyCompare(media,e,name);
    if(Array.isArray(e.slides)&&e.slides.length){
      const stack=media.querySelector('.case-slide-stack');if(!stack)return;
      const clean=u=>String(u||'').replace(/^\//,'');
      const old=new Map();[...stack.children].forEach(c=>{const im=c.querySelector('img');if(im)old.set(clean(im.getAttribute('src')),c)});
      const total=e.slides.length,pad=v=>String(v).padStart(2,'0');
      const frag=document.createDocumentFragment();
      e.slides.forEach((src,i)=>{
        let node=old.get(clean(src));
        if(node){node=node.cloneNode(true)}
        else{node=document.createElement('button');node.className='case-slide';node.type='button';node.innerHTML=`<img src="${esc(src)}" alt="${esc(name)} case study slide ${i+1} of ${total}" loading="lazy"><span></span>`}
        const b=node.matches('.case-slide')?node:node.querySelector('.case-slide');
        if(b){b.setAttribute('aria-label',`View slide ${i+1} larger`);const sp=b.querySelector('span');if(sp)sp.textContent=`${pad(i+1)} / ${pad(total)}`}
        frag.appendChild(node);
      });
      stack.replaceChildren(frag);
      const lab=media.querySelector('.case-slide-toolbar span');if(lab)lab.textContent=lab.textContent.replace(/\d+ SLIDES/,total+' SLIDES');
    }
  }
  // Before/after sliders on a case-study page: rebuilt from the edits, falling back to what the page already shows.
  function applyCompare(media,e,name){
    const keys=['compare','compareTitle','compareText','compareTags','compareWide'];
    if(!keys.some(k=>e[k]!==undefined))return;
    const sec=media.querySelector('.case-compare');
    const txt=sel=>{const n=sec&&sec.querySelector(sel);return n?n.textContent:''};
    const pairs=e.compare===null?[]:Array.isArray(e.compare)?e.compare:sec?[...sec.querySelectorAll('figure.cmp')].map(f=>({label:(f.querySelector('figcaption strong')||{}).textContent||'',note:(f.querySelector('figcaption span')||{}).textContent||'',before:(f.querySelector('.cmp-before')||{}).getAttribute?.('src')||'',after:(f.querySelector('.cmp-after')||{}).getAttribute?.('src')||'',beforeAlt:(f.querySelector('.cmp-before')||{}).alt,afterAlt:(f.querySelector('.cmp-after')||{}).alt,ratio:((f.querySelector('.cmp-frame')||{}).style||{}).aspectRatio||''})):[];
    const ok=pairs.filter(c=>c.before&&c.after);
    if(!ok.length){if(sec)sec.remove();return}
    const wide=e.compareWide!==undefined?e.compareWide:!!(sec&&sec.classList.contains('wide'));
    const tags=e.compareTags||[txt('.cmp-tag-b')||'Before',txt('.cmp-tag-a')||'After'];
    const title=e.compareTitle||txt('.case-video-heading h3')||'Before and after.',text=e.compareText||txt('.case-video-heading p:not(.eyebrow)');
    const r=c=>{const m=String(c.ratio||'').replace(/\s/g,'').match(/^(\d+)\/(\d+)$/);return m?m[1]+'/'+m[2]:''};
    const fig=(c,i)=>{const ra=r(c);return `<figure class="cmp${wide&&i?' cmp-off':''}" data-cmp="${i}"${ra?` style="--r:${ra.split('/')[0]/ra.split('/')[1]}"`:''}><div class="cmp-frame" style="--pos:50%${ra?`;aspect-ratio:${ra}`:''}"><img class="cmp-after" src="${esc(c.after)}" alt="${esc(c.afterAlt||`${c.label}, after: ${name}`)}" loading="lazy"><img class="cmp-before" src="${esc(c.before)}" alt="${esc(c.beforeAlt||`${c.label}, before: ${c.beforeName||'original'}`)}" loading="lazy"><span class="cmp-tag cmp-tag-b">${esc(tags[0])}</span><span class="cmp-tag cmp-tag-a">${esc(tags[1])}</span><span class="cmp-line" aria-hidden="true"><i>‹ ›</i></span><input type="range" min="0" max="100" value="50" aria-label="${esc(c.label)}: slide between before and after"></div><figcaption><strong>${esc(c.label)}</strong>${c.note?`<span>${esc(c.note)}</span>`:''}</figcaption></figure>`};
    const tabs=wide&&ok.length>1?`<div class="cmp-tabs" role="tablist">${ok.map((c,i)=>`<button type="button" role="tab" class="cmp-tab${i?'':' is-on'}" aria-selected="${!i}" data-cmp-tab="${i}">${esc(c.label)}</button>`).join('')}</div>`:'';
    const n=document.createElement('section');n.className='case-compare'+(wide?' wide':'');
    n.innerHTML=`<div class="case-video-heading"><div><p class="eyebrow">BEFORE / AFTER</p><h3>${esc(title)}</h3><p>${esc(text)}</p></div></div>${tabs}<div class="cmp-grid">${ok.map(fig).join('')}</div>`;
    if(sec)sec.replaceWith(n);
    else{const at=media.querySelector('.case-slide-toolbar,.case-slide-stack');media.insertBefore(n,at||null)}
    media.dataset.layout='compare';
  }
  function needCss(){if(!document.querySelector('link[href$="blog.css"]')){const l=document.createElement('link');l.rel='stylesheet';l.href='/blog.css';document.head.appendChild(l)}}
  const fmt=iso=>new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  function applyBlog(b){
    document.querySelectorAll('.home-blog,[data-pf-blog-link]').forEach(x=>x.remove());
    if(!b||!b.count||PAGE!=='/')return;
    if(b.navLink!==false){
      const navLinks=document.querySelector('.nav-links');
      if(navLinks){const a=document.createElement('a');a.href='/blog/';a.textContent='Blog';a.setAttribute('data-pf-blog-link','');const c=navLinks.querySelector('a[href="#contact"]');navLinks.insertBefore(a,c||null)}
    }
    if(b.homeSection!==false&&b.latest&&b.latest.length){
      needCss();
      const t=norm(b.homeTitle||'Notes on design').split(' ');
      const last=t.pop();
      const s=document.createElement('section');s.className='home-blog';s.id='blog';s.setAttribute('aria-labelledby','homeBlogTitle');
      s.innerHTML=`<div class="home-blog-head"><div><p class="eyebrow">FROM THE BLOG</p><h2 id="homeBlogTitle">${esc(t.join(' '))} <span>${esc(last)}</span></h2></div><a class="home-blog-all" href="/blog/">All articles →</a></div><div class="bp-list">${b.latest.map(p=>`<article class="bp-card"><a href="/blog/${esc(p.slug)}/" class="bp-card-link">${p.cover?`<span class="bp-card-img"><img src="${esc(p.cover)}" alt="${esc(p.coverAlt||'')}" loading="lazy" decoding="async"></span>`:''}<span class="bp-card-body"><small>${fmt(p.publishedAt)} · ${p.minutes||1} min read</small><strong>${esc(p.title)}</strong><em>${esc(p.description||'')}</em></span></a></article>`).join('')}</div>`;
      const before=document.getElementById('contact');
      if(before)before.parentNode.insertBefore(s,before);
    }
  }
  function applyBanner(b){
    document.querySelectorAll('.pf-banner').forEach(x=>x.remove());document.body.classList.remove('has-pf-banner');document.body.style.paddingTop='';
    if(!b||!b.on||!b.text)return;
    try{if(sessionStorage.getItem('pf_banner_x')===b.text)return}catch(e){}
    needCss();
    const d=document.createElement('div');d.className='pf-banner';d.setAttribute('role','region');d.setAttribute('aria-label','Announcement');
    d.innerHTML=`<span>${esc(b.text)}</span>${b.link?`<a href="${esc(b.link)}">${esc(b.label||'Learn more')} →</a>`:''}<button type="button" aria-label="Close announcement">×</button>`;
    d.querySelector('button').onclick=()=>{try{sessionStorage.setItem('pf_banner_x',b.text)}catch(e){}applyBanner(null)};
    document.body.prepend(d);
    if(document.querySelector('.nav,.wp-nav')){
      d.style.position='fixed';d.style.left='0';d.style.right='0';d.style.top='0';
      const h=d.offsetHeight;document.documentElement.style.setProperty('--pf-banner-h',h+'px');document.body.classList.add('has-pf-banner');document.body.style.paddingTop=h+'px';
    }
  }
  let current='';
  function apply(cfg){
    if(!cfg)return;const sig=JSON.stringify(cfg);if(sig===current)return;current=sig;
    try{applySections(cfg.sections)}catch(e){}
    try{applyProjects(cfg.projects)}catch(e){}
    try{applyMedia(cfg.projects)}catch(e){}
    try{applyOverrides(cfg.overrides)}catch(e){}
    try{applyBlog(cfg.blog)}catch(e){}
    try{applyBanner(cfg.banner)}catch(e){}
    window.pfSiteConfig=cfg;
    document.dispatchEvent(new CustomEvent('pf:site',{detail:cfg}));
  }
  window.pfApplySite=apply;
  try{apply(JSON.parse(ls.get(LS)||'null'))}catch(e){}
  fetch('/api/site').then(r=>r.ok?r.json():null).then(cfg=>{if(!cfg)return;ls.set(LS,JSON.stringify(cfg));apply(cfg)}).catch(()=>{});

  // On-page editor: /?edit=1 while signed in to /admin/ (same browser).
  const q=new URLSearchParams(location.search);
  let key='';try{key=localStorage.getItem('pf_admin_key')||''}catch(e){}
  if(key&&(q.get('edit')==='1')){const s=document.createElement('script');s.src='/admin/editor.js';s.defer=true;document.body.appendChild(s)}
  window.pfSiteHelpers={candidates,keyOf,editable,origText,remember,norm,PAGE,EDITABLE};
})();
