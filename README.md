
# Workout Tracker

A local-first Nuxt app for recording workouts, managing exercises, and tracking training volume. Workout entries, custom exercises, and language preferences are stored in the browser.

The app is configured as a Progressive Web App (PWA). It provides Android-sized app icons and a service worker that caches the application shell for offline startup. The development server also enables the PWA for testing. Browsers require HTTPS for installation and service workers, except on `localhost`; use an HTTPS deployment to install it on another device.

## Exercise measurements

Exercise searches in the library, active workout, and workout editor match names, aliases (such as **RDL** for **Romanian Deadlift**), and tags, ignoring case.

Select an exercise in the exercise library to change its measurement unit between reps and time (seconds). Custom exercises also offer this option when creating or editing them. Plank, Side Plank, and DB V Crunch Holds default to seconds. Preferences are saved locally and included in JSON exports.

Each round can be recorded for both sides, the left or right side, or alternating sides. For alternating rounds, enter reps per side; volume calculations count both sides (for example, 5 reps at 5 kg contributes 50 kg of volume). Timed holds are not doubled.

Workout inputs, summaries, and exercise analytics use the configured unit. Timed holds are excluded from rep totals and lifting-volume calculations. Selecting a timed exercise in analytics shows its duration trends instead. Existing round values are preserved when changing a unit; they are interpreted in the newly selected unit, not converted.

## Exercise notes

Each exercise within a workout has its own notes, separate from the workout's overall notes. Expand **Notes** beneath an exercise to add text; empty note sections start collapsed and existing notes open automatically. Notes are preserved in active drafts, saved workouts, loaded workout copies, and JSON exports. Older workouts and drafts receive an empty note without removing any workout data.

Exercise cards in the active workout can be collapsed individually. Choose **Finish exercise** to mark a card finished and collapse it; finished cards can be expanded again or marked unfinished.

If an exercise search has no matches, choose **Create and add** to save the typed name as a local custom exercise and immediately use it in the workout. This also works in the workout editor. New exercises default to the General tag, kilograms, and reps; further details can be changed later in the exercise library.

## Workout Wrapped

Open **Wrapped** in the navigation for a colorful, six-chapter year in review. It defaults to the current calendar year through today; the year selector also offers previous years with saved workouts. Use Next/Previous, the chapter indicators, left/right arrow keys while the review is focused, or horizontal swipes to explore it. The final chapter offers Replay.

The review shows saved workout totals, distinct training days, rounds, reps, timed holds, lifting volume, your top five exercises, monthly activity, and your longest streak of consecutive training days. Top exercises are ranked by the number of workouts featuring them, counting each exercise once per workout; ties use exercise IDs. Busiest-month ties use the earliest month. Streaks count calendar days, not multiple sessions on the same day.

Alternating reps count both sides. Timed holds stay separate from reps and lifting volume, following current exercise measurement preferences. Recorded training minutes only include workouts with a saved duration, with coverage shown in the summary. Active drafts and future-dated workouts are excluded. All calculations stay on your device, and the review supports English and German.

## Streaks, medals, and personal bests

The overview shows current and longest daily, weekly, and monthly streaks, plus this month's distinct workout days. Open **Achievements** for historical monthly attendance, earned medals, and personal bests linked to their workouts. English and German are supported.

- A daily streak needs a workout on each consecutive calendar day. Weekly streaks need at least one workout in each consecutive **Monday–Sunday** week; monthly streaks need one per consecutive calendar month. Multiple sessions on the same day do not inflate attendance. Current streaks remain alive if the last active period was the previous one, until the ongoing period ends without a workout.
- Streak medals are earned once per milestone: **3, 7, 14, 30 days**; **4, 8, 12, 26, 52 weeks**; **3, 6, 12 months**.
- A monthly consistency medal is earned at **80% of the full calendar month's days**, rounded up: 25 of 31, 24 of 30, 23 of 28, or 24 of 29. It can be earned each month, including before month-end once the target is met.
- Each exercise tracks **heaviest set (combined load)**, **best set volume**, and **most reps in a set**; timed exercises track **longest hold** instead. Paired weights use combined load, alternating reps count both sides, and only rounds with a positive rep/second count qualify. Bodyweight exercises can earn rep records.
- First positive performances establish baselines, not medals. Strict improvements in later workouts earn one medal per exercise and record type, regardless of how many rounds improve it. Equal results do not earn another medal. Same-day workouts are ordered by start time, then ID when tied.

