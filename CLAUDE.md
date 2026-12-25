# CLAUDE.md — Developer Reference

This file documents the internal architecture of the Prabhananda Cup 4th Edition codebase for AI assistants and developers working in this repo.

---

## Codebase Map

```
prabhananda-cup-4th-edition/
├── index.html                    # Vite HTML entry point
├── vite.config.ts                # Vite config: React plugin, Tailwind plugin, path alias (@)
├── tsconfig.json                 # TypeScript config (bundler module resolution; no "strict" flag)
├── package.json                  # Scripts: dev, build, lint (tsc --noEmit), seed, test (Playwright)
├── vercel.json                   # SPA rewrite rule + security headers
├── metadata.json                 # App metadata for AI Studio integration
├── firebase.json                 # Firebase CLI config: database rules file, email/password auth (emulators)
├── database.rules.json           # Realtime Database security rules (public read, auth required to write)
├── .firebaserc                   # Firebase CLI project alias
├── .env.example                  # Template for .env.local (VITE_* variables)
├── playwright.config.ts          # Playwright config: tests/ on Chromium, starts `npm run dev` on :3000
├── DESIGN.md                     # Design notes for the UI
├── .github/workflows/deploy.yml  # CI: npm ci, lint, build, then Vercel preview / production deploy
├── scripts/start-local.js        # `npm run start:local`: Firebase emulators + Vite dev server
├── tests/                        # Playwright specs (see "Tests and Harness" section)
│
└── src/
    ├── main.tsx                  # React root: mounts <App /> into #root
    ├── App.tsx                   # Root component: wraps AppContent in ErrorBoundary, MotionConfig
    │                             #   and AppProvider; controls showAdmin state; renders all sections
    ├── AppContext.tsx             # React context: owns all client state (teams, fixtures, sponsors,
    │                             #   tournamentMeta, heroContent, venueInfo, socialLinks, selectedMatchId,
    │                             #   adminUser) and the admin write actions; selectedMatchId lives in the
    │                             #   URL hash (#/match/<id>)
    ├── types.ts                  # Shared TypeScript interfaces (see Firebase Schema section)
    ├── data.ts                   # Static sample data: TEAMS, FIXTURES, SPONSORS, SOCIAL_LINKS arrays
    ├── index.css                 # Global CSS: Google Fonts @import (Inter, Space Grotesk), Tailwind v4 @import
    ├── vite-env.d.ts             # Vite env type declarations (ImportMeta.env)
    │
    ├── firebase.ts               # Firebase app init; exports isFirebaseConfigured, app, db (Realtime DB),
    │                             #   auth; optional emulator connection via VITE_USE_FIREBASE_EMULATOR
    │
    ├── services/
    │   ├── db.ts                 # All Firebase RTDB read/write helpers:
    │   │                         #   subscribeToTournamentData, updateMatch, addMatch,
    │   │                         #   deleteMatch, addEvent, updateEvent, deleteEvent,
    │   │                         #   upsertTeam, deleteTeam, upsertSponsor, deleteSponsor,
    │   │                         #   updateTournamentMeta, updateHeroContent, updateVenueInfo,
    │   │                         #   updateSocialLinks
    │   ├── auth.ts               # Firebase Auth helpers: signIn, signOut, onAuthChange
    │   └── gemini.ts             # generateMatchCommentary: client-side Gemini call (@google/genai)
    │
    ├── components/
    │   ├── Navbar.tsx            # Sticky top navigation with section anchor links
    │   ├── Hero.tsx              # Full-bleed hero with tournament title and badge
    │   ├── LiveMatch.tsx         # Live match card for the match with status LIVE
    │   ├── Fixtures.tsx          # Full fixture list grouped by status
    │   ├── Standings.tsx         # Group tables and top scorers, computed from fixtures (utils/standings.ts)
    │   ├── MatchDetailsModal.tsx # Match details dialog (events, stats, stream/highlights, AI preview);
    │   │                         #   open state is the #/match/<id> URL hash
    │   ├── MatchHighlights.tsx   # Highlights for FINISHED matches with YouTube embed
    │   ├── Teams.tsx             # Team grid with expandable roster cards
    │   ├── Sponsors.tsx          # Sponsor showcase grouped by tier
    │   ├── Location.tsx          # Venue info with Google Maps embed
    │   ├── Footer.tsx            # Footer with social links; gear icon triggers admin panel
    │   ├── ErrorBoundary.tsx     # Catches render errors around the app
    │   ├── admin/
    │   │   ├── AdminPanel.tsx    # Admin command center: sign-in form, then 7 tabs
    │   │   │                     #   (Tournament, Matches, Teams, Sponsors, Hero, Venue, Social Links)
    │   │   ├── SettingsForm.tsx  # Shared settings form used by the admin tabs
    │   │   ├── shared.tsx        # Admin helpers: useSaver, ErrorBanner, CARD class
    │   │   └── tabs/             # One file per admin tab: TournamentTab, MatchesTab, TeamsTab,
    │   │                         #   SponsorsTab, HeroTab, VenueTab, SocialLinksTab
    │   └── ui/                   # Shared UI primitives: Button, Dialog, Field, SectionHeading,
    │                             #   StatusBadge, TeamCrest
    │
    ├── seed/
    │   └── seedFirebase.ts       # Seed script: `npm run seed` (tsx --env-file=.env.local src/seed/seedFirebase.ts)
    │                             #   Writes data.ts content into Firebase. One-time use only.
    │
    └── utils/
        ├── firebaseTransform.ts  # Converts raw RTDB snapshots (objects keyed by id) into typed arrays/objects
        ├── payload.ts            # stripUndefined (RTDB rejects undefined) and buildStats (stat pair payloads)
        ├── standings.ts          # computeStandings, computeTopScorers
        └── writeGuard.ts         # assertWritable: blocks saves while sample data is on
```

