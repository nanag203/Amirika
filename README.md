# Amirika 🏃🏾

Free fitness for everyone. Phase 1: accounts, GPS tracking (run / walk / cycle), calories, daily and weekly goals, streaks, and 5pm push reminders. Installable as a phone app (PWA).

Stack: Next.js 15 · Supabase · Vercel. Same as the YK Farms POS.

## Setup (about 15 minutes)

### 1. Supabase
1. Create a new project at supabase.com. Call it `amirika`.
2. Open **SQL Editor**, paste everything in `supabase/schema.sql`, and click **Run**.
3. While testing: **Authentication → Sign In / Providers → Email**, turn off **Confirm email** so sign-ups work right away. Turn it back on before launch.
4. From **Project Settings → API**, copy the Project URL, the anon key and the service_role key.

### 2. GitHub
Create a new repo called `amirika` and upload all these files. Keep the folder structure.

### 3. Vercel
1. Import the repo as a new project.
2. Add these environment variables (see `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
   - `VAPID_SUBJECT` = `mailto:youremail@gmail.com`
   - `CRON_SECRET`
3. Deploy. The cron in `vercel.json` sends reminders daily at 17:00 UTC (5pm Ghana time).

### 4. Install on your phone
- **Android (Chrome):** open the site, tap ⋮ → **Add to Home screen** / **Install app**.
- **iPhone (Safari):** tap Share → **Add to Home Screen**. Push reminders on iPhone only work from the Home Screen app.

## Things to know
- **Keep the screen on while tracking.** Browsers stop GPS when the screen is off. The app asks the phone to keep the screen awake. Background tracking comes when we wrap it as a Play Store app with Capacitor.
- Routes are drawn as a simple line, with no map tiles, so they use almost no data.
- If saving fails because there's no network, the activity is kept on the phone and uploads the next time the app opens.
- Calories: running ≈ 1 kcal per kg per km, walking ≈ 0.53, cycling uses MET values by speed. Set your weight in **Me**.

## Project map
```
app/
  page.js                 landing
  login/page.js           sign in / sign up
  dashboard/page.js       goals, streak, recent activity
  track/page.js           live GPS tracker
  activity/[id]/page.js   activity details + route
  profile/page.js         name, weight, goals, reminders, sign out
  api/cron/remind/route.js  daily push reminder
components/               Nav, GoalRing, RouteMap, SWRegister
lib/                      supabase client, fitness maths, push, offline queue
public/                   manifest, service worker, icons
supabase/schema.sql       database tables + security rules
```

## Next phases
2. **Eat:** Ghanaian food database, meal logging, calorie totals, then AI photo scanning
3. **Together:** friends, clubs, challenges, leaderboards
4. **Train:** workout plans and exercise demos
