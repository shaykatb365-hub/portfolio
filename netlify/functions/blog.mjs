// The blog: /blog/, /blog/<slug>/, /blog/tag/<tag>/, /blog/feed.xml and /blog-sitemap.xml.
// Posts are written in /admin/ and saved to Netlify Blobs, so publishing needs no deploy.
// Every page is full server-rendered HTML (title, description, canonical, Open Graph,
// JSON-LD), so Google and AI crawlers read it without running JavaScript. Netlify's CDN
// keeps each page until a post changes (the admin clears the "blog" cache tag), so this
// function runs rarely and costs almost nothing.
import { contentStore, postIndex, publicPosts, siteSettings, cdnHeaders, nextDue, SITE, AUTHOR } from '../lib/content.mjs';
import { renderMarkdown, readMinutes, esc, slugify } from '../../md.js';

const MODE_SCRIPT = `<script>/* Same audience mode as the home page. */(function(){var d=document.documentElement,k="pfFor",m="freelance";try{var q=new URLSearchParams(location.search).get("for");if(q==="recruiters")localStorage.setItem(k,JSON.stringify({m:"recruiter",at:Date.now()}));else if(q==="clients")localStorage.removeItem(k);var r=JSON.parse(localStorage.getItem(k)||"null");if(r&&r.m==="recruiter"&&Date.now()-r.at<7776e6)m="recruiter"}catch(e){}window.pfMode=m;if(m==="recruiter")d.classList.add("for-recruiters")})()</script>`;

const fmtDate = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const abs = (u) => (!u ? '' : /^https?:/.test(u) ? u : SITE + (u.startsWith('/') ? u : '/' + u));
const OG_DEFAULT = SITE + '/thumbs/og-cover.jpg';

function head({ title, description, canonical, image, type = 'website', extra = '', jsonld, noindex }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="${AUTHOR}">
<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large,max-snippet:-1'}">
<link rel="canonical" href="${canonical}">
<link rel="alternate" type="application/rss+xml" title="Shaykat Bhattacharjee, blog" href="${SITE}/blog/feed.xml">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${AUTHOR}">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image || OG_DEFAULT)}">
${extra}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image || OG_DEFAULT)}">
<meta name="theme-color" content="#0b0b0b">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Montserrat:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
<link rel="stylesheet" href="/work.css">
<link rel="stylesheet" href="/blog.css">
<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>
${MODE_SCRIPT}
</head>`;
}

const nav = () => `<header class="wp-nav">
  <a class="wp-brand" href="/" aria-label="${AUTHOR}, home"><img src="/assets/inkdec-logo.png" alt="Inkdec"></a>
  <a class="wp-back" href="/#work"><span aria-hidden="true">←</span> Portfolio</a>
  <a class="wp-back bp-navblog" href="/blog/">Blog</a>
  <div class="wp-actions">
    <a class="wp-cta" href="/?contact=1" data-mode="client"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg><span>Start a project</span></a>
    <a class="wp-cta" href="/?contact=1" data-mode="recruiter"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9.5h8M8 12.5h5"/></svg><span>Let’s talk</span></a>
  </div>
</header>`;

const foot = () => `<footer class="wp-foot"><p>© ${AUTHOR} · <a href="/">Portfolio</a> · <a href="/blog/">Blog</a> · <a href="/blog/feed.xml">RSS</a> · <a href="https://www.linkedin.com/in/shaykat-bhattacharjee" target="_blank" rel="noopener">LinkedIn</a> · <a href="https://www.behance.net/shaykat" target="_blank" rel="noopener">Behance</a></p></footer>
<script src="/blog.js"></script>
<script src="/analytics.js"></script>
<script src="/track.js"></script>
</body>
</html>`;

const card = (p) => `<article class="bp-card">
  <a href="/blog/${p.slug}/" class="bp-card-link">
    ${p.cover ? `<span class="bp-card-img"><img src="${esc(p.cover)}" alt="${esc(p.coverAlt || '')}" loading="lazy" decoding="async"></span>` : `<span class="bp-card-img bp-card-noimg" aria-hidden="true"><b>${esc((p.tags && p.tags[0]) || 'Notes')}</b></span>`}
    <span class="bp-card-body">
      <small>${fmtDate(p.publishedAt)} · ${p.minutes || 1} min read</small>
      <strong>${esc(p.title)}</strong>
      <em>${esc(p.description || '')}</em>
    </span>
  </a>
