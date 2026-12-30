# i18n Rollout — Progress & Resume Notes

Multi-language support is being added across the app. This file is the
handoff point for resuming the work in a fresh session. All work described
here is **uncommitted** (see `git status`).

## How the system works

- `src/lib/i18n/locales.ts` — the 12 supported locales: `en` (default), `de`,
  `fr`, `zh`, `es`, `ar` (rtl), `pt-BR`, `ja`, `tr`, `ko`, `ru`, `ms`.
- `src/lib/i18n/dictionaries/*` — the shared/core dictionary (nav, footer,
  common UI strings), one file per locale, all 12 present.
- `src/lib/i18n/pages/<page>/*` — page-scoped dictionaries, kept separate
  from the core dictionary so a page's copy doesn't bloat the shared file.
  Each page folder has an `index.ts` exporting `pageDictionaries` plus one
  file per translated locale.
- `src/context/LanguageContext.tsx` — `LanguageProvider` (wraps the app in
  `src/app/layout.tsx`), `useLanguage()` (gives `locale`, `t()`, `setLocale`),
  and `usePageDict(pageDictionaries)` for page-scoped strings. Locale choice
  persists in the `boz_locale` cookie; `setLocale` also updates
  `<html lang/dir>` for RTL (Arabic).

To wire a new page: add `src/lib/i18n/pages/<page>/en.ts` (+ `index.ts`
exporting `pageDictionaries`), call `usePageDict(pageDictionaries)` in the
client component, replace hardcoded strings with lookups, then backfill the
other 11 locale files.

## Status by page dictionary (locale coverage)

Full = all 12 locales present and the dict is imported/used by a component.

| Page dict | Locales present | Wired into a component? |
|---|---|---|
| core `dictionaries/` | 12/12 (full) | yes (Navbar, Footer, Hero, etc.) |
| `cart` | 12/12 (full) | yes |
| `creators` | 12/12 (full) | yes |
| `eventProspectus` | 12/12 (full) | yes |
| `judgeDashboard` | 12/12 (full) | yes |
| `onlineFestival` | 12/12 (full) | yes |
| `resetPassword` | 12/12 (full) | yes |
| `testimonials` | 12/12 (full) | yes |
| `festivalCheckout` | 12/12 (full) | yes |
| `festivalVoteWatch` | 12/12 (full) | yes |
| `festivalsListing` | 12/12 (full) | yes |
| `projectsListing` | 12/12 (full) | yes |
| `buyAndSell` | 12/12 (full) | yes |
| `howItWorks` | 12/12 (full) | yes |
| `marketing` | 12/12 (full) | yes |
| `projectDetail` | 12/12 (full) | yes |
| `festivalDetail` | 12/12 (full) | yes |
| `terms` | 12/12 (full) | yes |

Every item below is done. `index.ts` files (exporting `pageDictionaries` and
re-exporting `Dict`) now exist for every page dict, including `terms`.
`npx tsc --noEmit` passes clean across the whole project as of this pass.
Every page dict is now wired into its component(s).

## What's left to do

1. ~~Finish translations for pages already wired but English-only~~ — done:
   `festivalCheckout` and `festivalVoteWatch` are now 12/12.

2. ~~Backfill missing locales for dicts that are partially translated but
   already used elsewhere~~ — done: `festivalsListing`, `projectsListing`,
   `buyAndSell`, `howItWorks`, `marketing`, `projectDetail`,
   `festivalDetail` are now all 12/12.

   `terms` (13 legal documents, ~1030 lines) is now also 12/12 — translated
   and wired (see item 3 below). It was machine-translated, NOT legally
   reviewed — flag this to whoever owns Legal/Compliance before treating
   any non-English version as authoritative. English should remain the
   reference text until reviewed.

