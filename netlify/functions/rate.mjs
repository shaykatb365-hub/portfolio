// Project ratings and short reviews.
//
// GET  -> public summary: average (once a project has 3+ ratings), count and
//         approved reviews. Cached at Netlify's CDN for 5 minutes so page loads
//         almost never run this function.
// POST -> { project, stars 1-5, text?, name?, vid, website (honeypot), ms }
//
// Spam protection, all free and invisible to real visitors:
//  - honeypot field and a minimum time on the case study (silently ignored)
//  - one rating per browser per project (a repeat replaces the earlier one)
//  - max 12 ratings per network per day (IP is hashed, never stored)
//  - written reviews are hidden until you approve them on /stats.html;
//    anything containing a link is marked as spam automatically
import { createHash } from 'node:crypto';
import { ratingStore, rebuildSummary } from '../lib/ratings.mjs';

const ok = (data, headers = {}) =>
  new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json', ...headers } });
const fail = (status, error) =>
  new Response(JSON.stringify({ error }), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const clean = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '');

export default async (req, context) => {
  const store = ratingStore(context);

  if (req.method === 'GET') {
    // Rebuilt from the saved ratings on every uncached request (the CDN absorbs repeat loads),
    // so an approval always shows within the cache window even if a rebuild after a write was missed.
    let s;
    try {
      await rebuildSummary(store);
      s = await store.get('summary', { type: 'json' });
    } catch {
      s = await store.get('summary', { type: 'json' }).catch(() => null);
    }
    s = s || { projects: {} };
    return ok(s, {
      'cache-control': 'public, max-age=60',
      'netlify-cdn-cache-control': 'public, durable, s-maxage=300, stale-while-revalidate=600',
      // Lets /stats.html clear this cache the moment a review is approved.
      'netlify-cache-tag': 'ratings',
    });
  }
  if (req.method !== 'POST') return fail(405, 'Method not allowed');

  let body;
  try {
    const text = await req.text();
    if (text.length > 3000) return fail(413, 'Too large');
    body = JSON.parse(text);
  } catch {
    return fail(400, 'Bad request');
  }

  const project = clean(body.project, 40);
  const stars = Number(body.stars);
  const vid = clean(body.vid, 24);
  if (!/^[a-z0-9-]{1,40}$/.test(project) || !Number.isInteger(stars) || stars < 1 || stars > 5 || !/^[a-z0-9]{6,24}$/.test(vid)) {
    return fail(400, 'Bad request');
  }

  const ua = req.headers.get('user-agent') || '';
  // Bots, honeypot, or submitted within seconds of opening: pretend it worked.
  if (/bot|crawl|spider|headless|curl|wget|python|http/i.test(ua) || body.website || !(Number(body.ms) >= 4000)) {
    return ok({ saved: true }, { 'cache-control': 'no-store' });
  }

  // Per-network daily limit.
  const day = new Date().toISOString().slice(0, 10);
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || '';
  const net = createHash('sha256').update(day + '|' + ip + '|portfolio-ratings').digest('hex').slice(0, 20);
  const rlKey = `rl/${day}/${net}`;
  const used = Number(await store.get(rlKey).catch(() => 0)) || 0;
  if (used >= 12) return fail(429, 'Too many ratings today. Thank you though!');
  await store.set(rlKey, String(used + 1));

  const text = clean(body.text, project === 'client' ? 700 : 400);
  const name = clean(body.name, 40);
  // General client / colleague reviews (project "client") carry a role and how they know Shaykat.
  const role = project === 'client' ? clean(body.role, 60) : '';
  const relation = project === 'client' && ['client', 'colleague', 'manager', 'recruiter', 'other'].includes(body.relation) ? body.relation : '';
  if (project === 'client' && !text) return fail(400, 'Please write a short review.');
  const key = `r/${project}/${vid}`;
  const prev = await store.get(key, { type: 'json' }).catch(() => null);
  const sameText = prev && prev.text === text;
  const record = {
    project,
    stars,
    text,
    name,
    role,
    relation,
    at: new Date().toISOString(),
    country: context?.geo?.country?.code || '',
    status: !text ? 'none' : sameText ? prev.status : /https?:|www\.|\.(com|ru|xyz|top|io)\b|<|>/i.test(text + ' ' + name + ' ' + role) ? 'spam' : 'pending',
  };
  await store.setJSON(key, record);
  await rebuildSummary(store);
  return ok({ saved: true, pending: record.status === 'pending' }, { 'cache-control': 'no-store' });
};

export const config = { path: '/api/ratings' };