---

## Firebase Schema

The Realtime Database root contains four top-level keys:

```
/
├── tournament/
│   ├── meta/          # TournamentMeta: name, edition, year, tagline, matchDay,
│   │                  #   startDate, endDate, officialPartner?, referee?, audioLanguage?
│   ├── hero/          # HeroContent: titleLine1, titleLine2, badgeText,
│   │                  #   subtitleText, backgroundImageUrl
│   ├── venue/         # VenueInfo: name, address, mapEmbedUrl, stadiumLabel
│   └── socialLinks/   # SocialLinks: facebook, instagram, x (URLs)
│
├── teams/
│   └── <teamId>/      # Team: id, name, logo, group
│       └── roster/    # stored as an object keyed by player id (array in the app)
│           └── <playerId>/   # Player: id, name, photo, position, bio
│
├── matches/
│   └── <matchId>/     # Match: id, homeTeamId, awayTeamId (resolved to Team objects on read,
│       │              #   see utils/firebaseTransform.ts), homeTeamName?, homeTeamTbd?,
│       │              #   awayTeamName?, awayTeamTbd?, homeScore, awayScore,
│       │              #   status (UPCOMING|LIVE|FINISHED), date, time, streamUrl?,
│       │              #   highlightsUrl?, aiCommentary?, stats?: { possession, shots, fouls }
│       └── events/   # stored as an object keyed by event id (array in the app)
│           └── <eventId>/    # PlayEvent: id, time, type (Goal|Yellow Card|Red Card|
│                             #   Substitution|Commentary), description, teamId?, playerId?
│
└── sponsors/
    └── <sponsorId>/   # Sponsor: id, name, logoUrl, tier (Title|Platinum|Gold),
                       #   websiteUrl
```

All IDs under `teams/`, `matches/`, and `sponsors/` match the `id` field stored inside the object.

---

## Data Flow

```
Admin tabs (components/admin/tabs/*)
  └─> AppContext.tsx action (e.g. updateMatch, addEvent); assertWritable() blocks saves in sample-data mode
        └─> services/db.ts helper (e.g. updateMatch, addEvent)
              └─> Firebase Realtime Database (RTDB)
                    └─> onValue listener in services/db.ts (subscribeToTournamentData)
                          └─> AppContext.tsx (state update via utils/firebaseTransform.ts)
                                └─> All subscribed components re-render
```

