# Prabhananda Cup 4th Edition

Official website for the **Prabhananda Cup 4th Edition** — an annual Under-16 football championship hosted by **Ramakrishna Mission Vidyalaya, Narendrapur**, West Bengal, India.

The site delivers live match scores, real-time updates via Firebase, AI-generated commentary powered by Gemini, and a full admin panel for tournament management — all from a fast, static React SPA.

---

## Current status (25 December 2026)

- **Live site:** <https://prabhananda-cup-4th-edition.vercel.app>
- **Firebase project:** `prabhananda-cup-4th-adc0d`
- **Deploys:** Vercel's Git integration deploys every push to `main` to production.
- **Security:** public sign-up is off, and only one admin account can write to the database (see [Live security settings](#live-security-settings)).
- **Open items:** see [Still to do](#still-to-do).

---

## Features

- **Live Scores** — Real-time scoreboard with automatic updates pushed to every connected client via Firebase Realtime Database
- **Match Timeline** — Per-match event feed (goals, cards, substitutions, commentary) updated live during play
- **Match Statistics** — Possession, shots, and fouls displayed for each match
- **Match Links** — Each match opens in a details view at a shareable `#/match/<id>` address; the browser Back button closes it
- **AI Commentary** — Gemini AI generates a short match write-up on demand (see the API key note below)
- **Fixtures & Results** — Full fixture list grouped as Live, Upcoming, Awaiting result (kickoff more than three hours ago with no result entered) and Results. An undecided or deleted team shows as TBD
- **Group Standings** — League tables per group and a top-scorers list, derived from finished matches. Matches between teams of different groups do not count, and once any team has a group, teams without one are left out. Top scorers need a player chosen on each goal event
- **Match Highlights** — Embedded YouTube highlights for completed matches
- **Team Rosters** — Squad cards with player photos, positions, and bios
- **Sponsor Showcase** — Tiered sponsor display (Title / Platinum / Gold) with links
- **Venue Information** — Stadium details with embedded Google Maps
- **Admin Panel** — Sign-in protected command center (Firebase Auth) with seven tabs: Tournament, Matches (scores, status, add/edit/delete matches, events and AI commentary), Teams (teams and players), Sponsors, Hero, Venue, and Social Links. Changes are written to Firebase and pushed to every open visitor
- **Animated UI** — Smooth transitions and entrance animations via Motion (Framer Motion v12)
- **Fully Responsive** — Mobile-first design built with Tailwind CSS 4

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + TypeScript |
| Build Tool | Vite 6 |
| Styling | Tailwind CSS 4 |
| Animation | Motion (Framer Motion v12) |
| Database | Firebase Realtime Database |
| Auth | Firebase Authentication (Email/Password) |
| AI | Google Gemini via `@google/genai` |
| Icons | Lucide React |
| Deployment | Vercel |

---

## Running Without Firebase (Demo Mode)

You do **not** need a Firebase account to preview the app. Without any environment variables set, the site loads instantly with built-in dummy data — all teams, fixtures, match events, sponsors, and venue info are pre-populated from `src/data.ts`.

```bash
git clone https://github.com/<your-org>/prabhananda-cup-4th-edition.git
cd prabhananda-cup-4th-edition
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The full UI will render with sample data. The admin panel login will not work in demo mode (Firebase Auth is required for writes).

> When Firebase **is** configured, the app switches automatically to live data from the database and **no sample data is shown**. Sample data is only used when Firebase is not configured, or when an admin turns on the "Sample data" toggle in the admin panel (this preference is stored in the browser's localStorage). No code changes needed — just add the `.env.local` file described below.

---

## Connecting to Firebase

### Step 1 — Create a Firebase project

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and click **Add project**.
2. Give it a name (e.g. `prabhananda-cup`) and follow the prompts. You can disable Google Analytics.

### Step 2 — Enable Realtime Database

1. In the left sidebar go to **Build > Realtime Database** and click **Create Database**.
2. Choose a region — **asia-south1 (Mumbai)** is recommended for India.
3. Start in **locked mode** (you will update the rules in Step 5).

### Step 3 — Enable Authentication

1. In the left sidebar go to **Build > Authentication > Sign-in method**.
2. Click **Email/Password** and toggle it **Enabled**. Save.
3. Go to the **Users** tab and click **Add user**. Enter the email and password you want to use for the admin panel. Save these credentials — you'll need them to log in.
4. Go to **Settings > User actions**, untick **Enable create (sign-up)** and save. Otherwise anyone can create an account.

### Step 4 — Get your Web App config

1. In the left sidebar click the gear icon → **Project Settings**.
2. Scroll down to **Your apps** and click **Add app > Web** (the `</>` icon).
3. Register the app (any nickname is fine). You do **not** need Firebase Hosting.
4. Copy the `firebaseConfig` object that appears. It will look like:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project.firebaseapp.com",
  databaseURL: "https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "your-project",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abc123..."
};
```

### Step 5 — Set database security rules

1. In the left sidebar go to **Build > Realtime Database > Rules**.
2. Replace the contents with:

```json
{
  "rules": {
    ".read": true,
    ".write": "auth != null"
  }
}
```

3. Click **Publish**. Anyone can read tournament data, and any signed-in account can write, which is why sign-up must be off (Step 3).

The deployed project uses a stricter write rule from `database.rules.json`: only the listed admin account ID may write. To add an admin, add their User UID to that rule and run `firebase deploy --only database --project <project-id>`. Local emulators use `database.rules.emulator.json`.

### Step 6 — Create `.env.local`

In the project root, copy the example file and fill in your values:

```bash
cp .env.example .env.local
```

Open `.env.local` and paste your Firebase config values:

```env
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789012
VITE_FIREBASE_APP_ID=1:123456789012:web:abc123...
VITE_GEMINI_API_KEY=AIzaSy...
```

> Get your Gemini API key from [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey). It is optional — without it, the AI commentary feature returns an error.
>
> **Security note:** Gemini calls are made from the browser (`@google/genai`), so `VITE_GEMINI_API_KEY` is embedded in the built JavaScript and is visible to anyone who visits the site. Restrict the key in Google Cloud (HTTP referrer restriction and an API restriction to the Generative Language API) and set a spending limit. The Firebase config values are public by design; the security rules, not the key, protect the data.

### Step 7 — Seed the database

Run the seed script **once** to push the initial teams, fixtures, and sponsors into Firebase:

```bash
npm run seed
```

> **Important:** Only run this once against a fresh database. It replaces everything in the database, including data edited through the admin panel.
>
> The seed script does not sign in, so a database that requires `auth != null` to write (or is in locked mode) rejects it. It cannot be used against the live project; add data through the admin panel there.

### Step 8 — Start the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app will now load data from Firebase in real time. To verify it is working, click the gear icon in the footer, log in with the admin credentials from Step 3, and update a match score — you should see it change live in another browser tab.

---

## Local development with Firebase Emulator

For safe local development that never touches your production database, use the Firebase Emulator Suite. The repository includes a convenience script that starts the emulator and the dev server together.

1. Copy the example env and enable the emulator flag:

```bash
copy .env.example .env.local
# edit .env.local: fill in VITE_FIREBASE_API_KEY and VITE_FIREBASE_DATABASE_URL
# (the app only connects to Firebase when both are set) and add VITE_USE_FIREBASE_EMULATOR=true
```

2. Start the emulator + dev server:

```bash
npm run start:local
```

This runs the Realtime Database emulator on `localhost:9000` and Auth on `http://localhost:9099`, then launches the Vite dev server. Works on Windows and Unix shells.

---

## Vercel Deployment

**1. Push to GitHub**

Ensure your code is pushed to a GitHub repository.

**2. Connect the repo on Vercel**

- Go to [vercel.com](https://vercel.com), click **Add New > Project**, and import your GitHub repository.
- Vercel will auto-detect the Vite framework. No build settings need to be changed.

**3. Add environment variables**

In your Vercel project, go to **Settings > Environment Variables** and add all eight `VITE_*` variables listed in the [Environment Variables](#environment-variables) section. Set them for the **Production**, **Preview**, and **Development** environments.

**4. Deploy**

Click **Deploy**. Subsequent pushes to `main` will trigger automatic production deployments. Pull requests will generate preview deployments.

---

## GitHub Actions CI/CD

The workflow at `.github/workflows/deploy.yml` is meant to type-check, build, and deploy the project on every push to `main` and every pull request targeting `main`. It failed on its last checked runs (June 2026), probably because the `VERCEL_*` secrets are not set in the repository. Production is deployed by Vercel's Git integration regardless. The workflow does not run the Playwright tests.

Add the following secrets to your GitHub repository under **Settings > Secrets and variables > Actions**:

| Secret | Description |
|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain |
| `VITE_FIREBASE_DATABASE_URL` | Firebase Realtime Database URL |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Cloud Messaging sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase app ID |
| `VITE_GEMINI_API_KEY` | Google Gemini API key |
| `VERCEL_TOKEN` | Vercel personal access token (from vercel.com/account/tokens) |
| `VERCEL_ORG_ID` | Your Vercel team/org ID (from `.vercel/project.json` after running `vercel link`) |
| `VERCEL_PROJECT_ID` | Your Vercel project ID (from `.vercel/project.json`) |

To obtain `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`, run `npx vercel link` locally in the project directory once. The values are written to `.vercel/project.json`.

---

## Admin Panel

The admin panel allows authorized users to manage the tournament in real time.

**Accessing the panel:**

1. Open the live site in a browser.
2. Scroll to the footer and click the small **gear icon** in the bottom-right area of the footer.
3. Enter the credentials for the Firebase Auth admin user you created during Step 3 of the Firebase setup.

**What you can do:**

The panel has seven tabs:

- **Tournament** — name, edition, year, dates, and other tournament metadata
- **Matches** — change match status (Upcoming / Live / Finished), update scores, add/edit/delete matches, add/edit/delete match events (goals, cards, substitutions, commentary), and generate or save AI commentary
- **Teams** — add/edit/delete teams and their players
- **Sponsors** — add/edit/delete sponsors and their tiers
- **Hero** — hero title, badge, subtitle, and background image
- **Venue** — venue name, address, map embed, and stadium label
- **Social Links** — Facebook, Instagram, and X URLs

The panel also has a "Sample data" toggle (see Demo Mode above).

All changes write directly to Firebase and are broadcast in real time to every visitor currently on the site.

---

## Live security settings

Applied to the live Firebase project on 25 December 2026:

| Setting | Value |
|---|---|
| Authentication > Settings > User actions > Enable create (sign-up) | Off |
| Sign-in providers | Email/Password only |
| Realtime Database read | Public |
| Realtime Database write | One admin account ID, as in `database.rules.json` |

- **Add an admin:** create the user in **Authentication > Users**, add their User UID to the `.write` rule in `database.rules.json`, then run `firebase deploy --only database --project prabhananda-cup-4th-adc0d`.
- **Deploy rules with `--only database`.** `firebase.json` also holds Authentication settings, which a full `firebase deploy` would apply.
- **Local emulators** use `firebase.emulator.json` and `database.rules.emulator.json`, where any signed-in test account can write.

---

## Tests

```bash
npx playwright install chromium   # first time only
npm run lint                      # type check
npm test                          # Playwright; port 3000 must be free
```

The tests run on sample data. `tests/harness/admin.html` renders the admin panel with a fake admin for layout and error tests; it is not part of the build.

---

## What changed in the December 2026 makeover

- Removed invented content: made-up summaries, statistics, referee and partner names, a fake recording badge and placeholder video links. Missing information now says so.
- Fixed lost team names and rosters, failing saves and a retired Gemini model (now `gemini-3.8-flash`). Failed saves show an error.
- Redesigned for phones, with shareable match links and a working Back button. Design notes are in `DESIGN.md`.
- Added standings, top scorers, editing of match events and players, and confirmation before deleting.
- Removed from the admin panel: the text preview on the Hero tab and the label over the map preview.
- Smaller images, a favicon and removal of unused code and packages.

---

## Still to do

- [ ] Sign in to the live admin panel, change something and save, to confirm the new write rule accepts the admin account.
- [ ] Enter results for the July 2026 matches.
- [ ] Give the remaining teams a group.
- [ ] Choose the home team again for match 4.
- [ ] Replace the sponsor logo that does not load (Swami Vivekananda Institute of Science & Technology).
- [ ] Replace stock-photo team logos with school crests.
- [ ] Update the header badge, which still reads "Match day 01 — Upcoming".
- [ ] Restrict the Gemini API key if the live site uses one.
- [ ] Confirm photo consent for the under-16 players.
- [ ] Fix or remove the GitHub Actions deploy workflow.
- [ ] A match's detail window still says "Upcoming" after its date has passed.

Not yet tried against the live project: admin sign-in and saving, a Gemini request, the Share button and `npm run start:local`.

---

## Environment Variables

Create a `.env.local` file at the project root with the following keys:

| Variable | Description | Example |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase Web API key | `AIzaSy...` |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Auth domain | `your-project.firebaseapp.com` |
| `VITE_FIREBASE_DATABASE_URL` | Realtime Database URL | `https://your-project-default-rtdb.firebaseio.com` |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID | `your-project` |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase Storage bucket | `your-project.appspot.com` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Cloud Messaging sender ID | `123456789012` |
| `VITE_FIREBASE_APP_ID` | Firebase app ID | `1:123456789012:web:abc...` |
| `VITE_GEMINI_API_KEY` | Google AI Studio API key | `AIzaSy...` |

All variables are prefixed with `VITE_` so Vite injects them into the client bundle at build time. Never commit `.env.local` to source control.

---

## License

All rights reserved. Hosted by Ramakrishna Mission Vidyalaya, Narendrapur. &copy; 2026.
