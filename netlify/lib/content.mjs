// Content you edit in /admin/ (blog posts, uploaded images, site settings) lives in
// Netlify Blobs, so publishing never needs a deploy. Deploy previews use separate stores.
import { getStore } from '@netlify/blobs';
import { purgeCache } from '@netlify/cache';

const live = (context) => {
  const env = context?.deploy?.context;
  return !env || env === 'production';
};
export const contentStore = (context) => getStore({ name: live(context) ? 'content' : 'content-preview', consistency: 'strong' });
export const mediaStore = (context) => getStore({ name: live(context) ? 'media' : 'media-preview', consistency: 'strong' });

export const SITE = 'https://shaykat-portfolio-2026.netlify.app';
export const AUTHOR = 'Shaykat Bhattacharjee';

// The admin password: ADMIN_KEY if set in Netlify, otherwise the existing STATS_KEY.
export function adminKey() {
  return process.env.ADMIN_KEY || process.env.STATS_KEY || '';
}
export function isAdmin(req) {
  const want = adminKey();
  const got = req.headers.get('x-admin-key') || '';
  if (!want || got.length !== want.length) return false;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= want.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

// Cache headers for public pages and JSON built from the stores. Netlify's CDN keeps the
// response (durable = shared by every edge), so the function only runs again after a
// change in /admin/ clears the cache tag. Browsers re-check after a minute.
// maxAge drops below a day only when a scheduled post is due sooner.
export const cdnHeaders = (tags, type = 'text/html; charset=utf-8', maxAge = 86400) => ({
  'content-type': type,
  'cache-control': 'public, max-age=60, must-revalidate',
  'netlify-cdn-cache-control': `public, durable, s-maxage=${Math.max(60, Math.min(86400, Math.round(maxAge)))}, stale-while-revalidate=60`,
  'netlify-cache-tag': tags.join(','),
});

export async function purge(tags) {
  try {
    await purgeCache({ tags });
  } catch {}
}

// posts/index holds the list (no body) so lists never read every post.
export async function postIndex(store) {
  return (await store.get('posts/index', { type: 'json' }).catch(() => null)) || [];
}
export const publicPosts = (index) =>
  index.filter((p) => p.status === 'published' && p.publishedAt && p.publishedAt <= new Date().toISOString()).sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1));

// Seconds until the next scheduled post goes live (so cached lists refresh on time).
export function nextDue(index) {
  const now = Date.now();
  const due = index.filter((p) => p.status === 'published' && p.publishedAt && Date.parse(p.publishedAt) > now).map((p) => (Date.parse(p.publishedAt) - now) / 1000);
  return due.length ? Math.min(...due) + 5 : 86400;
}

export const DEFAULT_SITE = {
  overrides: [], // [{page, sec, tag, from, n, html?, href?, hide?}] from the on-page editor
  sections: {}, // {work:false, ...} false = hidden
  projects: { order: [], hidden: [], edits: {} },
  banner: { on: false, text: '', link: '', label: '' },
  blog: { navLink: true, homeSection: true, homeTitle: 'Notes on design', homeCount: 3, intro: 'Notes on product design, UX and building websites and dashboards for growing businesses.' },
};
export async function siteSettings(store) {
  const s = (await store.get('site', { type: 'json' }).catch(() => null)) || {};
  return {
    ...DEFAULT_SITE,
    ...s,
    projects: { ...DEFAULT_SITE.projects, ...(s.projects || {}) },
    banner: { ...DEFAULT_SITE.banner, ...(s.banner || {}) },
    blog: { ...DEFAULT_SITE.blog, ...(s.blog || {}) },
  };
}