Saving a workout celebrates newly earned medals on the overview. Records and medals are derived locally from saved history, so they survive reloads and include imports without needing a separate achievement backup. Edits, deletions, backdated workouts, and measurement-unit changes recalculate them; active drafts and future-dated workouts are excluded.

Choose **View & share** on a medal to prepare a **1080 × 1350 PNG** featuring its original illustrated mascot, achievement, and earned date. **Share image** uses the native file share sheet on supported Android browsers (HTTPS or localhost required), and downloads the PNG if native file sharing is unavailable. **Download PNG** is always available. Cancelling native sharing does not download anything; other failures show an error. Images are generated on-device and contain no workout notes.

## Moving your history to openGym

On the browser/device where you recorded your workouts, open **Tools → Move to openGym → Download openGym CSV**. In [openGym](https://github.com/DuarteSantos8/openGym), go to **Settings → Data & backup → Import from another app**, select the CSV, review the preview, and confirm.

The export uses openGym's native CSV format, with one row per saved round, explicit kilogram units, workout dates/times, exercise names, reps or seconds, and workout/exercise notes. Exercise names are matched to openGym's library; unmatched names become custom exercises. Active drafts are not exported: save them first.

- Two weights (for example, `2 × 8 kg`) become the combined load (`16 kg`) to preserve lifting volume; the original weight configuration is retained in workout notes.
- Left/right rep sets use openGym's side field. Timed sets retain seconds, with their side recorded in workout notes because openGym does not support timed per-side sets.
- Alternating rep sets export the total reps across both sides, with the original per-side count noted in workout notes.
- Workouts sharing a date, start minute, and title receive their original ID in the exported title so openGym does not merge them. Date-only legacy workouts use midnight. Workout end times are unknown and left blank.
- Exercise notes longer than openGym's 280-character limit are also copied into workout notes. Source and workout type, when present, are retained there too.
- openGym combines repeated entries for the same exercise within a workout and skips sets with zero weight and zero reps/seconds (and consequently workouts containing only those sets). Its importer also rejects invalid dates and out-of-range measurements; check its preview before confirming.

**Also download the existing JSON export as an archival backup** before switching. It preserves the exact original records, custom exercise catalog, and measurement preferences. The CSV transfers history, not routines, unused exercises, or app settings. Exporting does not modify or delete your data.

## Development

Install dependencies and start the development server:

```bash
pnpm install
pnpm dev
```

The app is available at `http://localhost:3000`.

## Production build

```bash
pnpm build
pnpm preview
```

## Continuous integration

GitHub Actions ([ci.yml](.github/workflows/ci.yml)) runs on every push: it installs dependencies, runs the tests, builds the app, builds the Docker image, and smoke-tests the container. The image is then published to the GitHub Container Registry as `ghcr.io/mafi1504/workout-tracker` with these tags:

- `latest` – the newest build of `main`
- `<branch>` – the newest build of a branch
- `sha-<commit>` – an immutable build of a specific commit
- `<version>` / `<major>.<minor>` – for pushed `v*` tags

Dependabot branches are built and tested but not published. Patch and minor Dependabot updates are merged automatically once all required checks pass ([dependabot-auto-merge.yml](.github/workflows/dependabot-auto-merge.yml)).

## Production container

Pull and start the prebuilt image on the host:

```bash
docker compose pull
docker compose up -d
```

Set `WORKOUT_TRACKER_TAG` to run a specific tag, for example `WORKOUT_TRACKER_TAG=sha-<commit>`.

Alternatively, build and start the production container locally:

```bash
docker compose up --build -d
```

The app is available at `http://localhost:3000`. Set `WORKOUT_TRACKER_PORT` to use a different host port:

```bash
WORKOUT_TRACKER_PORT=8080 docker compose up --build -d
```

Check the service status or stop it with:

```bash
docker compose ps
docker compose down
```

The product roadmap lives in [PLAN.md](PLAN.md), with detailed feature and milestone documents under [docs/plan](docs/plan).
