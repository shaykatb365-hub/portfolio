// Each case study also has its own page (/work/<slug>/, built by tools/build-work-pages.mjs).
// The home page keeps the popup (fast, and it carries the CASE_LAYOUT A/B test); card titles are
// real links to the pages so search engines find them, and the popup links to its page.
const PF_PAGE=id=>(window.PF_PAGES||{})[id]||'';
// Projects with a /work/ page open that page; the popup is only for projects without one (owner, 4 Dec).
function pfGo(id){const u=PF_PAGE(id);if(u){try{sessionStorage.setItem('pfAutoVid',id)}catch(e){}location.href=u;return}openCase(id)}
const projects=[
{id:'omaf',title:'OMAF Water ERP',cat:'uiux',meta:'2022–2026 · Live product + v2 redesign',desc:'A bottling-plant ERP I designed at 22, still used daily by 20+ staff. Four years later I audited the code, 30 tables and every history row, then redesigned the ten screens the data said were failing.',tags:['Product Design','Field Research','Live ERP','Data-led Redesign','20+ Daily Users'],img:'thumbs/omaf.jpg',youtube:'zmF3t8zZzsA',poster:'thumbs/omaf-v2.jpg',videoTitle:'OMAF, then and now.',videoText:'What shipped in 2022, what four years of live data revealed, and how I would build the ten key screens today.',note:'v1 is live in production since 2022 · v2 (2026) is a redesign concept built from an audit of the live system, not yet shipped.',compareWide:true,compareTags:['v1 · live','v2 · 2026'],compareTitle:'Same factory, four years apart.',compareText:'Drag across each screen to compare the v1 that still runs the plant with the v2 I would build today. Demo data only.',compare:[{label:'Dashboard',before:'assets/omaf-compare/before-dashboard.jpg',after:'assets/omaf-compare/after-dashboard.jpg',beforeName:'OMAF v1',ratio:'1600/1260',note:'Three line charts became a morning view: today’s sales, what’s owed, low stock and what needs attention.'},{label:'Invoices',before:'assets/omaf-compare/before-invoices.jpg',after:'assets/omaf-compare/after-invoices.jpg',beforeName:'OMAF v1',ratio:'1600/1260',note:'Seven coloured buttons on every row became a status per invoice and two everyday actions.'},{label:'New invoice',before:'assets/omaf-compare/before-invoice.jpg',after:'assets/omaf-compare/after-invoice.jpg',beforeName:'OMAF v1',ratio:'1600/1260',note:'Pack sizes typed by hand became a SKU picker that fills crates, pieces and totals.'},{label:'Customer balances',before:'assets/omaf-compare/before-balances.jpg',after:'assets/omaf-compare/after-balances.jpg',beforeName:'OMAF v1',ratio:'1600/1260',note:'A single debt number became an ageing bar, so late payers show up before they become bad debt.'}],chaptersReplace:[7,14],chaptersIntro:{title:'Eight screens, then and now.',text:'Drag across each screen to compare the v1 that still runs the plant with the v2 I would build today. Demo data only.'},chapters:[{label:"History",title:"Fixes that everyone can see, and nobody can lose.",for:["Owner", "Management"],before:'assets/omaf-compare/before-history.jpg',after:'assets/omaf-compare/after-history.jpg',problem:"An admin fix looked exactly like a worker’s entry: no name, no reason. So counts were fixed straight in the database.",found:"63 admin fixes in four years. Admins need to fix, the owner needs to trust. Deleting breaks the trail, but showing every fix buries the floor’s entries.",decision:"Keep every fix, never delete it, and hide fixes by default behind one switch. The switch changes the view, never the stock totals.",solution:"A badge, a reason and the admin’s name on every fix. Reversal and refunds grouped at the same time. A fix can’t exceed the original."},{label:"Add item",title:"21 ways to add an item became one form.",for:["Management", "Accountant"],before:'assets/omaf-compare/before-additem.jpg',after:'assets/omaf-compare/after-additem.jpg',problem:"Every module had its own add form, and recipes were stored differently for each item type. A fix in one form never reached the others.",found:"21 separate add flows in the code. Admins think about what they’re adding, not which module it lives in. Everything except bought stock has a recipe.",decision:"One form with a type switch: Stock-in, Component, Production or Product. The same recipe block for every type, in the order the floor already knows.",solution:"21 add forms down to 12, all with server-side checks. Packs (SKUs) are defined inside the product, with codes filled in."},{label:"New invoice",title:"Pack sizes stopped being typed by hand.",for:["Accountant", "Floor worker"],before:'assets/omaf-compare/before-invoice.jpg',after:'assets/omaf-compare/after-invoice.jpg',problem:"Products had no variants. On every invoice line, office staff typed the pack size (Blok) and worked out the pieces by hand.",found:"Zero variants in four years of data, and the pack size re-entered on every line. I had named the missing SKU layer as my biggest v1 regret.",decision:"Add packs (SKUs) on top of products, but keep the invoice’s field order and printout exactly as they are, so nobody relearns the form.",solution:"Type “1 l” to pick a pack with crates in stock. Low stock is flagged before saving. It saves into the same fields as today."},{label:"Roles",title:"Access by job, not page by page.",for:["Owner", "Management"],before:'assets/omaf-compare/before-roles.jpg',after:'assets/omaf-compare/after-roles.jpg',problem:"Access was ticked page by page for every person, on web and app separately. Editing a staff user could drop permissions by accident.",found:"14 logins fell into five jobs. People come and go; jobs rarely change.",decision:"Roles as a new layer added on top, which still writes the old permission fields, so the staff app needs no change.",solution:"Five starting roles, one view, add, edit and reverse grid per role, and a list of who a change affects before saving."},{label:"Invoices",title:"Seven buttons on every row became two.",for:["Accountant", "Owner"],before:'assets/omaf-compare/before-invoices.jpg',after:'assets/omaf-compare/after-invoices.jpg',problem:"Seven same-weight, colour-coded buttons on every row, and no payment status on the list.",found:"Delete was already owner-only and Refund needed a permission; refunds stay listed with a badge. The gap was hierarchy: every action looked equally urgent.",decision:"Keep the permissions exactly as they are. Show only the two everyday actions, View and Copy, on the row; the rest move into the invoice.",solution:"A status on every invoice: Paid, Part paid, Due or Overdue. Cards for this month, owed and overdue. Search by taxpayer ID."},{label:"Customer balances",title:"Late payers surface before they become bad debt.",for:["Accountant", "Owner"],before:'assets/omaf-compare/before-balances.jpg',after:'assets/omaf-compare/after-balances.jpg',problem:"One debt total per customer, with no sense of how late it was. Follow-ups depended on memory.",found:"Per-invoice payment tracking already existed, but 0 payments were logged in it. Buyers paid loosely in lump sums, and staff wouldn’t give up that flexibility. 356 payments went in per customer instead.",decision:"Keep the flexibility: staff log one amount per customer, and the system applies it to the oldest open invoices. Use the due date that already exists to age the debt.",solution:"Debt by age (not due, 1–30, 31–60, 60+ days), a statement with a running balance, and one dialog to record a payment."},{label:"Dashboard",title:"A business that can see itself, every morning.",for:["Owner", "Management"],before:'assets/omaf-compare/before-dashboard.jpg',after:'assets/omaf-compare/after-dashboard.jpg',problem:"Answers lived in five places: analytics, balances, stock, purchasing and history. The owner asked people instead of the system.",found:"The morning questions were always the same four: what did we sell, who owes, what did we make, what is running low.",decision:"Lead with what needs action, not a chart to read. Label every entry the same way History does, so the two always agree.",solution:"Four numbers, a ranked “needs attention” list, finished stock in packs, and a live feed of who did what, from where."},{label:"Components and recipes",title:"Recipe changes from the floor, kept on the record.",for:["Floor worker", "Owner"],before:'assets/omaf-compare/before-components.jpg',after:'assets/omaf-compare/after-components.jpg',problem:"Anyone with the Components page in the app could edit a recipe, like grams of resin per preform. Update overwrote it: no record of who changed it, or why.",found:"The floor needs this freedom: resin batches and machine settings vary. 4,382 component batches were logged, each deducted with whatever recipe was current that day.",decision:"Keep the floor’s freedom to change a recipe, but save every change as a new version with a reason, applied from the next batch.",solution:"Now and new side by side, a weight check, a reason in one tap, versions the owner can see in History, and a live stock check when logging."}],slides:Array.from({length:15},(_,i)=>`assets/omaf-slides/slide-${String(i+1).padStart(2,'0')}.jpg`),url:'https://www.behance.net/gallery/248620209/OMAF-Water-Digitizing-a-Manufacturing-Plant'},
{id:'flipenny',title:'Flipenny — Personal Finance Tracker',cat:'uiux',meta:'2026 · Personal project',desc:'A personal finance tracker that makes tracking easy: it finds your payments in bank messages, so you don’t have to remember each one, then shows where the money went and if it will last. Shaped by 4+ years of tracking my own money and a review of 102 similar apps.',tags:['Mobile App','Fintech','Market Research','Product Strategy','Privacy UX'],img:'thumbs/flipenny.jpg',youtube:'OB5KeHQoA6Y',poster:'thumbs/flipenny.jpg',videoTitle:'Flipenny, in 80 seconds.',videoText:'From paying to knowing what is left: found payments, duplicates, autopay, budgets and next month. Sample data shown.',note:'Personal project · Working Android build, not released, so there are no user results. All screens use sample data. Code written with Claude.',compareTags:['Version 1.8','Version 2.0.16'],compareTitle:'Home, before and after.',compareText:'Drag the handle to compare an early Home with the current one. Both show the same sample data.',compare:[{label:'Home',beforeName:'version 1.8',before:'assets/flipenny-compare/before-home.jpg',after:'assets/flipenny-compare/after-home.jpg',note:'Two meters and two switches became one amount for today and one card for the month, with the answer at its foot.'},{label:'What you have',beforeName:'version 1.8',before:'assets/flipenny-compare/before-have.jpg',after:'assets/flipenny-compare/after-have.jpg',note:'Accounts hidden behind a sideways swipe became one grid: every account in view, with what changed today.'}],url:'',slides:Array.from({length:13},(_,i)=>`assets/flipenny-v2-slides/slide-${String(i+1).padStart(2,'0')}.jpg`)},
{id:'easyorder',title:'Easy Order — QR Ordering',cat:'uiux',meta:'2026 · Product Design Case Study',desc:'One QR-first ordering system for restaurant dine-in and hotel room service: five roles from guest to runner, one shared kitchen pipeline, and an allergy note traced from the guest’s phone to the pass. No app, no account.',tags:['Service Design','Multi-role System','QR Ordering','Hospitality'],img:'thumbs/easyorder.jpg',youtube:'-EZDl5a7yDE',poster:'thumbs/easyorder.jpg',videoTitle:'Easy Order, the walkthrough.',videoText:'Two service contexts, five roles and one shared pipeline: how a single order moves from a table or a hotel room to the pass and back.',note:'Product design case study · Proposed system and open questions to validate, not shipped product results.',url:'',slides:Array.from({length:13},(_,i)=>`assets/easyorder-slides/slide-${String(i+1).padStart(2,'0')}.jpg`)},
{id:'helium',title:'Helium Air — Book Now Redesign',cat:'uiux',meta:'2026 · UX/UI Case Study',desc:'Redesigning an AC brand’s Book Now page for a first-time buyer: a 12-point UX audit, WCAG 2.2 AA fixes, a bento-grid hi-fi for desktop and mobile, and a Figma prototype where one tap updates every price.',tags:['UX Audit','E-commerce','Accessibility','Interactive Prototype'],img:'thumbs/helium.jpg',compareWide:true,compareTags:['Live page','Redesign'],compareTitle:'The first screen, before and after.',compareText:'Drag across to compare the live Book Now page with the redesign at desktop 1440. Fit, running cost, warranty and the all-in price now sit above the fold.',compare:[{label:'Book Now · first fold',before:'assets/helium-compare/before-top.jpg',after:'assets/helium-compare/after-top.jpg',beforeName:'live Helium Air page',ratio:'1440/900',note:'Price with GST, the bulk discount and the pincode check moved up beside Buy Now, so a first-time buyer has every answer without scrolling.'}],youtube:'seMFc0bFSZk',poster:'thumbs/helium.jpg',videoTitle:'Helium Air, the walkthrough.',videoText:'Five buyer questions, twelve problems on the live page, and how the redesign answers each one before Buy Now.',note:'Independent redesign exploration · Proposed solution and metrics to validate, not shipped product results.',url:'',slides:Array.from({length:16},(_,i)=>`assets/helium-slides/slide-${String(i+1).padStart(2,'0')}.jpg`)},
{id:'hoomanely',title:'Hoomanely — Activation & Community',note:'Independent redesign exploration · Proposed solutions and target metrics, not shipped product results.',cat:'uiux',meta:'2026 · UX/UI Case Study',desc:'Redesigning activation and community for a proactive pet-health platform. Two problems, four hypotheses, five high-fidelity screens and three real-user test sessions.',tags:['Activation','Community UX','Product Thinking','Usability Testing'],img:'thumbs/hoomanely-video-cover.jpg',youtube:'d2Iv_e2CMUo',poster:'thumbs/hoomanely-video-cover.jpg',url:'https://www.behance.net/gallery/256765221/Hoomanely-Redesigning-Activation-Community',slides:Array.from({length:19},(_,i)=>`assets/hoomanely-slides/slide-${String(i+1).padStart(2,'0')}.jpg`)},
{id:'sahi',title:'Sahi',cat:'uiux',meta:'2026 · Self-initiated concept',desc:'A verified, anonymous school-review platform — product architecture, identity verification, trust logic, complaint lifecycle and 20 screens.',tags:['Product Strategy','Trust Architecture','PWA','20 Screens'],img:'thumbs/sahi.jpg',url:'https://www.behance.net/gallery/250418159/Sahi-Indias-First-Verified-School-Reviews',note:'Self-initiated concept · Not a launched product; numbers describe the problem space, not results.',slides:Array.from({length:14},(_,i)=>`assets/sahi-slides/slide-${String(i+1).padStart(2,'0')}.jpg`)},
{id:'smart',title:'Smart Food Safe',cat:'uiux',meta:'2026 · Product design case study',desc:'A supplier food-safety query portal with a complete workflow, four key screens and six reusable component systems, delivered end-to-end in seven days.',tags:['SaaS UI/UX','Workflow Design','Design System'],img:'thumbs/smartfood.jpg',url:'https://www.behance.net/gallery/249878423/FOOD-SAFETY-COMPLIANCE-MODULE-CASE-STUDY',note:'Design assignment · Proposed solution, not a shipped product.',slides:Array.from({length:21},(_,i)=>`assets/smart-slides/slide-${String(i+1).padStart(2,'0')}.jpg`)},
{id:'serene',title:'Serene Wellness',cat:'uiux',meta:'2025 · Unofficial redesign concept',desc:'An unofficial redesign and full rebrand of Anyo, a live health and wellness app: a calmer home screen, cycle tracking promoted to a first-class experience, and a new onboarding flow, built on a custom design system.',tags:['Redesign','Rebrand','Cycle Tracking','Design System','Onboarding'],img:'thumbs/serene.jpg',note:'Unofficial concept · Not affiliated with or commissioned by Anyo. “Before” screens are from the live Anyo app (March 2026).',url:'https://www.behance.net/gallery/247893911/Serene-Wellness-UIUX-Design',compareTitle:'Anyo, redesigned as Serene.',compareText:'Drag the handle to compare the live Anyo app with the Serene redesign.',compare:[{label:'Home dashboard',beforeName:'Anyo',before:'assets/serene-compare/before-home.jpg',after:'assets/serene-compare/after-home.jpg',note:'Empty zero-state cards and a notification banner become live vitals at a glance.'},{label:'Cycle tracking',beforeName:'Anyo',before:'assets/serene-compare/before-cycle.jpg',after:'assets/serene-compare/after-cycle.jpg',note:'A promo card buried in the feed becomes the phase, day and advice up front.'}],longform:true,slides:Array.from({length:10},(_,i)=>`assets/serene-slides/slide-${String(i+1).padStart(2,'0')}.jpg`)},
{id:'upsilon',title:'Upsilon Estate Bali',cat:'brand',meta:'2024 · Bali',desc:'A timeless luxury identity rooted in Balinese heritage — built around a refined visual system across touchpoints.',tags:['Brand Identity','Luxury','Stationery','Signage','Social Media'],slides:Array.from({length:12},(_,i)=>`assets/upsilon-slides/slide-${String(i+1).padStart(2,'0')}.jpg`),longform:true,img:'thumbs/upsilon.jpg',also:['social'],url:'https://www.behance.net/gallery/246943467/Upsilon-Estate-Bali-%28Logo-and-Brand-design%29'},
{id:'tfs',title:'Time For Salad',cat:'brand',meta:'2019 · Brooklyn, NY',desc:'Brand identity, sub-brand architecture, packaging, and environmental signage for a healthy salad and cold-pressed juicery in Brooklyn.',tags:['Brand Identity','Sub-brand Architecture','Signage','Packaging'],slides:Array.from({length:9},(_,i)=>`assets/tfs-slides/slide-${String(i+1).padStart(2,'0')}.jpg`),longform:true,img:'thumbs/tfs.jpg',url:'https://www.behance.net/gallery/247084967/Time-for-Salad-Flagship-Brand-Identity',also:['packaging']},
{id:'forus',title:'Forus Logistics',cat:'brand',meta:'2024 · Germany',desc:'A kinetic identity system engineered for motion — built for a global transportation brand operating across Europe.',tags:['Brand Identity','Logo System','Vehicle Livery'],slides:Array.from({length:8},(_,i)=>`assets/forus-slides/slide-${String(i+1).padStart(2,'0')}.jpg`),longform:true,img:'thumbs/forus.jpg',url:'https://www.behance.net/gallery/247009971/Forus-Logistics-Branding'},
{id:'byfn',title:'B.Y.F.N.',cat:'brand',meta:'2022 · Uzbekistan',desc:'Brand identity and stationery system for an education centre in Uzbekistan — logo, colour system, business collateral and marketing materials.',tags:['Brand Identity','Stationery','Freelance'],slides:Array.from({length:6},(_,i)=>`assets/byfn-slides/slide-${String(i+1).padStart(2,'0')}.jpg`),img:'thumbs/byfn.jpg',url:'https://www.behance.net/gallery/190937383/BYFN-LOGO-BRANDING'},
{id:'prism',title:'Prism Pop',cat:'packaging',meta:'2025 · Packaging',desc:'Brand identity and structural packaging design for a children’s magnetic tile toy — from dieline engineering to retail-ready shelf presence across multiple SKU variants.',tags:['Structural Packaging','Dieline Engineering','Retail'],slides:Array.from({length:8},(_,i)=>`assets/prism-slides/slide-${String(i+1).padStart(2,'0')}.jpg`),longform:true,note:'Self-initiated packaging study, not a client project.',img:'thumbs/prism-pop.jpg',url:'https://www.behance.net/gallery/248883893/Prism-Pop-From-Dieline-to-Shelf'},
{id:'vixii',title:'VIXII Pop-Up — Email & Invite Design',cat:'social',meta:'2026 · United Kingdom',desc:'Email marketing and digital invite design for VIXII Rooms — a pop-up in Marylebone, London.',tags:['Email Design','E-Invite','Event Marketing','VIXII'],img:'thumbs/vixii-popup.jpg',url:'email-design-vixii-popup.html'},
{id:'memeraki',title:'Art in Context',cat:'social',meta:'2026 · Design exercise',desc:'A curatorial design exercise for MeMeraki — placing Indian folk and craft artworks into three fully realised interior aesthetics.',tags:['Art Curation','Interior Context','MeMeraki'],slides:Array.from({length:10},(_,i)=>`assets/memeraki-slides/slide-${String(i+1).padStart(2,'0')}.jpg`),img:'thumbs/memeraki.jpg',url:'https://www.behance.net/gallery/250018659/Art-in-Context-MeMeraki-Design-Assignment'}
];
const cats=[['uiux','UI / UX','Interfaces, apps & experiences','thumbs/sahi.jpg'],['brand','Brand Identity','Identity systems & visual worlds','thumbs/upsilon.jpg'],['packaging','Packaging','Physical design & print','thumbs/prism-pop.jpg'],['social','Social & Marketing','Campaigns, email & digital content','thumbs/memeraki.jpg']];
const $=s=>document.querySelector(s);const $$=s=>document.querySelectorAll(s);
const nav=$('#siteNav'), take=$('#takeSeat'), char=$('#characterLayer'), chair=$('#chairLayer'), stage=$('.hero-stage'), bubble=$('#speechBubble');
let introTriggered=false;
// The chair/character videos are native 1920x1080 and sit inside .hero-stage via
// object-fit:contain, so they letterbox differently depending on the stage's own
// aspect ratio at any given viewport size. A fixed left/top % only lines up at one
// specific window size. Instead we compute where a point actually renders inside
// that letterboxed video box, every time, from its known position in the native
// 1920x1080 frame (measured directly off the source video frames).
const VIDEO_ASPECT=1920/1080, SEAT_FX=0.635, SEAT_FY=0.705, HEAD_FX=0.4167, HEAD_FY=0.13;
// The WebM layers carry a thin ragged noise band down their left edge (roughly the
// first 56 of 1920 native columns). Under mix-blend-mode:screen that band shows as a
// faint vertical line. It is trimmed with clip-path rather than by re-encoding the
// videos: these are VP9-with-alpha files, ffmpeg cannot decode that alpha channel, so
// any re-encode silently flattens the transparency and turns the whole video box into
// an opaque black rectangle against the page. The trim is computed from the same
// letterboxed rect as the overlays, so it tracks the video at every viewport size.
const TRIM_FX=56/1920;
// Trimming is delayed: for the first ~0.8s the character walks in from the left and
// his foot genuinely occupies those columns, so an immediate trim would clip his shoe.
let edgeTrimmed=false;
function anchorPx(fx,fy){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return null;
  let renderW,renderH,offX,offY;
  if(w/h>VIDEO_ASPECT){renderH=h;renderW=h*VIDEO_ASPECT;offX=(w-renderW)/2;offY=0}
  else{renderW=w;renderH=w/VIDEO_ASPECT;offX=0;offY=(h-renderH)/2}
  return{x:offX+fx*renderW,y:offY+fy*renderH}
}
function positionOverlays(){
  if(!stage)return;
  const seat=anchorPx(SEAT_FX,SEAT_FY);
  if(seat&&take){take.style.left=seat.x+'px';take.style.top=seat.y+'px'}
  const head=anchorPx(HEAD_FX,HEAD_FY);
  if(head&&bubble){bubble.style.left=head.x+'px';bubble.style.top=head.y+'px'}
  // Ground glow: centred under the feet of the avatar + chair (native frame: x≈0.49, floor y≈0.95).
  const floor=document.querySelector('.hero-floor'),feet=anchorPx(0.49,0.95),left=anchorPx(0.2,0.95),right=anchorPx(0.78,0.95);
  if(floor&&feet&&left&&right){const w=right.x-left.x;Object.assign(floor.style,{left:feet.x+'px',top:feet.y+'px',bottom:'auto',width:w+'px',height:Math.max(34,w*.16)+'px',transform:'translate(-50%,-50%)'})}
  applyEdgeTrim();
}
function applyEdgeTrim(){
  if(!edgeTrimmed||!stage)return;
  const edge=anchorPx(TRIM_FX,0);
  if(!edge)return;
  const inset=`inset(0 0 0 ${edge.x}px)`;
  [char,chair].forEach(v=>{if(v)v.style.clipPath=inset});
}
function trimEdges(){edgeTrimmed=true;applyEdgeTrim()}
let seatRT;
window.addEventListener('resize',()=>{clearTimeout(seatRT);seatRT=setTimeout(positionOverlays,80)});
positionOverlays();
function playHero(){positionOverlays();edgeTrimmed=false;[char,chair].forEach(v=>{if(v)v.style.clipPath='none'});[char,chair].forEach(v=>{try{v.currentTime=0;v.play().catch(()=>{})}catch(e){}});setTimeout(trimEdges,800);setTimeout(()=>{take.classList.add('show');if(bubble)bubble.classList.add('show')},4900)}
window.addEventListener('load',playHero);
// Scrolling is natural: never hijack the visitor's scroll position or jump to About.
// Reveal navigation once the visitor starts moving; the hero CTA remains the explicit
// route to projects/categories.
take.onclick=()=>{nav.classList.add('visible');openCategories(true)};
window.addEventListener('scroll',()=>{if(scrollY>45)nav.classList.add('visible')},{passive:true});
const overlay=$('#categoryOverlay');function openCategories(forceDefault=false){if(forceDefault){activeCat=DEFAULT_CAT;renderProjects(DEFAULT_CAT)}overlay.classList.add('open');overlay.setAttribute('aria-hidden','false');document.body.classList.add('lock');renderCats()};function closeCategories(){overlay.classList.remove('open');overlay.setAttribute('aria-hidden','true');document.body.classList.remove('lock')}
function renderCats(){const list=$('#categoryList');list.innerHTML=cats.map(c=>`<button class="category-option${c[0]===activeCat?' active':''}" data-cat="${c[0]}" aria-current="${c[0]===activeCat}"><span><strong>${c[1]}</strong><small>${c[2]}</small></span></button>`).join('');$$('.category-option').forEach(b=>b.onclick=()=>{introTriggered=true;scrollLock=true;closeCategories();renderProjects(b.dataset.cat);$('#work').scrollIntoView({behavior:'smooth'});setTimeout(()=>scrollLock=false,1200)})}
$('#filterTrigger').onclick=openCategories;$('#categoryClose').onclick=closeCategories;$('.overlay-backdrop').onclick=closeCategories;
// Counts are derived from the projects array (incl. `also` cross-listings) so the
// labels can never drift out of sync with the actual project list.
function countFor(cat){return projects.filter(p=>p.cat===cat||(p.also||[]).includes(cat)).length}
// Persistent category switcher above the project grid: stays visible after a
// category is chosen so a visitor can switch without reopening the picker.
const CAT_SHORT={uiux:'UI/UX',brand:'Brand',packaging:'Packaging',social:'Social'};
function renderCatBar(active){
  const bar=$('#catBar');if(!bar)return;
  bar.innerHTML=cats.map(c=>`<button class="cat-tab${c[0]===active?' active':''}" role="tab" aria-selected="${c[0]===active}" data-cat="${c[0]}"><img src="${c[3]}" alt="" loading="lazy"><span class="cat-tab-overlay"><span class="cat-tab-name">${c[1]}</span><span class="cat-tab-short">${CAT_SHORT[c[0]]||c[1]}</span><span class="cat-tab-count"><b>${countFor(c[0])}</b><i> projects</i></span></span><span class="cat-tab-dot"></span></button>`).join('');
  $$('.cat-tab').forEach(b=>b.onclick=()=>{renderProjects(b.dataset.cat);const l=$('.cat-bar-label');if(innerWidth<=600&&l&&l.getBoundingClientRect().top<0)scrollTo({top:scrollY+l.getBoundingClientRect().top-70,behavior:'smooth'})});
}
// UI/UX is the default discipline: the work section opens on it whether the visitor
// clicks SEE PROJECTS or just scrolls past the hero, and the popup picker shows it
// pre-highlighted. activeCat always mirrors what's currently on screen, so reopening
// the picker highlights whatever the visitor last chose.
const DEFAULT_CAT='uiux';
let activeCat=DEFAULT_CAT;
// Tags: a plain list on desktop; on phones one line that scrolls as a ticker (second copy makes the loop seamless).
function tagTicker(tags){const set=tags.map(t=>`<span class="project-tag">${t}</span>`).join('');const d=Math.max(9,tags.join('').length*.45).toFixed(1);return`<div class="pt-track" style="--pt-d:${d}s"><div class="pt-set">${set}</div><div class="pt-set pt-dup" aria-hidden="true">${set}</div></div>`}
function renderProjects(cat=DEFAULT_CAT){activeCat=cat;const list=cat==='all'?projects:projects.filter(p=>p.cat===cat || (p.also||[]).includes(cat));$('#projectGrid').innerHTML=list.map(p=>`<article class="project-card project-${p.id}" data-id="${p.id}"><div class="project-image"><img src="${p.img}" alt="${p.title}" loading="lazy"></div><div class="project-info"><div class="project-top"><h3 class="project-title">${PF_PAGE(p.id)?`<a href="${PF_PAGE(p.id)}">${p.title}</a>`:p.title}</h3></div><div class="project-meta">${p.meta}</div><p class="project-desc">${p.desc}</p><div class="project-tags">${tagTicker(p.tags)}</div></div></article>`).join('');$$('.project-card').forEach(c=>c.onclick=e=>{const p=projects.find(x=>x.id===c.dataset.id);if(!p)return;if(e.target.closest('a')&&(e.metaKey||e.ctrlKey||e.shiftKey))return;e.preventDefault();pfGo(p.id)});renderCatBar(cat)}
renderProjects();
// Case-study video: a self-hosted mp4, or an unlisted YouTube video that only loads
// (from youtube-nocookie) when the visitor presses play, so the page stays light.
// Before / after: drag (or use arrow keys on) the handle to wipe between the old and the new screen.
// ── Case page layouts ─────────────────────────────────────────────────────────
// Projects can be shown three ways. Every layout keeps the YouTube video and the deck.
//   'compare'  : video + tabbed before/after slider + all slides         (default)
//   'chapters' : video + slides, with the before/after slides replaced by interactive
//                screens (slider + Problem / What I found / Decision / Solution)
//   'slides'   : video + slides only (the original page)
// CASE_LAYOUT picks the layout for everyone. Set it to 'test' to split visitors evenly
// between the layouts (each visitor keeps the one they got, so results stay clean).
// Preview any layout with ?layout=compare | chapters | slides  (?slides=1 still works).
// A project only offers the layouts it has data for (compare needs p.compare,
// chapters needs p.chapters), otherwise it falls back to the next one in this list.
const CASE_LAYOUT='compare'; // A/B test ended 4 Dec 2026: compare engaged best. 'test' restarts the split.
const CASE_LAYOUTS=['compare','chapters','slides'];
function caseLayoutsFor(p){return CASE_LAYOUTS.filter(l=>l==='slides'||(l==='compare'&&p.compare)||(l==='chapters'&&p.chapters&&p.chaptersReplace))}
function caseLayout(p){
  const ok=caseLayoutsFor(p);let want=CASE_LAYOUT;
  try{const q=new URLSearchParams(location.search);if(q.has('slides'))want='slides';else if(q.get('layout'))want=q.get('layout')}catch(e){}
  if(want==='test'){let v=null;try{v=localStorage.getItem('pf_layout')}catch(e){}if(!CASE_LAYOUTS.includes(v)){v=CASE_LAYOUTS[Math.floor(Math.random()*CASE_LAYOUTS.length)];try{localStorage.setItem('pf_layout',v)}catch(e){}}want=v}
  if(ok.includes(want))return want;
  return want==='chapters'&&ok.includes('compare')?'compare':ok.includes('compare')&&want!=='slides'?'compare':'slides';
}
function useChapters(p){return caseLayout(p)==='chapters'}
function cmpFrame(c,p,tb,ta){return `<div class="cmp-frame" style="--pos:50%"><img class="cmp-after" src="${c.after}" alt="${c.label}, after: ${p.title.split(/\s[—–-]\s/)[0]} v2" loading="lazy"><img class="cmp-before" src="${c.before}" alt="${c.label}, before: ${c.beforeName||p.title.split(/\s[—–-]\s/)[0]+' v1'}" loading="lazy"><span class="cmp-tag cmp-tag-b">${tb}</span><span class="cmp-tag cmp-tag-a">${ta}</span><span class="cmp-line" aria-hidden="true"><i>‹ ›</i></span><input type="range" min="0" max="100" value="50" aria-label="${c.label}: slide between before and after"></div>`}
function caseChapters(p){
  const tb=p.compareTags?.[0]||'Before',ta=p.compareTags?.[1]||'After',n=p.chapters.length,I=p.chaptersIntro||{};
  return `<div class="case-chapters">${I.title?`<div class="chap-intro"><p class="chap-kicker">Interactive · ${n} screens</p><h3>${I.title}</h3>${I.text?`<p>${I.text}</p>`:''}</div>`:''}${p.chapters.map((c,i)=>`<section class="case-chapter"><div class="chap-head"><p class="chap-kicker">Screen ${i+1} of ${n} · ${c.label}</p><h3>${c.title}</h3>${c.for?`<p class="chap-for">Designed for ${c.for.map(f=>`<span>${f}</span>`).join('')}</p>`:''}</div><figure class="cmp chap-cmp">${cmpFrame(c,p,tb,ta)}</figure><div class="chap-cards"><div class="chap-card k-problem"><b>Problem</b><p>${c.problem}</p></div><div class="chap-card k-found"><b>What I found</b><p>${c.found}</p></div><div class="chap-card k-decision"><b>Design decision</b><p>${c.decision}</p></div><div class="chap-card k-solution"><b>Solution</b><p>${c.solution}</p></div></div></section>`).join('')}</div>`;
}
function caseSlideStack(p){
  const ch=useChapters(p),[a,b]=ch?p.chaptersReplace:[0,-1],name=p.title.split(/\s[—–-]\s/)[0];
  const total=p.slides.filter((s,i)=>!(i+1>=a&&i+1<=b)).length,pad=v=>String(v).padStart(2,'0');let k=0,html='';
  p.slides.forEach((src,i)=>{const n=i+1;if(ch&&n===a)html+=caseChapters(p);if(n>=a&&n<=b)return;k++;html+=`<button class="case-slide" type="button" aria-label="View slide ${k} larger"><img src="${src}" alt="${name} case study slide ${k} of ${total}" loading="${k<3?'eager':'lazy'}"><span>${pad(k)} / ${pad(total)}</span></button>`});
  return {html,label:ch?`FULL CASE STUDY · ${total} SLIDES + ${p.chapters.length} INTERACTIVE SCREENS`:`FULL CASE STUDY · ${p.slides.length} SLIDES`};
}
function caseCompare(p){
  if(!p.compare||caseLayout(p)!=='compare')return'';
  const wide=!!p.compareWide,tb=p.compareTags?.[0]||'Before',ta=p.compareTags?.[1]||'After';
  const fig=(c,i)=>`<figure class="cmp${wide&&i?' cmp-off':''}" data-cmp="${i}"${c.ratio?` style="--r:${c.ratio.split('/').reduce((x,y)=>x/y)}"`:''}><div class="cmp-frame" style="--pos:50%${c.ratio?`;aspect-ratio:${c.ratio}`:''}"><img class="cmp-after" src="${c.after}" alt="${c.label}, after: ${p.title.split(/\s[—–-]\s/)[0]}" loading="lazy"><img class="cmp-before" src="${c.before}" alt="${c.label}, before: ${c.beforeName||'original app'}" loading="lazy"><span class="cmp-tag cmp-tag-b">${tb}</span><span class="cmp-tag cmp-tag-a">${ta}</span><span class="cmp-line" aria-hidden="true"><i>‹ ›</i></span><input type="range" min="0" max="100" value="50" aria-label="${c.label}: slide between before and after"></div><figcaption><strong>${c.label}</strong>${c.note?`<span>${c.note}</span>`:''}</figcaption></figure>`;
  const tabs=wide&&p.compare.length>1?`<div class="cmp-tabs" role="tablist">${p.compare.map((c,i)=>`<button type="button" role="tab" class="cmp-tab${i?'':' is-on'}" aria-selected="${!i}" data-cmp-tab="${i}">${c.label}</button>`).join('')}</div>`:'';
  return `<section class="case-compare${wide?' wide':''}"><div class="case-video-heading"><div><p class="eyebrow">BEFORE / AFTER</p><h3>${p.compareTitle||'Before and after.'}</h3><p>${p.compareText||''}</p></div></div>${tabs}
  <div class="cmp-grid">${p.compare.map(fig).join('')}</div></section>`;
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-cmp-tab]');if(!b)return;const s=b.closest('.case-compare'),i=b.dataset.cmpTab;s.querySelectorAll('.cmp-tab').forEach(x=>{const on=x===b;x.classList.toggle('is-on',on);x.setAttribute('aria-selected',on)});s.querySelectorAll('.cmp').forEach(f=>f.classList.toggle('cmp-off',f.dataset.cmp!==i))});
document.addEventListener('input',e=>{if(e.target.matches('.cmp-frame input'))e.target.parentElement.style.setProperty('--pos',e.target.value+'%')});
function caseVideo(p){
  if(!p.video&&!p.youtube)return'';
  const short=p.title.split(/\s[—–-]\s/)[0];
  const head=`<div class="case-video-heading"><div><p class="eyebrow">WATCH THE WALKTHROUGH</p><h3>${p.videoTitle||short+', in 90 seconds.'}</h3><p>${p.videoText||'A guided overview of the problem framing, design decisions and proposed experience.'}</p></div>${p.url?`<a href="${p.url}" target="_blank" rel="noopener noreferrer">View on Behance</a>`:''}</div>`;
  const frame=p.youtube?`<div class="case-video-frame case-yt" data-yt="${p.youtube}"><button type="button" class="case-yt-play" aria-label="Play the ${short} video"><img src="${p.poster||p.img}" alt="" loading="lazy"><span class="case-yt-btn"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M36 24 L36 76 L80 50 Z"/></svg></span></button></div>`
    :`<div class="case-video-frame"><video controls playsinline preload="metadata" poster="${p.poster}"><source src="${p.video}" type="video/mp4">Your browser does not support embedded video. <a href="${p.video}">Watch the video</a>.</video></div>`;
  return `<section class="case-video-section">${head}${frame}</section>`;
}
// YouTube: load the IFrame API once, so a single tap starts playback (no second tap on YouTube's own button).
let ytApi;function loadYT(){if(ytApi)return ytApi;ytApi=new Promise((res,rej)=>{if(window.YT&&YT.Player)return res(YT);const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();res(YT)};const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';sc.async=true;sc.onerror=()=>rej();document.head.appendChild(sc);setTimeout(rej,6000)}).catch(e=>{ytApi=null;throw e});return ytApi}
document.addEventListener('pointerover',e=>{if(e.target.closest&&e.target.closest('.case-yt'))loadYT()},{passive:true});
// Start a case video. Called from the tap that opens a project (so browsers treat it as user-initiated
// and allow sound) and from the play button. Where a browser still refuses sound (mostly iPhone Safari),
// it plays muted with a clear "Tap for sound" button instead of sitting still.
function startYT(box,{scroll=false,auto=false}={}){
  if(!box||box.dataset.started)return;box.dataset.started='1';
  const b=box.querySelector('.case-yt-play'),id=box.dataset.yt;if(b)b.classList.add('loading');
  if(scroll)box.scrollIntoView({block:'center',behavior:'smooth'});
  const mount=document.createElement('div');mount.className='case-yt-mount';box.appendChild(mount);
  let muted=false;
  const offerSound=pl=>{if(muted)return;muted=true;pl.mute();pl.playVideo();const u=document.createElement('button');u.type='button';u.className='case-yt-unmute';u.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Tap for sound';u.onclick=()=>{pl.unMute();pl.setVolume(100);u.remove()};box.appendChild(u)};
  loadYT().then(YT=>{const pl=new YT.Player(mount,{host:'https://www.youtube-nocookie.com',videoId:id,playerVars:{autoplay:1,rel:0,modestbranding:1,playsinline:1},
    events:{onReady:ev=>{ev.target.unMute();ev.target.playVideo();
        // Only give up on sound if nothing has started at all (buffering counts as starting).
        setTimeout(()=>{const s=pl.getPlayerState&&pl.getPlayerState();if(s===-1||s===5)offerSound(pl)},3500)},
      onAutoplayBlocked:()=>offerSound(pl),
      onStateChange:ev=>{if(ev.data===1||ev.data===3){b&&b.remove()}}}})}).catch(()=>{box.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1" title="Case study video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`});
  if(window.pfTrack&&typeof activeCaseId!=='undefined')window.pfTrack('video_play',{project:activeCaseId,detail:auto?'youtube_auto':'youtube'});
}
document.addEventListener('click',e=>{const b=e.target.closest('.case-yt-play');if(!b)return;startYT(b.parentElement,{scroll:true})});
// Have the YouTube API ready before anyone opens a project, so playback can begin inside the opening tap.
(window.requestIdleCallback||(f=>setTimeout(f,2500)))(()=>{if(projects.some(p=>p.youtube))loadYT().catch(()=>{})});
const caseOverlay=$('#caseOverlay');let activeCaseId=null;function projectUrl(id){if(PF_PAGE(id))return location.origin+PF_PAGE(id);const u=new URL(window.location.href);u.searchParams.set('project',id);return u.href}function openCase(id,options={}){const p=projects.find(x=>x.id===id);if(!p)return;activeCaseId=id;if(options.updateUrl!==false&&new URL(window.location.href).searchParams.get('project')!==id){const u=new URL(window.location.href);u.searchParams.set('project',id);history.pushState({project:id},'',u)}const shareLabel=$('#caseShareLabel');if(shareLabel)shareLabel.textContent='Share';$('#caseKicker').textContent=p.meta;$('#caseTitle').textContent=p.title;const be=$('#caseBehance');if(be){if(p.url&&/behance\.net/.test(p.url)){be.href=p.url;be.classList.remove('off');be.removeAttribute('aria-disabled');be.removeAttribute('tabindex');be.title='Open on Behance'}else{be.removeAttribute('href');be.classList.add('off');be.setAttribute('aria-disabled','true');be.tabIndex=-1;be.title='Behance link coming soon'}}$('#caseIntro').innerHTML=`<p>${p.desc}</p>${p.note?`<p class="case-context-note">${p.note}</p>`:''}`;if(p.slides){$('#caseMedia').dataset.layout=caseLayout(p);$('#caseMedia').innerHTML=`${caseVideo(p)}${caseCompare(p)}${typeof caseExtra==='function'?caseExtra(p):''}<div class="case-slide-toolbar"><span>${caseSlideStack(p).label}</span>${p.url?`<a href="${p.url}" target="_blank" rel="noopener noreferrer">View on Behance</a>`:''}</div><div class="case-slide-stack${p.longform?' longform':''}">${caseSlideStack(p).html}</div>${p.url?`<div class="case-external case-behance-footer"><h3>Prefer Behance?</h3><p>Open the published presentation in a new tab.</p><a href="${p.url}" target="_blank" rel="noopener noreferrer">View on Behance</a></div>`:''}`;$$('.case-slide').forEach(b=>b.onclick=()=>{const img=b.querySelector('img');const lightbox=document.createElement('div');lightbox.className='slide-lightbox';lightbox.innerHTML=`<button type="button" aria-label="Close enlarged slide">×</button><img src="${img.src}" alt="${img.alt}">`;lightbox.onclick=()=>lightbox.remove();document.body.appendChild(lightbox)})}else if(p.url.endsWith('.html')){$('#caseMedia').innerHTML=`<iframe src="${p.url}" title="${p.title} case study"></iframe>`}else{$('#caseMedia').innerHTML=`<div class="case-external"><h3>Continue to the case study</h3><p>The complete presentation for this project lives on Behance.</p><a href="${p.url}" target="_blank" rel="noopener">Open project</a></div>`}caseOverlay.classList.add('open');caseOverlay.setAttribute('aria-hidden','false');document.body.classList.add('lock');$('#caseScroll').scrollTop=0}
function closeCase(options={}){if(options.updateUrl!==false){const u=new URL(window.location.href);if(u.searchParams.has('project')){u.searchParams.delete('project');history.replaceState({},'',u)}}caseOverlay.classList.remove('open');caseOverlay.setAttribute('aria-hidden','true');document.body.classList.remove('lock');$('#caseMedia').innerHTML='';activeCaseId=null;const label=$('#caseShareLabel');if(label)label.textContent='Share'}$('#caseClose').onclick=()=>closeCase();$('.case-backdrop').onclick=()=>closeCase();const caseShare=$('#caseShare');if(caseShare)caseShare.onclick=async()=>{if(!activeCaseId)return;const link=projectUrl(activeCaseId);try{if(navigator.share){await navigator.share({title:projects.find(p=>p.id===activeCaseId)?.title||'Shaykat portfolio',url:link})}else if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(link);$('#caseShareLabel').textContent='Link copied'}else{window.prompt('Copy this project link:',link)}}catch(err){if(err&&err.name!=='AbortError'){window.prompt('Copy this project link:',link)}}};window.addEventListener('popstate',()=>{const id=new URL(window.location.href).searchParams.get('project');if(id){openCase(id,{updateUrl:false})}else if(caseOverlay.classList.contains('open'))closeCase({updateUrl:false})});document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeCase();closeCategories()}});const initialProject=new URL(window.location.href).searchParams.get('project');if(initialProject){if(PF_PAGE(initialProject))location.replace(PF_PAGE(initialProject));else openCase(initialProject,{updateUrl:false})}

// Resume viewer: open the supplied PDF in a focused overlay with an explicit download action.
const resumeOverlay=$('#resumeOverlay'), resumeFrame=$('#resumeFrame');
function openResume(){
  if(!resumeOverlay)return;
  resumeOverlay.classList.add('open');
  resumeOverlay.setAttribute('aria-hidden','false');
  document.body.classList.add('lock');
  if(resumeFrame)resumeFrame.focus();
}
function closeResume(){
  if(!resumeOverlay)return;
  resumeOverlay.classList.remove('open');
  resumeOverlay.setAttribute('aria-hidden','true');
  document.body.classList.remove('lock');
}
['#resumeTrigger','#resumeTriggerAbout','#resumeTriggerContact'].forEach(sel=>{const el=$(sel);if(el)el.addEventListener('click',openResume)});
if($('#resumeClose'))$('#resumeClose').onclick=closeResume;
if($('.resume-backdrop'))$('.resume-backdrop').onclick=closeResume;
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeResume()});

// Experience certificates viewer: same focused overlay as the resume, with a tab per company.
const certsOverlay=$('#certsOverlay'), certsFrame=$('#certsFrame'), certsTitle=$('#certsTitle'), certsDownload=$('#certsDownload');
const certTabs=[...document.querySelectorAll('.cert-tab')];
function showCert(tab){
  if(!tab)return;
  certTabs.forEach(t=>{const on=t===tab;t.classList.toggle('active',on);t.setAttribute('aria-selected',on?'true':'false')});
  const file=tab.dataset.file;
  if(certsTitle)certsTitle.textContent=tab.dataset.company;
  if(certsFrame){certsFrame.src=file+'#toolbar=0&navpanes=0';certsFrame.title=tab.dataset.company+' experience certificate'}
  if(certsDownload)certsDownload.href=file;
}
function openCerts(){
  if(!certsOverlay)return;
  if(certsFrame&&certsFrame.getAttribute('src')==='about:blank')showCert(certTabs.find(t=>t.classList.contains('active'))||certTabs[0]);
  certsOverlay.classList.add('open');
  certsOverlay.setAttribute('aria-hidden','false');
  document.body.classList.add('lock');
}
function closeCerts(){
  if(!certsOverlay)return;
  certsOverlay.classList.remove('open');
  certsOverlay.setAttribute('aria-hidden','true');
  document.body.classList.remove('lock');
}
certTabs.forEach(t=>t.addEventListener('click',()=>showCert(t)));
['#certsTrigger','#certsTriggerAbout','#certsTriggerContact'].forEach(sel=>{const el=$(sel);if(el)el.addEventListener('click',openCerts)});
if($('#certsClose'))$('#certsClose').onclick=closeCerts;
if($('#certsBackdrop'))$('#certsBackdrop').onclick=closeCerts;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&certsOverlay&&certsOverlay.classList.contains('open'))closeCerts()});

// Floating resume + certificates button (speed dial)
(function(){
  const fab=document.getElementById('docFab'),toggle=document.getElementById('docFabToggle'),actions=document.getElementById('docFabActions');
  if(!fab||!toggle||!actions)return;
  const items=[...actions.querySelectorAll('button')];
  function setOpen(on){
    fab.classList.toggle('open',on);
    toggle.setAttribute('aria-expanded',on?'true':'false');
    toggle.setAttribute('aria-label',on?'Close menu':'Open resume and certificates');
    actions.setAttribute('aria-hidden',on?'false':'true');
    items.forEach(b=>b.tabIndex=on?0:-1);
  }
  toggle.addEventListener('click',()=>setOpen(!fab.classList.contains('open')));
  const r=document.getElementById('resumeTriggerFab'),c=document.getElementById('certsTriggerFab');
  if(r)r.addEventListener('click',()=>{setOpen(false);openResume()});
  if(c)c.addEventListener('click',()=>{setOpen(false);openCerts()});
  document.addEventListener('click',e=>{if(fab.classList.contains('open')&&!fab.contains(e.target))setOpen(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fab.classList.contains('open')){setOpen(false);toggle.focus()}});
})();
// Phones: hide the header while scrolling down, bring it back on the way up.
(function(){const nav=document.getElementById('siteNav');if(!nav)return;let lastY=scrollY;
addEventListener('scroll',()=>{const y=scrollY;if(innerWidth>600){nav.classList.remove('nav-hide');lastY=y;return}
if(Math.abs(y-lastY)<6)return;nav.classList.toggle('nav-hide',y>lastY&&y>80);lastY=y},{passive:true})})();
// Phones: while the first screen is in view, lift the quick-action buttons above the toolkit strip.
(function(){const set=()=>document.body.classList.toggle('at-top',scrollY<60);set();addEventListener('scroll',set,{passive:true})})();
// Opening a project with a video starts it straight away (with sound where the browser allows).
{const _openCase=openCase;openCase=function(id,options={}){_openCase(id,options);const acts=document.querySelector('#caseOverlay .case-header-actions');if(acts){let a=document.getElementById('casePage');if(!a){a=document.createElement('a');a.id='casePage';a.className='case-share-btn case-page-btn';a.innerHTML='<span>Full page</span> <b aria-hidden="true">↗</b>';acts.insertBefore(a,acts.firstChild)}const u=PF_PAGE(id);a.hidden=!u;if(u)a.href=u}if(window.pfKindWords){const sc=document.getElementById('caseScroll');window.pfKindWords(sc,id,document.getElementById('caseRate'))}const box=document.querySelector('#caseMedia .case-yt');if(box&&navigator.userActivation?.isActive!==false)startYT(box,{auto:true})}}
