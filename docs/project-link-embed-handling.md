# Project link / embed handling — issue & fix plan

## Summary

Creators can attach three kinds of external links to a project — a project
website, a trailer, and a main video/screener — through two different
upload paths:

- **No login** ("quick project" upload): `src/app/projects/components/UploadProjectClient.tsx`
  → `POST /api/v1/public/quick-project` (`src/app/api/v1/public/quick-project/route.ts`)
- **Logged in as creator**: `src/app/creator-dashboard/components/CreateProjectPanel.tsx`
  (create) and `src/app/creator-dashboard/components/MyProjectsPanel.tsx` (edit)
  → `PUT /api/v1/projects/[id]`

In both paths, the link is accepted as free text and stored as-is. Nothing
in the system restricts it to a supported video platform, even though the
UI placeholders suggest YouTube/Vimeo. This causes a broken experience on
the public project page for any link that isn't YouTube, Vimeo, or a raw
video-file URL.

## Where the link is collected

| Field | Where entered | Placeholder text | Validation |
|---|---|---|---|
| `mediaUrl` → `Project.mainProjectUrl` | `UploadProjectClient.tsx:611-617` (URL mode) | generic | none — free text |
| `projectWebsite` | `CreateProjectPanel.tsx:903`, `MyProjectsPanel.tsx:782` | `https://yourproject.com` | none |
| `trailerUrl` | `CreateProjectPanel.tsx:1708`, `MyProjectsPanel.tsx:1533` | "YouTube or Vimeo link (e.g. https://vimeo.com/...)" | none |
| `mainProjectUrl` / screener | `CreateProjectPanel.tsx:1768`, `MyProjectsPanel.tsx:1593` | "Vimeo password-protected link or direct URL" | none |

All of these are plain `<input type="url">` — the browser only checks that
the string is *syntactically* a URL, not that it points to a supported
domain or even uses `http(s)`.

## Where the link is stored

`prisma/schema.prisma` → `Project` model: `projectWebsite String?`,
`trailerUrl String?`, `mainProjectUrl String?`. No format constraint at
the database level.

Server-side validation (`src/lib/project-mapper.ts:56-60`,
`projectBodySchema`) types all three fields as `z.string().optional()` —
no `.url()` refinement, no protocol allowlist, no domain whitelist. The
public quick-project route's schema (`route.ts:30-45`) only requires
`mediaUrl: z.string().min(1)` (non-empty).

**Net effect: any string can be saved as a project link**, regardless of
which upload path was used or whether the user was logged in.

## Where it breaks: the public project page

`src/app/projects/[slug]/components/ProjectPageClient.tsx` has a
hand-rolled `getVideoEmbedUrl()` (lines 492-521) — no oEmbed library, no
`react-player`, just two regexes:

- YouTube URL → `type: "youtube"`, embed via `<iframe src="https://www.youtube.com/embed/...">`
- Vimeo URL → `type: "vimeo"`, embed via `<iframe src="https://player.vimeo.com/video/...">`
- **Anything else → `type: "direct"`, `embedUrl: url` (the raw, unmodified link)**

For both `mainProjectUrl` (lines 792-852) and `trailerUrl` (lines
1136-1208), the `"direct"` branch renders a plain HTML5
`<video src={embedUrl} controls autoPlay>` (lines 818-825, 1154-1162) — it
**assumes any non-YouTube/Vimeo link is a raw, directly playable video
file**.

### Concrete failure case

A creator pastes a Google Drive share link, a Dropbox link, a personal
website, or any page URL that isn't a raw `.mp4`/`.webm` file. The `<video>`
tag cannot render an HTML page, so the visitor sees a blank/broken video
box. There is no fallback — unlike `projectWebsite` and social links,
which do get a plain `<a>` button (lines 1351-1359, 1368-1378), the
trailer/main-video slots have no "open this link instead" option.

## Secondary issue: no scheme/sanitization check

The same free-form string is used directly in three sensitive contexts
with no protocol allowlist anywhere (client or server):

- `href={project.projectWebsite}` / `href={link.url}` (lines 1353, 1370)
- `iframe src={embedUrl}`
- `video src={embedUrl}`

Only `target="_blank" rel="noopener noreferrer"` is applied to the link
buttons, which mitigates tabnabbing but does **not** block a
`javascript:`-scheme value from being clickable or otherwise misused.

## Proposed fix (two parts)

### 1. Graceful fallback on the video/trailer slots