3. ~~Wire up pages that have dictionaries prepared but no component uses
   them yet~~ — done for all seven:
   - `howItWorks` → `src/app/how-it-works/HowItWorksClient.tsx` — wired.
   - `marketing` → `src/app/marketing/GrowWithBOZClient.tsx` — wired (this
     is a standalone marketing page under `src/app/marketing/`, separate
     from the homepage; the homepage's `Features.tsx`/`Pricing.tsx` etc.
     were NOT touched and still use hardcoded strings — out of scope here).
   - `festivalDetail` → all 19 components under
     `src/app/festivals/[slug]/components/` — wired, except
     `FestivalAbout.tsx` (renders only dynamic `fest.description`, no
     static copy to translate — matches the dict's empty `about: {}`) and
     `FestivalNav.tsx` (receives already-translated tab labels as props
     from `FestivalPageClient.tsx`, doesn't need its own hook).
   - `buyAndSell` → all 6 components under `src/app/buy-and-sell/components/`
     — wired.
   - `projectsListing` → all 7 components under `src/app/projects/components/`
     (excluding `UploadProjectClient.tsx`, which belongs to `projectDetail`)
     — wired. Also converted `src/app/projects/page.tsx` metadata to
     `generateMetadata()` + `pickPageDict`, matching the established
     pattern in `src/app/judge-dashboard/page.tsx`, `src/app/cart/page.tsx`,
     etc.
   - `projectDetail` → `src/app/projects/components/UploadProjectClient.tsx`
     (`upload` key) and `src/app/projects/[slug]/components/ProjectPageClient.tsx`
     (`detail` key) — wired. Two labels ("Produced By"/"Submitted By" in
     `ProjectPageClient.tsx`) were left hardcoded — no matching dict key
     exists and none was invented; add `detail.producedBy`/`detail.submittedBy`
     keys (+ 11 locale backfills) if these should be translated too.
   - `festivalsListing` → all 7 components under `src/app/festivals/components/`
     — wired.

   - `terms` → `src/components/TermsClient.tsx` — wired. This one required
     more than a string swap: the component previously sourced document
     content from a separate static `src/lib/termsData.ts` +
     `termsData.json` (14 documents, English-only, no locale awareness).
     Rewrote it to source all translatable text (title/description/
     searchTags/lastUpdated/body per document, category titles/
     descriptions) from `t = usePageDict(pageDictionaries)`, keeping only
     structural, non-translatable data (slug→category grouping, slug→icon
     name) as local constants (`CATEGORY_STRUCTURE`, `ICON_NAMES` in
     `TermsClient.tsx`). `termsData.ts`/`termsData.json` are now unused —
     nothing else imports them; safe to delete once someone confirms
     nothing external depends on them. Also converted
     `src/app/terms/page.tsx` metadata to `generateMetadata()` +
     `pickPageDict`, matching the same pattern as the other pages.

   `npx tsc --noEmit` is clean across the whole project after this wiring
   pass. **Not yet done: browser verification.** No page was checked in an
   actual browser this session (language switcher, RTL layout for Arabic,
   visual regressions) — see item 5.

4. **Components/pages not yet touched by i18n at all** — the homepage
   marketing sections (`src/components/Features.tsx`, `Pricing.tsx`, etc.,
   as distinct from `src/app/marketing/` which is now wired),
   `src/app/festivals/submission-checkout/**`, and any organizer/creator
   dashboard pages not in the modified-files list still have hardcoded
   English strings.

5. **Housekeeping:**
   - Nothing has been committed yet — `src/lib/i18n/`,
     `src/context/LanguageContext.tsx`, and all the modified files under
     `src/app/` and `src/components/` are still untracked/unstaged.
   - `.claude/settings.local.json` and `public/Submission Buttons/debug.log`
     are also untracked/stray — decide whether to commit, ignore, or delete
     before committing the i18n work.
   - No language switcher UI was verified in this session (Navbar.tsx was
     modified — confirm the locale picker renders and `setLocale` fires
     correctly; not yet tested in a browser).

## Suggested next step for resuming

Items 1, 2, and 3 are fully done — every page dict, including `terms`, is
12/12 and wired into its component(s), and `tsc --noEmit` is clean across
the whole project. Nothing has been verified in a browser this entire
rollout, so that's the highest-value next step: run the dev server, switch
languages via the Navbar picker, and click through each newly-wired page
(buy-and-sell, festivals listing + detail, projects listing + detail +
upload, how-it-works, marketing, terms/legal hub) in at least one
non-English locale and in Arabic (RTL) specifically — watch for layout
breaks, missing interpolation, or values rendering as
`undefined`/`[object Object]`. Also get `terms`'s machine translation in
front of whoever owns Legal/Compliance before it's treated as authoritative
in any language other than English.
