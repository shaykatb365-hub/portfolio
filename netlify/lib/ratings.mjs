import { getStore } from '@netlify/blobs';

// Ratings live in their own store. Deploy previews use a separate one.
export function ratingStore(context) {
  const env = context?.deploy?.context;
  // Strong consistency: the summary is rebuilt right after a write (a new rating, an approval),
  // and an eventually-consistent read could miss that write and publish a stale summary.
  return getStore({ name: !env || env === 'production' ? 'ratings' : 'ratings-preview', consistency: 'strong' });
}

// A project's average is only shown publicly once it has this many ratings.
export const MIN_PUBLIC = 3;

// Rebuild the public summary blob (one small JSON the site reads on load).
// Only approved written reviews are included; star ratings count straight away.
export async function rebuildSummary(store) {
  const { blobs } = await store.list({ prefix: 'r/' });
  const all = (await Promise.all(blobs.map((b) => store.get(b.key, { type: 'json' }).catch(() => null)))).filter(Boolean);
  const out = {};
  let oSum = 0, oCount = 0;
  for (const r of all) {
    if (r.status === 'spam') continue; // spam doesn't count toward the average
    const p = (out[r.project] = out[r.project] || { sum: 0, count: 0, reviews: [] });
    p.sum += r.stars;
    p.count++;
    oSum += r.stars;
    oCount++;
    if (r.text && r.status === 'approved') p.reviews.push({ stars: r.stars, text: r.text, name: r.name || '', role: r.role || undefined, relation: r.relation || undefined, at: r.at });
  }
  const summary = {};
  for (const [id, p] of Object.entries(out)) {
    p.reviews.sort((a, b) => (a.at < b.at ? 1 : -1));
    summary[id] = {
      count: p.count,
      avg: p.count >= MIN_PUBLIC ? Math.round((p.sum / p.count) * 10) / 10 : null,
      reviews: p.reviews.slice(0, id === 'client' ? 24 : 6),
    };
  }
  // Overall rating across every case study and client review (shown once there are enough).
  const overall = { count: oCount, avg: oCount >= MIN_PUBLIC ? Math.round((oSum / oCount) * 10) / 10 : null };
  await store.setJSON('summary', { updatedAt: new Date().toISOString(), projects: summary, overall });
  return { summary, all };
}
