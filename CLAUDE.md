# CLAUDE.md — simonkuester.com

Project context for Claude Code sessions. Read this first.

## What this is
Personal professional website for **Simon Kuester**, a cybersecurity professional — a recruiter-facing portfolio + blog. **Live at https://simonkuester.com.**

## Stack
- **Astro 7** (static output, TypeScript strict). Client JS: one WebGL2 picture per page (`src/scripts/`), plus the theme toggle and page changes (Astro View Transitions, `ClientRouter` in `Head.astro`).
- **Type:** Source Serif 4 (display) + Hanken Grotesk (everything else), self-hosted in `public/fonts/`. The old-design pages still use Cormorant Garamond + Inter.
- **Theme:** **dark by default**, light available via the header toggle (persisted in `localStorage`, key `theme`).
- **CMS:** Sveltia CMS at `/admin` (config `public/admin/config.yml`), commits Markdown to this repo. Auth via a separate Cloudflare Worker `sveltia-cms-auth` (https://sveltia-cms-auth.simonkuester.workers.dev) + a GitHub OAuth App.
- **Content collections** (`src/content.config.ts`): `posts`, `projects`, `highlights`. Schemas use `astro/zod`.
- **Hosting:** Cloudflare (Workers static-assets deploy, project **`simonkuester-website`**), Git-connected to GitHub **`Simoon896/simonkuester.com`**. Pushing `main` auto-deploys (~1 min). DNS is on Cloudflare (nameservers moved from **Namecheap**).

## Commands
```bash
npm run dev        # local dev (http://localhost:4321)
npm run build      # static build -> dist/
npm run check      # astro check (2 known harmless Zod .url() hints)
npm run test:unit  # Vitest (src/**/*.test.ts)
npm run test:e2e   # Playwright (tests/e2e/*.spec.ts) — builds+previews itself
```
**Windows / automation notes:** never run `npm run dev`/`astro preview` in the foreground from automation (they block) — use `build`/`test:e2e`. Playwright's webServer reuses an existing server on :4321, so kill stray dev servers before screenshotting or you'll capture stale content.

## Layout of the code
- `src/pages/{index,about,work,contact,404}.astro`, `src/pages/projects/[...slug].astro`, `src/pages/writing/[...slug].astro` — the redesigned pages, on `src/layouts/SceneLayout.astro`. The old `/projects/` and `/writing/` list URLs redirect to `/work/` (`redirects` in `astro.config.mjs`); detail pages keep their URLs.
- `src/lib/sections.ts` — the sections (About, Work, Cases, Contact; `navSections()` leaves Cases out until a case is published or announced): nav order, `sectionForPath()`, and each section's ball gradient + link accent (dark/light). Projects and posts count as Work.
- `src/components/Head.astro` — the shared `<head>`: SEO/OG (default share image `/og.jpg`; a post with a cover shares its cover), theme bootstrap and the delegated `#theme-toggle` handler, `ClientRouter`.
- `src/components/Scene{Nav,Menu,Toggle,Footer}.astro` — menu, theme button and footer of the redesigned pages. `PrintBox` (the box an ink picture is printed in), `NextUp` (the link to the next project or post), `components/work/*` (the four interactive project pictures).
- `src/scripts/` — `scene.js` (base class, WebGL helpers, loaded-once assets), one file per picture (`home`, `about`, `print`, `contact`), `figures.js` (interactive pictures), `pages.js` (which page gets which), `moves.js` + `warm.js` (page changes).
- `src/styles/` — `scenes.css` (Home, About, Contact, shared), `ink.css` (Work, projects, posts), `moves.css` (page changes). `global.css` is the old design.
- `src/layouts/BaseLayout.astro`, `Header`, `Footer`, `ThemeToggle` — the **old design**, still used by the hidden Cases pages.
- `src/lib/prints.ts` — which ink picture an entry gets and how it stands; `src/lib/body.ts` — cuts a write-up at its headings and sizes its images. `Orbit` / `BlobOrbit` / `Container` are unused leftovers.
- `src/utils/image-size.ts` — reads PNG/JPEG sizes from `public/` at build time (width/height attributes).
- `src/content/{posts,projects,highlights}/*.md` — content. (`highlights` now feeds only the backup photo `Orbit`; the live home is abstract.)
- `public/admin/` — Sveltia CMS. `public/uploads/highlights/` — photos for the backup orbit.

## The design (December 2026)
Each page has one picture, drawn live in WebGL, and its own colour. Built from design handoffs that live outside the repo (never commit a handoff folder).
- **Home:** one screen, a fingerprint lit from wherever the pointer is. **About:** a story told in sand: a desert runs under the whole page, and big things stand in it and blow into the next one as you scroll. **Work:** the "print wall", projects and writing as tiles with pictures in ink dots. **Project / post pages:** the same ink. **Contact:** the email address on water.
- **Ink pictures:** `print: fork | links | targets | photo` in an entry's frontmatter (`printPhoto`, `printShift` for photos). With none, a post's cover photo is used; with neither, the page works without a picture. `pictures:` on a project places the built-in interactive ones (`loop`, `alerts`, `contain`, `trace`) after a named heading; a heading that doesn't exist fails the build.
- **The 404** is a broken link: the chain from the StrongDM page, snapped open (`BROKEN` in `prints.ts`, `data-print="broken"`; not offered for projects or posts). Its no-WebGL stills are `public/pictures/broken-{day,night}.webp`.
- **About's layout** (Dec 2026, Simon found it too empty): the title and the introduction share the first screen, and chapters are 74% of a screen tall, so the next one comes in at the opposite corner while you read. The desert and the bigger pictures came the same week (he asked for larger pictures, in the background): each picture is buried a little (`foot` in `STORY`), hides the dunes behind it and throws a shadow on them, and the sand thins out behind the words (`HUSH`) so they stay readable. In one column the picture gets the room above the words (`stands`/`room` in `about.js`), with its own strip of desert. Keep the breakpoint in `about.js` the same as in `scenes.css`. Simon likes the ending (the dunes) as it is. The words come from Simon's own earlier About pages, posts and resume: don't add personal details that aren't in one of those.
- **About's pictures:** the baited hook (phished over Minecraft), the hourglass, the sieve, the two fingerprints (a person's and a machine's) and the cup are carved shapes, lit and baked by `tools/sculpt/render.mjs` into `public/pictures/sand-*.webp` (red = light, green = nearness, blue = how thickly the grains lie); the desert and the tall dune with the footprints come from `tools/sculpt/desert.mjs`. The cap and the last dunes are drawn in `about.js`. Footprints side by side near the top of the tall dune look like eyes at small sizes: keep the trail narrow. Simon found the earlier file, lighthouse and robot cheap and AI-looking, so don't go back to flat clip-art shapes.
- **Icon and share image:** `node tools/icons.mjs` draws the icon (a fingerprint whose middle ridge is an S); `node tools/share-image.mjs` photographs Home for `public/og.jpg` (needs the built site on :4321).
- **Posts:** on wide screens the contents list has the left margin to itself, and photos and quotes reach out to the right only, so nothing runs over it (tested in `detail.spec.ts`).
- **Work tiles** show an entry's `line` (one plain sentence) under its title.
- **One canvas per page**, destroyed on leaving (`tests/e2e/scenes.spec.ts` makes ten trips and counts). Without WebGL, ready-made stills show (`data-nogl`). Reduced motion: everything still, buttons still work.
- Contact's mail link has an `aria-label` because its spans made screen readers split the address.

**Page changes (`moves.js`, `moves.css`; Simon picked "through colour" on 2026-12-22 over a dissolve and ink dots):** the old page fades into the next page's colour, then the next comes up. The name, the menu links, the line under the current link and the theme button travel by themselves; a Work tile's picture grows into its page and shrinks back. From Home to About the sand starts in the shape of Home's fingerprint and gathers (`arriveFromHome()`). Reduced motion: a clean cut. Things that look odd but are on purpose:
- The next picture's files are loaded and its shaders compiled beforehand (`warm.js`, on idle and on hover). Without it the first visit to Work froze for 0.6s.
- The new page's picture is drawn once before it is shown (`paint()`), so nothing blinks.
- `[data-moving] .nav.grained` drops the grain, or Home's links show twice while they travel.
- The travelling picture gets its own paper background, or the tiles behind it show through.
- Tests: `tests/e2e/moves.spec.ts`. Playwright runs with `workers: 2`: with four browsers, page loads stalled at random.

## Design preferences (important — the owner is particular)
- **Minimal / editorial, quiet, dark.** Avoid: "AI gradient" looks, corny cybersecurity clichés (matrix green, terminal gimmicks), loud effects.
- **Motion sensitivity:** heavy/global motion (parallax, whole-field drift) makes the owner queasy. Keep animation **calm, slow, and localized**; always honor `prefers-reduced-motion`.

## Deployment gotchas (do not "fix" these)
- **`package-lock.json` is gitignored on purpose.** A Windows-generated lockfile omits Linux-only optional deps and breaks Cloudflare's `npm ci`; without a committed lockfile, Cloudflare uses `npm install`. Don't commit a lockfile.
- **Security headers** are written to `dist/_headers` at build time by `src/lib/headers.mjs`, with the hash of the one inline script. The policy allows nothing from other sites except Cloudflare's visitor counter, which Cloudflare adds to the live pages itself (it isn't in the built site, so local tests never see it; check the live console after changing the policy): adding an analytics script, an embed or an outside image means changing it there. `headers.spec.ts` opens every page under it.
- **The CMS on `/admin` is pinned** to an exact version and hash (`public/admin/index.html`), because that page can write to this repo.
- **`.nvmrc` pins Node 22** (Astro 7 needs ≥22.12).
- **`wrangler.jsonc` (added Nov 2026) controls the deploy.** Without it, Cloudflare auto-configured the Astro build itself and unknown URLs got an empty 404. With it, Cloudflare uploads `dist/` exactly as built: `name` must stay `simonkuester-website` (the connected Worker, or the build fails), and `not_found_handling: "404-page"` serves `404.html`. Real 301s for `/projects/`, `/writing/` and the old `/lab/` (to `/cases/`, including anything under it) come from `public/_redirects`. `src/lib/deploy-config.test.ts` guards all three.
- `_source-images/` (photo originals/zips) is gitignored — only the optimized copies in `public/uploads/` ship.

