// Visual (what-you-see) editor for blog posts. It looks like the live post, and keeps a
// Markdown copy in sync behind the scenes, so the server and preview stay the same.
// Pictures, videos, tip boxes, buttons and tables are blocks you can move past or delete.
import { renderMarkdown, esc } from '/md.js';

// ---------- HTML -> Markdown ----------
const escText = (t) => t.replace(/\\/g, '\\\\').replace(/([*_`\[\]~])/g, '\\$1');
function inlineMd(node) {
  let out = '';
  for (const n of node.childNodes) {
    if (n.nodeType === 3) { out += escText(n.nodeValue.replace(/ /g, ' ').replace(/\s+/g, ' ')); continue; }
    if (n.nodeType !== 1) continue;
    const tag = n.tagName.toLowerCase();
    const inner = inlineMd(n);
    const wrapKeep = (m) => { const t = inner.match(/^(\s*)(.*?)(\s*)$/s); return t[2] ? `${t[1]}${m}${t[2]}${m}${t[3]}` : inner; };
    if (tag === 'br') out += '  \n';
    else if ((tag === 'strong' || tag === 'b') && /font-weight:\s*(normal|400)/.test(n.getAttribute('style') || '')) out += inner;
    else if (tag === 'strong' || tag === 'b' || (tag === 'span' && /bold|font-weight:\s*(6|7|8|9)00/.test(n.getAttribute('style') || ''))) out += wrapKeep('**');
    else if (tag === 'em' || tag === 'i' || (tag === 'span' && /italic/.test(n.getAttribute('style') || ''))) out += wrapKeep('*');
    else if (tag === 's' || tag === 'del' || tag === 'strike') out += wrapKeep('~~');
    else if (tag === 'code') out += '`' + n.textContent + '`';
    else if (tag === 'a') { const href = n.getAttribute('href') || ''; out += href && !href.startsWith('javascript') ? `[${inner.trim() || href}](${href.replace(/\s/g, '%20').replace(/\)/g, '%29')})` : inner; }
    else if (tag === 'img') out += `![${(n.getAttribute('alt') || '').replace(/[\[\]]/g, '')}](${n.getAttribute('src')})`;
    else out += inner;
  }
  return out;
}
const clean = (s) => s.replace(/[ \t]+\n/g, (m) => (m.startsWith('  ') ? '  \n' : '\n')).replace(/^\s+|\s+$/g, '');

export function htmlToMd(root) {
  const blocks = [];
  const para = (n) => { const t = clean(inlineMd(n)); if (t) blocks.push(t); };
  const list = (el, ordered, depth = 0) => {
    let i = 1; const lines = [];
    for (const li of el.children) {
      if (li.tagName !== 'LI') continue;
      const nested = [...li.children].filter((c) => /^(UL|OL)$/.test(c.tagName));
      const clone = li.cloneNode(true); clone.querySelectorAll('ul,ol').forEach((x) => x.remove());
      const check = li.classList.contains('bp-check') ? (li.classList.contains('done') ? '[x] ' : '[ ] ') : '';
      lines.push(`${'  '.repeat(depth)}${ordered ? i++ + '.' : '-'} ${check}${clean(inlineMd(clone)).replace(/\n/g, ' ')}`);
      nested.forEach((n) => lines.push(list(n, n.tagName === 'OL', depth + 1)));
    }
    return lines.join('\n');
  };
  let inlineRun = document.createElement('p');
  const flush = () => { if (inlineRun.childNodes.length) para(inlineRun); inlineRun = document.createElement('p'); };
  for (const n of [...root.childNodes]) {
    const isInline = n.nodeType === 1 && /^(B|STRONG|I|EM|A|SPAN|CODE|BR|S|U|FONT)$/.test(n.tagName);
    if (isInline && n.querySelector('p,h1,h2,h3,h4,h5,h6,ul,ol,blockquote,table,div,figure')) { flush(); const inner = htmlToMd(n); if (inner) blocks.push(inner); continue; }
    if (n.nodeType === 3 || isInline) { inlineRun.appendChild(n.cloneNode(true)); continue; }
    flush();
    if (n.nodeType !== 1) continue;
    const tag = n.tagName;
    if (n.classList.contains('ad-blk')) { blocks.push(n.dataset.md); continue; }
    if (/^H[1-6]$/.test(tag)) { const t = clean(inlineMd(n)).replace(/\n/g, ' ').replace(/^\*\*(.*)\*\*$/, '$1'); if (t) blocks.push('#'.repeat(Math.max(2, Math.min(4, +tag[1]))) + ' ' + t); continue; }
    if (tag === 'UL' || tag === 'OL') { const l = list(n, tag === 'OL'); if (l.trim()) blocks.push(l); continue; }
    if (tag === 'BLOCKQUOTE') { const inner = htmlToMd(n); if (inner) blocks.push(inner.split('\n').map((l) => '> ' + l).join('\n')); continue; }
    if (tag === 'HR') { blocks.push('---'); continue; }
    if (tag === 'PRE') { blocks.push('```\n' + n.textContent.replace(/\n$/, '') + '\n```'); continue; }
    if (tag === 'FIGURE' || tag === 'IMG') { const img = tag === 'IMG' ? n : n.querySelector('img'); if (img) { const cap = n.querySelector?.('figcaption'); blocks.push(`![${(img.alt || '').replace(/[\[\]]/g, '')}](${img.getAttribute('src')}${cap ? ` "${cap.textContent.replace(/"/g, "'")}"` : ''})`); } continue; }
    if (tag === 'TABLE') { const rows = [...n.rows].map((r) => [...r.cells].map((c) => clean(inlineMd(c)).replace(/\|/g, '/').replace(/\n/g, ' '))); if (rows.length) blocks.push([rows[0], rows[0].map(() => '---'), ...rows.slice(1)].map((r) => '| ' + r.join(' | ') + ' |').join('\n')); continue; }
    if (tag === 'DIV' || tag === 'SECTION' || tag === 'ARTICLE') {
      // Pasted or browser-made wrappers: look inside when they hold blocks.
      if (n.querySelector('p,h1,h2,h3,h4,ul,ol,blockquote,figure,table,pre,div')) { const inner = htmlToMd(n); if (inner) blocks.push(inner); } else para(n);
      continue;
    }
    if (/^(STYLE|SCRIPT|META|LINK|TITLE)$/.test(tag)) continue;
    para(n);
  }
  flush();
  return blocks.join('\n\n');
}

// ---------- The editor ----------
export function createVisualEditor(el, { onChange, onImage, ask }) {
  document.execCommand('defaultParagraphSeparator', false, 'p');
  let range = null;
  const save = () => { const s = getSelection(); if (s.rangeCount && el.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange(); };
  document.addEventListener('selectionchange', save);
  const restore = () => { el.focus(); if (range) { const s = getSelection(); s.removeAllRanges(); s.addRange(range); } };
  // Keep the top level tidy: every line is a block (p, h2, ul…), never bare text or a p inside a p.
  function normalize() {
    if (!el.firstChild || el.innerHTML === '<br>') { el.innerHTML = '<p><br></p>'; const r = document.createRange(); r.setStart(el.firstChild, 0); getSelection().removeAllRanges(); getSelection().addRange(r); }
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3 && n.nodeValue.trim()) {
        const p = document.createElement('p'); el.insertBefore(p, n); p.appendChild(n);
        const r = document.createRange(); r.setStart(n, n.nodeValue.length); getSelection().removeAllRanges(); getSelection().addRange(r);
      } else if (n.nodeType === 1 && n.tagName === 'P' && n.querySelector(':scope > p, :scope > ul, :scope > ol, :scope > h2, :scope > h3, :scope > blockquote, :scope > div')) {
        const sel = getSelection(); const keep = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
        n.replaceWith(...n.childNodes);
        if (keep) { sel.removeAllRanges(); sel.addRange(keep); }
      } else if (n.nodeType === 1 && n.tagName === 'DIV' && !n.classList.contains('ad-blk')) {
        const p = document.createElement('p'); p.innerHTML = n.innerHTML || '<br>'; n.replaceWith(p);
      }
    }
    el.classList.toggle('is-empty', !el.textContent.trim() && !el.querySelector('.ad-blk,img,ul,ol,h2,h3,blockquote') && el.children.length <= 1);
  }
  const emit = () => { normalize(); onChange(htmlToMd(el)); };
  el.addEventListener('input', emit);

  // Put a block (picture, video…) after the paragraph the cursor is in.
  function insertBlockOrdered(md) {
    restore();
    const tmp = document.createElement('div'); tmp.innerHTML = renderMarkdown(md, { editor: true }).html + '<p><br></p>';
    let anchor = range ? range.startContainer : null;
    while (anchor && anchor.parentNode !== el) anchor = anchor.parentNode;
    const frag = document.createDocumentFragment(); const nodes = [...tmp.childNodes]; nodes.forEach((n) => frag.appendChild(n));
    if (anchor && anchor.parentNode === el) {
      const empty = anchor.nodeType === 1 && !anchor.textContent.trim() && !anchor.classList?.contains('ad-blk');
      el.insertBefore(frag, anchor.nextSibling);
      if (empty) anchor.remove();
    } else el.appendChild(frag);
    const last = nodes[nodes.length - 1];
    const s = getSelection(); const r = document.createRange(); r.setStart(last, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r);
    emit();
  }

  function setBlock(tag) {
    restore();
    const cur = document.queryCommandValue('formatBlock').toLowerCase();
    document.execCommand('formatBlock', false, cur === tag ? 'p' : tag);
    emit();
  }
  const cmds = {
    p: () => setBlock('p'),
    h2: () => setBlock('h2'),
    h3: () => setBlock('h3'),
    quote: () => setBlock('blockquote'),
    b: () => { restore(); document.execCommand('bold'); emit(); },
    i: () => { restore(); document.execCommand('italic'); emit(); },
    ul: () => { restore(); document.execCommand('insertUnorderedList'); emit(); },
    ol: () => { restore(); document.execCommand('insertOrderedList'); emit(); },
    link: async () => {
      const s = range && range.toString();
      const u = await ask({ title: 'Add a link', fields: [{ id: 'url', label: 'Link address', placeholder: 'https://… or /work/omaf-water-erp/' }].concat(s ? [] : [{ id: 'text', label: 'Text to show', placeholder: 'e.g. see the OMAF case study' }]) });
      if (!u || !u.url) return;
      restore();
      const href = u.url.trim();
      if (s) document.execCommand('createLink', false, href);
      else document.execCommand('insertHTML', false, `<a href="${esc(href)}">${esc(u.text || href)}</a>&nbsp;`);
      emit();
    },
    unlink: () => { restore(); document.execCommand('unlink'); emit(); },
    img: () => onImage((md) => insertBlockOrdered(md)),
    yt: async () => {
      const a = await ask({ title: 'Add a YouTube video', fields: [{ id: 'url', label: 'YouTube link', placeholder: 'https://youtu.be/…' }, { id: 'cap', label: 'Caption (optional)' }] });
      if (!a || !a.url) return;
      const id = (a.url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{6,20})/) || [, a.url.trim()])[1];
      if (!/^[\w-]{6,20}$/.test(id)) return alert('That does not look like a YouTube link.');
      insertBlockOrdered(`@youtube ${id}${a.cap ? ' ' + a.cap.replace(/\n/g, ' ') : ''}`);
    },
    box: async () => {
      const a = await ask({ title: 'Add a highlighted tip', fields: [{ id: 'title', label: 'Title', value: 'Tip' }, { id: 'text', label: 'Text', type: 'textarea' }, { id: 'kind', label: 'Colour', type: 'select', options: [['tip', 'Orange (tip)'], ['note', 'Grey (note)'], ['warning', 'Red (warning)']] }] });
      if (!a || !a.text) return;
      insertBlockOrdered(`:::${a.kind || 'tip'} ${a.title || ''}\n${a.text}\n:::`);
    },
    btn: async () => {
      const a = await ask({ title: 'Add a button', fields: [{ id: 'text', label: 'Button text', value: 'Start a project' }, { id: 'url', label: 'Where it goes', value: '/?contact=1' }] });
      if (!a || !a.text || !a.url) return;
      insertBlockOrdered(`[${a.text.replace(/[\[\]]/g, '')}](${a.url.trim()}){button}`);
    },
    table: async () => {
      const a = await ask({ title: 'Add a table', fields: [{ id: 'cols', label: 'Columns', value: '2' }, { id: 'rows', label: 'Rows (not counting the header)', value: '3' }] });
      if (!a) return;
      const c = Math.max(1, Math.min(6, +a.cols || 2)), r = Math.max(1, Math.min(20, +a.rows || 3));
      insertBlockOrdered(['| ' + Array.from({ length: c }, (_, i) => 'Heading ' + (i + 1)).join(' | ') + ' |', '|' + ' --- |'.repeat(c), ...Array.from({ length: r }, () => '| ' + Array(c).fill('…').join(' | ') + ' |')].join('\n'));
    },
    hr: () => insertBlockOrdered('---'),
    undo: () => { restore(); document.execCommand('undo'); emit(); },
    redo: () => { restore(); document.execCommand('redo'); emit(); },
  };

  // Blocks: × removes, double-click edits the Markdown behind it.
  el.addEventListener('click', async (e) => {
    const x = e.target.closest('.ad-blk-x');
    if (x) { const b = x.closest('.ad-blk'); const next = b.nextSibling; b.remove(); if (!el.textContent.trim() && !el.querySelector('.ad-blk')) el.innerHTML = ''; emit(); if (next) { const r = document.createRange(); r.setStart(next, 0); getSelection().removeAllRanges(); getSelection().addRange(r); } return; }
    if (e.target.closest('a')) e.preventDefault();
  });
  el.addEventListener('dblclick', async (e) => {
    const b = e.target.closest('.ad-blk'); if (!b) return;
    const a = await ask({ title: 'Edit this block', fields: [{ id: 'md', label: 'Content', type: 'textarea', value: b.dataset.md }] });
    if (!a || a.md == null) return;
    const tmp = document.createElement('div'); tmp.innerHTML = renderMarkdown(a.md, { editor: true }).html;
    b.replaceWith(...tmp.childNodes); emit();
  });
  // Paste from Google Docs, Word or a web page: keep headings, bold, links and lists only.
  el.addEventListener('paste', (e) => {
    const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
    if (files.length) { e.preventDefault(); save(); onImage((md) => insertBlockOrdered(md), files); return; }
    const html = e.clipboardData.getData('text/html');
    const text = e.clipboardData.getData('text/plain');
    e.preventDefault();
    if (html) {
      const tmp = document.createElement('div'); tmp.innerHTML = html.replace(/<!--[\s\S]*?-->/g, '');
      tmp.querySelectorAll('style,script,meta,link').forEach((x) => x.remove());
      tmp.querySelectorAll('img').forEach((x) => { if (!/^(\/|https:)/.test(x.getAttribute('src') || '')) x.remove(); });
      const md = htmlToMd(tmp);
      const out = renderMarkdown(md, { editor: true }).html;
      document.execCommand('insertHTML', false, out.startsWith('<p>') && !out.includes('</p>\n') ? out.slice(3, -4) : out);
    } else document.execCommand('insertText', false, text);
    emit();
  });
  el.addEventListener('drop', (e) => {
    const files = [...(e.dataTransfer?.files || [])].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    e.preventDefault();
    const pos = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
    if (pos) range = pos;
    onImage((md) => insertBlockOrdered(md), files);
  });
  el.addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); cmds.link(); }
    // Typing "## " or "- " at the start of a line works too.
    if (e.key === ' ') {
      const s = getSelection(); if (!s.isCollapsed) return;
      let blk = s.anchorNode; while (blk && blk.parentNode !== el) blk = blk.parentNode;
      if (!blk || blk.nodeType !== 1 || blk.tagName !== 'P') return;
      const t = blk.textContent;
      const map = { '#': 'h2', '##': 'h2', '###': 'h3', '>': 'blockquote' };
      if (map[t]) { e.preventDefault(); blk.textContent = ''; blk.innerHTML = '<br>'; const r = document.createRange(); r.setStart(blk, 0); s.removeAllRanges(); s.addRange(r); document.execCommand('formatBlock', false, map[t]); emit(); }
      else if (t === '-' || t === '*' || t === '1.') { e.preventDefault(); blk.innerHTML = '<br>'; const r = document.createRange(); r.setStart(blk, 0); s.removeAllRanges(); s.addRange(r); document.execCommand(t === '1.' ? 'insertOrderedList' : 'insertUnorderedList'); emit(); }
    }
  });

  return {
    cmds,
    load(md) { el.innerHTML = md ? renderMarkdown(md, { editor: true }).html : '<p><br></p>'; el.classList.toggle('is-empty', !md); },
    state() {
      const q = (c) => { try { return document.queryCommandState(c); } catch { return false; } };
      let block = ''; try { block = document.queryCommandValue('formatBlock').toLowerCase(); } catch {}
      return { b: q('bold'), i: q('italic'), ul: q('insertUnorderedList'), ol: q('insertOrderedList'), h2: block === 'h2', h3: block === 'h3', quote: block === 'blockquote', p: block === 'p' };
    },
    focus() { el.focus(); },
  };
}
