// Private stats for stats.html. Requires the STATS_KEY environment variable
// (set it in Netlify: Site configuration > Environment variables) and the same
// value sent as the x-stats-key header.
import { eventStore, draftStore } from '../lib/store.mjs';
import { viewStore, seedViews } from '../lib/views.mjs';
import { purgeCache } from '@netlify/cache';
import { ratingStore, rebuildSummary } from '../lib/ratings.mjs';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

function sameKey(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function loadEvents(store, days) {
  const keys = [];
  const today = Date.now();
  for (let d = 0; d < days; d++) {
    const prefix = new Date(today - d * 864e5).toISOString().slice(0, 10) + '/';
    const { blobs } = await store.list({ prefix });
    for (const b of blobs) keys.push(b.key);
  }
  const events = [];
  for (let i = 0; i < keys.length; i += 50) {
    const batch = await Promise.all(keys.slice(i, i + 50).map((k) => store.get(k, { type: 'json' }).catch(() => null)));
    for (const e of batch) if (e) events.push(e);
  }
  events.sort((a, b) => (a.at < b.at ? -1 : 1));
  return events;
}

// Link scanners and bots: email security (Microsoft Safe Links, Proofpoint...), chat apps
// (WhatsApp, Facebook, LinkedIn) and crawlers open shared links in a real-looking Chrome,
// sit ~25 s and leave without scrolling, tapping or clicking. A visit counts as a person
// only once it shows a sign of one: a click/tap/key/scroll, or any action event.
const PERSON_EVENTS = new Set([
  'case_close', 'video_play', 'category', 'resume_open', 'resume_download', 'certs_open', 'cert_download',
  'share', 'click', 'contact_open', 'contact_sent', 'rate', 'reel_open', 'interact', 'ui', 'faq_open',
  'review_start', 'review_sent', 'service_click',
]);
export function splitPeople(events) {
  const info = new Map(); // sid -> {person, webdriver, vid}
  for (const e of events) {
    if (!e.sid) continue;
    const s = info.get(e.sid) || { person: false, webdriver: false, vid: e.vid };
    info.set(e.sid, s);
    if (e.type === 'pageview' && e.wd) s.webdriver = true;
    if (PERSON_EVENTS.has(e.type)) s.person = true;
    // A case-study page opens its case on load, so only a popup open counts.
    if (e.type === 'case_open' && e.layout !== 'page') s.person = true;
    // Newer visits report real input (acts); older ones only how far they scrolled.
    if (e.type === 'leave' && (e.acts !== undefined ? e.acts > 0 : e.depth > 0)) s.person = true;
  }
  const bots = new Set();
  for (const [sid, s] of info) if (s.webdriver || !s.person) bots.add(sid);
  const people = events.filter((e) => !e.sid || !bots.has(e.sid));
  const peopleVids = new Set(people.map((e) => e.vid).filter(Boolean));
  const botVids = new Set([...bots].map((sid) => info.get(sid).vid).filter((v) => v && !peopleVids.has(v)));
  return { people, hidden: { sessions: bots.size, visitors: botVids.size } };
}

const inc = (obj, key, by = 1) => {
  if (!key) return;
  obj[key] = (obj[key] || 0) + by;
};

export function summarize(events) {
  const visitors = new Set();
  const sessions = new Map(); // sid -> {vid, ref, seconds, start, country, city, device, referrer}
  const daily = {};
  const projects = {}; // id -> {opens, visitors:Set, views: Map(sid -> {seconds, depth, slidePct, video})}
  const actions = {};
  const clicks = {};
  const refs = {};
  const countries = {};
  const referrers = {};
  const devices = {};
  const browsers = {};
  const oses = {};
  const campaigns = {};
  const languages = {};
  const screens = {};
  const visitorKind = { new: 0, returning: 0 };
  const sectionsSeen = {};
  const leaves = []; // {depth, engaged}
  const starts = []; // session start times, for the busiest-hours chart
  const layoutOf = new Map(); // sid|project -> layout the visitor saw
  const layoutViews = new Map(); // project|layout|sid -> {seconds, depth, video, sliders, tabs, zooms, chapters, nChapters}
  const interactions = {}; // project -> {detail: count}
  // Freelance (default) vs recruiter (?for=recruiters) version of the site.
  const modes = {};
  const modeOf = (e) => e.mode || 'before split';

  for (const e of events) {
    const day = e.at.slice(0, 10);
    {
      const m = (modes[modeOf(e)] = modes[modeOf(e)] || { visitors: new Set(), sessions: new Set(), actions: {}, ui: {}, faq: {}, services: {}, seconds: new Map() });
      if (e.vid) m.visitors.add(e.vid);
      if (e.sid) m.sessions.add(e.sid);
      inc(m.actions, e.type);
      if (e.type === 'ui') inc(m.ui, e.detail);
      if (e.type === 'faq_open') inc(m.faq, e.detail);
      if (e.type === 'service_click') inc(m.services, (e.detail || '') + ' → ' + e.project);
      if (e.type === 'leave' && e.sid) m.seconds.set(e.sid, Math.max(m.seconds.get(e.sid) || 0, e.engaged || 0));
    }
    if (e.vid) visitors.add(e.vid);
    let s = sessions.get(e.sid);
    if (!s) {
      s = { vid: e.vid, ref: e.ref, start: e.at, seconds: 0, country: e.country, city: e.city, device: e.device };
      sessions.set(e.sid, s);
      daily[day] = daily[day] || { visitors: new Set(), sessions: 0 };
      daily[day].sessions++;
      inc(countries, e.country);
      inc(devices, e.device);
    }
    if (e.vid) (daily[day] = daily[day] || { visitors: new Set(), sessions: 0 }).visitors.add(e.vid);
    if (e.type === 'pageview' && e.referrer) inc(referrers, e.referrer);
    if (e.type === 'pageview') {
      inc(browsers, e.browser);
      inc(oses, e.os);
      inc(campaigns, e.utm);
      inc(languages, (e.lang || '').split('-')[0]);
      if (e.w) inc(screens, e.w < 600 ? 'phone (<600px)' : e.w < 1024 ? 'tablet / small laptop' : e.w < 1600 ? 'laptop' : 'large screen (1600px+)');
      if (e.firstVisit) visitorKind.new++;
      else visitorKind.returning++;
      if (!s.counted) { s.counted = true; starts.push(e.at); }
    }
    if (e.type === 'leave') {
      leaves.push({ sid: e.sid, depth: e.depth, engaged: e.engaged });
      for (const sec of (e.detail || '').split(',')) if (sec) (sectionsSeen[sec] = sectionsSeen[sec] || new Set()).add(e.sid);
    }
    if (e.type === 'leave' && e.seconds > s.seconds) s.seconds = e.seconds;

    if (e.project && ['case_open', 'case_close', 'video_play'].includes(e.type)) {
      const p = (projects[e.project] = projects[e.project] || { opens: 0, visitors: new Set(), views: new Map() });
      const v = p.views.get(e.sid) || { seconds: 0, depth: 0, slidePct: null, video: 0 };
      if (e.type === 'case_open') {
        p.opens++;
        if (e.vid) p.visitors.add(e.vid);
      }
      if (e.type === 'case_close') {
        v.seconds += e.seconds || 0;
        v.depth = Math.max(v.depth, e.depth || 0);
        if (e.slides) v.slidePct = Math.max(v.slidePct || 0, Math.round(((e.maxSlide || 0) / e.slides) * 100));
        v.video = Math.max(v.video, e.video || 0);
      }
      if (e.type === 'video_play') v.video = Math.max(v.video, 1);
      p.views.set(e.sid, v);
    }

    // Layout A/B: which page variant each case visit got, and what people did with it.
    if (e.project && ['case_open', 'case_close', 'video_play', 'interact'].includes(e.type)) {
      const k = e.sid + '|' + e.project;
      if (e.layout) layoutOf.set(k, e.layout);
      const layout = e.layout || layoutOf.get(k);
      if (layout) {
        const lk = e.project + '|' + layout + '|' + e.sid;
        const lv = layoutViews.get(lk) || { opens: 0, seconds: 0, depth: 0, video: 0, sliders: 0, tabs: 0, zooms: 0, chapters: 0, nChapters: 0 };
        if (e.type === 'case_open') lv.opens++;
        if (e.type === 'case_close') {
          lv.seconds += e.seconds || 0;
          lv.depth = Math.max(lv.depth, e.depth || 0);
          lv.video = Math.max(lv.video, e.video || 0);
          lv.sliders = Math.max(lv.sliders, e.sliders || 0);
          lv.tabs += e.tabs || 0;
          lv.zooms += e.zooms || 0;
          lv.chapters = Math.max(lv.chapters, e.chapters || 0);
          lv.nChapters = Math.max(lv.nChapters, e.nChapters || 0);
        }
        if (e.type === 'video_play') lv.video = Math.max(lv.video, 1);
        layoutViews.set(lk, lv);
      }
      if (e.type === 'interact') {
        const it = (interactions[e.project] = interactions[e.project] || {});
        inc(it, e.detail);
      }
    }

    if (['resume_open', 'resume_download', 'certs_open', 'cert_download', 'share', 'category', 'contact_sent', 'contact_start', 'contact_open', 'rate'].includes(e.type)) inc(actions, e.type);
    if (e.type === 'click') inc(clicks, e.detail);

    if (e.ref) {
      const r = (refs[e.ref] = refs[e.ref] || {
        ref: e.ref, first: e.at, last: e.at, sessions: new Set(), visitors: new Set(),
        projects: {}, resumeOpened: false, resumeDownloaded: false, clicks: {}, seconds: 0, places: new Set(),
      });
      r.last = e.at;
      r.sessions.add(e.sid);
      if (e.vid) r.visitors.add(e.vid);
      if (e.country) r.places.add([e.city, e.country].filter(Boolean).join(', '));
      if (e.type === 'case_open') inc(r.projects, e.project);
      if (e.type === 'resume_open') r.resumeOpened = true;
      if (e.type === 'resume_download') r.resumeDownloaded = true;
      if (e.type === 'contact_sent') r.contacted = true;
      if (e.type === 'click') inc(r.clicks, e.detail);
    }
  }

  for (const r of Object.values(refs)) {
    r.seconds = [...r.sessions].reduce((t, sid) => t + (sessions.get(sid)?.seconds || 0), 0);
    r.sessions = r.sessions.size;
    r.visitors = r.visitors.size;
    r.places = [...r.places];
  }

  const avg = (arr) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null);
  const projectRows = Object.entries(projects).map(([id, p]) => {
    const views = [...p.views.values()];
    const slideViews = views.filter((v) => v.slidePct !== null);
    return {
      id,
      opens: p.opens,
      visitors: p.visitors.size,
      avgSeconds: avg(views.map((v) => v.seconds).filter((x) => x > 0)),
      avgDepth: avg(views.map((v) => v.depth).filter((x) => x > 0)),
      avgSlidePct: avg(slideViews.map((v) => v.slidePct)),
      finishedSlides: slideViews.filter((v) => v.slidePct >= 95).length,
      videoPlays: views.filter((v) => v.video > 0).length,
      videoFinished: views.filter((v) => v.video >= 100).length,
    };
  });
  projectRows.sort((a, b) => b.opens - a.opens);

  const layoutAgg = {};
  for (const [lk, v] of layoutViews) {
    const [project, layout] = lk.split('|');
    const g = (layoutAgg[project + '|' + layout] = layoutAgg[project + '|' + layout] || { project, layout, visits: 0, opens: 0, secs: [], depths: [], video: 0, slider: 0, tabs: 0, zooms: 0, chapterPct: [] });
    g.visits++;
    g.opens += v.opens;
    if (v.seconds > 0) g.secs.push(v.seconds);
    if (v.depth > 0) g.depths.push(v.depth);
    if (v.video > 0) g.video++;
    if (v.sliders > 0) g.slider++;
    g.tabs += v.tabs;
    g.zooms += v.zooms;
    if (v.nChapters) g.chapterPct.push(Math.round((v.chapters / v.nChapters) * 100));
  }
  const layouts = Object.values(layoutAgg).map((g) => ({
    project: g.project, layout: g.layout, visits: g.visits, opens: g.opens,
    avgSeconds: avg(g.secs), avgDepth: avg(g.depths),
    videoPct: g.visits ? Math.round((g.video / g.visits) * 100) : 0,
    sliderPct: g.visits ? Math.round((g.slider / g.visits) * 100) : 0,
    tabs: g.tabs, zooms: g.zooms, avgChapterPct: avg(g.chapterPct),
  })).sort((a, b) => (a.project === b.project ? b.visits - a.visits : a.project < b.project ? -1 : 1));

  const sessionSeconds = [...sessions.values()].map((s) => s.seconds).filter((x) => x > 0);
  // Keep only each session's last 'leave' (it has the furthest scroll and full time).
  const lastLeave = new Map();
  for (const l of leaves) lastLeave.set(l.sid, l);
  const ll = [...lastLeave.values()];
  const withSections = ll.length;
  const sections = ['work', 'services', 'career', 'about', 'reviews', 'faq', 'contact'].map((id) => ({
    id,
    pct: withSections ? Math.round(((sectionsSeen[id]?.size || 0) / withSections) * 100) : 0,
  }));

  return {
    totals: {
      visitors: visitors.size,
      sessions: sessions.size,
      avgSessionSeconds: avg(sessionSeconds),
      caseOpens: projectRows.reduce((t, p) => t + p.opens, 0),
      resumeDownloads: actions.resume_download || 0,
      avgEngagedSeconds: avg(ll.map((l) => l.engaged).filter((x) => x > 0)),
      avgScroll: avg(ll.map((l) => l.depth).filter((x) => x >= 0)),
      newVisitors: visitorKind.new,
      returningVisits: visitorKind.returning,
      contactOpens: actions.contact_open || 0,
      contactStarts: actions.contact_start || 0,
      contactSent: actions.contact_sent || 0,
    },
    sections,
    modes: Object.fromEntries(Object.entries(modes).map(([k, m]) => [k, {
      visitors: m.visitors.size, sessions: m.sessions.size, actions: m.actions,
      avgEngagedSeconds: avg([...m.seconds.values()].filter((x) => x > 0)),
      ui: m.ui, faq: m.faq, services: m.services,
    }])),
    browsers,
    oses,
    campaigns,
    languages,
    screens,
    starts: starts.slice(-3000),
    daily: Object.entries(daily)
      .map(([day, d]) => ({ day, visitors: d.visitors.size, sessions: d.sessions }))
      .sort((a, b) => (a.day < b.day ? -1 : 1)),
    projects: projectRows,
    layouts,
    interactions,
    actions,
    clicks,
    refs: Object.values(refs).sort((a, b) => (a.last < b.last ? 1 : -1)),
    countries,
    referrers,
    devices,
    // Enough history to group by visitor; category clicks are noise here.
    recent: events.filter((e) => e.type !== 'category').slice(-1200).reverse(),
  };
}

