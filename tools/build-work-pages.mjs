// Builds one static page per case study at /work/<slug>/index.html.
// The pages reuse the popup's own markup: the `projects` data and the case renderers
// (video, before/after, slides) are read straight out of script.js, and the interactive
// extras out of case-extras.js, so a page always matches its popup.
//
// Run after changing a project:   node tools/build-work-pages.mjs
// It also rewrites sitemap.xml and points llms.txt and index.html links at the pages.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = 'https://shaykat-portfolio-2026.netlify.app';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s) };
const today = new Date().toISOString().slice(0, 10);

// ── Pull data + renderers out of the live site code ─────────────────────────
const script = read('script.js');
const cut = (from, to) => { const a = script.indexOf(from), b = script.indexOf(to, a); if (a < 0 || b < 0) throw new Error('script.js marker missing: ' + from); return script.slice(a, b) };
const ctx = { document: { addEventListener() {} }, console };
vm.createContext(ctx);
vm.runInContext(cut('const projects=[', '\nconst cats=') + '\n' + cut('const cats=', '\n') + ';globalThis.projects=projects;globalThis.cats=cats;', ctx);
vm.runInContext(cut('const CASE_LAYOUTS=', '\n') + '\n' + cut('function caseLayoutsFor', '\n') + '\n' +
  // A page is static, so it shows one layout: the before/after one when the project has it.
  'function caseLayout(p){return caseLayoutsFor(p).includes("compare")?"compare":"slides"}function useChapters(){return false}\n' +
  cut('function cmpFrame(', '\ndocument.addEventListener(') + '\n' + cut('function caseVideo(', '\n// YouTube: load'), ctx);
vm.runInContext(read('logo-marks.js') + ';globalThis.LOGO_MARKS=LOGO_MARKS;', ctx);
vm.runInContext(read('case-extras.js').split('\n(function(){')[0] + ';globalThis.caseExtra=caseExtra;', ctx);
const { projects, cats, caseVideo, caseCompare, caseSlideStack, caseExtra } = ctx;
// One caption per slide (tools/slide-captions.json) and image sizes (tools/image-sizes.py).
const CAPTIONS = JSON.parse(read('tools/slide-captions.json'));
const SIZES = JSON.parse(read('tools/image-sizes.json'));
// Width/height on every local image so the page doesn't jump while it loads.
const sized = html => html.replace(/<img src="([^"]+)"/g, (m, src) => SIZES[src] ? `${m} width="${SIZES[src][0]}" height="${SIZES[src][1]}"` : m);

