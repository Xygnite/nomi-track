# Nutri Track — design

Date: 2026-11-30

## Intent

A personal calorie tracker, deployed on Vercel. The owner is the only user for now, but the app has accounts and an admin area so more people can be added later. It should feel cute and friendly, in the spirit of the iOS app InOut (pastel, rounded, a mascot, cheerful wording), with an original look: nothing copied from InOut's name, mascot or art.

## Goals

- Log food three ways: by hand, from a meal photo (AI estimate), or from a barcode.
- Track calories and macros (protein, carbs, fat) against daily goals.
- Track water against a daily goal.
- Track body weight over time with a simple chart.
- Login for every page. An admin area to manage accounts, change passwords and set up the vision AI.
- Works well on a phone browser (camera for photos and barcodes) and on desktop.

## Non-goals (v1)

Social feed, friend battles, reminders and notifications, offline mode, installable PWA, native apps, email-based password reset (the admin resets passwords), sign-up by self-registration. Workouts, fasting, rewards and the sticker diary are planned for the next phase (below), not v1.

## Next phase (after v1)

Each gets its own design pass before building. v1 should not block them: keep per-user, per-date tables so these fit beside food, water and weight.

- **Workouts:** log a workout (type, duration, or sets/reps/weight); estimate calories burned, optionally with the AI; show burned calories next to eaten on Today.
- **Fasting:** set a fasting window, start/stop a timer, see the current fast and past fasts.
- **Rewards:** earn points for logging (daily missions, streaks) and spend them on cosmetic extras such as mascot outfits or themes.
- **Sticker diary:** a daily diary of mood, sleep and other notes picked as cute stickers, plus free text.

## Anti-goals

- The AI key or any password ever reaching the browser, logs or git.
- The app going live with a default or guessable admin password.
- An AI guess saved without the user seeing and confirming it.
- One user seeing another user's data.

## Constraints

- Hosting: Vercel. Database: Neon Postgres (free plan, connected through the Vercel Marketplace).
- AI: Google Gemini (free AI Studio key). The free tier has small daily limits, so only meal photos use AI; barcodes do not.
- The key lives in `gemini_key.txt` on the owner's machine. It is git-ignored and never read by the build. The owner pastes it into the admin page after deploy.
- Vercel request bodies are capped at about 4.5 MB, so photos are shrunk in the browser before upload.

## Approaches considered

- **A. Next.js + Neon Postgres + the app's own login — chosen.** One codebase for pages, login, admin and server code that calls Gemini. Native to Vercel. Accounts, passwords and AI settings all live inside the app, which is what the owner asked for.
- B. Plain HTML/JS + Vercel functions. No framework, but routing, auth checks and forms are hand-written for every page: more code and more room for security bugs.
- C. Next.js + hosted auth (Clerk, Supabase Auth). Accounts would mostly be managed in a third-party dashboard instead of the app's admin page; Supabase free projects pause after a week idle.

## Decided by the owner

- Stack A.
- Gemini as the AI service, set up from the admin page.
- Admin page: manage accounts, change passwords, set up the vision AI for photos and barcodes.
- Cute look in the spirit of InOut; macros, water and weight tracking.
- Metric units (kg, ml, g).
- Workouts, fasting, rewards and sticker diary in the next phase.
- Design approved 2026-11-30.

## Design

### Stack

Next.js (App Router, TypeScript, server actions and route handlers), Neon serverless driver with plain SQL, plain CSS. Password hashing and key encryption use Node's built-in `crypto` (scrypt, AES-256-GCM). One added library for barcode reading in the camera (ZXing), because the browser's built-in BarcodeDetector does not exist in iPhone Safari or Firefox. No charting library: the weight chart is a small hand-drawn SVG.

### Accounts and login

- Users have a username, password hash, role (`admin` or `user`), and an enabled flag.
- Login sets a random session token in an httpOnly, secure, same-site cookie; sessions are stored in the database and expire after 30 days.
- After 5 failed logins on a username, that username is locked for 15 minutes.
- First run: if there are no users, the app creates the first admin from the `ADMIN_USERNAME` and `ADMIN_PASSWORD` environment variables set in Vercel. If they are missing, login shows a setup message instead of creating anything.
- Every user can change their own password (needs the current one).
- Disabled users cannot log in, and their sessions are ended.

### Admin area (admins only)

