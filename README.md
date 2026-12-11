# Kinetix: Train & Fuel

A fitness and nutrition tracker built as a mobile web app (PWA) for **iPhone 13 / iOS Safari**.
It does five jobs:

1. **Routes**: record walks/runs with GPS (distance, time, pace, map trace, history), or draw one manually.
2. **Workout**: build calisthenics circuits and play them with a guided timer.
3. **Meals**: log meals by day with calories and macros, quick-add, photos, and daily totals vs goals.
4. **Prep**: plan batches, mark them prepped, eat or bin portions, and get consume-by warnings.
5. **Meal ideas**: offline recipe ideas from what's in your kitchen, filtered by diet and allergens, with "Add to meal prep".

> This is **not** a native Xcode/Swift App Store app. It's an installable web app: you open it in Safari and
> *Add to Home Screen*, and it then runs full-screen and offline like an app.

**Live app:** https://olulab.github.io/Kinetix/ (open in Safari → Share → Add to Home Screen).
Every push to `main` rebuilds and redeploys it automatically via GitHub Actions.

All data stays **on the phone** (IndexedDB). Nothing is uploaded. Use Settings → Export backup now and then.

---

## Setup & install (step by step)

### 1. One-time: install Node.js on your laptop
Download the LTS version from https://nodejs.org and install it. Check it worked:

```bash
node -v
```

### 2. Install the project
Clone the repo (or download it as a ZIP from GitHub), open a terminal in the `kinetix` folder, then:

```bash
npm install
```

### 3. Run it on your laptop

```bash
npm run dev
```