</article>`;

const personLd = { '@type': 'Person', '@id': SITE + '/#person', name: AUTHOR, url: SITE + '/' };

function listPage(posts, settings, tag, maxAge) {
  const shown = tag ? posts.filter((p) => (p.tags || []).some((t) => slugify(t) === tag)) : posts;
  const tagName = tag ? ((shown[0]?.tags || []).find((t) => slugify(t) === tag) || tag) : '';
  const canonical = SITE + (tag ? `/blog/tag/${tag}/` : '/blog/');
  const title = tag ? `${tagName}: articles by ${AUTHOR}` : `Blog: product design, UX and web design notes | ${AUTHOR}`;
  const description = tag ? `Articles about ${tagName} by ${AUTHOR}, freelance UI/UX and product designer.` : settings.blog.intro;
  const tags = [...new Set(posts.flatMap((p) => p.tags || []))].slice(0, 30);
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Blog', '@id': SITE + '/blog/#blog', url: SITE + '/blog/', name: `${AUTHOR}, blog`, description: settings.blog.intro, author: personLd, publisher: personLd, inLanguage: 'en',
        blogPost: shown.slice(0, 20).map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: `${SITE}/blog/${p.slug}/`, datePublished: p.publishedAt })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Blog', item: SITE + '/blog/' }].concat(tag ? [{ '@type': 'ListItem', position: 3, name: tagName, item: canonical }] : []) },
    ],
  };
  const html = `${head({ title, description, canonical, jsonld, noindex: tag && shown.length < 2 })}
<body class="work-page blog-page">
${nav()}
<main>
  <section class="wp-hero bp-hero">
    <nav class="wp-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> ${tag ? `<a href="/blog/">Blog</a> <span aria-hidden="true">/</span> ${esc(tagName)}` : 'Blog'}</nav>
    <p class="eyebrow">${tag ? 'TOPIC' : 'BLOG'}</p>
    <h1>${tag ? esc(tagName) : 'Notes on <span>design.</span>'}</h1>
    <p class="wp-lede">${esc(tag ? description : settings.blog.intro)}</p>
    ${tags.length ? `<ul class="wp-tags bp-tags">${tags.map((t) => `<li><a href="/blog/tag/${slugify(t)}/"${slugify(t) === tag ? ' aria-current="page"' : ''}>${esc(t)}</a></li>`).join('')}</ul>` : ''}
  </section>
  <section class="bp-list">
    ${shown.length ? shown.map(card).join('\n') : '<p class="bp-empty">The first articles are on their way. Meanwhile, <a href="/#work">see my work</a>.</p>'}
  </section>
</main>
${foot()}`;
  return new Response(html, { status: 200, headers: cdnHeaders(['blog'], undefined, maxAge) });
}

function postPage(post, posts, maxAge) {
  const r = renderMarkdown(post.body);
  const canonical = `${SITE}/blog/${post.slug}/`;
  const cover = post.cover || r.firstImage || '';
  const image = abs(cover);
  const minutes = readMinutes(r.words);
  const title = (post.seoTitle || post.title) + (post.seoTitle && /shaykat/i.test(post.seoTitle) ? '' : ` | ${AUTHOR}`);
  const modified = post.updatedAt && post.updatedAt > post.publishedAt ? post.updatedAt : post.publishedAt;
  const faq = (post.faq || []).filter((f) => f.q && f.a);
  const related = posts.filter((p) => p.slug !== post.slug).map((p) => ({ p, score: (p.tags || []).filter((t) => (post.tags || []).includes(t)).length })).sort((a, b) => b.score - a.score || (a.p.publishedAt < b.p.publishedAt ? 1 : -1)).slice(0, 3).map((x) => x.p);
  const toc = r.headings.filter((h) => h.level === 2);
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting', '@id': canonical + '#post', mainEntityOfPage: canonical, url: canonical, headline: post.title.slice(0, 110), description: post.description,
        image: image ? [image] : [OG_DEFAULT], datePublished: post.publishedAt, dateModified: modified, author: personLd, publisher: personLd,
        keywords: (post.tags || []).join(', '), wordCount: r.words, timeRequired: `PT${minutes}M`, inLanguage: 'en', isPartOf: { '@id': SITE + '/blog/#blog' },
      },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Blog', item: SITE + '/blog/' }, { '@type': 'ListItem', position: 3, name: post.title, item: canonical }] },
    ].concat(faq.length ? [{ '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }] : []),
  };
  const extra = `<meta property="article:published_time" content="${post.publishedAt}">
