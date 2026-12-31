# Portfolio: quick reference

Read this first. It replaces re-reading old threads. Keep it current: update it in the same PR as any change it describes.

## Links
| What | Where |
|---|---|
| Live site | https://inkdec.in/ (custom domain since 31 Dec; the old https://shaykat-portfolio-2026.netlify.app/ redirects to it) |
| Recruiter version | `/cv` (short link) or `/?for=recruiters` |
| Back to freelance version | `/?for=clients` |
| Behance profile link | `/be` (freelance version, tagged `utm_source=behance`) |
| Per-company link | `/?for=recruiters&ref=acme` (tags visits for 30 days). Make one in `/stats.html` → Application links (Recruiter version by default, or Client version) |
| Don't count my visits | `/?notrack=1` once per browser |
| Private stats | `/stats.html` (needs the `STATS_KEY` env var in Netlify) |
| Admin panel | `/admin/` (password = `ADMIN_KEY`, else `STATS_KEY`). Edit page text live at `/?edit=1` |
| Blog | `/blog/` · `/blog/feed.xml` · `/blog-sitemap.xml` (listed in robots.txt; add it in Search Console) |
| Page-view analytics | https://shaykat.goatcounter.com |
| AI-readable summary | `/llms.txt` · `/robots.txt` · `/sitemap.xml` |
| Repo | github.com/shaykatb365-hub/portfolio (public) |
| LinkedIn / Behance | linkedin.com/in/shaykat-bhattacharjee · behance.net/shaykat |

## Hard rules
- **Netlify credits are tight** (free plan, 300 per cycle, cycle resets around the 27th). A production deploy costs about 15 credits. Deploy previews are off.
- **Never merge to `main` until the owner says "deploy" or "publish".** Batch everything into one PR and one merge.
- Show screenshots from local Playwright before merging. The container can't reach `*.netlify.app`.
- Upsilon also shows under Social & Marketing (`also:['social']`, it has an Instagram template section).
- Every project stays visible: no pager, no "show more", no UI-vs-product tabs.
- Case-study popups use the `compare` layout (before/after slider) wherever a project has `compare` data, else slides (`CASE_LAYOUT='compare'` in `script.js` since 4 Dec, after the A/B test). `'test'` restarts the split; preview any layout with `?layout=`.
- Never present unpaid work as client work. Paid work: Inkdec clients (TFS, Upsilon, Forus, BYFN), OMAF, VIXII. Unpaid case studies or self-initiated work: Serene, Hoomanely, Smart Food Safe, Sahi, Helium Air, Easy Order, Prism Pop, Art in Context, Flipenny.
- Never add fake reviews. Real ones go into `PF_CURATED` in `kind-words.js`.
- Videos go on YouTube (unlisted) and get embedded. Self-hosted mp4 files burn bandwidth credits.

## Stack
Plain static HTML, CSS and JS with no build step. Netlify publishes `.` and redeploys on every push to `main`. Netlify Functions + Blobs hold the server data. Netlify Forms handles the contact form.