In `ProjectPageClient.tsx`, extend `getVideoEmbedUrl()` (or its call
sites) to distinguish three cases instead of two:

- `youtube` / `vimeo` → embed as today (iframe)
- Recognized direct video file (URL path ends in `.mp4`, `.webm`,
  `.ogg`, etc., or `Content-Type` is known) → `<video>` as today
- **Everything else → don't render `<video>`/`<iframe>` at all.** Show an
  "Open External Link" button (same pattern already used for
  `projectWebsite`/social links) that opens the URL in a new tab.

This removes the blank/broken player and gives the visitor a working way
to reach the creator's content regardless of platform.

### 2. Basic URL/scheme validation

Add a shared `isSafeExternalUrl(value: string)` helper (`http:`/`https:`
scheme only, reject `javascript:`, `data:`, etc.) and apply it:

- **At submission time** — in `project-mapper.ts`'s `projectBodySchema`
  (`.url()` refinement + protocol check) and in the public
  quick-project route's `bodySchema`, so bad values are rejected with a
  clear error instead of silently stored.
- **Defensively at render time** — before using the stored value in any
  `href`/`iframe src`/`video src`, so historical bad data already in the
  database can't be exploited even before a backfill/cleanup.

### Suggested order of work

1. Add `isSafeExternalUrl` helper (e.g. `src/lib/url-safety.ts`).
2. Wire it into `project-mapper.ts` and the quick-project route's Zod
   schemas (reject unsafe schemes at submission).
3. Update `ProjectPageClient.tsx`'s embed logic to add the third
   "open externally" fallback branch, and apply the same safety check
   defensively before rendering any stored link.
4. Manually test with: a YouTube link, a Vimeo link, a raw `.mp4` link,
   a Google Drive share link (should now show "Open External Link"
   instead of breaking), and a `javascript:alert(1)` payload (should be
   rejected/stripped).

## Status

Part 1 (graceful fallback) implemented:

- `ProjectPageClient.tsx`'s `getVideoEmbedUrl()` now returns a third type,
  `"external"`, for any link that is neither YouTube/Vimeo nor a recognized
  direct video file (`.mp4`/`.webm`/`.ogg`/`.ogv`/`.mov`/`.m4v`). Both the
  main project preview and the sidebar trailer ("Project Demo") block
  render a "View Project" button linking out to the URL instead of a
  broken `<video>` tag when the type is `"external"`. The public project
  page is already gated to `visibility === "public"` server-side
  (`src/app/projects/[slug]/page.tsx`), so this fallback only ever renders
  for public projects.
- Organizer-side `VimeoEmbedModal.tsx` (used by `OrgSubmissionsPanel` and
  `OrgDownloadApprovalsPanel`) now shows the same "View Project" fallback
  button for any non-Vimeo link instead of "This project doesn't have a
  viewable video link yet."
- The download-approval flow
  (`/api/v1/organizer/download-requests/[id]/download/route.ts`) now
  checks `isVimeoUrl()` before attempting Vimeo file resolution — for a
  project whose `mainProjectUrl` is a plain external link, it returns that
  link directly (`{ data: { url, external: true } }`), and the organizer's
  existing "Download" button (`OrgDownloadApprovalsPanel.tsx`) opens it in
  a new tab exactly as it does for a resolved Vimeo file.

Part 2 (URL/scheme validation) implemented:

- `src/lib/url-safety.ts` — shared `isSafeExternalUrl()` (must parse as a
  URL with `http:`/`https:` protocol; rejects `javascript:`, `data:`,
  malformed strings, empty/whitespace) and `safeExternalUrlOrNull()`.
- **Submission-time**: wired into `project-mapper.ts`'s `projectBodySchema`
  (`projectWebsite`, `trailerUrl`, `mainProjectUrl`, and each
  `socialLinkSchema.url`) and the quick-project route's `bodySchema`
  (`mediaUrl`) via zod `.refine()` — bad values are now rejected with a
  `VALIDATION_ERROR`/`ZodError` instead of being silently stored.
- **Render-time (defensive, for historical data)**: applied before use in
  every `href`/`iframe src`/`video src` sink found —
  `ProjectPageClient.tsx` (`getVideoEmbedUrl()` itself, plus the
  `projectWebsite` button and each social link), `VimeoEmbedModal.tsx`
  (organizer view), and `JudgeScoreFormPanel.tsx` (judge's "view media"
  link). The download-approval endpoint also checks it before ever
  returning a stored `mainProjectUrl` as a redirect target.