## Current state & next steps
Built and **deployed live** at https://simonkuester.com. Everything below is shipped:
- **June 2026 redesign** — interactive blob-field home cover, inner-page paint splotches, cross-fade transitions.
- **Nav + theme polish (2026-06-27)** — dropped the redundant Home nav item (the wordmark links home); wordmark is now bold (700), larger (1.25rem) Cormorant serif (the 700 weight is imported in `global.css`); **accent changed from cool blue to warm terracotta** to match the warm palette: `--accent` `#A0522D` (light) / `#DDA07C` (dark) in `global.css`.
- **Content is real** — About page fully written (`about.astro`: Genix roles, education, origin story, focus areas, outside work); **2 real projects** (`ai-detection-engineering-platform`, `strongdm-argus-integration`, cover images in `public/uploads/`); **first real blog post** (`building-this-site.md`); the old sample posts/projects are gone.
- **Real links/assets** — LinkedIn is the real URL (Footer + `contact.astro`); `public/resume.pdf` is the real resume (~150KB, 1 page; refreshed Nov 2026 to lead with identity/PAM/NHI work). (The header has no LinkedIn link by design — just wordmark + nav + theme toggle.)
- **Security/infra** — HTTPS enforced + HSTS; `security.txt` at `public/.well-known/`.