Open the `Local:` link it prints (http://localhost:5173). Shrink the browser window or use dev-tools device mode
set to iPhone 13 to see the phone layout.

### 4. Try it on your iPhone 13 over home Wi-Fi
GPS on iPhone **only works over HTTPS**, so use the HTTPS dev server:

```bash
npm run dev:https
```

1. Laptop and iPhone must be on the **same Wi-Fi**.
2. In Safari on the iPhone, type the `Network:` address it prints, e.g. `https://192.168.1.23:5173`.
3. Safari warns "This connection is not private" (the certificate is self-signed for local testing).
   Tap **Show Details → visit this website → Visit Website**.
4. Everything works, including GPS (allow location when asked).
   *Offline mode and "install" don't work on this self-signed setup. Step 5 fixes that.*

### 5. Install it properly (recommended): free HTTPS hosting

```bash
npm run build
```

This creates a `dist` folder. Easiest host: **Netlify Drop**.

1. Go to https://app.netlify.com/drop on your laptop (free account).
2. Drag the **`dist`** folder onto the page. You get a link like `https://something.netlify.app`.
3. Open that link in **Safari** on the iPhone.
4. Tap **Share → Add to Home Screen → Add**.
5. Open **Kinetix** from the Home Screen. It runs full-screen and works offline.

(GitHub Pages, Vercel and Cloudflare Pages work too: upload the `dist` folder.
The app uses relative paths, so it works in a sub-folder.)

### 6. If GPS says "Location is blocked"
iPhone **Settings → Privacy & Security → Location Services**: make sure it's on, then set **Safari Websites**
to **While Using the App**. Reopen Kinetix.

### iOS limits worth knowing
- **Keep the app open while recording a route.** iOS pauses web apps when you lock the phone or switch apps.
  Kinetix keeps the screen awake while recording and saves a draft after every GPS point,
  so if iOS does kill it you'll get a "Save it" prompt next time.
- Workout beeps need your **ringer switch on**.
- Data lives in this browser/app only. Deleting the Home Screen app can delete its data, so **export a backup** first.

---

## Assumptions / defaults used
| Input | Used |
|---|---|
| Exercises | From the reel: burpees, push-ups, squats, mountain climbers, plank, plus lunges, glute bridges, superman, wall sit, jumping jacks, dead bugs, side plank, knee push-ups, high knees |
| Fitness level | Beginner (shows "start with 1 round, add one each week" tips; changeable in Settings) |
| Dietary preferences | None set. Allergens are flagged in Settings or the Meal ideas tab, and recipes containing them are hidden |
| Meal goals | Not set. Totals still show; progress bars appear once you set targets |
| Ingredients on hand | Empty. Type them in Meal ideas (e.g. `chicken, rice, broccoli, garlic`) |

Built-in circuits: **Soldier Circuit** (10 burpees, 20 push-ups, 30 squats, 40 mountain climbers,
60 s plank × 3 rounds, 60 s rest = 300 reps), **Full Body Beginner**, **Core & Glutes**, **Quick 15-min**.
All are editable, and Settings → *Restore default circuits* brings them back.

---

## Project structure

```
kinetix/
├─ index.html                 iOS meta tags, viewport-fit=cover, apple-touch-icon
├─ vite.config.ts             Vite + React + Tailwind + PWA (manifest, service worker, map-tile cache)
├─ public/icons/              App icons (SVG source + PNGs for iOS / manifest)
└─ src/
   ├─ main.tsx                Seeds first-run data, registers service worker, renders app
   ├─ App.tsx                 Bottom tab bar, theme, first-launch disclaimer, lazy-loaded Routes
   ├─ index.css               Tailwind, dark mode, safe-area helpers
   ├─ types/index.ts          All data models (see below)
   ├─ db/db.ts                Dexie (IndexedDB) schema
   ├─ db/seed.ts              Default exercises, circuits, profile; restore defaults
   ├─ db/backup.ts            JSON export (iOS share sheet) / import / erase
   ├─ lib/format.ts           Dates (local YYYY-MM-DD), distance (haversine), pace, number validation
   ├─ lib/device.ts           Screen wake lock, workout beeps, photo compression
   ├─ lib/profile.ts          useProfile() live settings hook
   ├─ lib/nav.tsx             Tab navigation + deep links (e.g. Home → start workout)
   ├─ components/ui.tsx       Shared UI: Page, Card, Button, Field, Sheet, Stepper, Toasts…
   └─ features/
      ├─ home/HomePage.tsx            Dashboard + shortcuts
      ├─ routes/RoutesPage.tsx        List, recorder, manual drawing, save, detail
      ├─ routes/useGeoRecorder.ts     GPS watcher with accuracy/jitter/jump filters + draft recovery
      ├─ routes/RouteMap.tsx          Leaflet + OpenStreetMap wrapper
      ├─ workout/exercises.ts         Default exercises + built-in circuits
      ├─ workout/plan.ts              Turns a circuit into timed phases; scaling; estimates
      ├─ workout/WorkoutPage.tsx      Circuit list, history, start screen (rounds + intensity)
      ├─ workout/WorkoutEditor.tsx    Create/edit/reorder circuits, custom exercises
      ├─ workout/WorkoutPlayer.tsx    Full-screen guided player (timestamps, beeps, pause/skip)
      ├─ workout/useExerciseMap.ts    Exercise lookup hook
      ├─ meals/MealsPage.tsx          Daily log (swipe/date picker, totals vs goals, quick-add)
      ├─ meals/MealForm.tsx           Add/edit meal with validation + photo
      ├─ prep/PrepPage.tsx            Batches, portions, eat/bin, warnings
      ├─ prep/PrepForm.tsx            Plan/edit a batch
      ├─ prep/prepRules.ts            Remaining portions + freshness rules (UK fridge guidance)
      ├─ recipes/recipeData.ts        20 curated recipes + rule-based flavour twists + allergen list
      ├─ recipes/generator.ts         Pantry matching, diet/allergen/dislike filters, seeded shuffle
      ├─ recipes/RecipeIdeas.tsx      Ideas UI + recipe sheet (Add to meal prep / log)
      └─ settings/                    Settings page + safety disclaimer
```

## Data model
Everything is typed in `src/types/index.ts`: `Route`, `RoutePoint`, `Exercise`, `WorkoutStep`,
`WorkoutRoute` (a circuit), `WorkoutSession`, `Meal` (quick-add template), `MealEntry` (a logged meal),
`PrepBatch`, `Recipe`, `Profile` (settings, goals, diet, allergens, pantry).

## Scripts
| Command | What it does |
|---|---|
| `npm run dev` | Dev server (http) on your network |
| `npm run dev:https` | Dev server with a self-signed HTTPS cert (GPS on iPhone) |
| `npm run build` | Type-check + production build into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |

## Safety
Not medical, dietary or allergy advice. Recipe allergen tags and macros are best-effort estimates, so always read
labels. Stop exercising if you feel pain or dizziness.
