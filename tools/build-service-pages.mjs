// Builds the freelance service pages at /services/<slug>/index.html.
// Freelance version only: a visitor in recruiter mode is sent to the home page.
// Run after changing a service:   node tools/build-service-pages.mjs   (then node tools/build-work-pages.mjs, which writes the sitemap)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = 'https://shaykat-portfolio-2026.netlify.app';
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s) };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Case studies used as proof. `label` must stay honest: paid client work vs unpaid.
const WORK = {
  omaf:      { url: '/work/omaf-water-erp/', title: 'OMAF Water ERP', img: 'thumbs/omaf.jpg', label: 'Client project · live since 2022', line: 'A bottling-plant ERP used daily by 20+ staff, plus a data-led v2 redesign concept.' },
  easyorder: { url: '/work/easy-order/', title: 'Easy Order', img: 'thumbs/easyorder.jpg', label: 'Self-initiated case study', line: 'A QR ordering system for restaurants and hotels: five roles, one kitchen pipeline.' },
  smart:     { url: '/work/smart-food-safe/', title: 'Smart Food Safe', img: 'thumbs/smartfood.jpg', label: 'Design assignment', line: 'A food-safety compliance portal: a six-step query flow, tracker and design system.' },
  helium:    { url: '/work/helium-air/', title: 'Helium Air', img: 'thumbs/helium.jpg', label: 'Independent redesign', line: 'A 12-point UX audit and a redesigned Book Now page for desktop and mobile.' },
  serene:    { url: '/work/serene-wellness/', title: 'Serene Wellness', img: 'thumbs/serene.jpg', label: 'Unofficial redesign concept', line: 'A calmer home screen, first-class cycle tracking and a new onboarding flow.' },
  hoomanely: { url: '/work/hoomanely/', title: 'Hoomanely', img: 'thumbs/hoomanely-video-cover.jpg', label: 'Independent redesign', line: 'Activation and community redesign, tested with three real users.' },
  tfs:       { url: '/work/time-for-salad/', title: 'Time For Salad', img: 'thumbs/tfs.jpg', label: 'Client project · Brooklyn', line: 'Identity, sub-brands, menu, juice packaging and signage for a salad bar.' },
  upsilon:   { url: '/work/upsilon-estate-bali/', title: 'Upsilon Estate Bali', img: 'thumbs/upsilon.jpg', label: 'Client project · Bali', line: 'A luxury real-estate identity with stationery, amenities and social templates.' },
  byfn:      { url: '/work/byfn/', title: 'B.Y.F.N.', img: 'thumbs/byfn.jpg', label: 'Client project · Uzbekistan', line: 'Logo system, stationery and marketing for an education centre.' },
  prism:     { url: '/work/prism-pop/', title: 'Prism Pop', img: 'thumbs/prism-pop.jpg', label: 'Self-initiated packaging study', line: 'A six-face toy box dieline, colour system and 3D renders.' },
  vixii:     { url: '/work/vixii-email-design/', title: 'VIXII Pop-Up', img: 'thumbs/vixii-popup.jpg', label: 'Client project · London', line: 'Launch emailer, thank-you emailer and VIP e-invite for a Marylebone pop-up.' },
};

const STEPS = [
  ['A short intro call', 'Free, about 20 minutes: your goals, your users and your timeline.'],
  ['Scope and quote', 'Scope, price and schedule in writing before any work starts.'],
  ['Design, with weekly check-ins', 'You see progress every week, not only at the end.'],
  ['Handoff and support', 'Organised files, specs and a walkthrough, and I stay available during the build.'],
];