Always keep `test:unit` + `test:e2e` green and `npm run build` clean before pushing (pushing `main` ships to prod).

**November 2026 refresh:** dependencies updated (npm audit clean), the inner pages redesigned (see above), and a second post (`identity-week-america-2026.md`, Identity Week America, Sep 2026, photos in `public/uploads/identity-week-2026/`). Job title on the site and in `public/resume.pdf` is **"Cybersecurity Engineer"** since December 2026 (Associate from March to December 2026, intern before that) (its editable source is an untracked `Simon_Kuester_Resume.docx` in the repo root; never commit it). Next after the site: updating Simon's LinkedIn profile.

**Weekly posts (set up 2026-11-25):** a scheduled task in the Claude desktop app (`weekly-blog-post-draft`, Mondays 9 AM, stored under `~/.claude/scheduled-tasks/weekly-blog-post-draft/SKILL.md`) drafts one short post in Simon's voice on an IAM / PAM / non-human-identity / AI-security topic, saves it as `draft: true` in `src/content/posts/`, and hands it to him in chat. It never commits or publishes until he says "publish it" in that session. Rules it follows: his copy voice (no em-dashes, contractions, plain), no invented personal experiences, only public work details (no internal Genix figures). If a draft is still waiting, it reminds him instead of writing another.

