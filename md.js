// Small Markdown renderer shared by the blog pages (netlify/functions/blog.mjs) and the
// admin editor's live preview (/admin/), so the preview always matches the live page.
// Raw HTML is escaped. Extras on top of plain Markdown:
//   ![alt](/media/x-1600x900.webp "caption")  -> <figure> with width/height (no layout shift)
//   @youtube VIDEO_ID                          -> lightweight YouTube embed (loads on click)
//   :::note / :::tip / :::cta ... :::          -> highlighted box
//   [Button text](url){button}                 -> orange button link
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

const safeUrl = (u) => {
  u = String(u || '').trim();
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(u)) return u;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(u)) return 'https://' + u;
  return '#';
};

function inline(s) {
  const keep = [];
  const stash = (html) => { keep.push(html); return `\u0000${keep.length - 1}\u0000`; };
  s = s.replace(/\\([*_\[\]`~#>|\\])/g, (_, c) => stash(esc(c))); // \* \_ etc. stay literal
  s = s.replace(/`([^`]+)`/g, (_, c) => stash(`<code>${esc(c)}</code>`));
  s = esc(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, src) => stash(`<img src="${esc(safeUrl(src.replace(/&amp;/g, '&')))}" alt="${alt}" loading="lazy" decoding="async">`));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)\{button\}/g, (_, t, u) => stash(`<a class="bp-btn" href="${esc(safeUrl(u.replace(/&amp;/g, '&')))}">`) + t + stash('</a>'));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const url = safeUrl(u.replace(/&amp;/g, '&'));
    const ext = /^https?:/i.test(url) && !/^https?:\/\/(www\.)?inkdec\.in(\/|$)|shaykat-portfolio-2026\.netlify\.app/i.test(url);
    return stash(`<a href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>`) + t + stash('</a>');
  });
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<\u0000]+[^\s<.,;:!?)\u0000])/g, (_, pre, u) => pre + stash(`<a href="${u}" target="_blank" rel="noopener">${u}</a>`)); // bare URLs become links
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/(^|[^\w])_([^_\s][^_]*)_(?=[^\w]|$)/g, '$1<em>$2</em>');
  s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
  s = s.replace(/ {2,}\n|\\\n/g, '<br>');
  let prev;
  do { prev = s; s = s.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[i]); } while (s !== prev);
  return s;
}

function figure(alt, src, cap) {
  const m = src.match(/-(\d{2,5})x(\d{2,5})\.\w+$/);
  const wh = m ? ` width="${m[1]}" height="${m[2]}"` : '';
  return `<figure><img src="${esc(safeUrl(src))}" alt="${esc(alt)}"${wh} loading="lazy" decoding="async">${cap ? `<figcaption>${inline(cap)}</figcaption>` : ''}</figure>`;
}