Key points:
- `subscribeToTournamentData` attaches a single `onValue` listener at the database root (`/`). Every change anywhere in the tree triggers a full snapshot callback. `AppContext` also attaches one error-only `onValue` on `/` to surface read errors.
- `AppContext` owns all client-side state. Components read from context; they never call Firebase directly.
- Sample data (`src/data.ts`) is served when Firebase is not configured or when the admin "Sample data" toggle is on (stored in localStorage as `useDummyData`). Otherwise the Firebase data is shown.
- The admin panel calls `AppContext` actions, which call `services/db.ts` write helpers. These require an authenticated Firebase session (`auth != null` per security rules).
- The Gemini AI commentary is generated client-side via `services/gemini.ts` (`@google/genai`) using `VITE_GEMINI_API_KEY`. It is used from the admin Matches tab and the match details dialog.

---

## How to Add a New Admin Panel Tab

The `AdminPanel.tsx` component renders a tab bar driven by the `TABS` array (currently seven tabs: Tournament, Matches, Teams, Sponsors, Hero, Venue, Social Links), each backed by a file in `components/admin/tabs/`. To add a new tab (e.g., "Teams Manager"):

1. Add a `tab` state to `AdminPanel` with a union type: `'matches' | 'teams'`.
2. Render a tab bar above the content area — one button per tab, styled consistently with the existing design language (`components/ui`, `DESIGN.md`).
3. Conditionally render the new tab's content based on `tab` state.
4. Wire the new tab's save/update actions to the appropriate `services/db.ts` helper (e.g., `upsertTeam`).
5. Read the relevant data from `useAppContext()` — teams, sponsors, etc. are already available in context.

---

## How to Add a New Configurable Field

Follow these four steps to add a new field (e.g., `broadcastChannel` to `TournamentMeta`):

**Step 1 — Add to the TypeScript type**

In `src/types.ts`, add the property to the relevant interface:

```typescript
export interface TournamentMeta {
  // ...existing fields...
  broadcastChannel?: string;
}
```

**Step 2 — Add to db.ts**

The existing `updateTournamentMeta` in `src/services/db.ts` uses a partial update, so no change is required there. If the field belongs to a different node, add a new helper following the same pattern.

**Step 3 — Expose in AppContext**

In `src/AppContext.tsx`, ensure the field flows from the raw Firebase snapshot through to the typed state. If `tournamentMeta` is already mapped, the new optional field will be included automatically since TypeScript allows extra keys in partial updates.

**Step 4 — Add to the admin tab and the display component**

- In the relevant admin tab component, add a labeled `<input>` or `<select>` and call the `db.ts` helper on change.
- In the display component that reads this field (e.g., `Hero.tsx`), read `tournamentMeta.broadcastChannel` from context and render it.

---

## Key Constraints

- **No SSR.** This is a pure client-side SPA. `vite.config.ts` does not configure SSR. `vercel.json` rewrites all paths to `index.html`. Do not add any server-side rendering or API routes.
- **All writes require Firebase Auth.** The database security rules reject any write from an unauthenticated client. The admin panel must complete `signIn` (via `services/auth.ts`) before calling any `db.ts` write helper.
- **The seed script is one-time only.** `npm run seed` writes the static data from `src/data.ts` to Firebase. Re-running it will overwrite any live edits made through the admin panel. Only run it against a fresh database or a dedicated staging project.
- **Environment variables must be prefixed `VITE_`.** Vite only exposes env vars with this prefix to the client bundle. All Firebase and Gemini credentials use this prefix. Never put secrets in `VITE_*` vars that should not be visible in the browser — Firebase keys and Gemini keys are intentionally client-exposed here.
- **`@` alias resolves to project root.** The Vite path alias `@` maps to the repository root (`.`), not `./src`. Imports such as `@/src/types` are valid.

---

## Tests and Harness

- **Playwright** is the test runner (`npm test`, `npm run test:debug`). `playwright.config.ts` sets `testDir: ./tests`, one worker, Chromium only, and a `webServer` that runs `npm run dev` on `http://localhost:3000` (`reuseExistingServer: false`, so port 3000 must be free).
- Specs in `tests/`: `app.spec.ts`, `ui.spec.ts`, `admin.spec.ts`, `data.spec.ts`, `livematch-logic.spec.ts`, `match-name-overrides.spec.ts`.
- **Harness:** `tests/harness/admin.html` + `admin.tsx` render `AdminPanel` inside `AppProvider` with a fake signed-in admin user and write actions that reject with `PERMISSION_DENIED`. It is served by the dev server only and is not part of the build.
- CI (`.github/workflows/deploy.yml`) runs `npm run lint` and `npm run build` but does not run the Playwright suite.

