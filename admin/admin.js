// /admin/: blog editor, page text, sections, projects, reviews and images.
// Talks only to /api/admin (netlify/functions/admin.mjs). Nothing here triggers a deploy.
import { renderMarkdown, readMinutes, slugify, esc } from '/md.js';
import { createVisualEditor } from '/admin/visual.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ls = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: (k) => { try { localStorage.removeItem(k); } catch {} } };
let KEY = ls.get('pf_admin_key') || sessionStorage.getItem('pf_admin_key') || ls.get('pf_stats_key') || '';

async function api(body) {
  const r = await fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-key': KEY }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { signOut(); throw new Error('Wrong password'); }
  if (!r.ok) throw new Error(j.error || 'Error ' + r.status);
  return j;
}
function toast(msg, bad) {
  const t = $('#toast');
  t.textContent = msg; t.classList.toggle('bad', !!bad); t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), bad ? 4500 : 2200);
}
const when = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const stateOf = (p) => (p.status !== 'published' ? 'draft' : p.publishedAt > new Date().toISOString() ? 'scheduled' : 'published');

// ---------- Sign in ----------
function signOut() { KEY = ''; ls.del('pf_admin_key'); sessionStorage.removeItem('pf_admin_key'); $('#app').hidden = true; $('#login').hidden = false; }
$('#logout').onclick = signOut;
$('#loginForm').onsubmit = async (e) => {
  e.preventDefault();
  KEY = $('#pw').value.trim();
  $('#loginErr').textContent = '';
  try {
    await api({ action: 'ping' });
    if ($('#remember').checked) ls.set('pf_admin_key', KEY); else { sessionStorage.setItem('pf_admin_key', KEY); }
    start();
  } catch (err) { $('#loginErr').textContent = err.message === 'Wrong password' ? 'That password did not work.' : err.message; $('#login').hidden = false; }
};
async function boot() {
  if (!KEY) { $('#login').hidden = false; return; }
  try { await api({ action: 'ping' }); ls.set('pf_admin_key', KEY); start(); } catch { $('#login').hidden = false; }
}

// ---------- Navigation ----------
function show(tab) {
  const view = tab === 'blog-new' ? 'editor' : tab;
  $$('.ad-view').forEach((v) => v.classList.toggle('on', v.dataset.view === view));
  $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === (view === 'editor' ? 'blog' : view)));
  if (tab === 'blog-new') openEditor(null);
  if (view === 'blog') loadPosts();
  if (view === 'pagetext') loadOverrides();
  if (view === 'sections') loadSections();
  if (view === 'projects') loadProjects();
  if (view === 'reviews') loadReviews();
  if (view === 'media') loadMedia($('#mediaGrid'));
  if (view === 'home') loadHome();
  if (tab !== 'blog-new' && view !== 'editor') history.replaceState(null, '', '#' + view);
  scrollTo(0, 0);
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab],[data-go]');
  if (!b) return;
  if (view() === 'editor' && dirty && !confirm('Leave without saving this post?')) return;
  show(b.dataset.tab || b.dataset.go);
});
const view = () => ($('.ad-view.on') || {}).dataset?.view;
function start() {
  $('#login').hidden = true; $('#app').hidden = false;
  const h = location.hash.slice(1);
  show(['blog', 'pagetext', 'sections', 'projects', 'reviews', 'media', 'help'].includes(h) ? h : 'home');
  api({ action: 'reviews' }).then(({ reviews }) => setPending(reviews)).catch(() => {});
}
function setPending(reviews) {
  const n = reviews.filter((r) => r.status === 'pending').length;
  const b = $('#pendingBadge'); b.hidden = !n; b.textContent = n;
  $('#homeReviews').textContent = n ? `${n} new review${n > 1 ? 's' : ''} waiting for you.` : 'No new reviews right now.';
}

// ---------- Home ----------
let posts = [];
async function loadHome() {
  try { posts = (await api({ action: 'posts' })).posts; } catch { return; }
  const box = $('#homePosts');
  box.innerHTML = `<h3>Latest posts</h3>${posts.length ? posts.slice(0, 4).map(postRow).join('') : '<p class="ad-hint">No posts yet. Your first one takes a few minutes.</p>'}`;
}