**Cases (hidden since 2026-12-21: its case is an unannounced draft, so it's off the menus and `/cases/` and `/lab/` lead to Work; it still has the old design) (2026-12-16; replaced "Lab", which had been live as "coming soon" for a day):** Cases is its own section with a tab (About, Work, Cases, Contact). A **case** takes one real incident from the last 3 years that is mostly about identity, PAM or non-human identities and works through it **from the defender's side** in Simon's own test environment on free or cheap tools. It is told in **four weekly parts**: (1) what happened, from public sources; (2) would my tenant have the same weak spots (a test tenant plus read-only checks); (3) the fix, with the same checks coming back clean; (4) how you'd notice (the logs and an alert). (The first plan that day had "rebuild the weakness / run the technique" as parts 2 and 3; Simon replaced it with the defender-side format, so write cases as hardening, audit and detection work, not attack walk-throughs.) Rules: state only publicly sourced facts about real companies (link the source), never invent anything Simon did or found, and no part without the work behind it. Content: `src/content/cases/<slug>.md` (the overview as the body, plus `summary`, the planned `parts`, one flat colour per part in `colours`, and optional `goal`, `wins`, `question`, `picture`) and `src/content/case-parts/<slug>.md` (one written part; `case` is the case's number, `part` its number within the case; a quote block in the write-up is the one key finding and gets a blob). **How a part is told (Simon picked it 2026-12-16):** part 1 is a story on an architecture picture you step through (`src/components/cases/Story.astro`): the picture on the left, and for each moment a plain account, a short fact sheet (term and what's known, including what isn't published and which lab checks look at it), the report's exact words where there are some, and links to the sources. The moments, sources and small print live in the part's frontmatter (`moments`, `sources`, `before`, `note`); `diagram` picks the picture, which is hand-drawn SVG in `src/lib/diagrams/<case>.ts`, drawn wide and tall (phones step through slices of the tall one). The build fails if a moment names no source or one the part doesn't list. Parts 2 and 3 can draw my own test tenant with an "As it was / With the fix" switch (`TenantChecks.astro`, from the part's `tenant` field): only real check results go there. The step rules are in `src/lib/story.ts`. A part file starts with its case's name (`midnight-blizzard-what-happened.md`) and its address leaves it off (`/cases/midnight-blizzard/what-happened/`). The mockups the format was picked from are in `.superpowers/mockups/cases/` (`a2.html`). Pages: `/cases/` (the list), `/cases/<case>/` (overview, picture, goal, parts), `/cases/<case>/<part>/` (no side column). `src/lib/cases.ts` holds the pure rules (what's visible, a case's plan, colours); `src/lib/cases-content.ts` loads content and **shows drafts only in `npm run dev`**, so a draft case can be viewed locally in full while the built site never contains it. The Cases tab (header, footer, home cover) and the `/cases/` page appear only once a case is published or announced; with neither, `/cases/` sends visitors to Work (a meta refresh from the page itself, so `public/_redirects` must have no `/cases` rule). **Old address:** `/lab/` and anything under it 301 to `/cases/` (`public/_redirects`, plus `'/lab': '/cases/'` in `astro.config.mjs` so the built site has a fallback page); `deploy-config.test.ts` guards both. **Coming soon:** a draft case with `announce: true` ("Show as coming soon" in `/admin`) is listed on the built site's `/cases/` as a plain row (title, summary, empty dots, "Coming soon" / "After that"): a `div`, not a link, with no hover reaction, and no case or part pages are built for it. That is the only thing a draft can show on the live site (`announcedCases()` in `cases.ts`). To start a case for real: set its `draft: false` (and the part's) and the row becomes a link. Look: flat blobs of colour (`.blob`, `.sweep`, `.pop`, `.trail` in `global.css`) that change shape when their row is hovered, and travel between Cases pages via named view transitions (`case-blob`). No gradients, glows or new typefaces here: Simon rejected those outright. The same title highlight runs on the Work page's rows (`article.row.moves`; the whole row is the link, and the rows share out the Work ball's two colours via `mixHex`/`sectionEnds` in `sections.ts`). **Case 1** is Microsoft's Midnight Blizzard breach (disclosed January 2024), `src/content/cases/midnight-blizzard.md`, an announced draft; part 1 is written as a draft (`src/content/case-parts/midnight-blizzard-what-happened.md`) from the story beats in `INCIDENT.md`; its lab work and sourced timeline live in the gitignored `_lab/cases/midnight-blizzard/` (`INCIDENT.md`). `src/components/cases/LeftoverAccess.astro` is a picture with a "Try it" switch from the earlier idea: no case uses it, it is kept as the approved pattern for an interactive case picture. `tests/e2e/cases.spec.ts` and `tests/e2e/cases-content.ts` read the content files on disk, so the tests adapt as things are published. `/admin` has "Cases" and "Case parts". The `_lab/` workbench is gitignored (raw logs hold tenant IDs and emails). Parked there, not deleted: the two old Lab seasons and the draft step (`_lab/parked/seasons/`: an offboarding season that leaned on a 2021 incident, and a vault placeholder) and the earlier guest-to-member draft (`_lab/parked/`). The design doc `docs/superpowers/specs/2026-12-15-lab-notes-design.md` describes the first Lab version and is out of date. Research: `reports/Weekly portfolio content ideas.md` (gitignored). Run e2e with `--workers=2` if the local preview server gets overloaded, and stop any dev server on :4321 first (it would show drafts).

**Smoothness pass (2026-12-15, from an independent review; before/after page kept locally in `.superpowers/mockups/review/`):** things that look like accidents if undone.
- These were for the old header and layout, which only Cases still uses: the `.nav-dot` is absolutely positioned so labels never shift; leaving from more than 120px down sets `html.vt-far`, which turns its moving parts off; `scrollbar-gutter: stable` on those pages.
- A click on a link to the page you're already on is caught in the capture phase and only scrolls to the top. Don't do that with `preventDefault()` on `astro:before-preparation`: Astro answers that with a full browser reload.
- **Titles:** browser tab titles are `Page | Simon Kuester` (no long dash). The 404 has links to home and Work. Tests for the old header and footer are skipped until a case is published or announced; to try them, set `announce: true` on a case for a moment.
- Tests: `tests/e2e/polish.spec.ts`; `responsive.spec.ts` also covers 320 and 430px and waits for the header intro.

**Adding content:** a project is `src/content/projects/<slug>.md`, a post is `src/content/posts/<slug>.md` (fields per `src/content.config.ts`; posts can set `coverImage` + `coverAlt`). Put images in `public/uploads/` with hyphenated filenames (the StrongDM cover's space in `strongdm logo.png` is a known wart). Or use `/admin`.

**LAUNCH-READINESS CHECKLIST (before announcing on LinkedIn):**
- [x] **OG image** — `public/og.jpg`, from the new Home (Dec 2026).
- [ ] **Visual QA** — dark (default) + light toggle, desktop + mobile, across home/about/work/contact and a post + project. (e2e covers no-horizontal-scroll at 360/768/1280.)
- [ ] **Proofread** — known typo in `building-this-site.md`: "what I found when I **scanned performed** a security scan" (drop "scanned"). Skim every lede/post once.
- [ ] **Security review** — run the checklist below.

**SECURITY CHECKLIST (Simon runs this before launch):**
- [ ] `npm audit` — dependency vulnerabilities.
- [ ] **Secret scan** — no secrets/keys/tokens in the working tree OR `git log` history (`.env`, API tokens, the GitHub OAuth App secret, Cloudflare API tokens). The OAuth secret must live only in the `sveltia-cms-auth` Worker, never in this repo.
- [ ] **Live security headers** — confirm HSTS present + HTTP→HTTPS redirect; CSP, `Referrer-Policy`, `Permissions-Policy` and `X-Frame-Options` come from `src/lib/headers.mjs`; `nosniff` and HSTS are set in Cloudflare.
- [ ] **`security.txt`** — `Contact:` correct and `Expires:` not in the past.
- [ ] **CMS/admin** — `/admin` (Sveltia) is publicly reachable but writes require GitHub OAuth via the worker; confirm the OAuth App callback + scopes are minimal and the worker secret is set; no tokens should reach the client.
- [ ] **Drafts** — no `draft: true` content exposed; nothing sensitive published.

## Specs & plans
- Original build: `docs/superpowers/specs/2026-06-26-personal-website-design.md`, `docs/superpowers/plans/2026-06-26-simonkuester-website.md`.
- Home redesign: `docs/superpowers/specs/2026-06-26-home-redesign-design.md`, `docs/superpowers/plans/2026-06-26-home-redesign.md`.

## Conventions
Conventional Commits. Keep tests green (`test:unit` + `test:e2e`) and `npm run build` clean before pushing. Pushing `main` ships to production — verify locally first.