const SERVICES = [
  {
    slug: 'website-design', id: 'website', name: 'Website design and build',
    title: 'Website Design and Development for Startups and Small Businesses',
    desc: 'Freelance website design and build for startups and small businesses: landing pages, marketing sites and redesigns, designed and built start to finish with one point of contact.',
    h1: 'Websites that explain, convince and convert.',
    lede: 'I design and build websites for startups and small businesses, from a single landing page to a full marketing site or a redesign of the one you have. You get one point of contact from the first sketch to the live site.',
    intro: [
      'Most small-business websites fail for the same few reasons: the first screen does not say what you do, the price or the next step is hidden, and the page looks fine on a laptop but breaks on a phone. I start from the questions your visitors actually have and design the page so each one is answered before you ask for the sale.',
      'I design every page in Figma first so you can see and comment on it before anything is built. Smaller sites I build myself. For larger sites and web apps I work with trusted developer partners, and I stay your single point of contact, so nothing gets lost between design and code.',
    ],
    get: ['Landing pages and marketing websites', 'Website redesigns of an existing site', 'Mobile-first layouts that work on every screen size', 'Copy structure and clear calls to action', 'Accessibility basics (contrast, focus states, readable type)', 'Basic on-page SEO: titles, descriptions, headings and image text', 'Build and launch, or a clean handoff to your developer'],
    for: ['Startups launching a product or raising a round', 'Small businesses whose site no longer reflects what they do', 'Service businesses that need enquiries, not just a nice-looking page', 'Agencies that need an extra designer for a client site'],
    proof: ['helium', 'easyorder', 'upsilon'],
    faq: [
      ['Do you design and build, or only design?', 'Both. I design every site and build smaller sites myself. Larger sites and web apps are built with developer partners I trust, and you keep one point of contact with me throughout.'],
      ['Can you redesign my existing website?', 'Yes. I start with a short audit of what is working and what is not, then redesign the pages that matter most, so the redesign is based on real problems rather than taste.'],
      ['Will the site work on phones?', 'Yes. I design mobile and desktop together, and check text contrast, tap targets and loading on small screens.'],
      ['How long does a website take?', 'It depends on the number of pages, content and feedback rounds. You get a written schedule with the quote, before any work starts.'],
      ['How do you price a website?', 'After a short intro call you get the scope, price and timeline in writing before any work starts.'],
    ],
  },
  {
    slug: 'web-app-dashboard-design', id: 'webapp', name: 'Web app and SaaS dashboard design',
    title: 'Web App and SaaS Dashboard Design, ERP and Internal Tools',
    desc: 'Freelance web app and SaaS dashboard design: complex workflows, ERP and internal tools turned into clear, developer-ready screens and design systems.',
    h1: 'Dashboards and web apps people can actually use.',
    lede: 'I design web apps, SaaS dashboards and internal tools, including ERP systems, taking a messy real-world workflow to clear, developer-ready screens.',
    intro: [
      'Complex software usually gets hard to use one quick fix at a time: another button on every row, another form for a slightly different case, another report nobody opens. I start by learning how the work really happens, from the people who do it, and then design the screens around the decisions they make every day.',
      'My specialty is operational software. I was the sole designer of a bottling-plant ERP that has been used daily by 20+ staff since 2022, and four years later I audited its code, database and history to redesign the screens the data said were failing. That mix of field research and data is what I bring to every dashboard project.',
    ],
    get: ['Discovery: user interviews, workflow mapping and role mapping', 'Information architecture and user flows', 'Wireframes and high-fidelity UI for desktop and mobile', 'Dashboards that put what needs attention first', 'A component library and design system in Figma', 'Clickable prototypes for testing and investor demos', 'Developer handoff with states, specs and edge cases'],
    for: ['SaaS startups building or reworking their product', 'Businesses with complex internal workflows (operations, inventory, ordering, compliance)', 'Teams replacing spreadsheets with a real tool', 'Developers who need a designer for a scoped module or set of screens'],
    proof: ['omaf', 'easyorder', 'smart'],
    faq: [
      ['Can you design just one module or a few screens?', 'Yes. Most dashboard work is scoped: one module, a set of key screens or a redesign of the worst-performing flow. We agree the scope before work starts.'],
      ['Do you have experience with ERP and internal tools?', 'Yes. I designed a bottling-plant ERP that has been in daily use since 2022 and worked with its developers for four years. The case study covers the live product and a 2026 redesign concept.'],
      ['Can you work with my developers?', 'Yes. I hand off organised Figma files with components, states and specs, and stay available for questions during the build.'],
      ['Do you build a design system?', 'Yes, at the size your product needs: tokens, components and states that your developers can map to code.'],
      ['How do you price a dashboard project?', 'After a short intro call you get the scope, price and timeline in writing before any work starts.'],
    ],
  },
  {
    slug: 'ux-audit-redesign', id: 'audit', name: 'UX audit and redesign',
    title: 'UX Audit and Redesign for Websites, Web Apps and Mobile Apps',
    desc: 'Freelance UX audit and redesign: a heuristic review, WCAG 2.2 AA accessibility check and prioritised fix list, plus redesigned key screens that fix what is costing you users.',
    h1: 'Find what is costing you users, then fix it.',
    lede: 'A clear, prioritised list of what is slowing your users down or costing you conversions, and redesigned screens that fix the biggest problems.',
    intro: [
      'An audit is only useful if it leads to change. Instead of a long report, you get a numbered list of problems, each with where it happens, why it matters and a concrete fix, ordered by impact. Then I redesign the screens where the fixes matter most, so your team can ship them.',
      'I combine a heuristic review with an accessibility check against WCAG 2.2 AA, and, where it exists, your analytics or database. In my own ERP audit, reading four years of history rows revealed problems no one had reported, like 63 admin fixes that silently overwrote stock records.',
    ],
    get: ['Heuristic UX review of key flows', 'WCAG 2.2 AA accessibility check (contrast, focus, labels, targets)', 'A numbered, prioritised problem list with fixes', 'Review of analytics or data where available', 'Redesigned key screens for desktop and mobile', 'Success metrics to check after launch', 'A walkthrough call with your team'],
    for: ['Products with traffic but low sign-ups or conversions', 'Teams about to redesign who want evidence first', 'Companies that need an accessibility check', 'Founders who want a fresh pair of eyes before a launch'],
    proof: ['helium', 'omaf', 'hoomanely'],
    faq: [
      ['What do I get from a UX audit?', 'A prioritised list of problems with fixes, an accessibility check against WCAG 2.2 AA, and redesigned versions of the most important screens.'],
      ['How long does an audit take?', 'It depends on how many flows are reviewed and whether redesigned screens are included. You get the schedule in writing with the quote.'],
      ['Do you need access to our analytics?', 'It helps but is not required. Without data I base the audit on heuristics, accessibility checks and, where possible, short sessions with real users.'],
      ['Can you also implement the fixes?', 'I redesign the screens and hand them off to your developers. For websites, I can also build the changes.'],
      ['How do you price an audit?', 'After a short intro call you get the scope, price and timeline in writing before any work starts.'],
    ],
  },
  {
    slug: 'brand-identity', id: 'brand', name: 'Brand identity design',
    title: 'Brand Identity Designer for Startups and Small Businesses',
    desc: 'Freelance brand identity design for startups and small businesses: logo systems, colour and type, stationery, signage and brand guidelines that hold up everywhere.',
    h1: 'A brand that holds up everywhere.',
    lede: 'A logo and visual system that works on a business card, a shop sign, a phone screen and a social post, with guidelines so it stays consistent after I hand it over.',
    intro: [
      'I have designed brand identities for over eight years, for clients in the US, Indonesia, Germany and Uzbekistan, from a salad bar in Brooklyn to a luxury real-estate brand in Bali. Every identity starts from the same question: what should this brand feel like, and where will people meet it first?',
      'You do not just get a logo. You get a system: logo versions for light and dark backgrounds, a colour palette and type system with clear rules, and the real touchpoints designed, such as stationery, signage, packaging and social templates.',
    ],
    get: ['Brand positioning and personality', 'Logo and logo variants (primary, secondary, icon, one-colour)', 'Colour palette and typography system', 'Stationery: business cards, letterhead, envelopes', 'Signage and environmental graphics', 'Social media templates', 'Brand guidelines document'],
    for: ['New businesses that need an identity from scratch', 'Growing companies whose brand no longer fits', 'Restaurants, real estate, education and lifestyle brands', 'Startups that want a brand and a product that look like one company'],
    proof: ['tfs', 'upsilon', 'byfn'],
    faq: [
      ['What is included in a brand identity?', 'A logo system, colours, typography and the key touchpoints you need, such as stationery, signage or social templates, plus guidelines for using them.'],
      ['How many logo concepts do I get?', 'We agree this in the scope. Usually I present a small number of focused directions, then refine one with you.'],
      ['Do I get the source files?', 'You get the final logo files in every format and version you need. Source files are agreed in the scope.'],
      ['Can you also design my website or app?', 'Yes. I design brands and digital products, so the identity carries through to your website or app.'],
      ['How do you price brand identity work?', 'After a short intro call you get the scope, price and timeline in writing before any work starts.'],
    ],
  },
  {
    slug: 'packaging-marketing-design', id: 'packaging', name: 'Packaging and marketing design',
    title: 'Packaging Design and Marketing Design, Email, Social and Print',
    desc: 'Freelance packaging and marketing design: retail packaging and dielines, email and e-invite design, social media creatives and print collateral.',
    h1: 'Design that works on the shelf and in the inbox.',
    lede: 'Retail packaging, dielines, emailers, e-invites, social creatives and print, designed to look considered and do a job: get picked up, opened or clicked.',
    intro: [
      'Packaging has to do several jobs at once: stand out on a crowded shelf, explain what is inside, carry legal and safety information, and still fold correctly. I design the full dieline, not just the front, and check every face for its job.',
      'Marketing design follows the same rule. An emailer or e-invite has a few seconds to earn a click, so the message, the hierarchy and the call to action come first and the decoration second.',
    ],
    get: ['Retail packaging and full dielines', 'Labels and sub-brand packaging systems', 'Photorealistic 3D renders for retail and e-commerce', 'Email and e-invite design', 'Social media creatives and templates', 'Print collateral: menus, flyers and posters'],
    for: ['Product brands launching on shelves or online', 'Restaurants and food brands', 'Event and retail pop-ups', 'Brands that need consistent social and email design'],
    proof: ['prism', 'tfs', 'vixii'],
    faq: [
      ['Do you design the dieline or only the artwork?', 'Both. I design the full dieline with every face, and can work from your printer\'s template.'],
      ['Can you make 3D renders of the packaging?', 'Yes, for retail listings, e-commerce and presentations.'],
      ['Do you design email templates?', 'Yes, emailers and e-invites designed for the inbox, with a clear message and call to action.'],
      ['Can you keep my social posts consistent?', 'Yes. I can design a template system your team can reuse, or design campaigns directly.'],
      ['How do you price packaging and marketing work?', 'After a short intro call you get the scope, price and timeline in writing before any work starts.'],
    ],
  },
];

