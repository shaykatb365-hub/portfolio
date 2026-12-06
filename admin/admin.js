// /admin/: blog editor, page text, sections, projects, reviews and images.
// Talks only to /api/admin (netlify/functions/admin.mjs). Nothing here triggers a deploy.
import { renderMarkdown, readMinutes, slugify, esc } from '/md.js';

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
  refresh();
  $('#edDelete').hidden = !p;
  if (!p) ed.title.focus();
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
  $('#edPreview').hidden = !on; ed.body.hidden = on; $('#edPreviewBtn').textContent = on ? 'Write' : 'Preview';
  $('#edToolbar').style.visibility = on ? 'hidden' : '';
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

// Markdown toolbar
function wrap(before, after = '', placeholder = '') {
  const t = ed.body; const s = t.selectionStart, e = t.selectionEnd;
  const sel = t.value.slice(s, e) || placeholder;
  t.setRangeText(before + sel + after, s, e, 'end');
  if (!t.value.slice(s, e).length) { t.selectionStart = s + before.length; t.selectionEnd = s + before.length + sel.length; }
  t.focus(); changed();
}
function block(text) {
  const t = ed.body; const s = t.selectionStart;
  const pre = t.value.slice(0, s); const nl = !pre || pre.endsWith('\n\n') ? '' : pre.endsWith('\n') ? '\n' : '\n\n';
  t.setRangeText(nl + text + '\n\n', s, t.selectionEnd, 'end'); t.focus(); changed();
}
function linePrefix(prefix) {
  const t = ed.body; let s = t.selectionStart; const e = t.selectionEnd;
  s = t.value.lastIndexOf('\n', s - 1) + 1;
  const sel = t.value.slice(s, e) || 'Text';
  t.setRangeText(sel.split('\n').map((l, i) => (typeof prefix === 'function' ? prefix(i) : prefix) + l.replace(/^(#{1,6}\s|[-*]\s|\d+\.\s|>\s)/, '')).join('\n'), s, e, 'end'); t.focus(); changed();
}
$('#edToolbar').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return; e.preventDefault();
  const k = b.dataset.md;
  if (k === 'h2') linePrefix('## ');
  if (k === 'h3') linePrefix('### ');
  if (k === 'b') wrap('**', '**', 'bold text');
  if (k === 'i') wrap('*', '*', 'italic text');
  if (k === 'link') { const u = prompt('Link address (https://… or /work/…)'); if (u) wrap('[', `](${u.trim()})`, 'link text'); }
  if (k === 'ul') linePrefix('- ');
  if (k === 'ol') linePrefix((i) => `${i + 1}. `);
  if (k === 'quote') linePrefix('> ');
  if (k === 'img') pickFiles(async (files) => { for (const f of files) await insertImage(f); });
  if (k === 'yt') { const u = prompt('YouTube link or video ID'); const id = u && (u.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{6,20})/) || [, u.trim()])[1]; if (id) block(`@youtube ${id} Video caption`); }
  if (k === 'box') block(':::tip Tip\nWrite the tip here.\n:::');
  if (k === 'btn') block('[Start a project](/?contact=1){button}');
  if (k === 'table') block('| Column | Column |\n|---|---|\n| Cell | Cell |');
  if (k === 'hr') block('---');
  if (k === 'help') show('help');
};
ed.body.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'b') { e.preventDefault(); wrap('**', '**', 'bold text'); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'i') { e.preventDefault(); wrap('*', '*', 'italic text'); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); const u = prompt('Link address'); if (u) wrap('[', `](${u.trim()})`, 'link text'); }
  // Continue lists on Enter.
  if (e.key === 'Enter' && !e.shiftKey) {
    const t = ed.body; const ls0 = t.value.lastIndexOf('\n', t.selectionStart - 1) + 1; const line = t.value.slice(ls0, t.selectionStart);
    const m = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (m) { e.preventDefault(); if (!m[3]) { t.setRangeText('', ls0, t.selectionStart, 'end'); } else { const next = /\d/.test(m[2]) ? parseInt(m[2], 10) + 1 + '.' : m[2]; t.setRangeText('\n' + m[1] + next + ' ', t.selectionStart, t.selectionEnd, 'end'); } changed(); }
  }
});
// Paste or drop pictures into the text.
ed.body.addEventListener('paste', async (e) => { const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/')); if (!files.length) return; e.preventDefault(); for (const f of files) await insertImage(f); });
ed.body.addEventListener('dragover', (e) => { e.preventDefault(); ed.body.classList.add('drop'); });
ed.body.addEventListener('dragleave', () => ed.body.classList.remove('drop'));
ed.body.addEventListener('drop', async (e) => { e.preventDefault(); ed.body.classList.remove('drop'); const files = [...e.dataTransfer.files].filter((f) => f.type.startsWith('image/')); for (const f of files) await insertImage(f); });
async function insertImage(file) {
  const alt = prompt(`Describe “${file.name}” in a few words (helps Google and screen readers):`, file.name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' ')) || '';
  const t = ed.body; const at = t.selectionStart; const mark = `![Uploading ${file.name}…]()`;
  t.setRangeText(`\n\n${mark}\n\n`, at, t.selectionEnd, 'end'); changed();
  try {
    const up = await upload(file, alt);
    t.value = t.value.replace(mark, `![${alt.replace(/[\[\]]/g, '')}](${up.url})`); changed();
  } catch (err) { t.value = t.value.replace(mark, ''); toast(err.message, true); }
}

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

// Projects
let base = [];
let projState = { order: [], hidden: [], edits: {} };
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
  renderProjects();
}
function orderedProjects() {
  const o = projState.order || [];
  return [...base].sort((a, b) => { const ia = o.indexOf(a.id), ib = o.indexOf(b.id); return (ia < 0 ? 999 + base.indexOf(a) : ia) - (ib < 0 ? 999 + base.indexOf(b) : ib); });
}
function renderProjects() {
  const list = orderedProjects();
  $('#projList').innerHTML = list.map((p, i) => {
    const e = projState.edits[p.id] || {}; const off = projState.hidden.includes(p.id);
    return `<div class="ad-item ad-proj${off ? ' off' : ''}" draggable="true" data-id="${p.id}"><div class="ad-arrows"><button type="button" data-mv="-1" aria-label="Move up" ${i ? '' : 'disabled'}>↑</button><button type="button" data-mv="1" aria-label="Move down" ${i < list.length - 1 ? '' : 'disabled'}>↓</button></div><img src="/${p.img}" alt=""><div class="ad-grow"><strong>${esc(e.title || p.title)}</strong><small>${esc(e.meta || p.meta)}${Object.keys(e).length ? ' · <span class="ad-badge draft">edited</span>' : ''}</small></div><label class="ad-switch" title="Show on the site"><input type="checkbox" data-show ${off ? '' : 'checked'} aria-label="Show ${esc(p.title)}"><i></i></label><button class="ad-btn ad-sm" type="button" data-open>Edit text</button>
    <div class="ad-proj-edit" hidden><label>Title<input data-f="title" value="${esc(e.title || '')}" placeholder="${esc(p.title)}"></label><label>Small line above (year · type)<input data-f="meta" value="${esc(e.meta || '')}" placeholder="${esc(p.meta)}"></label><label>Description<textarea data-f="desc" rows="3" placeholder="${esc(p.desc)}">${esc(e.desc || '')}</textarea></label><label>Tags (comma separated)<input data-f="tags" value="${esc((e.tags || []).join(', '))}" placeholder="${esc(p.tags.join(', '))}"></label><p class="ad-hint">Leave a box empty to keep the original.</p></div></div>`;
  }).join('');
}
$('#projList').addEventListener('click', (e) => {
  const row = e.target.closest('.ad-proj'); if (!row) return;
  const id = row.dataset.id;
  if (e.target.closest('[data-open]')) { const ed2 = $('.ad-proj-edit', row); ed2.hidden = !ed2.hidden; return; }
  const mv = e.target.closest('[data-mv]');
  if (mv) { const ids = orderedProjects().map((p) => p.id); const i = ids.indexOf(id); const j = i + Number(mv.dataset.mv); [ids[i], ids[j]] = [ids[j], ids[i]]; projState.order = ids; renderProjects(); }
});
$('#projList').addEventListener('change', (e) => {
  const row = e.target.closest('.ad-proj'); if (!row) return;
  if (e.target.matches('[data-show]')) { const id = row.dataset.id; projState.hidden = projState.hidden.filter((x) => x !== id); if (!e.target.checked) projState.hidden.push(id); row.classList.toggle('off', !e.target.checked); }
});
$('#projList').addEventListener('input', (e) => {
  const row = e.target.closest('.ad-proj'); const f = e.target.dataset.f; if (!row || !f) return;
  const id = row.dataset.id; const ed2 = (projState.edits[id] = projState.edits[id] || {});
  const v = e.target.value.trim();
  if (f === 'tags') ed2.tags = v ? v.split(',').map((t) => t.trim()).filter(Boolean) : undefined; else ed2[f] = v || undefined;
  Object.keys(ed2).forEach((k) => ed2[k] === undefined && delete ed2[k]);
  if (!Object.keys(ed2).length) delete projState.edits[id];
});
let dragId = null;
$('#projList').addEventListener('dragstart', (e) => { const row = e.target.closest('.ad-proj'); if (!row || e.target.closest('input,textarea')) return; dragId = row.dataset.id; row.classList.add('dragging'); });
$('#projList').addEventListener('dragend', () => { dragId = null; renderProjects(); });
$('#projList').addEventListener('dragover', (e) => {
  e.preventDefault(); const over = e.target.closest('.ad-proj'); if (!over || !dragId || over.dataset.id === dragId) return;
  const ids = orderedProjects().map((p) => p.id); const from = ids.indexOf(dragId); const to = ids.indexOf(over.dataset.id);
  ids.splice(to, 0, ids.splice(from, 1)[0]); projState.order = ids;
  const rows = $$('#projList .ad-proj'); const dragged = rows.find((r) => r.dataset.id === dragId);
  over.parentNode.insertBefore(dragged, from < to ? over.nextSibling : over);
});
$('#projReset').onclick = () => { projState.order = []; renderProjects(); toast('Original order. Press Save to publish.'); };
$('#saveProjects').onclick = async () => {
  if (projState.hidden.length && !confirm(`${projState.hidden.length} project(s) will be hidden from the home page. Continue?`)) return;
  try { await saveSite({ projects: projState }); } catch (err) { toast(err.message, true); }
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