export default async (req, context) => {
  const expected = Netlify.env.get('STATS_KEY');
  if (!expected) return json({ error: 'STATS_KEY is not set in Netlify environment variables yet.' }, 503);
  if (!sameKey(req.headers.get('x-stats-key') || '', expected)) return json({ error: 'Wrong key.' }, 401);

  // Approve / hide a written review: POST {key, status}
  if (req.method === 'POST') {
    let body;
    try { body = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
    // Hide an unsent contact draft: POST {draft, hidden}
    if (typeof body?.draft === 'string') {
      if (!/^d\/[a-z0-9]{8,24}$/.test(body.draft)) return json({ error: 'Bad request' }, 400);
      const ds = draftStore(context);
      const d = await ds.get(body.draft, { type: 'json' });
      if (!d) return json({ error: 'Not found' }, 404);
      await ds.setJSON(body.draft, { ...d, hidden: body.hidden !== false });
      return json({ ok: true });
    }
    if (!/^r\/[a-z0-9-]{1,40}\/[a-z0-9]{6,24}$/.test(body?.key || '') || !['approved', 'hidden', 'pending'].includes(body?.status)) return json({ error: 'Bad request' }, 400);
    const rs = ratingStore(context);
    const r = await rs.get(body.key, { type: 'json' });
    if (!r) return json({ error: 'Not found' }, 404);
    r.status = body.status;
    await rs.setJSON(body.key, r);
    await rebuildSummary(rs);
    // Clear the cached public summary so the change shows on the site right away.
    try { await purgeCache({ tags: ['ratings'] }); } catch {}
    return json({ ok: true });
  }

  const url = new URL(req.url);
  const days = Math.max(1, Math.min(90, parseInt(url.searchParams.get('days') || '30', 10) || 30));
  const allEvents = await loadEvents(eventStore(context), days);
  // By default the dashboard shows people only; ?all=1 includes link scanners and bots.
  const split = splitPeople(allEvents);
  const showAll = url.searchParams.get('all') === '1';
  const events = showAll ? allEvents : split.people;
  let ratings = { projects: {}, reviews: [] };
  try {
    const rs = ratingStore(context);
    const { blobs } = await rs.list({ prefix: 'r/' });
    const all = await Promise.all(blobs.map(async (b) => ({ key: b.key, ...((await rs.get(b.key, { type: 'json' }).catch(() => null)) || {}) })));
    for (const r of all) {
      if (!r.project) continue;
      const p = (ratings.projects[r.project] = ratings.projects[r.project] || { count: 0, sum: 0, dist: [0, 0, 0, 0, 0] });
      p.count++; p.sum += r.stars; p.dist[r.stars - 1]++;
      if (r.text) ratings.reviews.push({ key: r.key, project: r.project, stars: r.stars, text: r.text, name: r.name, role: r.role, relation: r.relation, at: r.at, status: r.status, country: r.country });
    }
    ratings.reviews.sort((a, b) => (a.at < b.at ? 1 : -1));
  } catch {}
  // Unsent contact-form drafts in this window (sent or hidden ones are left out).
  let drafts = [];
  try {
    const ds = draftStore(context);
    const since = new Date(Date.now() - days * 864e5).toISOString();
    const { blobs } = await ds.list({ prefix: 'd/' });
    const all = await Promise.all(blobs.map(async (b) => ({ key: b.key, ...((await ds.get(b.key, { type: 'json' }).catch(() => null)) || {}) })));
    drafts = all.filter((d) => d.updated && d.updated >= since && !d.sent && !d.hidden).sort((a, b) => (a.updated < b.updated ? 1 : -1)).slice(0, 100);
  } catch {}
  // Public view counts: make sure every case study opened in this window is counted
  // (catches views from before the counter existed). Cheap: only new pairs are written.
  try {
    const pairs = split.people.filter((e) => e.vid && e.project && (e.type === 'case_open' || e.type === 'pageview')).map((e) => [e.project, e.vid]);
    await seedViews(viewStore(context), pairs);
  } catch {}
  return json({ days, generatedAt: new Date().toISOString(), showAll, hidden: split.hidden, ...summarize(events), ratings, drafts });
};
