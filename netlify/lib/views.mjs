import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';

// Unique views and likes per project, in their own store. Keys:
//   v/<project>/<vid>  a view from one browser (vid = random id kept in localStorage)
//   f/<project>/<fp>   the same view by device fingerprint, so a private window or
//                      cleared storage on the same device and network isn't counted again
//   l/<project>/<fp>   a like (value = vid); lv/<project>/<vid> points back to it
// fp is a one-way hash of network + browser; the IP itself is never stored.
// Deploy previews use a separate store so testing never touches the real counts.
export function viewStore(context) {
  const env = context?.deploy?.context;
  return getStore(!env || env === 'production' ? 'views' : 'views-preview');
}

export const okId = (s) => typeof s === 'string' && /^[a-z0-9-]{1,40}$/.test(s);
export const okVid = (s) => typeof s === 'string' && /^[a-z0-9]{6,24}$/.test(s);
export const fingerprint = (ip, ua) => createHash('sha256').update(`${ip}|${ua}|portfolio-views`).digest('hex').slice(0, 24);

// Recount every project and save the public summary.
export async function rebuildViews(store) {
  const views = {}, likes = {};
  const [v, l] = await Promise.all([store.list({ prefix: 'v/' }), store.list({ prefix: 'l/' })]); // list() returns every page
  for (const b of v.blobs) { const id = b.key.split('/')[1]; if (okId(id)) views[id] = (views[id] || 0) + 1; }
  for (const b of l.blobs) { const id = b.key.split('/')[1]; if (okId(id)) likes[id] = (likes[id] || 0) + 1; }
  const summary = { views, likes, at: new Date().toISOString() };
  await store.setJSON('summary', summary);
  return summary;
}

// Add any (project, visitor) pairs not counted yet, e.g. from older case_open events.
export async function seedViews(store, pairs) {
  const { blobs } = await store.list({ prefix: 'v/' });
  const have = new Set(blobs.map((b) => b.key));
  const todo = [...new Set(pairs.filter(([p, v]) => okId(p) && okVid(v)).map(([p, v]) => `v/${p}/${v}`))].filter((k) => !have.has(k));
  for (let i = 0; i < todo.length; i += 25) await Promise.all(todo.slice(i, i + 25).map((k) => store.set(k, '1')));
  if (todo.length) await rebuildViews(store);
  return todo.length;
}
