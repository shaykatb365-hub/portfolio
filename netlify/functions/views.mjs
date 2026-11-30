// Unique views and likes per project.
//
// GET  -> { views: {id: n}, likes: {id: n} }, cached at Netlify's CDN for 5 minutes.
// POST -> { project, vid, action: 'view' | 'like' | 'unlike' }
//   view:   counted once per person (browser id AND device fingerprint must both be new)
//   like:   one like per person; liking again does nothing; 'unlike' takes it back
// No IP address, cookie or personal data is stored.
import { viewStore, rebuildViews, okId, okVid, fingerprint } from '../lib/views.mjs';

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

export default async (req, context) => {
  const store = viewStore(context);

  if (req.method === 'GET') {
    const s = (await store.get('summary', { type: 'json' }).catch(() => null)) || {};
    return json({ views: s.views || s.projects || {}, likes: s.likes || {} }, 200, {
      'cache-control': 'public, max-age=60',
      'netlify-cdn-cache-control': 'public, durable, s-maxage=300, stale-while-revalidate=600',
    });
  }
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  let body;
  try {
    const text = await req.text();
    if (text.length > 500) return json({ error: 'Too large' }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  const { project: p, vid, action = 'view' } = body || {};
  if (!okId(p) || !okVid(vid) || !['view', 'like', 'unlike'].includes(action)) return json({ error: 'Bad request' }, 400);

  const ua = req.headers.get('user-agent') || '';
  if (/bot|crawl|spider|slurp|preview|headless|lighthouse|curl|wget|python/i.test(ua)) return json({ ok: false });
  const ip = context?.ip || req.headers.get('x-nf-client-connection-ip') || '';
  const fp = fingerprint(ip, ua);
  const has = async (k) => (await store.get(k).catch(() => null)) !== null;

  if (action === 'view') {
    const [a, b] = await Promise.all([has(`v/${p}/${vid}`), has(`f/${p}/${fp}`)]);
    if (a || b) return json({ counted: false });
    await Promise.all([store.set(`v/${p}/${vid}`, '1'), store.set(`f/${p}/${fp}`, '1')]);
    await rebuildViews(store);
    return json({ counted: true });
  }

  const byVid = await store.get(`lv/${p}/${vid}`).catch(() => null);
  const liked = byVid !== null || (await has(`l/${p}/${fp}`));
  if (action === 'like') {
    if (liked) return json({ liked: true, changed: false });
    await Promise.all([store.set(`l/${p}/${fp}`, vid), store.set(`lv/${p}/${vid}`, fp)]);
  } else {
    if (!liked) return json({ liked: false, changed: false });
    const fps = new Set([fp, byVid].filter(Boolean));
    await Promise.all([...[...fps].map((f) => store.delete(`l/${p}/${f}`)), store.delete(`lv/${p}/${vid}`)]);
  }
  const s = await rebuildViews(store);
  return json({ liked: action === 'like', changed: true, likes: s.likes[p] || 0 });
};

export const config = { path: '/api/views' };
