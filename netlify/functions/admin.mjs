// Private API for /admin/. Every call needs the admin password in the x-admin-key header
// (ADMIN_KEY in Netlify's environment variables, or STATS_KEY if ADMIN_KEY isn't set).
//
// POST /api/admin          {action, ...}  JSON actions (posts, site settings, reviews, media list)
// POST /api/admin/upload?name=&w=&h=      raw image body -> {url}
//
// Saving clears only the CDN cache tags that changed ("blog", "site"), so the next
// visitor sees the change at once and nothing is redeployed.
import { contentStore, mediaStore, isAdmin, adminKey, postIndex, siteSettings, purge, DEFAULT_SITE } from '../lib/content.mjs';
import { ratingStore, rebuildSummary } from '../lib/ratings.mjs';
import { renderMarkdown, readMinutes, slugify } from '../../md.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').slice(0, n) : '');
const line = (v, n) => str(v, n).replace(/\s+/g, ' ').trim();
const isoOr = (v, d) => (typeof v === 'string' && !isNaN(Date.parse(v)) ? new Date(v).toISOString() : d);

// Rich text from the on-page editor: keep only a few safe tags.
function cleanHtml(h) {
  h = str(h, 4000)
    .replace(/<(script|style|iframe|object|embed|svg|math)[\s\S]*?<\/\1>/gi, '')
    .replace(/<(\/?)(\w+)([^>]*)>/g, (m, close, tag, attrs) => {
      tag = tag.toLowerCase();
      if (!['br', 'b', 'strong', 'i', 'em', 'span', 'a', 'u'].includes(tag)) return '';
      if (close) return `</${tag}>`;
      if (tag === 'a') {
        const href = (attrs.match(/href\s*=\s*"([^"]*)"/i) || [])[1] || '';
        return /^(https?:|mailto:|tel:|\/|#)/i.test(href) ? `<a href="${href.replace(/"/g, '&quot;')}">` : '<a>';
      }
      if (tag === 'span') return /class\s*=\s*"[^"]*\bpf-accent\b/i.test(attrs) ? '<span class="pf-accent">' : '<span>';
      return `<${tag}>`;
    });
  return h;
}