---

## DEPLOYMENT CHECKLIST — Complete These Before Going Live

Code is complete. `npm run lint` and `npm run build` pass. All remaining steps are infrastructure setup.

### Status legend: ✅ done | ⬜ todo

---

### A. Firebase Setup (console.firebase.google.com)

⬜ **A1** — Create new Firebase project (name it `prabhananda-cup` or similar)
⬜ **A2** — Enable **Realtime Database** → Start in test mode → choose region (asia-south1 recommended)
⬜ **A3** — Enable **Authentication** → Sign-in method → Email/Password → Enable
⬜ **A4** — Create admin user: Authentication → Users → Add user → set email + password
⬜ **A5** — Copy Web App config: Project Settings → Your apps → SDK setup → Config → copy the object
⬜ **A6** — Create `.env.local` in project root using `.env.example` as template, paste config values
⬜ **A7** — Set Security Rules in Realtime Database → Rules tab:
```json
{ "rules": { ".read": true, ".write": "auth != null" } }
```
⬜ **A8** — Run seed script ONCE: `npm run seed` (pushes `src/data.ts` → Firebase, one-time only)
⬜ **A9** — Test locally: `npm run dev` → open localhost:3000 → verify data loads from Firebase

---

### B. GitHub Repo Setup

⬜ **B1** — Create new GitHub repo at github.com (name: `prabhananda-cup-4th-edition`, public or private)
⬜ **B2** — In project root run:
```
git init
git add .
git commit -m "Initial production-ready release"
git remote add origin https://github.com/YOUR_USERNAME/prabhananda-cup-4th-edition.git
git push -u origin main
```
⬜ **B3** — Add GitHub Secrets (repo Settings → Secrets and variables → Actions → New repository secret):
  - `VITE_FIREBASE_API_KEY`
  - `VITE_FIREBASE_AUTH_DOMAIN`
  - `VITE_FIREBASE_DATABASE_URL`
  - `VITE_FIREBASE_PROJECT_ID`
  - `VITE_FIREBASE_STORAGE_BUCKET`
  - `VITE_FIREBASE_MESSAGING_SENDER_ID`
  - `VITE_FIREBASE_APP_ID`
  - `VITE_GEMINI_API_KEY`
  - `VERCEL_TOKEN` (get from vercel.com → Account Settings → Tokens)
  - `VERCEL_ORG_ID` (run `vercel whoami` after `vercel login`)
  - `VERCEL_PROJECT_ID` (created in step C3 below)

---

### C. Vercel Setup

⬜ **C1** — Log in: `vercel login` (browser auth)
⬜ **C2** — Link project: run `vercel` in project root → follow prompts → creates project on Vercel
⬜ **C3** — Get project ID: `vercel project ls` → copy Project ID → add as `VERCEL_PROJECT_ID` secret in GitHub
⬜ **C4** — Add all 8 `VITE_*` env vars in Vercel Dashboard → Project → Settings → Environment Variables
⬜ **C5** — Push to main → GitHub Actions runs → deploys to Vercel production URL automatically

---

### D. Verify End-to-End

⬜ **D1** — Visit production URL → data loads (teams, fixtures, sponsors)
⬜ **D2** — Click gear icon in footer → admin login with Firebase Auth credentials → all 7 tabs work
⬜ **D3** — Change a score in Matches tab → verify it updates live in another browser tab
⬜ **D4** — Change hero title in Hero tab → verify Hero section updates on the page

---

### MCP Servers (already configured in `.mcp.json`)

After approving `.mcp.json` in Claude Code, these are available:
- **github** MCP → Claude can create repos, push commits, manage PRs/issues directly
  - Requires: `GITHUB_PAT` env var set in Windows → `[System.Environment]::SetEnvironmentVariable("GITHUB_PAT", "ghp_...", "User")`
  - Get PAT: github.com → Settings → Developer settings → Personal access tokens → Fine-grained → scopes: `repo`, `read:org`
- **firebase** MCP (`firebase experimental:mcp`) → Claude can query/write RTDB, manage auth
  - Requires: `firebase login` run first (one-time browser auth)
- **vercel** CLI → deployed via `vercel --prod` bash command (no Vercel MCP server exists yet)
