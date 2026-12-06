// Unsent contact-form drafts. The contact form saves what someone has typed (name,
// email, company, topic, message; never the attachment) a few seconds after they
// stop typing, so the owner can still reply if they never press Send. The form
// says so under the Send button. A draft is kept only once it has an email or a
// message of 20+ characters, and is marked sent when the real form goes through.
import { draftStore } from '../lib/store.mjs';

const str = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

export default async (req, context) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  let b;
  try {
    const text = await req.text();
    if (text.length > 6000) return new Response('Too large', { status: 413 });
    b = JSON.parse(text);
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const id = str(b?.id, 24);
  if (!/^[a-z0-9]{8,24}$/.test(id)) return new Response('Bad request', { status: 400 });
  const ua = req.headers.get('user-agent') || '';
  if (/bot|crawl|spider|headless/i.test(ua)) return new Response(null, { status: 204 });

  const store = draftStore(context);
  const key = `d/${id}`;
  const old = (await store.get(key, { type: 'json' }).catch(() => null)) || null;
  if (b.sent === true) {
    if (old) await store.setJSON(key, { ...old, sent: true, updated: new Date().toISOString() });
    return new Response(null, { status: 204 });
  }
  const d = {
    name: str(b.name, 120),
    email: str(b.email, 160),
    company: str(b.company, 120),
    topic: str(b.topic, 40),
    message: str(b.message, 4000),
  };
  if (!/.+@.+\..+/.test(d.email) && d.message.length < 20) return new Response(null, { status: 204 });
  const now = new Date().toISOString();
  await store.setJSON(key, {
    ...d,
    ref: str(b.ref, 60),
    mode: ['freelance', 'recruiter'].includes(b.mode) ? b.mode : '',
    page: str(b.page, 60),
    country: context?.geo?.country?.name || '',
    city: context?.geo?.city || '',
    created: old?.created || now,
    updated: now,
    sent: old?.sent || false,
    hidden: old?.hidden || false,
  });
  return new Response(null, { status: 204 });
};

export const config = { path: '/api/draft' };
