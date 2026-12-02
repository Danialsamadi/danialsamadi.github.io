# Blog: list, RSS, likes, comments

## Why
Dani wants the blog to feel like greydanus.github.io (a dated list with thumbnails and summaries) and to add likes, an RSS subscribe link, and comments.

## Goals
- Post list: thumbnail, date, title, summary, newest first.
- RSS: per-post date and summary, `<link rel="alternate">` autodiscovery, a visible RSS link on the blog page and in the footer.
- Likes: anonymous heart plus count on each post, one per visitor.
- Comments: GitHub sign-in via giscus.

## Non-goals
Email newsletter, anonymous comments, view counts.

## Approaches
- Likes: Worker + D1 (picked, atomic increment) vs Worker + KV (lost updates under races) vs a third-party counter (another vendor, no dedupe control).
- Comments: giscus (picked by Dani: GitHub login is fine) vs own D1 comments (needs moderation and spam work).

## Design
- Frontmatter gains `date` (required), `summary` and `image` (optional). `getPosts` sorts by date; `site.postSlugs` is dropped.
- `wrangler.jsonc` gets `main: src/worker.ts`, `assets.run_worker_first: ["/api/*"]`, and a D1 binding `DB`.
- Worker: `GET /api/likes/:slug` returns `{n, liked}`; `POST` inserts `(slug, sha256(ip+slug))` into `seen` with `OR IGNORE` and bumps `likes.n` only when a row was inserted.
- Post page: like button (fetch on load, optimistic POST), then giscus with `data-lang` per site language and theme from `prefers-color-scheme`.

## Left to Dani
Enable Discussions, install the giscus app, create the D1 database, give the deploy token D1 edit rights if it lacks them.
