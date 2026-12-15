# Lab notes series: design (short)

**Intent.** A weekly, season-based series where every episode ships a working, tested artifact (detection rule, script, config, test result) that Simon built and ran in his own labs. It sits beside the automated opinion post and exists to prove hands-on skill to hiring managers for entry-level cyber roles. Research: `reports/Weekly portfolio content ideas.md` (untracked).

**Goals.** Own content type with its own pages; listed on Work; drafts hidden everywhere; editable in `/admin`; episodes in RSS.
**Non-goals.** A GitHub repo or link (Simon: "decide later"; an optional `repo` field leaves room). Changing the opinion-post cadence.
**Anti-goals.** Anything that reads as filler or invented: no episode without a real artifact and real results. No new visual language: it must look like the rest of Work.

**Approaches.**
1. *Own collection `lab`, pages at `/lab/<slug>/`* (picked). Room for structured facts (season, episode, lab, technique, ships), clean URLs, separate CMS entry.
2. Posts with a `series` field. Less code, but the facts bloat the post schema and episodes mix with opinion pieces.
3. Tags only. Too weak: no ordering, no facts.

**Decided.**
- Schema: `title`, `date`, `summary`, `season`, `episode`, `lab` (string list), `technique` (optional string), `ships` (string), `repo` (optional URL), `tags`, `draft`.
- Work page: groups Projects, Lab notes, Writing. Lab rows show `S1 · E1` in the date column and `lab` joined by " · " under the summary; newest first.
- Episode page: same layout as a post; rail lists Season and episode, Date, Lab, Technique, Ships, Repo (if set), Reading time, then "All work".
- `/lab/` is part of the Work section (orange). Lab drafts are excluded from pages, Work and RSS. RSS merges posts and lab episodes by date.
- CMS: a "Lab notes" collection in `public/admin/config.yml`.

**Left to the builder.** Exact copy of labels; test details.
