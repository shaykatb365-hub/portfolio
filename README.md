# Shaykat Bhattacharjee — Portfolio

Live: https://inkdec.in/ (old address https://shaykat-portfolio-2026.netlify.app/ redirects)

A plain static site (HTML, CSS, JS). No build step.

## Layout

- `index.html`, `style.css`, `script.js` — home page
- `*.html` + `case-style.css` — case-study pages
- `assets/` — videos, PDFs (resume, certificates), tool icons, case-study slides
- `thumbs/` — project thumbnails and the social share image (`og-cover.jpg`)

## Updating the site

Every push to `main` redeploys the live site automatically through Netlify.

- **Small edit:** open the file on github.com, click the pencil, edit, then "Commit changes".
- **New images/PDFs:** open the folder on github.com, "Add file" → "Upload files", then commit.
- **Bigger change:** clone the repo, edit locally, `git add . && git commit -m "…" && git push`.

Netlify also builds a preview link for every pull request, so you can check a change before it goes live.

Keep single files under 100 MB (GitHub's limit); compress large videos before adding them.

## Visitor insights

- `track.js` reports what visitors do (case studies opened, scroll/slide/video progress,
  resume and certificate opens/downloads, Behance/LinkedIn/email clicks) to
  `netlify/functions/track.mjs`, which stores events in Netlify Blobs. No cookies or IPs.
- `contact.js` + the form in `index.html` use Netlify Forms (Netlify → Forms → contact).
- `stats.html` is a private dashboard backed by `netlify/functions/stats.mjs`.
  It needs a `STATS_KEY` environment variable in Netlify; enter the same value on the page.
- **Application links:** share `https://inkdec.in/?ref=company-name`.
  Everything that visitor does is tagged with `company-name` for 30 days.
- **Don't count yourself:** open the site once with `?notrack=1` in each browser you use.
- Deploy previews write to a separate store, so testing never mixes with real numbers.

## Page-view analytics (GoatCounter)

`analytics.js` loads [GoatCounter](https://www.goatcounter.com) on every public page
(not `stats.html`). It is free, uses no cookies, and runs outside Netlify, so it keeps
counting even when Netlify functions are unavailable. Your GoatCounter site code is set
once at the top of `analytics.js`. It skips local copies, Netlify deploy previews, and
browsers you opted out with `?notrack=1`.

## History

See `CHANGELOG.txt`.

## Adding a case study

1. Add an entry to the `projects` list at the top of `script.js` (copy an existing one).
   Its position in the list is its order everywhere: the category grid and the
   "full archive" reel under Selected Work.
2. Put a cover image in `thumbs/` (about 1400px wide, JPG) and a small reel image at
   `thumbs/reel/<id>.webp` (560x420). If the reel image is missing, the cover is used.

## Ratings

Every case study ends with a 5-star rating and an optional note (`ratings.js`,
`netlify/functions/rate.mjs`). Stars count straight away; the average shows on cards
once a project has 3 ratings. Written notes only appear after you approve them on
`/stats.html`. Spam protection: honeypot field, minimum time on the case, one rating
per browser per project, 12 per network per day, and notes with links are auto-marked spam.

## Previewing without using Netlify credits

Deploy previews are turned off in Netlify. To check a change before merging, open
`index.html` from a downloaded copy of the branch, or ask Claude for screenshots.
Only merging to `main` builds the live site.