// ---------- Blog list ----------
let postFilter = 'all';
$('#postFilter').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; postFilter = b.dataset.f; $$('#postFilter button').forEach((x) => x.classList.toggle('on', x === b)); renderPosts(); };
function postRow(p) {
  const st = stateOf(p);
  return `<div class="ad-item">${p.cover ? `<img src="${esc(p.cover)}" alt="">` : '<img alt="">'}<div class="ad-grow"><strong>${esc(p.title)}</strong><small><span class="ad-badge ${st}">${st}</span>${st === 'draft' ? 'Edited ' + when(p.updatedAt) : when(p.publishedAt)} · ${p.minutes || 1} min read${(p.tags || []).length ? ' · ' + esc(p.tags.join(', ')) : ''}</small></div><div class="ad-row">${st !== 'draft' ? `<a class="ad-btn ad-sm" href="/blog/${p.slug}/" target="_blank" rel="noopener">View ↗</a>` : ''}<button class="ad-btn ad-sm" data-edit="${esc(p.slug)}">Edit</button></div></div>`;
}
async function loadPosts() {
  $('#postList').innerHTML = '<p class="ad-hint">Loading…</p>';
  try { posts = (await api({ action: 'posts' })).posts; } catch (e) { $('#postList').innerHTML = `<p class="ad-err">${esc(e.message)}</p>`; return; }
  renderPosts();
}
function renderPosts() {
  const list = posts.filter((p) => postFilter === 'all' || stateOf(p) === postFilter);
  $('#postList').innerHTML = list.length ? list.map(postRow).join('') : `<div class="ad-empty">${posts.length ? 'Nothing here.' : 'No posts yet.'} <button class="ad-btn ad-primary ad-sm" data-go="blog-new">Write the first one</button></div>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-edit]');
  if (!b) return;
  try { const { post } = await api({ action: 'post', slug: b.dataset.edit }); show('editor'); openEditor(post); } catch (err) { toast(err.message, true); }
});

// ---------- Post editor ----------
let cur = null; // the post as last saved (null = new)
let dirty = false;
let cover = '';
const ed = { title: $('#edTitle'), desc: $('#edDesc'), body: $('#edBody'), slug: $('#edSlug'), seoTitle: $('#edSeoTitle'), focus: $('#edFocus'), tags: $('#edTags'), state: $('#edState'), date: $('#edDate'), alt: $('#edCoverAlt'), noindex: $('#edNoindex') };
const toLocal = (iso) => { if (!iso) return ''; const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
let slugTouched = false;

function openEditor(p) {
  cur = p; dirty = false; slugTouched = !!p;
  const draftKey = 'pf_draft_' + (p ? p.slug : 'new');
  const saved = JSON.parse(ls.get(draftKey) || 'null');
  const src = saved && (!p || saved.savedAt > p.updatedAt) && confirm('You have unsaved changes from before on this device. Restore them?') ? saved : p || {};
  ed.title.value = src.title || ''; ed.desc.value = src.description || ''; ed.body.value = src.body || '';
  ed.slug.value = src.slug || ''; ed.seoTitle.value = src.seoTitle || ''; ed.focus.value = src.focus || '';
  ed.tags.value = (src.tags || []).join(', '); ed.state.value = (p && p.status) || 'draft';
  ed.date.value = toLocal(src.publishedAt || ''); ed.alt.value = src.coverAlt || ''; ed.noindex.checked = !!src.noindex;
  cover = src.cover || '';
  renderFaq(src.faq || []);
  setPreview(false);
  mdMode = false; $('#edVisual').hidden = false; ed.body.hidden = true; $('#vToolbar').classList.remove('ad-off'); $('#edMode').textContent = 'Switch to Markdown';
  visual.load(ed.body.value);
  setTimeout(grow, 0);
  refresh();
  $('#edDelete').hidden = !p;
  if (!p) ed.title.focus();
  $('.ad-steps').hidden = !!(p || src.body || src.title);
}
function readEditor() {
  return {
    title: ed.title.value.trim(), description: ed.desc.value.trim(), body: ed.body.value, slug: ed.slug.value.trim() || slugify(ed.title.value),
    seoTitle: ed.seoTitle.value.trim(), focus: ed.focus.value.trim(), tags: ed.tags.value.split(',').map((t) => t.trim()).filter(Boolean),
    cover, coverAlt: ed.alt.value.trim(), noindex: ed.noindex.checked, faq: readFaq(),
    publishedAt: ed.date.value ? new Date(ed.date.value).toISOString() : '',
  };
}
function refresh() {
  const p = readEditor();
  const st = cur ? stateOf(cur) : 'new';
  $('#edStatus').textContent = cur ? `${st === 'draft' ? 'Draft' : st === 'scheduled' ? 'Scheduled for ' + when(cur.publishedAt) : 'Published ' + when(cur.publishedAt)} · last saved ${when(cur.updatedAt)}${dirty ? ' · unsaved changes' : ''}` : dirty ? 'New post · not saved yet' : 'New post';
  $('#edPublish').textContent = cur && cur.status === 'published' ? 'Update' : ed.date.value && new Date(ed.date.value) > new Date() ? 'Schedule' : 'Publish';
  $('#edDraft').textContent = cur && cur.status === 'published' ? 'Unpublish' : 'Save draft';
  $('#edWhere').innerHTML = cur && cur.status === 'published' ? (st === 'scheduled' ? `Goes live ${esc(when(cur.publishedAt))} at <b>/blog/${esc(cur.slug)}/</b>` : `Live at <a href="/blog/${esc(cur.slug)}/" target="_blank" rel="noopener">/blog/${esc(cur.slug)}/</a>. Press <b>Update</b> after changes.`) : 'Drafts are only visible to you here. Press <b>Publish</b> when it is ready.';
  const view = $('#edView'); view.hidden = !(cur && cur.status === 'published'); if (cur) view.href = `/blog/${cur.slug}/`;
  if (!slugTouched) ed.slug.placeholder = slugify(p.title) || 'auto from title';
  $('#edCover').innerHTML = cover ? `<img src="${esc(cover)}" alt="">` : 'No cover yet. 1200×630 or larger works best.';
  $('#edCoverClear').hidden = !cover;
  const r = renderMarkdown(p.body);
  $('#edCount').textContent = `${r.words} words · ${readMinutes(r.words)} min read · ${r.headings.filter((h) => h.level === 2).length} sections`;
  seo(p, r);
  if (!$('#edPreview').hidden) $('#edPreview').innerHTML = `<h1 style="font-family:var(--display);margin-top:0">${esc(p.title)}</h1>${p.description ? `<p style="color:var(--muted)">${esc(p.description)}</p>` : ''}${r.html}`;
}
function seo(p, r) {
  const title = p.seoTitle || p.title;
  const full = title + (/shaykat/i.test(title) ? '' : ' | Shaykat Bhattacharjee');
  const slug = p.slug || slugify(p.title);
  $('#serp').innerHTML = `<small>shaykat-portfolio-2026.netlify.app › blog › ${esc(slug)}</small><b>${esc(full.length > 62 ? full.slice(0, 60) + '…' : full)}</b><p>${esc((p.description || 'Add a description so Google shows your words here.').slice(0, 158))}${(p.description || '').length > 158 ? '…' : ''}</p>`;
  $('#seoTitleCount').textContent = `${title.length}/60`;
  const kw = p.focus.toLowerCase();
  const text = (p.body || '').toLowerCase();
  const firstPara = (text.split(/\n\s*\n/).find((x) => x.trim() && !x.startsWith('#') && !x.startsWith('!')) || '');
  const hasAlt = !/!\[\s*\]\(/.test(p.body);
  const internal = /\]\((\/work\/|\/services\/|\/blog\/|\/\?|\/#)/.test(p.body);
  const checks = [
    [!!kw, 'Pick a focus keyword', 'Focus keyword set'],
    [kw && title.toLowerCase().includes(kw), 'Put the keyword in the title', 'Keyword in the title'],
    [kw && firstPara.includes(kw), 'Use the keyword in the first paragraph', 'Keyword in the first paragraph'],
    [kw && r.headings.some((h) => h.text.toLowerCase().includes(kw)), 'Use the keyword in one heading', 'Keyword in a heading'],
    [kw && slug.includes(slugify(kw)), 'Put the keyword in the link', 'Keyword in the link'],
    [title.length >= 30 && title.length <= 60, `Title length ${title.length} (best 30 to 60)`, 'Title length is good'],
    [(p.description || '').length >= 110 && (p.description || '').length <= 160, `Description ${(p.description || '').length} characters (best 110 to 160)`, 'Description length is good'],
    [r.words >= 600, `${r.words} words (aim for 600+, ideally 1,000+)`, `${r.words} words`],
    [r.headings.filter((h) => h.level === 2).length >= 2, 'Add at least 2 H2 sections', 'Has sections'],
    [internal, 'Link to a case study or service page', 'Links to your own pages'],
    [!!p.cover && !!p.coverAlt, 'Add a cover image with a description', 'Cover image with alt text'],
    [hasAlt, 'Every image needs a description', 'All images have descriptions'],
    [p.faq.length >= 2, 'Add 2+ FAQ questions (good for AI answers)', 'FAQ added'],
  ];
  const ok = checks.filter((c) => c[0]).length;
  $('#seoChecks').innerHTML = checks.map(([pass, bad, good]) => `<li class="${pass ? 'ok' : 'warn'}">${esc(pass ? good : bad)}</li>`).join('');
  const sc = $('#seoScore'); const pct = Math.round((ok / checks.length) * 100);
  sc.textContent = pct + '/100'; sc.className = 'ad-score ' + (pct >= 80 ? 'good' : pct >= 50 ? 'ok' : '');
}
let autosaveT;
function changed() {
  dirty = true; refresh();
  clearTimeout(autosaveT);
  autosaveT = setTimeout(() => ls.set('pf_draft_' + (cur ? cur.slug : 'new'), JSON.stringify({ ...readEditor(), savedAt: new Date().toISOString() })), 600);
}
Object.values(ed).forEach((el) => el.addEventListener('input', changed));
ed.state.addEventListener('change', changed); ed.noindex.addEventListener('change', changed);
ed.slug.addEventListener('input', () => { slugTouched = !!ed.slug.value; });
ed.slug.addEventListener('blur', () => { if (ed.slug.value) ed.slug.value = slugify(ed.slug.value); });
window.addEventListener('beforeunload', (e) => { if (dirty && view() === 'editor') { e.preventDefault(); e.returnValue = ''; } });
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's' && view() === 'editor') { e.preventDefault(); save(cur && cur.status === 'published' ? 'published' : 'draft'); } });

async function save(status) {
  const p = readEditor();
  if (!p.title) { toast('Add a title first.', true); ed.title.focus(); return; }
  if (status === 'published' && !p.description && !confirm('No description yet. Google will pick its own text. Publish anyway?')) return;
  const btns = [$('#edPublish'), $('#edDraft')]; btns.forEach((b) => (b.disabled = true));
  try {
    const { post } = await api({ action: 'savePost', prevSlug: cur ? cur.slug : '', post: { ...p, status } });
    ls.del('pf_draft_' + (cur ? cur.slug : 'new'));
    cur = post; dirty = false; slugTouched = true; ed.slug.value = post.slug; ed.date.value = toLocal(post.publishedAt); ed.state.value = post.status;
    $('#edDelete').hidden = false;
    refresh();
    toast(status === 'published' ? (stateOf(post) === 'scheduled' ? 'Scheduled ✓' : 'Published. Live now ✓') : 'Saved as draft ✓');
  } catch (err) { toast(err.message, true); }
  btns.forEach((b) => (b.disabled = false));
}
$('#edPublish').onclick = () => save('published');
$('#edDraft').onclick = () => { if (cur && cur.status === 'published' && !confirm('Take this post off the site? It stays here as a draft.')) return; save('draft'); };
ed.state.addEventListener('change', () => {});
$('#edDelete').onclick = async () => {
  if (!cur || !confirm(`Delete “${cur.title}” for good?`)) return;
  try { await api({ action: 'deletePost', slug: cur.slug }); dirty = false; toast('Deleted'); show('blog'); } catch (err) { toast(err.message, true); }
};
function setPreview(on) {
  $('#edPreview').hidden = !on; $('#edPreviewBtn').textContent = on ? 'Write' : 'Preview';
  if (on) refresh();
}
$('#edPreviewBtn').onclick = () => setPreview($('#edPreview').hidden);
$('#edPreview').addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); });

// FAQ rows
function renderFaq(list) {
  $('#edFaq').innerHTML = list.map((f) => `<div class="ad-faq"><input placeholder="Question" value="${esc(f.q)}"><textarea rows="3" placeholder="Answer (plain text)">${esc(f.a)}</textarea><button class="ad-link" type="button" data-faq-del>Remove</button></div>`).join('');
}
const readFaq = () => $$('#edFaq .ad-faq').map((d) => ({ q: $('input', d).value.trim(), a: $('textarea', d).value.trim() })).filter((f) => f.q || f.a);
$('#edFaqAdd').onclick = () => { renderFaq([...readFaq(), { q: '', a: '' }]); $$('#edFaq input').pop().focus(); };
$('#edFaq').addEventListener('input', changed);
$('#edFaq').addEventListener('click', (e) => { if (e.target.closest('[data-faq-del]')) { e.target.closest('.ad-faq').remove(); changed(); } });

// Visual editor (default) with a Markdown view for advanced use.
function ask({ title, fields, ok = 'Add' }) {
  return new Promise((resolve) => {
    const d = $('#ask');
    $('#askTitle').textContent = title;
    $('#askBody').innerHTML = fields.map((f) => `<label>${esc(f.label)}${f.type === 'textarea' ? `<textarea data-id="${f.id}" rows="${f.id === 'md' ? 10 : 4}" placeholder="${esc(f.placeholder || '')}">${esc(f.value || '')}</textarea>` : f.type === 'select' ? `<select data-id="${f.id}">${f.options.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select>` : `<input data-id="${f.id}" value="${esc(f.value || '')}" placeholder="${esc(f.placeholder || '')}">`}</label>`).join('');
    $('#askForm button[value=ok]').textContent = ok;
    d.returnValue = '';
    d.showModal();
    setTimeout(() => { const first = $('#askBody [data-id]'); if (first) { first.focus(); if (first.select) first.select(); } }, 30);
    d.onclose = () => {
      if (d.returnValue !== 'ok') return resolve(null);
      const out = {}; $$('#askBody [data-id]').forEach((x) => (out[x.dataset.id] = x.value.trim()));
      resolve(out);
    };
  });
}
async function imageFlow(cb, files) {
  const go = async (list) => {
    for (const f of list) {
      const a = await ask({ title: 'Add this picture', ok: 'Upload', fields: [{ id: 'alt', label: 'What does it show? (helps Google and screen readers)', value: f.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ') }, { id: 'cap', label: 'Caption under the picture (optional)' }] });
      if (!a) continue;
      toast('Uploading ' + f.name + '…');
      try { const up = await upload(f, a.alt); cb(`![${(a.alt || '').replace(/[\[\]]/g, '')}](${up.url}${a.cap ? ` "${a.cap.replace(/"/g, "'")}"` : ''})`); toast('Picture added ✓'); } catch (err) { toast(err.message, true); }
    }
  };
  if (files && files.length) go(files); else pickFiles(go);
}
const visual = createVisualEditor($('#edVisual'), { onChange: (md) => { ed.body.value = md; changed(); }, onImage: imageFlow, ask });
let mdMode = false;
$('#vToolbar').addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
$('#vToolbar').onclick = (e) => { const b = e.target.closest('[data-v]'); if (!b || mdMode) return; visual.cmds[b.dataset.v](); syncToolbar(); };
function syncToolbar() { const st = visual.state(); $$('#vToolbar [data-v]').forEach((b) => b.classList.toggle('on', !!st[b.dataset.v])); }
document.addEventListener('selectionchange', () => { if (view() === 'editor' && !mdMode && $('#edVisual').contains(getSelection().anchorNode)) syncToolbar(); });
$('#edMode').onclick = () => {
  mdMode = !mdMode;
  if (!mdMode) visual.load(ed.body.value);
  $('#edVisual').hidden = mdMode; ed.body.hidden = !mdMode;
  $('#vToolbar').classList.toggle('ad-off', mdMode);
  $('#edMode').textContent = mdMode ? 'Back to the visual editor' : 'Switch to Markdown';
  (mdMode ? ed.body : $('#edVisual')).focus();
};
// Title: one line that grows.
const grow = () => { ed.title.style.height = 'auto'; ed.title.style.height = ed.title.scrollHeight + 'px'; };
ed.title.addEventListener('input', grow);
ed.title.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ed.desc.focus(); } });
ed.desc.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#edVisual').focus(); } });

// Cover image
$('#edCoverUp').onclick = () => pickFiles(async ([f]) => { try { toast('Uploading…'); const up = await upload(f, ed.alt.value, 1600); cover = up.url; if (!ed.alt.value) ed.alt.value = ed.title.value; changed(); toast('Cover added ✓'); } catch (err) { toast(err.message, true); } }, false);
$('#edCoverClear').onclick = () => { cover = ''; changed(); };
$('#edCoverPick').onclick = () => openPicker((url) => { cover = url; changed(); });

// ---------- Images ----------
let pickCb = null;
$('#filePick').onchange = (e) => { const files = [...e.target.files]; e.target.value = ''; if (pickCb && files.length) pickCb(files); };
function pickFiles(cb, multiple = true) { pickCb = cb; $('#filePick').multiple = multiple; $('#filePick').click(); }
// Shrink to WebP (max 1600px wide) in the browser before upload. GIF and SVG stay as they are.
async function shrink(file, max = 1600) {
  if (/gif|svg/.test(file.type)) return { blob: file, type: file.type, w: 0, h: 0 };
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return { blob: file, type: file.type, w: 0, h: 0 };
  const scale = Math.min(1, max / bmp.width);
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.82));
  if (!blob || blob.type !== 'image/webp') { const jpg = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85)); return { blob: jpg, type: 'image/jpeg', w, h }; }
  return { blob, type: 'image/webp', w, h };
}
async function upload(file, alt = '', max = 1600) {
  const s = await shrink(file, max);
  const q = new URLSearchParams({ name: file.name.replace(/\.\w+$/, ''), w: s.w, h: s.h, alt });
  const r = await fetch('/api/admin/upload?' + q, { method: 'POST', headers: { 'x-admin-key': KEY, 'content-type': s.type }, body: s.blob });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Upload failed');
  return j;
}
async function loadMedia(grid, onPick) {
  grid.innerHTML = '<p class="ad-hint">Loading…</p>';
  let media = [];
  try { media = (await api({ action: 'media' })).media; } catch (e) { grid.innerHTML = `<p class="ad-err">${esc(e.message)}</p>`; return; }
  grid.innerHTML = media.length ? media.map((m) => `<figure><img src="${m.url}" alt="" loading="lazy" data-url="${m.url}"><figcaption><span title="${esc(m.key)}">${m.w ? m.w + '×' + m.h + ' · ' : ''}${Math.round(m.size / 1024)} KB</span>${onPick ? '' : `<button type="button" data-copy="${m.url}">Copy</button><button type="button" data-del="${esc(m.key)}">Delete</button>`}</figcaption></figure>`).join('') : '<div class="ad-empty">No images yet.</div>';
  grid.onclick = async (e) => {
    const img = e.target.closest('img[data-url]'); const cp = e.target.closest('[data-copy]'); const del = e.target.closest('[data-del]');
    if (img && onPick) { onPick(img.dataset.url); $('#picker').close(); }
    else if (img || cp) { const md = `![Describe the picture](${(img || cp).dataset.url || cp.dataset.copy})`; await navigator.clipboard?.writeText(md).catch(() => {}); toast('Copied. Paste it into a post.'); }
    if (del && confirm('Delete this image? Posts that use it will show a broken picture.')) { try { await api({ action: 'deleteMedia', key: del.dataset.del }); loadMedia(grid); } catch (err) { toast(err.message, true); } }
  };
}
$('#mediaUp').onclick = () => pickFiles(async (files) => { for (const f of files) { try { toast('Uploading ' + f.name + '…'); await upload(f); } catch (err) { toast(err.message, true); } } toast('Uploaded ✓'); loadMedia($('#mediaGrid')); });
function openPicker(cb) { $('#picker').showModal(); loadMedia($('#pickerGrid'), cb); }

// ---------- Site settings (shared by several tabs) ----------
let site = null;
async function getSite() { site = (await api({ action: 'site' })).site; return site; }
async function saveSite(part, msg) {
  const { site: s } = await api({ action: 'saveSite', site: part });
  site = s;
  ls.del('pf_site_cfg');
  toast(msg || 'Saved. Live now ✓');
  return s;
}

// Page text overrides
async function loadOverrides() {
  const box = $('#overrideList'); box.innerHTML = '<p class="ad-hint">Loading…</p>';
  try { await getSite(); } catch (e) { box.innerHTML = `<p class="ad-err">${esc(e.message)}</p>`; return; }
  const list = site.overrides || [];
  const strip = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
  box.innerHTML = list.length ? list.map((o, i) => `<div class="ad-item ad-ov"><div class="ad-grow"><small>${esc(o.page === '/' ? 'Home' : o.page)} · ${esc(o.sec)} · ${esc(o.tag)}</small><p class="ad-from">${esc(o.from.slice(0, 220))}</p><p class="ad-to">${o.hide ? '<span class="ad-badge draft">Hidden</span>' : ''}${o.html !== undefined ? esc(strip(o.html).slice(0, 220)) : ''}${o.href ? ` <span class="ad-badge">link → ${esc(o.href)}</span>` : ''}</p></div><button class="ad-btn ad-sm" data-ov-del="${i}">Undo</button></div>`).join('') : '<div class="ad-empty">No text changes yet. <a class="ad-btn ad-primary ad-sm" href="/?edit=1" target="_blank" rel="noopener">Open the editor ↗</a></div>';
  box.onclick = async (e) => {
    const b = e.target.closest('[data-ov-del]'); if (!b) return;
    if (!confirm('Put back the original text?')) return;
    const next = list.filter((_, i) => i !== Number(b.dataset.ovDel));
    try { await saveSite({ overrides: next }, 'Original text restored ✓'); loadOverrides(); } catch (err) { toast(err.message, true); }
  };
}

// Sections, banner, blog settings
const SECTIONS = [['work', 'Work (projects)'], ['reviews', 'Kind words (reviews)'], ['services', 'Services (freelance version)'], ['career', 'Career'], ['about', 'About'], ['faq', 'FAQ (freelance version)'], ['contact', 'Contact']];
async function loadSections() {
  try { await getSite(); } catch (e) { toast(e.message, true); return; }
  $('#sectionToggles').innerHTML = SECTIONS.map(([id, name]) => `<div class="ad-toggle"><span>${name}</span><label class="ad-switch"><input type="checkbox" data-sec="${id}" ${site.sections[id] === false ? '' : 'checked'} aria-label="Show ${name}"><i></i></label></div>`).join('');
  $('#bnOn').checked = site.banner.on; $('#bnText').value = site.banner.text; $('#bnLabel').value = site.banner.label; $('#bnLink').value = site.banner.link;
  $('#blNav').checked = site.blog.navLink; $('#blHome').checked = site.blog.homeSection; $('#blTitle').value = site.blog.homeTitle; $('#blCount').value = String(site.blog.homeCount); $('#blIntro').value = site.blog.intro;
}
$('#saveSections').onclick = async () => {
  const sections = {}; $$('[data-sec]').forEach((c) => (sections[c.dataset.sec] = c.checked));
  if (!sections.contact && !confirm('Hide the contact section? Visitors can still use the “Let’s talk” buttons.')) return;
  try {
    await saveSite({ sections, banner: { on: $('#bnOn').checked, text: $('#bnText').value, label: $('#bnLabel').value, link: $('#bnLink').value }, blog: { navLink: $('#blNav').checked, homeSection: $('#blHome').checked, homeTitle: $('#blTitle').value, homeCount: Number($('#blCount').value), intro: $('#blIntro').value } });
  } catch (err) { toast(err.message, true); }
};

// Projects: order, hide, text, cover, video, Behance link and slides. Saved as edits on top of
// the project list in script.js; site.js applies them on the home page and the case-study pages.
let base = [];
let projState = { order: [], hidden: [], edits: {} };
let openId = null;
let openTab = 'text';
async function baseProjects() {
  if (base.length) return base;
  const t = await (await fetch('/script.js', { cache: 'no-store' })).text();
  const a = t.indexOf('const projects='); const b = t.indexOf('\nconst cats', a);
  base = new Function('return ' + t.slice(a + 15, b).trim().replace(/;\s*$/, ''))();
  return base;
}
async function loadProjects() {
  const box = $('#projList'); box.innerHTML = '<p class="ad-hint">Loading…</p>';
  try { await Promise.all([getSite(), baseProjects()]); } catch (e) { box.innerHTML = `<p class="ad-err">${esc(e.message)}</p>`; return; }
  projState = JSON.parse(JSON.stringify(site.projects || { order: [], hidden: [], edits: {} }));
  projDirty(false);
  renderProjects();
}
function projDirty(on) { $('#saveProjects').classList.toggle('ad-pulse', on); $('#saveProjects').textContent = on ? 'Save & publish •' : 'Save & publish'; }
function orderedProjects() {
  const o = projState.order || [];
  return [...base].sort((a, b) => { const ia = o.indexOf(a.id), ib = o.indexOf(b.id); return (ia < 0 ? 999 + base.indexOf(a) : ia) - (ib < 0 ? 999 + base.indexOf(b) : ib); });
}
const cur$ = (p) => ({ ...p, ...(projState.edits[p.id] || {}) });
const src$ = (u) => (!u ? '' : /^(https?:|\/)/.test(u) ? u : '/' + u);
const ytId = (u) => { u = String(u || '').trim(); if (!u) return ''; const m = u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{6,20})/); return m ? m[1] : /^[\w-]{6,20}$/.test(u) ? u : null; };
function setEdit(id, patch) {
  const e = (projState.edits[id] = { ...(projState.edits[id] || {}), ...patch });
  Object.keys(e).forEach((k) => e[k] === undefined && delete e[k]);
  if (!Object.keys(e).length) delete projState.edits[id];
  projDirty(true);
}
function renderProjects() {
  const list = orderedProjects();
  $('#projList').innerHTML = list.map((p, i) => {
    const e = projState.edits[p.id] || {}; const c = cur$(p); const off = projState.hidden.includes(p.id); const open = openId === p.id;
    const changed = Object.keys(e).map((k) => ({ title: 'title', meta: 'text', desc: 'text', tags: 'tags', img: 'cover', poster: 'video', youtube: 'video', url: 'Behance', slides: 'slides', compare: 'before/after', compareTitle: 'before/after', compareText: 'before/after', compareTags: 'before/after', compareWide: 'before/after' }[k])).filter((v, j, a) => v && a.indexOf(v) === j);
    return `<div class="ad-item ad-proj${off ? ' off' : ''}${open ? ' open' : ''}" draggable="${open ? 'false' : 'true'}" data-id="${p.id}">
      <div class="ad-arrows"><button type="button" data-mv="-1" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button type="button" data-mv="1" aria-label="Move down" ${i < list.length - 1 ? '' : 'disabled'}>↓</button></div>
      <img src="${esc(src$(c.img))}" alt=""><div class="ad-grow"><strong>${esc(c.title)}</strong><small>${esc(c.meta)}${c.youtube ? ' · ▶ video' : ''} · ${(c.slides || []).length} slides${changed.length ? ` · <span class="ad-badge draft">changed: ${changed.join(', ')}</span>` : ''}</small></div>
      <label class="ad-switch" title="Show on the site"><input type="checkbox" data-show ${off ? '' : 'checked'} aria-label="Show ${esc(p.title)}"><i></i></label>
      <button class="ad-btn ad-sm${open ? ' ad-primary' : ''}" type="button" data-open>${open ? 'Close' : 'Edit'}</button>
      ${open ? projEditor(p) : ''}</div>`;
  }).join('');
}
function projEditor(p) {
  const e = projState.edits[p.id] || {}; const c = cur$(p);
  const pairs = pairsOf(p.id);
  const tabs = [['text', 'Text'], ['media', 'Cover & video'], ['slides', `Slides (${(c.slides || []).length})`], ['compare', `Before / after (${pairs.length})`]];
  const tb = (e.compareTags || p.compareTags || ['Before', 'After']);
  const slot = (pr, i, k) => `<div class="ad-cslot"><small>${k === 'before' ? 'Before' : 'After'}</small>${pr[k] ? `<img src="${esc(src$(pr[k]))}" alt="">` : '<div class="ad-cempty">No picture yet</div>'}<span><button type="button" class="ad-btn ad-sm${pr[k] ? '' : ' ad-primary'}" data-cp="${k}-up" data-ci="${i}">Upload</button><button type="button" class="ad-btn ad-sm" data-cp="${k}-lib" data-ci="${i}">Library</button></span></div>`;
  const pane = {
    text: `<div class="ad-proj-edit"><label>Title<input data-f="title" value="${esc(e.title || '')}" placeholder="${esc(p.title)}"></label><label>Small line above (year · type)<input data-f="meta" value="${esc(e.meta || '')}" placeholder="${esc(p.meta)}"></label><label>Description<textarea data-f="desc" rows="3" placeholder="${esc(p.desc)}">${esc(e.desc || '')}</textarea></label><label>Tags (comma separated)<input data-f="tags" value="${esc((e.tags || []).join(', '))}" placeholder="${esc(p.tags.join(', '))}"></label><label>Behance link<input data-f="url" value="${esc(e.url !== undefined ? e.url : '')}" placeholder="${esc(p.url || 'https://www.behance.net/gallery/…')}"></label><p class="ad-hint">Leave a box empty to keep the original.</p></div>`,
    media: `<div class="ad-media2">
      <div class="ad-mcard"><h4>Card picture</h4><p class="ad-hint">Shown on the work grid, the hero cards and the reel.</p><div class="ad-thumb"><img src="${esc(src$(c.img))}" alt=""></div><div class="ad-row"><button class="ad-btn ad-sm ad-primary" type="button" data-pm="img-up">Upload new</button><button class="ad-btn ad-sm" type="button" data-pm="img-lib">From library</button>${e.img ? '<button class="ad-btn ad-sm" type="button" data-pm="img-reset">Use original</button>' : ''}</div></div>
      <div class="ad-mcard"><h4>YouTube video</h4><p class="ad-hint">Paste the video link (unlisted is fine). It plays above the slides.</p><input data-yt value="${esc(c.youtube ? 'https://youtu.be/' + c.youtube : '')}" placeholder="https://youtu.be/…"><div class="ad-row"><button class="ad-btn ad-sm ad-primary" type="button" data-pm="yt-set">Use this video</button>${c.youtube ? '<button class="ad-btn ad-sm ad-danger" type="button" data-pm="yt-remove">Remove video</button>' : ''}${e.youtube !== undefined ? '<button class="ad-btn ad-sm" type="button" data-pm="yt-reset">Use original</button>' : ''}</div>
        ${c.youtube ? `<p class="ad-hint" style="margin-top:14px">Picture before the video plays:</p><div class="ad-thumb ad-thumb-sm"><img src="${esc(src$(c.poster || c.img))}" alt=""></div><div class="ad-row"><button class="ad-btn ad-sm" type="button" data-pm="poster-up">Upload</button><button class="ad-btn ad-sm" type="button" data-pm="poster-lib">From library</button><button class="ad-btn ad-sm" type="button" data-pm="poster-yt">Use YouTube's</button>${e.poster ? '<button class="ad-btn ad-sm" type="button" data-pm="poster-reset">Use original</button>' : ''}</div>` : ''}</div></div>`,
    slides: `<div class="ad-slides-head"><p class="ad-hint">Drag to reorder. Hover a slide to replace or remove it. Changes show on the case-study popup and page.</p><div class="ad-row"><button class="ad-btn ad-sm ad-primary" type="button" data-pm="sl-add">+ Add slides</button>${e.slides ? '<button class="ad-btn ad-sm" type="button" data-pm="sl-reset">Use original slides</button>' : ''}</div></div>
      <div class="ad-slides">${(c.slides || []).map((s, i) => `<figure class="ad-slide" draggable="true" data-i="${i}"><img src="${esc(src$(s))}" alt="" loading="lazy"><figcaption><b>${String(i + 1).padStart(2, '0')}</b><span><button type="button" data-sl="left" title="Move earlier" ${i ? '' : 'disabled'}>←</button><button type="button" data-sl="right" title="Move later" ${i < c.slides.length - 1 ? '' : 'disabled'}>→</button><button type="button" data-sl="replace" title="Replace with a new picture">Replace</button><button type="button" data-sl="del" title="Remove" class="ad-danger">×</button></span></figcaption></figure>`).join('')}</div>`,
  };
  pane.compare = `<div class="ad-slides-head"><p class="ad-hint">${pairs.length ? 'Visitors drag a handle across each pair to compare. Use pictures of the same size for each pair.' : 'No before/after slider yet. Add a pair to show one above the slides.'}</p><div class="ad-row"><button class="ad-btn ad-sm ad-primary" type="button" data-cp="add">+ Add a pair</button>${e.compare !== undefined ? '<button class="ad-btn ad-sm" type="button" data-cp="reset">Use original</button>' : ''}${pairs.length ? '<button class="ad-btn ad-sm ad-danger" type="button" data-cp="remove">Remove slider</button>' : ''}</div></div>
    ${pairs.length ? `<div class="ad-proj-edit"><label>Heading<input data-cf="compareTitle" value="${esc(e.compareTitle || '')}" placeholder="${esc(p.compareTitle || 'Before and after.')}"></label><label>Line under it<input data-cf="compareText" value="${esc(e.compareText || '')}" placeholder="${esc(p.compareText || 'Drag the handle to compare.')}"></label><div class="ad-row"><label>Left label<input data-ct="0" value="${esc(tb[0])}"></label><label>Right label<input data-ct="1" value="${esc(tb[1])}"></label></div><label class="ad-check"><input type="checkbox" data-cw ${(e.compareWide ?? p.compareWide) ? 'checked' : ''}> One pair at a time, with tabs (best for wide desktop screens). Off = all pairs side by side (best for phone screens).</label></div>
    <div class="ad-pairs">${pairs.map((pr, i) => `<div class="ad-pair${pr.before && pr.after ? '' : ' incomplete'}" data-ci="${i}"><div class="ad-pair-imgs">${slot(pr, i, 'before')}${slot(pr, i, 'after')}</div><div class="ad-pair-txt"><label>Name of the screen<input data-cpf="label" data-ci="${i}" value="${esc(pr.label || '')}" placeholder="e.g. Home screen"></label><label>What changed (optional)<input data-cpf="note" data-ci="${i}" value="${esc(pr.note || '')}" placeholder="One sentence"></label><div class="ad-row"><button type="button" class="ad-btn ad-sm" data-cp="up" data-ci="${i}" ${i ? '' : 'disabled'}>↑</button><button type="button" class="ad-btn ad-sm" data-cp="down" data-ci="${i}" ${i < pairs.length - 1 ? '' : 'disabled'}>↓</button><button type="button" class="ad-btn ad-sm ad-danger" data-cp="del" data-ci="${i}">Remove pair</button>${pr.before && pr.after ? '' : '<span class="ad-badge draft">needs both pictures</span>'}</div></div></div>`).join('')}</div>` : ''}`;
  return `<div class="ad-proj-panel"><div class="ad-filter">${tabs.map(([k, t]) => `<button type="button" data-ptab="${k}" class="${openTab === k ? 'on' : ''}">${t}</button>`).join('')}</div>${pane[openTab]}</div>`;
}
// Before/after pairs: edits.compare (null = removed) or the original p.compare.
function pairsOf(id) { const p = base.find((x) => x.id === id); const e = projState.edits[id] || {}; return (e.compare === null ? [] : (e.compare || p.compare || [])).map((x) => ({ ...x })); }
function setPairs(id, list) {
  const p = base.find((x) => x.id === id); const orig = p.compare || [];
  setEdit(id, { compare: JSON.stringify(list) === JSON.stringify(orig) ? undefined : list.length ? list : orig.length ? null : undefined });
  renderProjects();
}
const ratioOf = (u) => { const m = String(u).match(/-(\d{2,5})x(\d{2,5})\.\w+$/); return m ? `${m[1]}/${m[2]}` : ''; };
function setPairImg(id, i, k, url) {
  const list = pairsOf(id); const pr = list[i]; if (!pr) return; pr[k] = url;
  if (k === 'after') { const r = ratioOf(url); if (r) pr.ratio = r; else delete pr.ratio; }
  setPairs(id, list);
}
function slidesOf(id) { const p = base.find((x) => x.id === id); return [...((projState.edits[id] || {}).slides || p.slides || [])]; }
function setSlides(id, list) {
  const p = base.find((x) => x.id === id);
  setEdit(id, { slides: JSON.stringify(list) === JSON.stringify(p.slides || []) ? undefined : list });
  renderProjects();
}
async function uploadMany(files, max) { const out = []; for (const f of files) { toast('Uploading ' + f.name + '…'); try { out.push((await upload(f, '', max)).url); } catch (err) { toast(err.message, true); } } if (out.length) toast(`${out.length} uploaded ✓`); return out; }
$('#projList').addEventListener('click', async (e) => {
  const row = e.target.closest('.ad-proj'); if (!row) return;
  const id = row.dataset.id;
  if (e.target.closest('[data-open]')) { openId = openId === id ? null : id; openTab = 'text'; renderProjects(); return; }
  const tab = e.target.closest('[data-ptab]'); if (tab) { openTab = tab.dataset.ptab; renderProjects(); return; }
  const mv = e.target.closest('[data-mv]');
  if (mv) { const ids = orderedProjects().map((p) => p.id); const i = ids.indexOf(id); const j = i + Number(mv.dataset.mv); [ids[i], ids[j]] = [ids[j], ids[i]]; projState.order = ids; projDirty(true); renderProjects(); return; }
  const pm = e.target.closest('[data-pm]')?.dataset.pm;
  const p = base.find((x) => x.id === id);
  if (pm === 'img-up') pickFiles(async ([f]) => { const [u] = await uploadMany([f], 1600); if (u) { setEdit(id, { img: u }); renderProjects(); } }, false);
  if (pm === 'img-lib') openPicker((u) => { setEdit(id, { img: u }); renderProjects(); });
  if (pm === 'img-reset') { setEdit(id, { img: undefined }); renderProjects(); }
  if (pm === 'yt-set') { const v = ytId($('[data-yt]', row).value); if (v === null) return toast('That does not look like a YouTube link.', true); setEdit(id, { youtube: v === (p.youtube || '') ? undefined : v }); renderProjects(); toast(v ? 'Video set. Press Save & publish.' : 'Video removed. Press Save & publish.'); }
  if (pm === 'yt-remove') { setEdit(id, { youtube: p.youtube ? '' : undefined }); renderProjects(); }
  if (pm === 'yt-reset') { setEdit(id, { youtube: undefined }); renderProjects(); }
  if (pm === 'poster-up') pickFiles(async ([f]) => { const [u] = await uploadMany([f], 1600); if (u) { setEdit(id, { poster: u }); renderProjects(); } }, false);
  if (pm === 'poster-lib') openPicker((u) => { setEdit(id, { poster: u }); renderProjects(); });
  if (pm === 'poster-yt') { const v = cur$(p).youtube; if (v) { setEdit(id, { poster: `https://i.ytimg.com/vi/${v}/maxresdefault.jpg` }); renderProjects(); } }
  if (pm === 'poster-reset') { setEdit(id, { poster: undefined }); renderProjects(); }
  if (pm === 'sl-add') pickFiles(async (files) => { const urls = await uploadMany(files, 2000); if (urls.length) setSlides(id, [...slidesOf(id), ...urls]); });
  if (pm === 'sl-reset') { if (confirm('Go back to the original slides?')) setSlides(id, [...(p.slides || [])]); }
  const cp = e.target.closest('[data-cp]');
  if (cp) {
    const i = Number(cp.dataset.ci); const list = pairsOf(id); const k = cp.dataset.cp;
    if (k === 'add') { list.push({ label: 'Screen ' + (list.length + 1), before: '', after: '' }); setPairs(id, list); toast('Pair added. Upload its before and after pictures.'); }
    if (k === 'reset') setPairs(id, (p.compare || []).map((x) => ({ ...x })));
    if (k === 'remove' && confirm('Remove the before/after slider from this project?')) setPairs(id, []);
    if (k === 'up' && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; setPairs(id, list); }
    if (k === 'down' && i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; setPairs(id, list); }
    if (k === 'del' && confirm('Remove this pair?')) { list.splice(i, 1); setPairs(id, list); }
    const m = k.match(/^(before|after)-(up|lib)$/);
    if (m && m[2] === 'up') pickFiles(async ([f]) => { const [u] = await uploadMany([f], 2000); if (u) setPairImg(id, i, m[1], u); }, false);
    if (m && m[2] === 'lib') openPicker((u) => setPairImg(id, i, m[1], u));
    return;
  }
  const sl = e.target.closest('[data-sl]');
  if (sl) {
    const i = Number(sl.closest('.ad-slide').dataset.i); const list = slidesOf(id);
    if (sl.dataset.sl === 'left' && i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; setSlides(id, list); }
    if (sl.dataset.sl === 'right' && i < list.length - 1) { [list[i + 1], list[i]] = [list[i], list[i + 1]]; setSlides(id, list); }
    if (sl.dataset.sl === 'del') { if (list.length < 2) return toast('Keep at least one slide.', true); list.splice(i, 1); setSlides(id, list); }
    if (sl.dataset.sl === 'replace') pickFiles(async ([f]) => { const [u] = await uploadMany([f], 2000); if (u) { list[i] = u; setSlides(id, list); } }, false);
  }
});
$('#projList').addEventListener('change', (e) => {
  const row = e.target.closest('.ad-proj'); if (!row) return;
  if (e.target.matches('[data-cw]')) { const id = row.dataset.id; const p = base.find((x) => x.id === id); setEdit(id, { compareWide: e.target.checked === !!p.compareWide ? undefined : e.target.checked }); return; }
  if (e.target.matches('[data-show]')) { const id = row.dataset.id; projState.hidden = projState.hidden.filter((x) => x !== id); if (!e.target.checked) projState.hidden.push(id); row.classList.toggle('off', !e.target.checked); projDirty(true); }
});
$('#projList').addEventListener('input', (e) => {
  const row = e.target.closest('.ad-proj'); if (!row) return;
  const id = row.dataset.id; const p = base.find((x) => x.id === id);
  if (e.target.dataset.cf) { setEdit(id, { [e.target.dataset.cf]: e.target.value.trim() || undefined }); return; }
  if (e.target.dataset.ct !== undefined) { const t = $$('[data-ct]', row).map((x) => x.value.trim() || (x.dataset.ct === '0' ? 'Before' : 'After')); const o = p.compareTags || ['Before', 'After']; setEdit(id, { compareTags: t[0] === o[0] && t[1] === o[1] ? undefined : t }); return; }
  if (e.target.dataset.cpf) {
    const list = pairsOf(id); const pr = list[Number(e.target.dataset.ci)]; if (!pr) return;
    const v = e.target.value.trim(); if (v) pr[e.target.dataset.cpf] = v; else delete pr[e.target.dataset.cpf];
    const orig = p.compare || []; setEdit(id, { compare: JSON.stringify(list) === JSON.stringify(orig) ? undefined : list }); return;
  }
  const f = e.target.dataset.f; if (!f) return;
  const v = e.target.value.trim();
  setEdit(row.dataset.id, { [f]: f === 'tags' ? (v ? v.split(',').map((t) => t.trim()).filter(Boolean) : undefined) : v || undefined });
});
// Drag: whole projects (closed rows) and slides (inside an open project).
let dragId = null, dragSlide = null;
$('#projList').addEventListener('dragstart', (e) => {
  const s = e.target.closest('.ad-slide');
  if (s) { dragSlide = Number(s.dataset.i); s.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; return; }
  const row = e.target.closest('.ad-proj'); if (!row || e.target.closest('input,textarea') || row.classList.contains('open')) return;
  dragId = row.dataset.id; row.classList.add('dragging');
});
$('#projList').addEventListener('dragover', (e) => {
  if (dragSlide !== null) {
    e.preventDefault(); const over = e.target.closest('.ad-slide'); if (!over) return;
    const to = Number(over.dataset.i); if (to === dragSlide) return;
    const grid = over.parentNode; const dragged = grid.querySelector(`.ad-slide[data-i="${dragSlide}"]`);
    const r = over.getBoundingClientRect(); grid.insertBefore(dragged, e.clientX > r.left + r.width / 2 ? over.nextSibling : over);
    return;
  }
  e.preventDefault(); const over = e.target.closest('.ad-proj'); if (!over || !dragId || over.dataset.id === dragId) return;
  const ids = orderedProjects().map((p) => p.id); const from = ids.indexOf(dragId); const to = ids.indexOf(over.dataset.id);
  ids.splice(to, 0, ids.splice(from, 1)[0]); projState.order = ids;
  const rows = $$('#projList .ad-proj'); const dragged = rows.find((r) => r.dataset.id === dragId);
  over.parentNode.insertBefore(dragged, from < to ? over.nextSibling : over);
});
$('#projList').addEventListener('dragend', (e) => {
  if (dragSlide !== null) {
    const row = e.target.closest('.ad-proj'); const id = row.dataset.id; const list = slidesOf(id);
    const order = $$('.ad-slide', row).map((f) => Number(f.dataset.i));
    dragSlide = null; setSlides(id, order.map((i) => list[i])); return;
  }
  if (dragId) { dragId = null; projDirty(true); renderProjects(); }
});
$('#projReset').onclick = () => { projState.order = []; projDirty(true); renderProjects(); toast('Original order. Press Save to publish.'); };
$('#saveProjects').onclick = async () => {
  const half = Object.entries(projState.edits).filter(([, e]) => Array.isArray(e.compare) && e.compare.some((c) => !c.before || !c.after)).map(([id]) => base.find((x) => x.id === id)?.title || id);
  if (half.length && !confirm(`A before/after pair in ${half.join(', ')} is missing a picture. It stays hidden until it has both. Save anyway?`)) return;
  if (projState.hidden.length && !confirm(`${projState.hidden.length} project(s) will be hidden from the home page. Continue?`)) return;
  try { await saveSite({ projects: projState }); projDirty(false); } catch (err) { toast(err.message, true); }
};