// Returns { html, headings:[{id,text,level}], words, firstImage }
// opts.editor wraps special blocks (pictures, videos, boxes, tables, buttons, code) so the
// admin's visual editor can keep their exact Markdown.
export function renderMarkdown(src, opts = {}) {
  const lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  const headings = [];
  const used = {};
  let words = 0;
  let firstImage = '';
  let i = 0;
  const isBlockStart = (l) => /^(#{1,6}\s|```|>|\s*([-*+]|\d+[.)])\s|:::|@youtube\s|\|.*\||---+\s*$|\*\*\*+\s*$|!\[[^\]]*\]\([^)]+\)\s*$)/.test(l);

  const blk = (html, from) => (opts.editor ? `<div class="ad-blk" contenteditable="false" data-md="${esc(lines.slice(from, i).join('\n').trim())}">${html}<span class="ad-blk-x" title="Remove">×</span></div>` : html);
  while (i < lines.length) {
    const line = lines[i];
    const start = i;
    if (!line.trim()) { i++; continue; }

    let m;
    if ((m = line.match(/^```(\w*)/))) {
      const buf = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(blk(`<pre><code${m[1] ? ` class="lang-${esc(m[1])}"` : ''}>${esc(buf.join('\n'))}</code></pre>`, start));
      continue;
    }
    if ((m = line.match(/^(#{1,6})\s+(.*?)\s*#*$/))) {
      const level = Math.max(2, m[1].length); // the post title is the only h1
      let id = slugify(m[2].replace(/[*_`]/g, '')) || 'section';
      if (used[id]) id += '-' + ++used[id]; else used[id] = 1;
      headings.push({ id, text: m[2].replace(/[*_`]/g, ''), level });
      words += m[2].split(/\s+/).length;
      out.push(`<h${level} id="${id}">${inline(m[2])}</h${level}>`);
      i++;
      continue;
    }
    if (/^(---+|\*\*\*+)\s*$/.test(line)) { out.push('<hr>'); i++; continue; }
    if ((m = line.match(/^@youtube\s+([\w-]{6,20})(?:\s+(.*))?$/))) {
      const id = m[1];
      const t = m[2] || 'Video';
      i++;
      out.push(blk(`<figure class="bp-yt"><button type="button" class="bp-yt-btn" data-yt="${id}" aria-label="Play video: ${esc(t)}"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" width="480" height="360"><span aria-hidden="true">▶</span></button>${m[2] ? `<figcaption>${esc(t)}</figcaption>` : ''}</figure>`, start));
      continue;
    }
    if ((m = line.match(/^:::\s*(note|tip|warning|cta)?\s*(.*)$/))) {
      const kind = m[1] || 'note';
      const title = m[2];
      const buf = [];
      i++;
      while (i < lines.length && !/^:::\s*$/.test(lines[i])) buf.push(lines[i++]);
      i++;
      const inner = renderMarkdown(buf.join('\n'));
      words += inner.words;
      out.push(blk(`<aside class="bp-box bp-${kind}">${title ? `<p class="bp-box-title">${inline(title)}</p>` : ''}${inner.html}</aside>`, start));
      continue;
    }
    if ((m = line.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/))) {
      if (!firstImage) firstImage = m[2];
      i++;
      out.push(blk(figure(m[1], m[2], m[3]), start));
      continue;
    }
    if (/^>/.test(line)) {
      const buf = [];
      while (i < lines.length && /^>/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ''));
      const inner = renderMarkdown(buf.join('\n'));
      words += inner.words;
      out.push(`<blockquote>${inner.html}</blockquote>`);
      continue;
    }
    if (/^\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const cells = (l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(line);
      i += 2;
      const rows = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(cells(lines[i++]));
      out.push(blk(`<div class="bp-table"><table><thead><tr>${head.map((h) => `<th>${inline(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, start));
      continue;
    }
    if ((m = line.match(/^\s*([-*+]|\d+[.)])\s+/))) {
      const ordered = /\d/.test(m[1]);
      const items = [];
      while (i < lines.length && lines[i].trim()) {
        const lm = lines[i].match(/^\s*([-*+]|\d+[.)])\s+(.*)$/);
        if (lm && /\d/.test(lm[1]) !== ordered) break;
        if (lm) items.push(lm[2]);
        else if (items.length) items[items.length - 1] += ' ' + lines[i].trim();
        else break;
        i++;
      }
      items.forEach((t) => (words += t.split(/\s+/).length));
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>${items.map((t) => {
        const c = t.match(/^\[( |x)\]\s+(.*)$/i);
        return c ? `<li class="bp-check${c[1].trim() ? ' done' : ''}">${inline(c[2])}</li>` : `<li>${inline(t)}</li>`;
      }).join('')}</${tag}>`);
      continue;
    }
    const buf = [line];
    i++;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) buf.push(lines[i++]);
    const text = buf.join('\n');
    words += text.split(/\s+/).filter(Boolean).length;
    out.push(/^\[[^\]]+\]\([^)\s]+\)\{button\}$/.test(text.trim()) ? blk(`<p>${inline(text)}</p>`, start) : `<p>${inline(text)}</p>`);
  }
  return { html: out.join('\n'), headings, words, firstImage };
}

export const readMinutes = (words) => Math.max(1, Math.round(words / 220));