// ── Page-only data: URL, search title/description, and an honest project type ──
// Paid work: Inkdec clients (TFS, Upsilon, Forus, BYFN), OMAF, VIXII. Everything else is labelled unpaid.
const PAGES = {
  omaf:     { slug: 'omaf-water-erp', type: 'Client project (v1, live since 2022) + self-initiated v2 redesign concept', role: 'Sole product designer',
              title: 'OMAF Water ERP: Bottling-Plant ERP Product Design Case Study', desc: 'Case study: a bottling-plant ERP used daily by 20+ staff since 2022, then a data-led v2 redesign of ten screens after auditing four years of live data.' },
  flipenny: { slug: 'flipenny', early: '/flipenny/', type: 'Personal project (self-initiated, not released)', role: 'Product designer and owner',
              title: 'Flipenny: Personal Finance Tracker, Product Design Case Study', desc: 'Case study: a finance tracker that finds payments by itself, shows insights and warns before money runs short. With a review of 102 similar apps.' },
  easyorder:{ slug: 'easy-order', type: 'Self-initiated product design case study', role: 'Product designer',
              title: 'Easy Order: QR Ordering System for Restaurants and Hotels, UX Case Study', desc: 'Case study: one QR-first ordering system for restaurant dine-in and hotel room service, with five roles, one kitchen pipeline and allergy notes traced end to end.' },
  helium:   { slug: 'helium-air', type: 'Independent redesign exploration (unpaid)', role: 'UX/UI designer',
              title: 'Helium Air Book Now Redesign: UX Audit and E-commerce Case Study', desc: 'Case study: a 12-point UX audit, WCAG 2.2 AA fixes and a bento-grid redesign of an AC brand’s Book Now page, with a live Figma prototype.' },
  hoomanely:{ slug: 'hoomanely', type: 'Independent redesign exploration (unpaid)', role: 'UX/UI designer',
              title: 'Hoomanely: Activation and Community UX Case Study', desc: 'Case study: redesigning activation and community for a pet-health platform. Two problems, four hypotheses, five hi-fi screens and three user test sessions.' },
  sahi:     { slug: 'sahi', type: 'Self-initiated concept (unpaid)', role: 'Product designer',
              title: 'Sahi: Verified Anonymous School Reviews, Product Design Case Study', desc: 'Case study: product architecture, identity verification, trust logic and 20 screens for a verified, anonymous school-review platform.' },
  smart:    { slug: 'smart-food-safe', type: 'Design assignment (unpaid)', role: 'Product designer',
              title: 'Smart Food Safe: Food-Safety Compliance SaaS, UX Case Study', desc: 'Case study: a supplier food-safety query portal with a full workflow, four key screens and six reusable component systems, designed in seven days.' },
  serene:   { slug: 'serene-wellness', type: 'Unofficial redesign concept (unpaid)', role: 'UI/UX and brand designer',
              title: 'Serene Wellness: Health App Redesign and Rebrand, UI/UX Case Study', desc: 'Case study: an unofficial redesign and rebrand of a wellness app with a calmer home screen, first-class cycle tracking and a new design system.' },
  upsilon:  { slug: 'upsilon-estate-bali', type: 'Client project', role: 'Brand designer',
              title: 'Upsilon Estate Bali: Luxury Real Estate Brand Identity', desc: 'Brand identity case study: a luxury identity for a Bali estate rooted in Balinese heritage, with logo, stationery and signage.' },
  forus:    { slug: 'forus-logistics', type: 'Client project', role: 'Brand designer',
              title: 'Forus Logistics: Transport and Logistics Brand Identity', desc: 'Brand identity case study: a kinetic logo, colour and type system for a logistics brand, applied to trucks, trains, containers and packaging tape.' },
  tfs:      { slug: 'time-for-salad', type: 'Client project', role: 'Brand and packaging designer',
              title: 'Time For Salad: Restaurant Brand Identity and Packaging, Brooklyn', desc: 'Brand identity case study: sub-brand architecture, packaging and signage for a salad bar and cold-pressed juicery in Brooklyn, NY.' },
  byfn:     { slug: 'byfn', type: 'Client project', role: 'Brand designer',
              title: 'B.Y.F.N.: Education Centre Logo and Brand Identity', desc: 'Brand identity case study: logo system, colours and stationery for an education centre in Uzbekistan, with an interactive logo viewer.' },
  prism:    { slug: 'prism-pop', type: 'Self-initiated packaging study (unpaid)', role: 'Packaging designer',
              title: 'Prism Pop: Toy Packaging Design and Dieline, Case Study', desc: 'Packaging case study: brand and structural packaging for a magnetic tile toy, from dieline engineering to shelf. Rotate the 3D box.' },
  vixii:    { slug: 'vixii-email-design', type: 'Client project', role: 'Email and marketing designer',
              title: 'VIXII Pop-Up: Email and E-Invite Design, London', desc: 'Email marketing case study: a launch emailer, a thank-you emailer and a VIP e-invite for the VIXII Rooms pop-up in Marylebone, London.',
              // The popup shows these through an iframe; the page shows them as slides.
              slides: [['assets/vixii-popup/vixii-vip-einvite.png', 'VIXII Rooms VIP launch e-invite'], ['assets/vixii-popup/vixii-popup-launch-email.png', 'VIXII Rooms pop-up launch announcement emailer'], ['assets/vixii-popup/vixii-post-purchase-email.png', 'VIXII Rooms post-purchase thank-you emailer']] },
  memeraki: { slug: 'art-in-context', type: 'Design exercise (unpaid)', role: 'Visual designer',
              title: 'Art in Context: Indian Folk Art in Interior Spaces, Design Exercise', desc: 'Design exercise for MeMeraki: Indian folk and craft artworks placed into three fully realised interior aesthetics.' },
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const catName = id => (cats.find(c => c[0] === id) || [, id])[1];
const pageUrl = id => `/work/${PAGES[id].slug}/`;
const list = projects.filter(p => PAGES[p.id]);

// VIXII slide paths must exist.
for (const [src] of PAGES.vixii.slides) if (!fs.existsSync(path.join(ROOT, src))) throw new Error('missing ' + src);

const ICON_CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>';
const ICON_BE = '<b aria-hidden="true">Bē</b>';

function media(p, pg) {
  if (pg.slides) {
    const n = pg.slides.length;
    return `<div class="case-slide-toolbar"><span>${n} DESIGNS</span></div><div class="case-slide-stack">${pg.slides.map(([src, alt], i) =>
      `<button class="case-slide" type="button" aria-label="View ${esc(alt)} larger"><img src="${src}"${SIZES[src] ? ` width="${SIZES[src][0]}" height="${SIZES[src][1]}"` : ''} alt="${esc(alt)}" loading="${i < 2 ? 'eager' : 'lazy'}"><span>${String(i + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}</span></button>`).join('')}</div>`;
  }
  const st = caseSlideStack(p), caps = CAPTIONS[p.id] || [], name = p.title.split(/\s[—–-]\s/)[0];
  let k = 0;
  // Each slide gets descriptive alt text. Separate slides also get a visible caption; long continuous
  // images (longform) keep only the alt text so the artwork stays seamless.
  const slides = st.html.replace(/<button class="case-slide"[\s\S]*?<\/button>/g, b => {
    const cap = caps[k++]; if (!cap) return b;
    b = b.replace(/alt="[^"]*"/, `alt="${esc(name + ': ' + cap)}"`);
    return p.longform ? b : `<figure class="wp-fig">${b}<figcaption>${esc(cap)}</figcaption></figure>`;
  });
  return sized(`${caseVideo(p)}${caseCompare(p)}${caseExtra(p)}<div class="case-slide-toolbar"><span>${st.label}</span>${p.url ? `<a href="${p.url}" target="_blank" rel="noopener noreferrer">View on Behance</a>` : ''}</div><div class="case-slide-stack${p.longform ? ' longform' : ''}">${slides}</div>`);
}

function page(p, i) {
  const pg = PAGES[p.id], url = SITE + pageUrl(p.id);
  const name = p.title.split(/\s[—–-]\s/)[0];
  const year = (p.meta.match(/\d{4}(?:[–-]\d{4})?/) || [''])[0];
  const prev = list[(i - 1 + list.length) % list.length], next = list[(i + 1) % list.length];
  const img = SITE + '/thumbs/og/' + p.id + '.jpg';
  const behance = p.url && /behance\.net/.test(p.url) ? p.url : '';
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'CreativeWork', '@id': url + '#work', name: p.title, headline: pg.title, description: pg.desc, url, image: img,
      dateCreated: year.slice(0, 4), genre: catName(p.cat), keywords: p.tags.join(', '),
      author: { '@type': 'Person', '@id': SITE + '/#person', name: 'Shaykat Bhattacharjee', url: SITE + '/' }, ...(behance ? { sameAs: behance } : {}) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Work', item: SITE + '/#work' },
      { '@type': 'ListItem', position: 2, name: p.title, item: url }] }] };
  const facts = [['Discipline', catName(p.cat)], ['Year', year], ['Role', pg.role], ['Project type', pg.type]];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<base href="/">