const ICON_CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg>';

function page(s) {
  const url = `${SITE}/services/${s.slug}/`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Service', '@id': url + '#service', name: s.name, serviceType: s.name, description: s.desc, url, areaServed: 'Worldwide',
      provider: { '@type': 'Person', '@id': SITE + '/#person', name: 'Shaykat Bhattacharjee', url: SITE + '/' } },
    { '@type': 'FAQPage', mainEntity: s.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Services', item: SITE + '/#services' },
      { '@type': 'ListItem', position: 3, name: s.name, item: url }] }] };
  const others = SERVICES.filter(x => x !== s);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<base href="/">
<title>${esc(s.title)} | Shaykat Bhattacharjee</title>
<meta name="description" content="${esc(s.desc)}">
<meta name="author" content="Shaykat Bhattacharjee">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Shaykat Bhattacharjee">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(s.name)} | Shaykat Bhattacharjee, freelance designer">
<meta property="og:description" content="${esc(s.desc)}">
<meta property="og:image" content="${SITE}/thumbs/og-cover.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(s.name)} | Shaykat Bhattacharjee">
<meta name="twitter:description" content="${esc(s.desc)}">
<meta name="twitter:image" content="${SITE}/thumbs/og-cover.jpg">
<meta name="theme-color" content="#0b0b0b">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="style.css">
<link rel="stylesheet" href="work.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script>/* Service pages are freelance-only: recruiters go to their version of the home page. */(function(){var m="freelance";try{var q=new URLSearchParams(location.search).get("for");if(q==="recruiters")localStorage.setItem("pfFor",JSON.stringify({m:"recruiter",at:Date.now()}));else if(q==="clients")localStorage.removeItem("pfFor");var r=JSON.parse(localStorage.getItem("pfFor")||"null");if(r&&r.m==="recruiter"&&Date.now()-r.at<7776e6)m="recruiter"}catch(e){}window.pfMode=m;if(m==="recruiter")location.replace("/")})()</script>
</head>
<body class="work-page svc-page" data-service="${s.id}">
<header class="wp-nav">
  <a class="wp-brand" href="/" aria-label="Shaykat Bhattacharjee, home"><img src="assets/inkdec-logo.png" alt="Inkdec"></a>
  <a class="wp-back" href="/#services"><span aria-hidden="true">←</span> All services</a>
  <div class="wp-actions"><a class="wp-cta" href="/?contact=1" data-track="svc_cta_nav">${ICON_CHAT}<span>Start a project</span></a></div>