// Reviews
let reviews = []; let revFilter = 'pending';
$('#revFilter').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; revFilter = b.dataset.f; $$('#revFilter button').forEach((x) => x.classList.toggle('on', x === b)); renderReviews(); };
async function loadReviews() {
  $('#revList').innerHTML = '<p class="ad-hint">Loading…</p>';
  try { reviews = (await api({ action: 'reviews' })).reviews; } catch (e) { $('#revList').innerHTML = `<p class="ad-err">${esc(e.message)}</p>`; return; }
  setPending(reviews); renderReviews();
}
function renderReviews() {
  const list = reviews.filter((r) => (r.status || 'pending') === revFilter);
  $('#revList').innerHTML = list.length ? list.map((r) => `<div class="ad-item"><div class="ad-grow"><small><span class="ad-stars">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span> · ${esc(r.project === 'client' ? 'General review' : r.project)} · ${when(r.at)}${r.country ? ' · ' + esc(r.country) : ''}</small><p style="color:var(--text)">${esc(r.text)}</p><small>${esc(r.name || 'No name')}${r.role ? ', ' + esc(r.role) : ''}${r.relation ? ' · ' + esc(r.relation) : ''}</small></div><div class="ad-row">${r.status !== 'approved' ? `<button class="ad-btn ad-sm ad-primary" data-rv="approved" data-key="${esc(r.key)}">Show on site</button>` : ''}${r.status !== 'hidden' ? `<button class="ad-btn ad-sm" data-rv="hidden" data-key="${esc(r.key)}">Hide</button>` : ''}</div></div>`).join('') : '<div class="ad-empty">Nothing here.</div>';
}
$('#revList').onclick = async (e) => {
  const b = e.target.closest('[data-rv]'); if (!b) return; b.disabled = true;
  try { await api({ action: 'reviewStatus', key: b.dataset.key, status: b.dataset.rv }); toast(b.dataset.rv === 'approved' ? 'Review is live ✓' : 'Hidden'); loadReviews(); } catch (err) { toast(err.message, true); b.disabled = false; }
};

boot();