<meta property="article:modified_time" content="${modified}">
<meta property="article:author" content="${SITE}/">
${(post.tags || []).map((t) => `<meta property="article:tag" content="${esc(t)}">`).join('\n')}
`;
  const html = `${head({ title, description: post.description || '', canonical, image, type: 'article', extra, jsonld, noindex: post.noindex })}
<body class="work-page blog-page blog-post">
${nav()}
<main>
  <article class="bp-article">
    <header class="wp-hero bp-hero">
      <nav class="wp-crumbs" aria-label="Breadcrumb"><a href="/">Home</a> <span aria-hidden="true">/</span> <a href="/blog/">Blog</a>${post.tags && post.tags[0] ? ` <span aria-hidden="true">/</span> <a href="/blog/tag/${slugify(post.tags[0])}/">${esc(post.tags[0])}</a>` : ''}</nav>
      <h1>${esc(post.title)}</h1>
      ${post.description ? `<p class="wp-lede">${esc(post.description)}</p>` : ''}
      <p class="bp-byline"><i class="bp-avatar" aria-hidden="true">S</i><span>By <a href="/" rel="author">${AUTHOR}</a> · <time datetime="${post.publishedAt}">${fmtDate(post.publishedAt)}</time>${modified !== post.publishedAt && modified.slice(0, 10) !== post.publishedAt.slice(0, 10) ? ` · Updated <time datetime="${modified}">${fmtDate(modified)}</time>` : ''} · ${minutes} min read</span></p>
    </header>
    ${post.cover ? `<figure class="bp-cover"><img src="${esc(post.cover)}" alt="${esc(post.coverAlt || post.title)}"${(post.cover.match(/-(\d{2,5})x(\d{2,5})\.\w+$/) || []).length ? ` width="${post.cover.match(/-(\d{2,5})x(\d{2,5})\.\w+$/)[1]}" height="${post.cover.match(/-(\d{2,5})x(\d{2,5})\.\w+$/)[2]}"` : ''} fetchpriority="high" decoding="async"></figure>` : ''}
    <div class="bp-layout">
      ${toc.length >= 3 ? `<nav class="bp-toc" aria-label="On this page"><p>On this page</p><ol>${toc.map((h) => `<li><a href="#${h.id}">${esc(h.text)}</a></li>`).join('')}</ol></nav>` : ''}
      <div class="bp-content">
${r.html}
${faq.length ? `<section class="bp-faq" aria-labelledby="faq"><h2 id="faq">Questions people ask</h2>${faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>` : ''}
${(post.tags || []).length ? `<ul class="wp-tags bp-tags">${post.tags.map((t) => `<li><a href="/blog/tag/${slugify(t)}/">${esc(t)}</a></li>`).join('')}</ul>` : ''}
      </div>
    </div>
  </article>
  <section class="wp-end">
    <div class="wp-cta-card">
      <p class="eyebrow">WRITTEN BY SHAYKAT</p>
      <h2 data-mode="client">Need a designer for this?</h2>
      <h2 data-mode="recruiter">Like how I think?</h2>
      <p data-mode="client">I design websites, web apps and SaaS dashboards for businesses worldwide. Tell me what you are building and I will reply within a day.</p>
      <p data-mode="recruiter">I'm a UI/UX and product designer with 8+ years in visual design and 4+ years on live products. See the work behind these notes.</p>
      <a class="hero-cta" href="/?contact=1" data-mode="client">Start a project <span aria-hidden="true">→</span></a>
      <a class="hero-cta" href="/#work" data-mode="recruiter">See my work <span aria-hidden="true">→</span></a>
    </div>
    ${related.length ? `<h2 class="bp-more">Keep reading</h2><div class="bp-list bp-related">${related.map(card).join('\n')}</div>` : ''}
    <p class="wp-all"><a href="/blog/">All articles</a></p>
  </section>