- **Accounts:** list users; create a user (username, temporary password, role); reset someone's password; enable/disable; change role. An admin cannot disable or demote themself, so there is always at least one admin.
- **AI setup:** service preset (Gemini by default; Groq and OpenRouter also listed, since all three accept the same OpenAI-style request), model name, API key. The key is write-only: the page shows only "saved, ending in …1234". It is stored encrypted with `ENCRYPTION_KEY` (a Vercel environment variable). A "Test" button sends a tiny request and shows whether it worked.

### Logging food

Each entry: date, meal (breakfast, lunch, dinner, snack), name, calories, protein g, carbs g, fat g, and how it was added (manual, photo, barcode).

- **By hand:** a form with those fields. Only name and calories are required.
- **Photo:** take or pick a photo. The browser shrinks it to about 1024 px JPEG. The server sends it to the AI with instructions to return a JSON list of foods with estimated portion, calories and macros. The user sees an editable list, can fix or remove items, then saves. If AI isn't set up or the daily limit is hit, the page says so plainly and offers manual entry.
- **Barcode:** scan with the camera or type the number. The server looks it up on Open Food Facts. The user enters the amount eaten (grams, or servings when the product lists a serving size) and the app calculates calories and macros from the per-100 g values. If the product isn't found, the user can snap a photo of the label for the AI to read, or enter it by hand.
- Entries can be edited and deleted.

### Goals, water and weight

- **Goals** (per user, in settings): daily calories, protein, carbs, fat, water. Defaults: 2000 kcal, 100 g protein, 250 g carbs, 65 g fat, 2000 ml water.
- **Water:** quick buttons (+250 ml, +500 ml) and a custom amount; today's water entries can be undone.
- **Weight:** one entry per day (a new entry on the same day replaces it), kg by default. A chart of the last 30 / 90 days.

### Screens

- **Login.**
- **Today (home):** the mascot with a mood that follows progress, a calorie ring (eaten / goal / left), three macro bars, a water tracker, meals grouped by type, and a big "+" button that opens Manual / Photo / Barcode. Arrows to move to earlier days.
- **Weight:** add today's weight, chart, list.
- **Settings:** goals, change password, log out.
- **Admin:** Accounts, AI setup.

Rough layout of Today on a phone:

```
 ┌──────────────────────────────┐
 │  ‹  Mon, Nov 30  ›     ⚙︎     │
 │   (mascot)  "Nice start!"    │
 │      ╭── 1,240 ──╮           │
 │      │  760 left │  ring     │
 │      ╰───────────╯           │
 │  Protein ▓▓▓▓▓░░  62/100 g   │
 │  Carbs   ▓▓▓▓░░░ 140/250 g   │
 │  Fat     ▓▓▓░░░░  30/65 g    │
 │  Water 💧💧💧💧○○○○ 1000 ml  │
 │  Breakfast ............ 420  │
 │  Lunch ................ 820  │
 │                         (+)  │
 └──────────────────────────────┘
```

### Look

Original cute theme: soft pastel palette (peach, mint, cream, a lavender accent), large rounded cards, rounded friendly font, gentle shadows, playful short messages. An original mascot drawn in SVG: a small round character whose face changes with the day's progress (sleepy at 0, happy near the goal, a worried look when well over). Light theme first; dark theme is not in v1. The exact palette and mascot are shown to the owner as mockups before building.

### Data (tables)

`users`, `sessions`, `login_attempts` (or counters on `users`), `settings` (single row: AI preset, model, encrypted key), `goals` (per user), `food_entries`, `water_entries`, `weight_entries`. Every query on user data filters by the logged-in user's id.

### Environment variables

`DATABASE_URL` (added by the Neon integration), `ENCRYPTION_KEY` (random 32 bytes, generated during setup), `ADMIN_USERNAME`, `ADMIN_PASSWORD` (set by the owner in Vercel).

### Deployment

1. Owner signs in to Vercel CLI and creates the project.
2. Owner adds Neon Postgres from the Vercel Marketplace (accepting its terms is the owner's step).
3. Environment variables set; database tables created by a migration script.
4. `vercel deploy --prod`; owner logs in, pastes the Gemini key into AI setup, presses Test.

### Testing

Small automated tests for password hashing, key encryption round-trip, the Open Food Facts amount maths, parsing the AI's JSON reply, and the "users only see their own data" checks. A manual run through every screen in a phone-sized browser before deploy.

## Left to the builder

File layout, component breakdown, SQL schema details, the exact AI prompt, migration tooling, how the chart is drawn, wording of messages.