<title>${esc(pg.title)} | Shaykat Bhattacharjee</title>
<meta name="description" content="${esc(pg.desc)}">
<meta name="author" content="Shaykat Bhattacharjee">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Shaykat Bhattacharjee">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(p.title)}, a case study by Shaykat Bhattacharjee">
<meta property="og:description" content="${esc(pg.desc)}">
<meta property="og:image" content="${img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(p.title)} case study cover">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.title)}, a case study by Shaykat Bhattacharjee">
<meta name="twitter:description" content="${esc(pg.desc)}">
<meta name="twitter:image" content="${img}">
<meta name="theme-color" content="#0b0b0b">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="work.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script>/* Same audience mode as the home page (freelance by default, recruiter if remembered). */(function(){var d=document.documentElement,k="pfFor",m="freelance";try{var q=new URLSearchParams(location.search).get("for");if(q==="recruiters")localStorage.setItem(k,JSON.stringify({m:"recruiter",at:Date.now()}));else if(q==="clients")localStorage.removeItem(k);var r=JSON.parse(localStorage.getItem(k)||"null");if(r&&r.m==="recruiter"&&Date.now()-r.at<7776e6)m="recruiter"}catch(e){}window.pfMode=m;if(m==="recruiter")d.classList.add("for-recruiters")})()</script>
</head>
<body class="work-page" data-project="${p.id}">
<header class="wp-nav">
  <a class="wp-brand" href="/" aria-label="Shaykat Bhattacharjee, home"><img src="assets/inkdec-logo.png" alt="Inkdec"></a>
  <a class="wp-back" href="/#work"><span aria-hidden="true">←</span> All work</a>
  <div class="wp-actions">
    ${behance ? `<a class="case-behance-btn wp-be" href="${behance}" target="_blank" rel="noopener noreferrer">${ICON_BE}<span>Behance</span></a>` : ''}
    <a class="wp-cta" href="/?contact=1" data-mode="client">${ICON_CHAT}<span>Start a project</span></a>
    <a class="wp-cta" href="/?contact=1" data-mode="recruiter">${ICON_CHAT}<span>Let’s talk</span></a>
  </div>