</main>
${foot()}`;
  return new Response(html, { status: 200, headers: cdnHeaders(['blog', 'post-' + post.slug], undefined, maxAge) });
}

function notFound() {
  const html = `${head({ title: `Not found | ${AUTHOR}`, description: 'This article does not exist.', canonical: SITE + '/blog/', jsonld: {}, noindex: true })}
<body class="work-page blog-page">${nav()}<main><section class="wp-hero bp-hero"><p class="eyebrow">404</p><h1>Article not found.</h1><p class="wp-lede">It may have moved. <a href="/blog/">See all articles</a>.</p></section></main>${foot()}`;
  return new Response(html, { status: 404, headers: { ...cdnHeaders(['blog'], undefined, 3600) } });
}

const xmlEsc = (s) => esc(s).replace(/&#39;/g, '&apos;');

export default async (req, context) => {
  const url = new URL(req.url);
  const path = url.pathname;
  const store = contentStore(context);
  const index = await postIndex(store);
  const posts = publicPosts(index);
  const maxAge = nextDue(index);

  if (path === '/blog-sitemap.xml') {
    const tags = [...new Set(posts.flatMap((p) => (p.tags || []).map(slugify)))].filter((t) => posts.filter((p) => (p.tags || []).some((x) => slugify(x) === t)).length >= 2);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url><loc>${SITE}/blog/</loc>${posts[0] ? `<lastmod>${(posts[0].updatedAt || posts[0].publishedAt).slice(0, 10)}</lastmod>` : ''}<priority>0.7</priority></url>
${posts.filter((p) => !p.noindex).map((p) => `  <url><loc>${SITE}/blog/${p.slug}/</loc><lastmod>${(p.updatedAt > p.publishedAt ? p.updatedAt : p.publishedAt).slice(0, 10)}</lastmod><priority>0.7</priority>${p.cover ? `<image:image><image:loc>${xmlEsc(abs(p.cover))}</image:loc></image:image>` : ''}</url>`).join('\n')}
${tags.map((t) => `  <url><loc>${SITE}/blog/tag/${t}/</loc><priority>0.4</priority></url>`).join('\n')}
</urlset>`;
    return new Response(xml, { headers: cdnHeaders(['blog'], 'application/xml; charset=utf-8', maxAge) });
  }

  if (path === '/blog/feed.xml') {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${AUTHOR}, blog</title>
<link>${SITE}/blog/</link>
<atom:link href="${SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
<description>${xmlEsc((await siteSettings(store)).blog.intro)}</description>
<language>en</language>
${posts.slice(0, 30).map((p) => `<item><title>${xmlEsc(p.title)}</title><link>${SITE}/blog/${p.slug}/</link><guid>${SITE}/blog/${p.slug}/</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><description>${xmlEsc(p.description || '')}</description>${(p.tags || []).map((t) => `<category>${xmlEsc(t)}</category>`).join('')}</item>`).join('\n')}
</channel>
</rss>`;
    return new Response(xml, { headers: cdnHeaders(['blog'], 'application/rss+xml; charset=utf-8', maxAge) });
  }

  // Trailing slash, like the case-study pages.
  if (!path.endsWith('/')) return Response.redirect(url.origin + path + '/' + url.search, 301);

  const parts = path.split('/').filter(Boolean); // ['blog', ...]
  if (parts.length === 1) return listPage(posts, await siteSettings(store), '', maxAge);
  if (parts.length === 3 && parts[1] === 'tag') return listPage(posts, await siteSettings(store), slugify(parts[2]), maxAge);
  if (parts.length === 2) {
    const slug = parts[1];
    const meta = posts.find((p) => p.slug === slug);
    if (!meta) {
      // Renamed posts keep working: old slugs 301 to the new one.
      const moved = posts.find((p) => (p.oldSlugs || []).includes(slug));
      if (moved) return new Response(null, { status: 301, headers: { location: `/blog/${moved.slug}/`, ...cdnHeaders(['blog']) } });
      return notFound();
    }
    const post = await store.get('posts/' + slug, { type: 'json' }).catch(() => null);
    if (!post) return notFound();
    return postPage({ ...meta, ...post }, posts, maxAge);
  }
  return notFound();
};

export const config = { path: ['/blog', '/blog/*', '/blog-sitemap.xml'] };