function cleanSite(input, prev) {
  const s = { ...DEFAULT_SITE, ...prev };
  if (Array.isArray(input.overrides)) {
    s.overrides = input.overrides.slice(0, 600).map((o) => ({
      page: line(o.page, 80) || '/',
      sec: line(o.sec, 60),
      tag: line(o.tag, 12).toLowerCase(),
      from: str(o.from, 1200),
      n: Math.max(0, Math.min(50, Number(o.n) || 0)),
      ...(typeof o.html === 'string' ? { html: cleanHtml(o.html) } : {}),
      ...(typeof o.href === 'string' && /^(https?:|mailto:|tel:|\/|#)/i.test(o.href) ? { href: str(o.href, 500) } : {}),
      ...(o.hide ? { hide: true } : {}),
    })).filter((o) => o.from && (o.html !== undefined || o.href || o.hide));
  }
  if (input.sections && typeof input.sections === 'object') {
    s.sections = {};
    for (const [k, v] of Object.entries(input.sections)) if (/^[a-z-]{2,30}$/.test(k)) s.sections[k] = v !== false;
  }
  if (input.projects && typeof input.projects === 'object') {
    const p = input.projects;
    const ids = (a) => (Array.isArray(a) ? a.filter((x) => /^[a-z0-9-]{1,40}$/.test(x)).slice(0, 100) : []);
    const edits = {};
    for (const [id, e] of Object.entries(p.edits || {})) {
      if (!/^[a-z0-9-]{1,40}$/.test(id) || !e) continue;
      const x = {};
      for (const f of ['title', 'meta', 'desc']) if (typeof e[f] === 'string' && e[f].trim()) x[f] = line(e[f], 600);
      if (Array.isArray(e.tags)) x.tags = e.tags.map((t) => line(t, 40)).filter(Boolean).slice(0, 10);
      // Media: cover thumbnail, video poster, YouTube video ('' removes it), Behance link, slides.
      const okImg = (u) => typeof u === 'string' && /^(assets\/|thumbs\/|\/media\/|https:\/\/)[^"'<>\s]{1,300}$/.test(u);
      if (okImg(e.img)) x.img = e.img;
      if (okImg(e.poster)) x.poster = e.poster;
      if (typeof e.youtube === 'string' && (e.youtube === '' || /^[\w-]{6,20}$/.test(e.youtube))) x.youtube = e.youtube;
      if (typeof e.url === 'string' && (e.url === '' || /^https:\/\/[^"'<>\s]{1,300}$/.test(e.url))) x.url = e.url;
      if (Array.isArray(e.slides) && e.slides.length && e.slides.every(okImg)) x.slides = e.slides.slice(0, 80);
      // Before/after sliders: null removes them; texts are plain (the page renders them as HTML).
      const plain = (v, n) => line(v, n).replace(/[<>"`]/g, '');
      if (e.compare === null) x.compare = null;
      else if (Array.isArray(e.compare) && e.compare.length) {
        const pairs = e.compare.filter((c) => c && okImg(c.before) && okImg(c.after)).slice(0, 20).map((c) => {
          const o = { label: plain(c.label, 60) || 'Screen', before: c.before, after: c.after };
          if (plain(c.note, 300)) o.note = plain(c.note, 300);
          if (plain(c.beforeName, 60)) o.beforeName = plain(c.beforeName, 60);
          if (typeof c.ratio === 'string' && /^\d{2,5}\/\d{2,5}$/.test(c.ratio)) o.ratio = c.ratio;
          return o;
        });
        if (pairs.length) x.compare = pairs;
      }
      for (const f of ['compareTitle', 'compareText']) if (typeof e[f] === 'string' && e[f].trim()) x[f] = plain(e[f], f === 'compareTitle' ? 120 : 400);
      if (Array.isArray(e.compareTags) && e.compareTags.length === 2) x.compareTags = e.compareTags.map((t) => plain(t, 24) || 'Before');
      if (typeof e.compareWide === 'boolean') x.compareWide = e.compareWide;
      if (Object.keys(x).length) edits[id] = x;
    }
    s.projects = { order: ids(p.order), hidden: ids(p.hidden), edits };
  }
  if (input.banner && typeof input.banner === 'object') {
    const b = input.banner;
    s.banner = { on: !!b.on, text: line(b.text, 200), label: line(b.label, 40), link: /^(https?:|mailto:|\/|#)/i.test(b.link || '') ? str(b.link, 300) : '' };
  }
  if (input.blog && typeof input.blog === 'object') {
    const b = input.blog;
    s.blog = { navLink: b.navLink !== false, homeSection: b.homeSection !== false, homeTitle: line(b.homeTitle, 80) || DEFAULT_SITE.blog.homeTitle, homeCount: Math.max(1, Math.min(6, Number(b.homeCount) || 3)), intro: line(b.intro, 300) || DEFAULT_SITE.blog.intro };
  }
  s.updatedAt = new Date().toISOString();
  return s;
}

function cleanPost(p, prev) {
  const now = new Date().toISOString();
  const title = line(p.title, 160);
  const slug = slugify(p.slug || title);
  const body = str(p.body, 200000);
  const r = renderMarkdown(body);
  const status = p.status === 'published' ? 'published' : 'draft';
  return {
    slug,
    title,
    seoTitle: line(p.seoTitle, 70),
    description: line(p.description, 300),
    cover: /^(\/media\/|\/thumbs\/|\/assets\/|https:\/\/)/.test(p.cover || '') ? str(p.cover, 400) : '',
    coverAlt: line(p.coverAlt, 200),
    tags: (Array.isArray(p.tags) ? p.tags : String(p.tags || '').split(',')).map((t) => line(t, 40)).filter(Boolean).slice(0, 8),
    faq: (Array.isArray(p.faq) ? p.faq : []).map((f) => ({ q: line(f.q, 200), a: line(f.a, 1200) })).filter((f) => f.q && f.a).slice(0, 12),
    focus: line(p.focus, 80),
    noindex: !!p.noindex,
    body,
    status,
    // First publish sets the date; a date picked in the editor (past or future) wins.
    publishedAt: status === 'published' ? isoOr(p.publishedAt, prev?.publishedAt || now) : isoOr(p.publishedAt, prev?.publishedAt || ''),
    createdAt: prev?.createdAt || now,
    updatedAt: now,
    oldSlugs: [...new Set([...(prev?.oldSlugs || []), ...(prev && prev.slug !== slug ? [prev.slug] : [])])].filter((s) => s !== slug).slice(0, 10),
    words: r.words,
    minutes: readMinutes(r.words),
  };
}
const meta = ({ body, faq, ...rest }) => rest;

export default async (req, context) => {
  if (!adminKey()) return json({ error: 'Set ADMIN_KEY (or STATS_KEY) in Netlify first.' }, 503);
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (!isAdmin(req)) {
    await new Promise((r) => setTimeout(r, 600)); // slows down guessing
    return json({ error: 'Wrong password' }, 401);
  }
  const url = new URL(req.url);
  const store = contentStore(context);

  // Image upload: the browser already resized it.
  if (url.pathname.endsWith('/upload')) {
    const type = (req.headers.get('content-type') || '').split(';')[0];
    const ext = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif' }[type];
    if (!ext) return json({ error: 'Images only (WebP, JPG, PNG, GIF, SVG, AVIF).' }, 400);
    const data = await req.arrayBuffer();
    if (data.byteLength > 5.5e6) return json({ error: 'Image is too large (max 5 MB).' }, 413);
    const w = parseInt(url.searchParams.get('w'), 10), h = parseInt(url.searchParams.get('h'), 10);
    const base = slugify(url.searchParams.get('name') || 'image').slice(0, 50) || 'image';
    const key = `${base}-${Date.now().toString(36)}${w > 0 && h > 0 ? `-${w}x${h}` : ''}.${ext}`;
    await mediaStore(context).set(key, data, { metadata: { type, w, h, size: data.byteLength, alt: line(url.searchParams.get('alt'), 200) } });
    const list = (await store.get('media/index', { type: 'json' }).catch(() => null)) || [];
    list.unshift({ key, url: '/media/' + key, w: w || 0, h: h || 0, size: data.byteLength, at: new Date().toISOString() });
    await store.setJSON('media/index', list.slice(0, 2000));
    return json({ url: '/media/' + key, key, w, h });
  }

  let body;
  try {
    const t = await req.text();
    if (t.length > 1.5e6) return json({ error: 'Too large' }, 413);
    body = JSON.parse(t);
  } catch {
    return json({ error: 'Bad request' }, 400);
  }

  switch (body.action) {
    case 'ping':
      return json({ ok: true });

    case 'posts':
      return json({ posts: (await postIndex(store)).sort((a, b) => ((a.publishedAt || a.updatedAt) < (b.publishedAt || b.updatedAt) ? 1 : -1)) });

    case 'post': {
      const p = await store.get('posts/' + slugify(body.slug), { type: 'json' }).catch(() => null);
      return p ? json({ post: p }) : json({ error: 'Not found' }, 404);
    }

    case 'savePost': {
      const prevSlug = slugify(body.prevSlug || '');
      const prev = prevSlug ? await store.get('posts/' + prevSlug, { type: 'json' }).catch(() => null) : null;
      const post = cleanPost(body.post || {}, prev);
      if (!post.title) return json({ error: 'Add a title first.' }, 400);
      if (!post.slug) return json({ error: 'The link (slug) is empty.' }, 400);
      let index = await postIndex(store);
      if (post.slug !== prevSlug && index.some((p) => p.slug === post.slug)) return json({ error: 'Another post already uses this link. Change the slug.' }, 409);
      await store.setJSON('posts/' + post.slug, post);
      if (prev && prevSlug !== post.slug) await store.delete('posts/' + prevSlug);
      index = index.filter((p) => p.slug !== prevSlug && p.slug !== post.slug);
      index.push(meta(post));
      await store.setJSON('posts/index', index);
      await purge(['blog', 'site']);
      return json({ post });
    }

    case 'deletePost': {
      const slug = slugify(body.slug);
      await store.delete('posts/' + slug);
      await store.setJSON('posts/index', (await postIndex(store)).filter((p) => p.slug !== slug));
      await purge(['blog', 'site']);
      return json({ ok: true });
    }

    case 'site':
      return json({ site: await siteSettings(store) });

    case 'saveSite': {
      const prev = await siteSettings(store);
      const site = cleanSite(body.site || {}, prev);
      await store.setJSON('site', site);
      await purge(['site', ...(body.site && body.site.blog ? ['blog'] : [])]);
      return json({ site });
    }

    case 'media':
      return json({ media: (await store.get('media/index', { type: 'json' }).catch(() => null)) || [] });

    case 'deleteMedia': {
      const key = String(body.key || '');
      if (!/^[a-z0-9][a-z0-9-]{2,90}\.\w+$/.test(key)) return json({ error: 'Bad request' }, 400);
      await mediaStore(context).delete(key);
      const list = ((await store.get('media/index', { type: 'json' }).catch(() => null)) || []).filter((m) => m.key !== key);
      await store.setJSON('media/index', list);
      return json({ ok: true });
    }

    // Reviews: the same approve / hide as /stats.html.
    case 'reviews': {
      const rs = ratingStore(context);
      const { blobs } = await rs.list({ prefix: 'r/' });
      const all = (await Promise.all(blobs.map(async (b) => ({ key: b.key, ...((await rs.get(b.key, { type: 'json' }).catch(() => null)) || {}) })))).filter((r) => r.text);
      all.sort((a, b) => (a.at < b.at ? 1 : -1));
      return json({ reviews: all.map(({ key, project, stars, text, name, role, relation, at, status, country }) => ({ key, project, stars, text, name, role, relation, at, status, country })) });
    }
    case 'reviewStatus': {
      if (!/^r\/[a-z0-9-]{1,40}\/[a-z0-9]{6,24}$/.test(body.key || '') || !['approved', 'hidden', 'pending'].includes(body.status)) return json({ error: 'Bad request' }, 400);
      const rs = ratingStore(context);
      const r = await rs.get(body.key, { type: 'json' }).catch(() => null);
      if (!r) return json({ error: 'Not found' }, 404);
      r.status = body.status;
      await rs.setJSON(body.key, r);
      await rebuildSummary(rs);
      await purge(['ratings']);
      return json({ ok: true });
    }
  }
  return json({ error: 'Unknown action' }, 400);
};

export const config = { path: ['/api/admin', '/api/admin/upload'] };