</header>
<main>
  <section class="wp-hero">
    <nav class="wp-crumbs" aria-label="Breadcrumb"><a href="/#work">Work</a> <span aria-hidden="true">/</span> ${esc(catName(p.cat))}</nav>
    <p class="eyebrow">${esc(p.meta)}</p>
    <h1>${esc(p.title)}</h1>
    <p class="wp-lede">${p.desc}</p>
    ${p.note ? `<p class="case-context-note">${p.note}</p>` : ''}
    <dl class="wp-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <ul class="wp-tags">${p.tags.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${pg.early ? `
    <a class="wp-early hero-cta" href="${pg.early}">Get early access <span aria-hidden="true">→</span></a>` : ''}
  </section>
  <div class="case-media wp-media" data-layout="${pg.slides ? 'slides' : (p.compare ? 'compare' : 'slides')}">${media(p, pg)}</div>
  <section class="wp-end">
    <div class="wp-cta-card">
      <p class="eyebrow">NEXT STEP</p>
      <h2 data-mode="client">Have a project like this?</h2>
      <h2 data-mode="recruiter">Want to talk about this work?</h2>
      <p data-mode="client">I design SaaS dashboards, web apps, brands and packaging for clients worldwide. Tell me what you are building.</p>
      <p data-mode="recruiter">I am open to full-time product design roles. Happy to walk you through this case study.</p>
      <a class="hero-cta" href="/?contact=1"><span data-mode="client">Start a project</span><span data-mode="recruiter">Let’s talk</span> <span aria-hidden="true">→</span></a>
    </div>
    <nav class="wp-pager" aria-label="More case studies">
      <a href="${pageUrl(prev.id)}" class="wp-pg"><img src="${prev.img}" alt="" loading="lazy"><span><small>← Previous</small><strong>${esc(prev.title)}</strong></span></a>
      <a href="${pageUrl(next.id)}" class="wp-pg wp-pg-next"><img src="${next.img}" alt="" loading="lazy"><span><small>Next →</small><strong>${esc(next.title)}</strong></span></a>
    </nav>
    <p class="wp-all"><a href="/#work">See all work</a></p>
  </section>
</main>
<footer class="wp-foot"><p>© Shaykat Bhattacharjee · <a href="/">Portfolio</a> · <a href="https://www.linkedin.com/in/shaykat-bhattacharjee" target="_blank" rel="noopener">LinkedIn</a> · <a href="https://www.behance.net/shaykat" target="_blank" rel="noopener">Behance</a></p></footer>
<script src="logo-marks.js"></script>
<script src="case-extras.js"></script>
<script src="kind-words.js"></script>
<script src="work.js"></script>
<script src="analytics.js"></script>
<script src="track.js"></script>
<script src="site.js"></script>
</body>
</html>
`;
}