## Files
| File | Purpose |
|---|---|
| `index.html` | Home page: hero, 01 work, 02 kind words (reviews), 03 services (freelance only), 04 career, 05 about, 06 FAQ (freelance only), 07 contact. Recruiter numbers skip the freelance-only sections. |
| `script.js` | `projects` list (order = display order), categories, case-study overlay `openCase(id)`, `CASE_LAYOUT` (`'compare'`) |
| `style.css` | All home styles. Hero + toolkit strip fill exactly the first screen (`--tick-h`, rules at the end). Tokens live in `:root` (`--orange:#f88400`). New rules go at the end. |
| `showcase.js` `career.js` `process.js` | Hero card fan and reel · career map · Double Diamond |
| `contact.js` | Contact overlay, `data-topic` preselect, recruiter-mode cleanup, service icon in-view toggle, `pfDots()` swipe dots, sticky contact bar `#ctaBar` (shows past the hero, hides at contact; text and buttons differ per version via `data-mode`). Phones: the contact section shows a "Send a message" button instead of the inline form; the form only opens in the bottom sheet. |
| `reviews.js` | "Kind words" section and the leave-a-review form (folded behind a "Leave a review" button; opens on `/#reviews`). Phones (≤600px): the form opens as a bottom sheet (`.review-sheet`, swipe down or × to close). The sticky bar's Reviews button (`data-review-open` → `pfOpenReviews()`) scrolls the reviews to the top and opens the form in one tap. |
| `kind-words.js` | `PF_CURATED` (hand-added real reviews), `pfReviewText()` (fixes only the spelling "Shaikat" → "Shaykat"), `pfClamp()` (5-line clamp + Read more) + `pfKindWords()`: reviews block on case pages and in the popup, this project's reviews first, then general ones tagged "General review" |
| `case-extras.js` | Interactive blocks inside a case study, above the slides (`PROJECT_EXTRAS[id]`): Prism Pop 3D box, BYFN logo switcher, animated logo marks (Upsilon, Forus, TFS, BYFN's Primary view) that play when scrolled into view + Replay |
| `logo-marks.js` | **Generated** by `python3 tools/build-logo-marks.py` (needs `pip install potracer scipy`): SVG logo marks traced from the case-study slides and split into parts; `.lm-*` rules at the end of `style.css` animate them. Run `build-work-pages.mjs` after. |
| `ratings.js` | Star ratings and notes inside each case study |
| `views.js` | View and like counts |
| `track.js` → `netlify/functions/track.mjs` | Event tracking (allowed event types are listed in `TYPES`) |
| `netlify/functions/stats.mjs` + `stats.html` | Private dashboard, including approving reviews and **Unsent messages** (contact drafts, with Hide) |
| `netlify/functions/draft.mjs` (`/api/draft`) | Unsent contact-form drafts (6 Dec): `contact.js` saves name, email, company, topic and message (never the file) 3 s after typing stops and on leaving, once there is an email or 20+ characters; marked sent on submit. Blobs store `drafts`. The form says so under Send (`.contact-form-draft`); keep that note if this stays. Off on localhost and with `?notrack=1`. |
| `netlify/functions/rate.mjs` + `netlify/lib/ratings.mjs` | Ratings and reviews API at `/api/ratings`, plus the public summary |
| `analytics.js` | GoatCounter |
| `admin/` (`index.html`, `admin.js`, `admin.css`, `visual.js`, `editor.js`) + `netlify/functions/admin.mjs` | Admin panel: blog editor (visual editor in `visual.js` that keeps a Markdown copy in sync; paste from Google Docs keeps headings/bold/links/lists; Markdown view optional; SEO checks, FAQ, cover, scheduling), page text, sections + announcement bar, projects (order, hide, text, card picture, YouTube video + poster, Behance link, slides: reorder/replace/add/remove, before/after slider pairs + heading, labels, tabs), reviews, image library. `editor.js` is the click-to-edit mode loaded by `site.js` on `?edit=1`. Saves go to Netlify Blobs (`content`, `media` stores) and clear CDN cache tags; **no deploy**. |
| `site.js` + `netlify/functions/site.mjs` (`/api/site`) | Loaded on the home, case-study and service pages. Applies admin settings at runtime: project edits (popup, grid, hero/reel thumbnails, and on `/work/<slug>/` the video and slide stack; captions stay with their original slide), text overrides (matched by section + tag + original text, so they stop applying if the HTML text changes), hidden sections, project edits, banner, Blog nav link and "From the blog" section. Cached in localStorage + CDN (tag `site`). |
| `netlify/functions/blog.mjs`, `md.js`, `blog.css`, `blog.js` | Server-rendered blog (`/blog/`, `/blog/<slug>/`, `/blog/tag/<tag>/`, feed, sitemap) with BlogPosting/FAQ/Breadcrumb JSON-LD. CDN-cached (tag `blog`, max 1 day or until the next scheduled post). `md.js` is the Markdown renderer shared with the admin preview. |
| `netlify/functions/media.mjs` | `/media/<file>`: uploaded images (shrunk to WebP ≤1600px in the browser), cached for a year. |
| `work/<slug>/index.html`, `work.css`, `work.js`, `work/pages.js` | One page per case study, **generated**: run `node tools/build-work-pages.mjs` after changing a project. It reads `projects` + renderers from `script.js` and extras from `case-extras.js`, and rewrites `sitemap.xml`, `llms.txt` links and `index.html` `?project=` hrefs. Page titles, descriptions, slugs and the paid/unpaid type live in `PAGES` in that script. |
| `flipenny/index.html`, `early.css`, `early.js` | Flipenny early access page at `/flipenny/` (29 Dec): app branding, demo video, email form. Sign-ups land in **Netlify Forms**, form `flipenny-early-access` (Netlify → Forms; turn on email notifications there, CSV export too). Hand-written, except the video block, which `build-work-pages.mjs` fills from `youtube` on the Flipenny entry in `script.js` (no id = no video section). Email is the only field. Never add `track.js`, `site.js` or draft saving: `/flipenny/privacy` says only GoatCounter counts visits. Linked from the card under the home work grid (`.fp-early`) and the Flipenny case page (`early` in `PAGES`), in both versions. |
| `flipenny/privacy.html`, `flipenny/terms.html` | Flipenny app's privacy policy and terms at `/flipenny/privacy` and `/flipenny/terms`. **Generated** from `assets/legal.js` in the app's source (`node legal/pages.js`), so don't edit them here. Never add tracking, analytics or `site.js`: the policy says these pages have none. Google Play will link to them, so keep the addresses working. |
| `services/<slug>/index.html` | 5 freelance service pages, **generated** by `node tools/build-service-pages.mjs` (copy, FAQ and proof links live in `SERVICES` there). Recruiter mode redirects to `/`. Run `build-work-pages.mjs` after it so the sitemap includes them. |
| `tools/slide-captions.json`, `tools/image-sizes.py`, `thumbs/og/<id>.jpg` | One caption per slide (visible under separate slides, alt text only on `longform` decks) · image width/height for the pages (`python3 tools/image-sizes.py` when slides change) · 1200×630 share images |
| `assets/<id>-slides/`, `assets/<id>-compare/`, `thumbs/` | Case-study slides, before/after images, covers (`thumbs/reel/<id>.webp`) |

## Two versions (freelance-first)
- The default is the **freelance** version. A recruiter link adds `html.for-recruiters` and stores it for 90 days (localStorage `pfFor`). The inline script in `<head>` sets `window.pfMode` to `freelance` or `recruiter`.
- Mark freelance-only elements with `data-mode="client"`. The recruiter version **removes** them from the page (`contact.js`), along with the JSON-LD and the "Freelance project" form option.
- Mark recruiter-only elements with `data-mode="recruiter"`.
- Reviews, ratings and the work grid show on both versions.
- Freelance has no tools list or Double Diamond (only the toolkit ticker under the hero). Recruiter has no services or skills section at all (owner, 3 Dec), and its section numbers shift (career 02, about 03, kind words 04).

## Tracking
- Every event carries `mode`, `ref`, `vid` and `sid`. Events: pageview, case_open/close, video_play, interact, category, resume_open/download, certs_open, cert_download, share, click (outbound), contact_open/start/sent, rate, reel_open, `ui` (any other click, by label or `data-track`), service_click, faq_open, review_start, review_sent, leave (sections seen and scroll depth).
- To track a new event, add its type to `TYPES` in `track.mjs` or it gets rejected with a 400.
- **Bots are hidden by default** (6 Dec): `splitPeople()` in `stats.mjs` drops every visit with no sign of a person (no tap, click, key, wheel or scroll, no action event; `case_open` on a `/work/` page doesn't count, it fires on load) and any visit with `navigator.webdriver`. These are mostly email link scanners (Microsoft Safe Links etc. open `/cv` links from data centres, ~27 s, 0% scroll) and Meta/WhatsApp link checkers. `stats.html` shows how many were hidden, with "Show them" (`?all=1`). `leave` now carries `acts` (real input count), `pageview` carries `wd`; `contact_start` fires on the first typed character, not on focus.
- `stats.html` has the freelance-vs-recruiter table, top clicks per version, services → project and FAQ opens.
- Latest activity on `stats.html` groups events (last 1,200, built in the browser from `recent`): **By visitor** (a company `ref` merges all its devices, otherwise one browser `vid`; each visit `sid` inside, `ui` clicks counted not listed, 🔥 = contact started/sent, resume opened or 3+ visits), **By source** (company links, search, social, portfolio sites, other, direct) and **Timeline**.

## SEO and AI search
- The `<head>` of `index.html` holds the title, description, OG and Twitter tags, and the JSON-LD (Person, ProfessionalService, WebSite, FAQPage). `robots.txt` allows every AI crawler. `llms.txt` is a plain-text profile. A `<noscript>` project list gives crawlers that don't run JS something to read.
- **Domain (31 Dec): `inkdec.in`**, DNS on Netlify DNS (NS1), set as the primary domain in Netlify so the old netlify.app address 301s to it. The address is hard-coded as `SITE` in `tools/build-work-pages.mjs`, `tools/build-service-pages.mjs` and `netlify/lib/content.mjs`, plus `index.html`, `flipenny/index.html`, `robots.txt`, `llms.txt` and the admin SERP preview; rebuild the generated pages after changing it. `netlify.toml` 301s `www.inkdec.in` and the netlify.app address to `https://inkdec.in` (first redirect rules). Both resumes link to inkdec.in (`?v=20261231`).
- When a project or service changes, update `llms.txt` and the noscript list too.
- Keywords (3 Dec): titles and headlines stay global. "Product designer" / "UI/UX designer" are supporting words (meta description, JSON-LD `hasOccupation`, `llms.txt`). Location appears only once on the page (contact line "Based in Kolkata, India. Working with clients worldwide.") plus the JSON-LD address and `areaServed: Worldwide`.

## Recipes
- **Content without a deploy:** blog posts, page text, sections, banner, project order/text/video/cover/slides and reviews are edited in `/admin/` and stored in Blobs. Don't hard-code new blog posts in the repo. Text overrides survive deploys but stop matching if the original text in `index.html` changes; re-check `/admin/#pagetext` after copy edits.
- **Local test of functions:** `netlify functions:serve --offline` (with `ADMIN_KEY=...` in the env) plus a small static proxy; `netlify dev` fails here because edge functions need network.
- **Resume (two versions):** recruiter = `assets/shaykat_bhattacharjee_product_designer_resume.pdf` (Inkdec ends Dec 2025, "studio venture concluded", links to `/cv`); freelance = `assets/shaykat_bhattacharjee_product_designer_resume_freelance.pdf` (Inkdec "Present", links to the main site). The overlay in `index.html` picks one by `window.pfMode`; bump `?v=` in that inline script when a PDF changes. Editable sources: `/mnt/project-files/portfolio/resume/resume-source-recruiter.html` and `resume-source-freelance.html` (not in the repo); render to PDF with Playwright (Letter, Carlito font, footer "Shaykat Bhattacharjee | Product Designer | Page N of M"). Keep the colors (crimson `#b00020` headings, blue `#0563c1` links). OMAF bullets use only shipped v1 numbers, never the 2026 v2 concept. Label unpaid projects as self-initiated or design challenge.
- **New case study:** add an entry to `projects` in `script.js`, to `PAGES` in `tools/build-work-pages.mjs` and captions to `tools/slide-captions.json`, make `thumbs/og/<id>.jpg` (1200×630), then run `python3 tools/image-sizes.py && node tools/build-work-pages.mjs`; a cover in `thumbs/`, a reel image at `thumbs/reel/<id>.webp`, and slides in `assets/<id>-slides/slide-NN.jpg`. Add `youtube:'ID'` for a video. Use the owner's own cover in place of the PDF's cover.
- **Real testimonial:** add `{name, role, relation, stars, text, source, at}` to `PF_CURATED` in `kind-words.js`.
- **Local preview:** `python3 -m http.server 8080`, then Playwright screenshots at deviceScaleFactor 2. Tracking is off on localhost unless the URL has `?trackdev=1`.

## Case-study pages
- Since 4 Dec (owner), every project click on home (cards, hero fan, reel, career map, service proof links, reviews) goes to `/work/<slug>/` via `pfGo(id)` in `script.js`; old `/?project=<id>` links redirect there. The popup (`openCase`) only opens for a project with no page in `PF_PAGES`. `pfGo` sets sessionStorage `pfAutoVid`, so the page's YouTube video starts by itself (with sound if allowed, else muted + "Tap for sound", `startYT` in `work.js`), like the popup did. No `/admin` redirect rule in `netlify.toml`: Netlify matches rules with or without the slash, so it looped (6 Dec). Share links point at the page. Old `omaf.html`, `serene.html`, `upsilon-estate.html`, `time-for-salad.html`, `forus.html` 301 to their pages. Forus got its page on 4 Dec (`/work/forus-logistics/`, 8 section slides).
- Service pages: website design, web app & dashboard design, UX audit, brand identity, packaging & marketing. Home service card titles link to them (freelance only), plus a "Need a website?" line.
- Pages show the `compare` layout when a project has before/after, else slides. `track.js` measures them like the popup: `case_open` + `case_close` (time, scroll depth, slides seen, sliders, zooms) with `layout:'page'`. Before 4 Dec pages only sent `case_open`, so page visits showed no time or scroll in stats.

## Open items (update as they close)
- Flipenny case study (29 Dec, deployed together with PR #23, the Appsotix resumes and career map): `/work/flipenny/`, product demo video on YouTube (`OB5KeHQoA6Y`), 13 slides in the early access page's look (`assets/flipenny-v2-slides/`: flat orange or `#0b0806`, large Poppins headlines, tilted phones, liquid waves; new folder name because `/assets` is cached for a week) + two before/after sliders (Home, What you have). The owner keeps `thumbs/flipenny.jpg` as the card picture and video poster. shaykat's personal project, unreleased (29 Dec: not Inkdec studio work; the app's logo still says "by Inkdec"): never claim users or results, and only ever show its sample data. The app source and signing key stay out of this public repo.
- PR #13 (freelance positioning, services, reviews, recruiter version, SEO and AI search, new resume) merged and deployed 2026-12-02.
- PR #14 (two resumes, toolkit strip on first screen, role/location keywords, brand case-study slides, Prism 3D box, BYFN logo switcher) merged and deployed 2026-12-03.
- PR #15 (case-study pages, service pages, slide captions, share images, Search Console tag) merged and deployed 2026-12-03. Search Console verified and `sitemap.xml` accepted (20 pages) the same day.
- Custom domain `inkdec.in` connected in Netlify 31 Dec; site links switched in the next deploy. After it: add `https://inkdec.in` as a new Search Console property (sitemap + blog sitemap), use Change of Address from the old property, and refresh the links on LinkedIn/Behance.
- Still need YouTube links for Sahi, Smart Food Safe and Serene. Hoomanely is on YouTube (`d2Iv_e2CMUo`); its self-hosted mp4 was removed.
- Brand slides (3 Dec, PR #14): Upsilon, TFS, Prism Pop (long images sliced, `longform:true`), Art in Context (10 slides) and BYFN now open in the popup. BYFN added (6 slides + logo switcher). Forus added 4 Dec (8 section slides from a 1402px export, `longform`). TFS source is only 1000px wide (the 4 Dec re-upload was the same file). TFS re-sliced 4 Dec into 9 section slides (hero, Healthy Break, storefront, 02 menu, 03 sub-brands, 04 packaging, RAW fridge, 05 T-shirt, business card).
- Need real testimonials or LinkedIn recommendations for `PF_CURATED`. Clients can also use the form at `/#reviews`; approving one on `/stats.html` now clears the reviews cache so it shows at once (`netlify-cache-tag: ratings` + `purgeCache`). WhatsApp feedback goes in `PF_CURATED` with `source:'Shared via WhatsApp'`, only with the client's OK and in their own words.
- PR #17 merged and deployed 2026-12-04: compare default, TFS 9 + Forus 8 section slides, page time/scroll tracking, Hoomanely on YouTube, phone form sheets, animated logo marks, Upsilon under Social, stats visitor groups.
- PR #16 merged and deployed 2026-12-03: phones + compact sections below, reviews at 02 and on case pages, review-approval fix, sticky contact bar on both versions, prominent "Write a review" button.
- Phones (3 Dec): services are a swipe row with dots, the career climb isn't pinned (arrows, taps, swipes animate the ball), tighter About spacing. Home went from ~21 to ~14 screens (freelance) and ~19 to ~12 (recruiter). Desktop unchanged. Then compact service cards, freelance drops tools list + Double Diamond, recruiter drops services: ~12.5 screens (freelance), ~11.7 (recruiter).
- PR #20 (admin panel + blog, with PR #18 project clicks → full pages and PR #19 stats cleanup, unsent drafts, /be) merged 2026-12-06 in one deploy. After deploy: add `/blog-sitemap.xml` in Search Console; optionally set `ADMIN_KEY`.
- 23 Dec: both resumes add Senior Product Designer at Appsotix IT Hub, Pune (Dec 2026 – Present, full-time on-site); career map's last stop is now "Appsotix · Bharat Cliq" (Bharat Cliq = the product; replaced "Next stop"), OMAF chip 4,900+ invoices. Resume `?v=20261223`. The career map now plays by itself when it scrolls into view (a stop every ~3.4 s, loops); a tap, click, swipe or arrow key takes over and it resumes after 12 s idle; mouse hover holds it; pause/play button in the card; no autoplay with reduced motion. The scroll-pinned climb on desktop is off (`pinned()` returns false), so the page is shorter there. 24 Dec: the hero's "See my work ↓" link is removed on both versions (owner).
- 29 Dec, PR #26 (one merge with #22 and #25, owner's word): Flipenny early access page, demo video, redrawn slides, privacy and terms, stats link builder. After the deploy: send a test sign-up on `/flipenny/`, check it in Netlify → Forms, turn on email notifications there.
- 31 Dec: `/flipenny/privacy` and `/flipenny/terms` match app version 2.1.0 (Google sign-in for Gmail, Flipenny Plus). Google compares them with the app, so take both files from each new app version (`Privacy policy.html`, `Terms of use.html`).
- FAQ pricing line ("fixed price per project after a 20-minute call") hasn't been confirmed by the owner.