</header>
<main>
  <section class="wp-hero svc-hero">
    <nav class="wp-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <a href="/#services">Services</a> <span aria-hidden="true">/</span> ${esc(s.name)}</nav>
    <p class="eyebrow">FREELANCE SERVICE · ${esc(s.name.toUpperCase())}</p>
    <h1>${esc(s.h1)}</h1>
    <p class="wp-lede">${esc(s.lede)}</p>
    <div class="svc-hero-cta"><a class="hero-cta" href="/?contact=1" data-track="svc_cta_hero">Start a project <span aria-hidden="true">→</span></a><span>Free 20-minute intro call · Remote, worldwide</span></div>
  </section>
  <section class="svc-block svc-intro">${s.intro.map(p => `<p>${esc(p)}</p>`).join('')}</section>
  <section class="svc-block svc-cols">
    <div><h2>What you get</h2><ul class="svc-list">${s.get.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <div><h2>Who it's for</h2><ul class="svc-list">${s.for.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
  </section>
  <section class="svc-block">
    <h2>Work that shows it</h2>
    <div class="svc-proof">${s.proof.map(id => { const w = WORK[id]; return `<a class="svc-card" href="${w.url}"><img src="${w.img}" alt="${esc(w.title)} case study cover" loading="lazy"><span><small>${esc(w.label)}</small><strong>${esc(w.title)}</strong><em>${esc(w.line)}</em></span></a>` }).join('')}</div>
  </section>
  <section class="svc-block">
    <h2>How we'd work together</h2>
    <ol class="svc-steps">${STEPS.map(([t, d], i) => `<li><b>0${i + 1}</b><strong>${t}</strong><span>${d}</span></li>`).join('')}</ol>
  </section>
  <section class="svc-block">
    <h2>Questions</h2>
    <div class="svc-faq">${s.faq.map(([q, a]) => `<details class="faq-item"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
  </section>
  <section class="wp-end">
    <div class="wp-cta-card">
      <p class="eyebrow">NEXT STEP</p>
      <h2>Tell me what you're building.</h2>
      <p>A short message is enough. I usually reply within a day, and the first call is free.</p>
      <a class="hero-cta" href="/?contact=1" data-track="svc_cta_end">Start a project <span aria-hidden="true">→</span></a>
    </div>
    <nav class="svc-others" aria-label="Other services"><p class="eyebrow">OTHER SERVICES</p>${others.map(o => `<a href="/services/${o.slug}/">${esc(o.name)} <span aria-hidden="true">→</span></a>`).join('')}</nav>
  </section>
</main>
<footer class="wp-foot"><p>© Shaykat Bhattacharjee · Freelance UI/UX and product designer · <a href="/">Portfolio</a> · <a href="https://www.linkedin.com/in/shaykat-bhattacharjee" target="_blank" rel="noopener">LinkedIn</a> · <a href="https://www.behance.net/shaykat" target="_blank" rel="noopener">Behance</a></p></footer>
<script src="analytics.js"></script>
<script src="track.js"></script>
<script src="site.js"></script>
</body>
</html>
`;
}

SERVICES.forEach(s => write(`services/${s.slug}/index.html`, page(s)));
write('services/list.json', JSON.stringify(SERVICES.map(s => ({ slug: s.slug, name: s.name, desc: s.desc }))));
console.log('Built service pages:\n' + SERVICES.map(s => `  /services/${s.slug}/`).join('\n'));