// ── Write pages ──────────────────────────────────────────────────────────────
list.forEach((p, i) => write(`work/${PAGES[p.id].slug}/index.html`, page(p, i)));

// Flipenny early access page: the demo video comes from the same script.js entry as the case study's.
// No youtube id, no video section.
{
  const f = 'flipenny/index.html', yt = (projects.find(p => p.id === 'flipenny') || {}).youtube;
  write(f, read(f).replace(/(<!-- VIDEO:START[^\n]*\n)[\s\S]*?(<!-- VIDEO:END -->)/, (m, a, z) => a + (yt ? `  <section class="video" aria-labelledby="vidh">
    <h2 id="vidh">See it work</h2>
    <div class="frame"><button type="button" data-yt="${esc(yt)}" aria-label="Play the Flipenny demo video"><img src="/thumbs/flipenny-video.jpg" width="1600" height="900" alt=""><span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2v20l17-10z"/></svg></span></button></div>
    <p class="hint">81 seconds, with sound. It plays from YouTube.</p>
  </section>
` : '') + z));
}

// Slug map for work.js / script.js (home cards and share links point at these pages).
write('work/pages.js', `// Generated by tools/build-work-pages.mjs. Project id → its case-study page.\nwindow.PF_PAGES=${JSON.stringify(Object.fromEntries(list.map(p => [p.id, pageUrl(p.id)])))};\n`);

// Sitemap: home, every case-study page, llms.txt.
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url><loc>${SITE}/</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>
${list.map(p => `  <url><loc>${SITE}${pageUrl(p.id)}</loc><lastmod>${today}</lastmod><priority>0.8</priority><image:image><image:loc>${SITE}/${p.poster || p.img}</image:loc></image:image></url>`).join('\n')}
${(fs.existsSync(path.join(ROOT,'services/list.json'))?JSON.parse(read('services/list.json')):[]).map(v => `  <url><loc>${SITE}/services/${v.slug}/</loc><lastmod>${today}</lastmod><priority>0.9</priority></url>`).join('\n')}
  <url><loc>${SITE}/flipenny/</loc><lastmod>${today}</lastmod><priority>0.8</priority></url>
${['privacy','terms'].filter(k => fs.existsSync(path.join(ROOT,`flipenny/${k}.html`))).map(k => `  <url><loc>${SITE}/flipenny/${k}</loc><lastmod>${today}</lastmod><priority>0.3</priority></url>\n`).join('')}  <url><loc>${SITE}/llms.txt</loc><lastmod>${today}</lastmod><priority>0.5</priority></url>
</urlset>
`);

// Point links at the pages (home keeps opening the popup with JS; crawlers follow the href).
const relink = (file, fn) => { const s = read(file), t = fn(s); if (t !== s) write(file, t) };
relink('llms.txt', s => s.replace(new RegExp(SITE.replace(/[.]/g, '\\.') + '/\\?project=([a-z]+)', 'g'), (m, id) => PAGES[id] ? SITE + pageUrl(id) : m));
relink('index.html', s => s.replace(/href="\?project=([a-z]+)"/g, (m, id) => PAGES[id] ? `href="${pageUrl(id)}"` : m));

console.log(`Built ${list.length} case-study pages:\n` + list.map(p => '  ' + pageUrl(p.id)).join('\n'));
