// Images uploaded in /admin/ (blog covers, pictures inside posts), served from Netlify Blobs.
// The admin shrinks every image to WebP (max 1600px) before upload, and each file name is
// unique and never reused, so browsers and the CDN keep them for a year.
import { mediaStore } from '../lib/content.mjs';

export default async (req, context) => {
  const key = decodeURIComponent(new URL(req.url).pathname.replace(/^\/media\//, ''));
  if (!/^[a-z0-9][a-z0-9-]{2,90}\.(webp|jpg|jpeg|png|gif|svg|avif)$/.test(key)) return new Response('Not found', { status: 404 });
  const r = await mediaStore(context).getWithMetadata(key, { type: 'arrayBuffer' }).catch(() => null);
  if (!r || !r.data) return new Response('Not found', { status: 404, headers: { 'cache-control': 'public, max-age=60' } });
  return new Response(r.data, {
    headers: {
      'content-type': r.metadata?.type || 'image/webp',
      'cache-control': 'public, max-age=31536000, immutable',
      'netlify-cdn-cache-control': 'public, durable, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
      ...(key.endsWith('.svg') ? { 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'" } : {}),
    },
  });
};

export const config = { path: '/media/*' };
