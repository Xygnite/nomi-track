# Nutri Track 🍑

A cute calorie, macro, water and weight tracker. Log food by hand, from a meal photo (AI) or a barcode (Open Food Facts). Next.js on Vercel, Neon Postgres, its own login and an admin area.

## Run it locally

```bash
npm install
npm run dev
```

With no `DATABASE_URL`, `npm run dev` uses a local database in `.pglite/` (delete the folder to start over). Put `ADMIN_USERNAME`, `ADMIN_PASSWORD` and `ENCRYPTION_KEY` in `.env.development.local` (see `.env.example`); the first admin is created on the first login attempt.

```bash
npm test        # unit tests (in-memory Postgres)
npm run build   # production build
```

## Deploy to Vercel

1. `npx vercel login`, then `npx vercel link` and create the project.
2. In the Vercel dashboard: **Storage → Create → Neon** and connect it to the project. This adds `DATABASE_URL`.
3. Add the secrets (they never appear on screen). Use the **same** `ENCRYPTION_KEY` in every environment that shares the database, or the saved AI key can't be read there. In PowerShell:

   ```powershell
   $k = node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64'))"
   $k | npx vercel env add ENCRYPTION_KEY production
   $k | npx vercel env add ENCRYPTION_KEY development
   Remove-Variable k
   npx vercel env add ADMIN_USERNAME production
   npx vercel env add ADMIN_PASSWORD production
   ```

   `ADMIN_PASSWORD` must be at least 8 characters.

4. `npx vercel deploy --prod`. Vercel runs the `vercel-build` script, which creates the tables (safe to re-run) and then builds. To migrate by hand instead: `npm run db:migrate` with `DATABASE_URL` in `.env.local`.
5. Log in as the admin, open **Admin → AI setup**, paste your Gemini key from [Google AI Studio](https://aistudio.google.com/apikey), **Save**, then **Test connection**.

Keep `ENCRYPTION_KEY` safe: if it changes, the saved AI key can't be read and must be pasted again.

## Environment variables

| Name | What |
|------|------|
| `DATABASE_URL` | Neon connection string (added by the Neon integration) |
| `ENCRYPTION_KEY` | 32 random bytes, base64. Encrypts the AI key at rest |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | First admin account, used only while there are no users |

## Where things live

- `lib/`: logic and SQL, every query scoped to the logged-in user
- `app/(app)/`: logged-in pages (Today, add food, weight, settings, admin)
- `app/api/`: photo analysis and barcode lookup
- `db/schema.sql`: tables; `scripts/migrate.mjs` applies them
- Style: palettes in `app/globals.css`, chosen by `data-theme` in `app/layout.tsx`
