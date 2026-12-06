// Public site settings for site.js: text you changed on the page, hidden sections,
// project order/edits, the announcement bar and the latest blog posts. Kept at Netlify's
// CDN until you save in /admin/ (which clears the "site" tag), so it almost never runs.
import { contentStore, siteSettings, postIndex, publicPosts, cdnHeaders, nextDue } from '../lib/content.mjs';

export default async (req, context) => {
  const store = contentStore(context);
  const [s, index] = await Promise.all([siteSettings(store), postIndex(store)]);
  const posts = publicPosts(index);
  const out = {
    v: s.updatedAt || '',
    overrides: s.overrides,
    sections: s.sections,
    projects: s.projects,
    banner: s.banner,
    blog: {
      count: posts.length,
      navLink: s.blog.navLink,
      homeSection: s.blog.homeSection,
      homeTitle: s.blog.homeTitle,
      latest: posts.slice(0, Math.max(0, Math.min(6, Number(s.blog.homeCount) || 3))).map((p) => ({ slug: p.slug, title: p.title, description: p.description, cover: p.cover, coverAlt: p.coverAlt, publishedAt: p.publishedAt, minutes: p.minutes })),
    },
  };
  return new Response(JSON.stringify(out), { headers: cdnHeaders(['site'], 'application/json', nextDue(index)) });
};

export const config = { path: '/api/site' };
