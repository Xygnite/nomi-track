# Nutri Track v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A cute, login-protected calorie, macro, water and weight tracker with photo (AI) and barcode logging and an admin area, deployed on Vercel.

**Architecture:** One Next.js App Router app. Server code talks to Neon Postgres through a single `query()` function (swapped for in-memory PGlite in tests). All domain logic lives in plain modules under `lib/` that take a `userId` and are unit-tested; pages and route handlers are thin wrappers that get the user from the session cookie and call `lib/`.

**Tech Stack:** Next.js 16.4, React 19.3, TypeScript, `@neondatabase/serverless` 1.2, `@zxing/browser` 0.2 (barcode camera), Vitest 5 + `@electric-sql/pglite` 0.6 (tests only), plain CSS, Node `crypto`.

**Spec:** `docs/superpowers/specs/2026-11-30-nutri-track-design.md`

## Global Constraints

- Metric units only: kg, ml, g, kcal.
- Default goals: 2000 kcal, 100 g protein, 250 g carbs, 65 g fat, 2000 ml water.
- Lockout: 5 failed logins on a username → locked 15 minutes. Sessions expire after 30 days.
- Session cookie `nt_session`: httpOnly, secure (in production), sameSite `lax`, path `/`.
- Passwords: at least 8 characters. Stored only as scrypt hashes.
- AI key: stored only encrypted (AES-256-GCM with `ENCRYPTION_KEY`), never sent to the browser; UI shows only the last 4 characters.
- Every query on food, water, weight or goals filters by the logged-in user's id.
- No AI result is saved without the user confirming it on a review screen.
- Photos are resized in the browser to max 1024 px, JPEG quality 0.8, before upload.
- `gemini_key.txt`, `.env*` are in both `.gitignore` and `.vercelignore`. Never read `gemini_key.txt`.
- New runtime dependencies allowed: `@neondatabase/serverless`, `@zxing/browser` only. Dev: `vitest`, `@electric-sql/pglite`.
- Original look and mascot; nothing copied from InOut.
- Open Food Facts requests send `User-Agent: NutriTrack/1.0` (no personal details).

## Review Focus

1. **Another user's ids in URLs or forms** (edit/delete a food entry, water undo, weight delete with someone else's id) → treated as not found, nothing changes. Tests: Tasks 6, 7, 8.
2. **AI reply that isn't clean JSON** (wrapped in ``` fences, `{items:[…]}` vs bare array, strings for numbers, negative or absurd numbers, empty) → parsed where possible, bad items dropped, empty list shows "couldn't recognise food, try again or enter by hand". Tests: Task 5.
3. **Gemini free-tier limit hit (HTTP 429) or AI not set up** → clear message and a link to manual entry, never a crash. Tests: Task 5.
4. **Time zones near midnight / bad `?date=`** → "today" follows the user's browser time zone; an invalid date falls back to today. Tests: Task 6.
5. **Barcode product with kJ only, no serving size, or no nutrition** → kJ converted (÷ 4.184), grams-only amount input, or "not found" path offering label photo / manual. Tests: Task 9.

---

### Task 1: Scaffold, test setup and database layer

**Files:**
- Create: Next.js app at repo root (`app/`, `package.json`, `tsconfig.json`, `next.config.ts`)
- Create: `.gitignore` additions, `.vercelignore`, `vitest.config.ts`, `lib/db.ts`, `db/schema.sql`, `scripts/migrate.mjs`, `tests/helpers/db.ts`, `tests/db.test.ts`

**Interfaces:**
- Produces: `query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>` and `setQueryForTests(fn: typeof query | null): void` in `lib/db.ts`.
- Produces: `freshDb(): Promise<void>` in `tests/helpers/db.ts`: new in-memory PGlite, runs `db/schema.sql`, routes `query()` to it.
- Produces tables (all with `created_at timestamptz default now()`):
  - `users(id serial pk, username text unique not null, password_hash text not null, role text not null check (role in ('admin','user')), enabled boolean not null default true, failed_logins int not null default 0, locked_until timestamptz)`
  - `sessions(token_hash text pk, user_id int not null references users on delete cascade, expires_at timestamptz not null)`
  - `ai_settings(id int pk check (id = 1), preset text not null, model text not null, api_key_enc text)`
  - `goals(user_id int pk references users on delete cascade, calories int, protein int, carbs int, fat int, water int)`
  - `food_entries(id serial pk, user_id int not null references users on delete cascade, date date not null, meal text not null check (meal in ('breakfast','lunch','dinner','snack')), name text not null, calories int not null, protein real not null default 0, carbs real not null default 0, fat real not null default 0, source text not null check (source in ('manual','photo','barcode')))` + index `(user_id, date)`
  - `water_entries(id serial pk, user_id int not null references users on delete cascade, date date not null, ml int not null)` + index `(user_id, date)`
  - `weight_entries(user_id int not null references users on delete cascade, date date not null, kg real not null, primary key (user_id, date))`

- [ ] **Step 1:** `git init`, then `npx create-next-app@16.4.6 . --ts --app --eslint --no-tailwind --no-src-dir --import-alias "@/*" --use-npm --yes`. Delete the starter page content and `app/page.module.css`.
- [ ] **Step 2:** Append `gemini_key.txt` and `.env*` to `.gitignore`; create `.vercelignore` with `gemini_key.txt`, `.env*`, `mockups/`, `tests/`.
- [ ] **Step 3:** `npm i @neondatabase/serverless@1.2.2` and `npm i -D vitest@5.1.2 @electric-sql/pglite@0.6.1`. Add scripts: `"test": "vitest run"`, `"db:migrate": "node --env-file=.env.local scripts/migrate.mjs"`. `vitest.config.ts`: node environment, alias `@` → repo root.
- [ ] **Step 4: Write the failing test** `tests/db.test.ts`:

```ts
test('schema loads and query returns rows', async () => {
  await freshDb();
  await query("insert into users (username, password_hash, role) values ($1, 'x', 'user')", ['amy']);
  const rows = await query<{ username: string }>('select username from users');
  expect(rows).toEqual([{ username: 'amy' }]);
});
```

- [ ] **Step 5:** Run `npm test` → FAIL (modules missing).
- [ ] **Step 6:** Write `db/schema.sql` (all `create table if not exists`), `lib/db.ts` (lazy `neon(process.env.DATABASE_URL!)`, call `sql.query(text, params)`), `tests/helpers/db.ts` (PGlite `exec(schema)`, then `setQueryForTests((t, p) => db.query(t, p).then(r => r.rows))`), `scripts/migrate.mjs` (reads schema.sql, runs it on Neon).
- [ ] **Step 7:** Run `npm test` → PASS. Run `npm run build` → succeeds.
- [ ] **Step 8:** Commit `chore: scaffold app, db layer, tests`.

### Task 2: Look — mockups, theme and mascot (owner picks)

**Files:**
- Create: `mockups/theme.html`, `app/globals.css` (replace), `components/Mascot.tsx`, `lib/mood.ts`, `tests/mood.test.ts`

**Interfaces:**
- Produces: `type Mood = 'sleepy' | 'happy' | 'proud' | 'worried'`; `mascotMood(eaten: number, goal: number): Mood` in `lib/mood.ts`.
- Produces: `<Mascot mood={Mood} size?={number} />` (inline SVG, default size 96) and the CSS variables `--bg --card --text --muted --primary --accent --mint --lavender --danger --radius --shadow` plus classes `.card .btn .btn-primary .field .stack .row` in `globals.css`.

- [ ] **Step 1:** Build `mockups/theme.html`: three palettes (A peach+mint, B lavender+pink, C mint+lemon), each showing the Today layout from the spec and an original round mascot in all four moods. Open it in the browser pane.
- [ ] **Step 2: Owner step:** owner picks a palette and mascot (or asks for changes). Record the choice at the top of this task.
- [ ] **Step 3: Write the failing test** `tests/mood.test.ts`:

```ts
test.each([
  [0, 2000, 'sleepy'], [1000, 2000, 'happy'], [1799, 2000, 'happy'],
  [1800, 2000, 'proud'], [2200, 2000, 'proud'], [2201, 2000, 'worried'],
])('mascotMood(%i, %i) = %s', (eaten, goal, mood) => expect(mascotMood(eaten, goal)).toBe(mood));
```

- [ ] **Step 4:** Run → FAIL. **Step 5:** Implement `mascotMood` (0 → sleepy, < 90% → happy, ≤ 110% → proud, else worried), `Mascot.tsx` from the chosen mockup, `globals.css` with the chosen palette, a rounded font (`next/font/google` Nunito) in `app/layout.tsx`, and `<html lang="en">`.
- [ ] **Step 6:** Run `npm test` → PASS. **Step 7:** Commit `feat: theme and mascot`.

### Task 3: Passwords, sessions, login and lockout

**Files:**
- Create: `lib/password.ts`, `lib/auth.ts`, `lib/session.ts`, `lib/dates.ts`, `app/login/page.tsx`, `app/login/actions.ts`, `app/(app)/layout.tsx`, `tests/auth.test.ts`

**Interfaces:**
- Consumes: `query`, `freshDb` (Task 1); `Mascot` (Task 2).
- Produces in `lib/password.ts`: `hashPassword(pw: string): Promise<string>` (format `scrypt$<saltB64>$<hashB64>`, 16-byte salt, 64-byte key); `verifyPassword(pw: string, stored: string): Promise<boolean>` (timingSafeEqual); `passwordProblem(pw: string): string | null` (null when ≥ 8 chars, else "Password must be at least 8 characters").
- Produces in `lib/auth.ts`: `type User = { id: number; username: string; role: 'admin' | 'user'; enabled: boolean }`; `login(username: string, password: string): Promise<{ ok: true; token: string } | { ok: false; error: 'invalid' | 'locked' | 'setup' }>`; `userForToken(token: string): Promise<User | null>`; `logout(token: string): Promise<void>`; `endSessions(userId: number): Promise<void>`; `ensureAdmin(env?: { ADMIN_USERNAME?: string; ADMIN_PASSWORD?: string }): Promise<'exists' | 'created' | 'missing-env'>`. Tokens are 32 random bytes base64url; only their SHA-256 is stored. Usernames are trimmed and lowercased everywhere. Disabled users get `'invalid'` (don't reveal status).
- Produces in `lib/session.ts` (server-only, uses `next/headers`): `currentUser(): Promise<User | null>`, `requireUser(): Promise<User>` (redirects to `/login`), `requireAdmin(): Promise<User>` (redirects to `/`), `setSessionCookie(token: string)`, `clearSessionCookie()`, `userTimeZone(): Promise<string>` (cookie `nt_tz`, default `UTC`).
- Produces in `lib/dates.ts`: `isIsoDate(s: unknown): s is string`; `todayIn(tz: string, now?: Date): string` (YYYY-MM-DD, invalid tz → UTC); `addDays(date: string, n: number): string`; `pickDate(param: unknown, tz: string): string` (valid param or today).

- [ ] **Step 1: Write the failing tests** `tests/auth.test.ts` (each with `beforeEach(freshDb)`):
  - `hash then verify` → true for right password, false for wrong; two hashes of the same password differ.
  - `ensureAdmin creates the first admin from env` → `'created'`, then `'exists'` on second call; with empty env and no users → `'missing-env'`, and no user row exists.
  - `login succeeds and token resolves to the user` → `userForToken(token)` returns `{ username: 'admin', role: 'admin', enabled: true }`; `'Admin '` (caps + space) also logs in.
  - `5 wrong passwords lock the account` → 6th attempt with the right password returns `'locked'`; after setting `locked_until` to the past it succeeds and `failed_logins` resets to 0.
  - `disabled user cannot log in` → `'invalid'`; existing tokens stop resolving after `endSessions`.
  - `expired session does not resolve` → set `expires_at` to the past → `null`.
  - `login with no users returns setup` when env missing.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `lib/password.ts`, `lib/auth.ts`, `lib/dates.ts` (`login` calls `ensureAdmin(process.env)` first).
- [ ] **Step 4:** Add tests for `todayIn('Asia/Jakarta', new Date('2026-11-30T18:30:00Z'))` → `'2026-12-01'`, `todayIn('nope', …)` → UTC date, `pickDate('2026-02-30', 'UTC')` → today. Run `npm test` → PASS.
- [ ] **Step 5:** Build `lib/session.ts`, the login page (mascot, username, password, hidden `tz` filled from `Intl.DateTimeFormat().resolvedOptions().timeZone`, error messages: invalid → "Wrong username or password", locked → "Too many tries. Try again in 15 minutes.", setup → "Set ADMIN_USERNAME and ADMIN_PASSWORD in Vercel to create the first admin."). The action stores `nt_tz` (1 year) and the session cookie, then redirects to `/`. `app/(app)/layout.tsx` calls `requireUser()` and renders the bottom nav: Today, Weight, Settings, and Admin (admins only).
- [ ] **Step 6: Manual check** with `npm run dev` and a `.env.local` (Task 10 Step 1 must be done first for a real DB): `/` redirects to `/login`; login works; wrong password shows the message.
- [ ] **Step 7:** Commit `feat: login, sessions and lockout`.

### Task 4: Accounts — admin page and change own password

**Files:**
- Create: `lib/users.ts`, `app/(app)/admin/layout.tsx`, `app/(app)/admin/page.tsx`, `app/(app)/admin/actions.ts`, `app/(app)/settings/page.tsx`, `app/(app)/settings/actions.ts`, `tests/users.test.ts`

**Interfaces:**
- Consumes: `User`, `hashPassword`, `verifyPassword`, `passwordProblem`, `endSessions`, `requireAdmin`, `requireUser`, `clearSessionCookie`, `logout`.
- Produces in `lib/users.ts` (all throw `UserError` with a user-facing message on bad input): `listUsers(): Promise<User[]>`; `createUser(username: string, password: string, role: User['role']): Promise<User>` (username 3–32 chars of `a-z 0-9 _ . -`, unique → "That username is taken"); `resetPassword(userId: number, password: string): Promise<void>` (also `endSessions`); `changeOwnPassword(userId: number, current: string, next: string): Promise<void>` ("Current password is wrong"); `setEnabled(actorId: number, userId: number, enabled: boolean): Promise<void>`; `setRole(actorId: number, userId: number, role: User['role']): Promise<void>`. When `actorId === userId` for disable or demote → "You can't do that to your own account". Disabling also calls `endSessions`.

- [ ] **Step 1: Write the failing tests** `tests/users.test.ts`: create + list; duplicate username (any case) rejected; short password rejected; bad username `'a b'` rejected; reset password lets the new one log in and kills old tokens; admin can't disable or demote themself; disabling another user ends their sessions; `changeOwnPassword` with wrong current password throws and leaves the hash unchanged.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `lib/users.ts`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Build the admin layout (`requireAdmin`, tabs Accounts / AI setup), the Accounts page (table of users; create form; per-row reset password, enable/disable, role toggle; errors shown inline), and Settings (change password form, log out button; the goals form is added in Task 6). Every admin action re-checks `requireAdmin()`.
- [ ] **Step 6: Manual check:** create a user, log in as them in a private window, disable them, they're logged out.
- [ ] **Step 7:** Commit `feat: account management`.

### Task 5: AI setup and photo analysis core

**Files:**
- Create: `lib/crypto.ts`, `lib/ai-settings.ts`, `lib/ai.ts`, `app/(app)/admin/ai/page.tsx`, `app/(app)/admin/ai/actions.ts`, `tests/ai.test.ts`

**Interfaces:**
- Consumes: `query`, `requireAdmin`.
- Produces in `lib/crypto.ts`: `encryptSecret(plain: string): string` (`base64(iv).base64(tag).base64(cipher)`, 12-byte iv); `decryptSecret(blob: string): string`. Key = `ENCRYPTION_KEY` base64 → must be 32 bytes, else throw "ENCRYPTION_KEY must be 32 bytes, base64".
- Produces in `lib/ai-settings.ts`: `PRESETS = { gemini: 'https://generativelanguage.googleapis.com/v1beta/openai/', groq: 'https://api.groq.com/openai/v1/', openrouter: 'https://openrouter.ai/api/v1/' } as const`; `type Preset = keyof typeof PRESETS`; `DEFAULT_MODEL = 'gemini-flash-latest'`; `saveAiSettings(s: { preset: Preset; model: string; apiKey?: string }): Promise<void>` (blank `apiKey` keeps the saved one); `getAiSettingsPublic(): Promise<{ preset: Preset; model: string; keyLast4: string | null }>`; `getAiConfig(): Promise<{ baseUrl: string; model: string; apiKey: string } | null>`.
- Produces in `lib/ai.ts`: `type FoodGuess = { name: string; portion: string; calories: number; protein: number; carbs: number; fat: number }`; `class AiError extends Error { code: 'not-configured' | 'rate-limited' | 'failed' }`; `parseFoodGuesses(text: string): FoodGuess[]`; `analyzeFoodImage(imageDataUrl: string, mode: 'meal' | 'label', fetchFn?: typeof fetch): Promise<FoodGuess[]>`; `testAi(fetchFn?: typeof fetch): Promise<{ ok: boolean; message: string }>`. Calls `POST {baseUrl}chat/completions` with `Authorization: Bearer <key>`, one user message containing a text part (prompt asking for JSON `{"items":[{name, portion, calories, protein, carbs, fat}]}` in kcal and grams; `label` mode reads a nutrition label for the portion eaten = one serving) and an `image_url` part. HTTP 429 → `rate-limited`; other non-2xx → `failed`; no config → `not-configured`.

- [ ] **Step 1: Write the failing tests** `tests/ai.test.ts`:
  - encrypt/decrypt round-trip; changing one character of the blob makes `decryptSecret` throw; missing `ENCRYPTION_KEY` throws the message above.
  - `saveAiSettings` then `getAiSettingsPublic` → `keyLast4` is the last 4 chars and no field contains the full key; saving again with blank `apiKey` keeps the old key.
  - `parseFoodGuesses`:
    - fenced input `"```json\n{\"items\":[{\"name\":\"Rice\",\"portion\":\"1 cup\",\"calories\":\"206\",\"protein\":4.3,\"carbs\":45,\"fat\":0.4}]}\n```"` → `[{ name: 'Rice', portion: '1 cup', calories: 206, protein: 4.3, carbs: 45, fat: 0.4 }]`
    - bare array input parses the same.
    - items with no name, negative calories or calories > 10000 are dropped; missing macros become 0; calories rounded to integers, macros to 1 decimal.
    - `'sorry, I cannot help'` → `[]`.
  - `analyzeFoodImage` with a fake `fetchFn` returning 429 → rejects with `code: 'rate-limited'`; with no settings saved → `code: 'not-configured'`; with a 200 reply → sends `Authorization: Bearer <key>` to `…/v1beta/openai/chat/completions` and returns parsed guesses.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement the three modules. **Step 4:** Run → PASS.
- [ ] **Step 5:** Build the AI setup page: preset select (Gemini default), model input (default `gemini-flash-latest`), password-type key input with "Saved key ends in …1234" or "No key saved", Save, and Test (shows `testAi` message). Link to `https://aistudio.google.com/apikey` for getting a key.
- [ ] **Step 6:** Commit `feat: AI setup and photo analysis core`.

### Task 6: Food log, goals and the Today screen

**Files:**
- Create: `lib/food.ts`, `lib/goals.ts`, `app/(app)/page.tsx`, `app/(app)/food-actions.ts`, `app/(app)/add/manual/page.tsx`, `app/(app)/food/[id]/page.tsx`, `components/CalorieRing.tsx`, `components/MacroBar.tsx`, `components/FoodForm.tsx`, `components/AddMenu.tsx`, `tests/food.test.ts`
- Modify: `app/(app)/settings/page.tsx` (goals form)

**Interfaces:**
- Consumes: `requireUser`, `userTimeZone`, `pickDate`, `addDays`, `Mascot`, `mascotMood`.
- Produces in `lib/food.ts`: `type Meal = 'breakfast' | 'lunch' | 'dinner' | 'snack'`; `type FoodInput = { date: string; meal: Meal; name: string; calories: number; protein: number; carbs: number; fat: number; source: 'manual' | 'photo' | 'barcode' }`; `type FoodEntry = FoodInput & { id: number }`; `parseFoodInput(raw: Record<string, unknown>): FoodInput | string` (string = error message; name 1–100 chars trimmed, calories integer 0–10000, macros 0–1000 default 0, valid date and meal); `addFood(userId: number, input: FoodInput): Promise<number>`; `addFoods(userId: number, inputs: FoodInput[]): Promise<void>`; `getFood(userId: number, id: number): Promise<FoodEntry | null>`; `updateFood(userId: number, id: number, input: FoodInput): Promise<boolean>`; `deleteFood(userId: number, id: number): Promise<boolean>`; `listFood(userId: number, date: string): Promise<FoodEntry[]>`; `totals(entries: FoodEntry[]): { calories: number; protein: number; carbs: number; fat: number }`. Dates are returned as `YYYY-MM-DD` strings (cast `date::text` in SQL).
- Produces in `lib/goals.ts`: `type Goals = { calories: number; protein: number; carbs: number; fat: number; water: number }`; `DEFAULT_GOALS: Goals` (Global Constraints values); `getGoals(userId: number): Promise<Goals>`; `saveGoals(userId: number, g: Goals): Promise<void>`; `parseGoals(raw: Record<string, unknown>): Goals | string` (calories 500–10000, macros 0–1000, water 0–10000).
- Produces: `<FoodForm initial?={FoodInput} action={(fd: FormData) => Promise<void>} />` reused by Tasks 8–9 review screens; server actions `saveFoodAction`, `deleteFoodAction`, `saveFoodsAction(fd)` (multiple rows named `items[i].field`) in `app/(app)/food-actions.ts`.

- [ ] **Step 1: Write the failing tests** `tests/food.test.ts`: add/list/totals for a day; `parseFoodInput` rejects empty name, calories `-1`, `10001`, `'abc'`, date `'2026-13-01'`, meal `'brunch'`; defaults macros to 0; **user B cannot `getFood`, `updateFood` or `deleteFood` user A's entry (null/false, row unchanged)**; `listFood` for B returns none of A's; `getGoals` with no row → `DEFAULT_GOALS`; `parseGoals` rejects calories 100.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `lib/food.ts`, `lib/goals.ts`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Build Today (`?date=` via `pickDate`): date header with ‹ › links, `Mascot` with mood + short message per mood, `CalorieRing` (eaten / goal / left, SVG, with an `aria-label`), three `MacroBar`s, meals grouped by type with tap-to-edit, floating `+` opening `AddMenu` (Manual / Photo / Barcode links carrying `date`). Water goes in Task 7. Manual add and edit pages use `FoodForm`; edit page has Delete. Goals form in Settings.
- [ ] **Step 6: Manual check** at phone width (375 px): add, edit and delete an entry; totals and mascot update; previous-day arrows work.
- [ ] **Step 7:** Commit `feat: food log, goals and Today screen`.

### Task 7: Water

**Files:**
- Create: `lib/water.ts`, `components/WaterTracker.tsx`, `app/(app)/water-actions.ts`, `tests/water.test.ts`
- Modify: `app/(app)/page.tsx` (add tracker)

**Interfaces:**
- Produces in `lib/water.ts`: `addWater(userId: number, date: string, ml: number): Promise<void>` (integer 1–5000, else throws "Enter between 1 and 5000 ml"); `undoLastWater(userId: number, date: string): Promise<boolean>`; `waterTotal(userId: number, date: string): Promise<number>`.

- [ ] **Step 1: Write the failing tests:** totals add up; `0` and `5001` rejected; undo removes only the latest entry of that user and date; **user B's undo never removes A's entry**.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** `WaterTracker` on Today: drops filled per 250 ml of goal, total/goal text, +250, +500, custom amount, Undo.
- [ ] **Step 6:** Commit `feat: water tracking`.

### Task 8: Weight

**Files:**
- Create: `lib/weight.ts`, `components/WeightChart.tsx`, `app/(app)/weight/page.tsx`, `app/(app)/weight/actions.ts`, `tests/weight.test.ts`

**Interfaces:**
- Produces in `lib/weight.ts`: `setWeight(userId: number, date: string, kg: number): Promise<void>` (20–400, rounded to 0.1, upsert on `(user_id, date)`); `deleteWeight(userId: number, date: string): Promise<boolean>`; `listWeights(userId: number, fromDate: string): Promise<{ date: string; kg: number }[]>` (ascending).
- Produces: `<WeightChart points={{ date: string; kg: number }[]} />` (inline SVG line with min/max labels; "Add your first weight" when empty; single point renders a dot).

- [ ] **Step 1: Write the failing tests:** same-day entry replaces the earlier one; `19.9` and `400.1` rejected; `72.345` stored as `72.3`; list is ascending and starts at `fromDate`; **B can't delete A's entry**.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Weight page: today's weight input, 30/90-day toggle, chart, list with delete.
- [ ] **Step 6:** Commit `feat: weight tracking`.

### Task 9: Photo and barcode logging

**Files:**
- Create: `lib/resize-image.ts` (client), `lib/off.ts`, `app/api/photo/route.ts`, `app/api/barcode/[code]/route.ts`, `app/(app)/add/photo/page.tsx`, `app/(app)/add/barcode/page.tsx`, `components/ReviewList.tsx`, `components/BarcodeScanner.tsx`, `tests/off.test.ts`, `tests/fixtures/off-product.json`

**Interfaces:**
- Consumes: `analyzeFoodImage`, `AiError`, `FoodGuess`, `saveFoodsAction`, `currentUser`.
- Produces in `lib/off.ts`: `type Per100g = { calories: number; protein: number; carbs: number; fat: number }`; `type Product = { code: string; name: string; servingGrams: number | null; per100g: Per100g }`; `isBarcode(s: string): boolean` (8–14 digits); `parseOffProduct(json: unknown): Product | null` (null when `status !== 1` or no energy; kcal from `energy-kcal_100g`, else `energy_100g / 4.184`; name from `product_name`, else `"Product <code>"`; `servingGrams` from `serving_quantity` when > 0); `lookupBarcode(code: string, fetchFn?: typeof fetch): Promise<Product | null>` (GET `https://world.openfoodfacts.org/api/v2/product/<code>.json?fields=product_name,nutriments,serving_quantity`, header `User-Agent: NutriTrack/1.0`, 8 s timeout); `nutritionFor(per100g: Per100g, grams: number): Per100g` (calories integer, macros 1 decimal).
- Produces in `lib/resize-image.ts`: `resizeImage(file: File, max = 1024, quality = 0.8): Promise<string>` (JPEG data URL via canvas).
- `POST /api/photo` body `{ image: string; mode: 'meal' | 'label' }` → `200 { items: FoodGuess[] }`, `401` if no user, `400` if image isn't a `data:image/jpeg;base64,` URL or is over 4 MB, `409 { error }` not configured, `429 { error }` rate limited, `502 { error }` failed.
- `GET /api/barcode/<code>` → `200 Product`, `404`, `400` bad code, `401` no user.

- [ ] **Step 1: Write the failing tests** `tests/off.test.ts`: fixture (Nutella-like: kcal 539, protein 6.3, carbs 57.5, fat 30.9, serving 15) parses; `nutritionFor(per100g, 15)` → `{ calories: 81, protein: 0.9, carbs: 8.6, fat: 4.6 }`; kJ-only product (`energy_100g: 2255`) → calories 539; `status: 0` → null; no energy at all → null; `isBarcode('123')` false, `isBarcode('3017620422003')` true; `lookupBarcode` with fake fetch sends the User-Agent header.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `lib/off.ts`. **Step 4:** Run → PASS.
- [ ] **Step 5:** Route handlers as specified. Photo page: "Take photo" (`<input type="file" accept="image/*" capture="environment">`) and "Choose photo", resize, show preview and a cute loading state, then `ReviewList` (editable rows: name, portion, kcal, P/C/F, remove button, meal picker, Save all → `saveFoodsAction` with `source: 'photo'`). Errors: 409 → "AI isn't set up yet. Ask an admin." (link to `/admin/ai` for admins); 429 → "Today's free AI limit is used up. Try later or enter it by hand."; empty → "Couldn't recognise food. Try another photo or enter it by hand." Each error links to manual entry.
- [ ] **Step 6:** Barcode page: `BarcodeScanner` (`BrowserMultiFormatReader.decodeFromVideoDevice` with the back camera; stops the camera on unmount and on result; shows "Camera blocked — type the number instead" on permission error) plus a number field. On found: product name, amount input in grams (and a servings input when `servingGrams`), live kcal/macros from `nutritionFor`, meal picker, Save (`source: 'barcode'`). On 404: "Not found" with "Photo of the label" (photo page with `mode=label`) and "Enter by hand".
- [ ] **Step 7:** `npm i @zxing/browser@0.2.1`. **Manual check** on a phone (via the deployed preview or `npm run dev -- -H 0.0.0.0` on the same Wi-Fi; camera needs HTTPS on phones, so use the Vercel preview): photo of a meal → review → save; scan a real product → save.
- [ ] **Step 8:** Commit `feat: photo and barcode logging`.

### Task 10: Vercel, Neon and deploy

**Files:**
- Create: `README.md` (setup + env vars, short)

- [ ] **Step 1: Owner step (local DB, needed before Task 3's manual check):** `npx vercel login`; `npx vercel link` (create project `nutri-track`); in the Vercel dashboard → Storage → add **Neon** Postgres to the project (owner accepts terms); `npx vercel env pull .env.local`.
- [ ] **Step 2: Owner step (secrets, never pasted into chat):** generate and add the encryption key without displaying it:

```powershell
node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64'))" | npx vercel env add ENCRYPTION_KEY production
```

Then `npx vercel env add ADMIN_USERNAME production` and `npx vercel env add ADMIN_PASSWORD production` (a strong password). Repeat for `development` and `npx vercel env pull .env.local`.
- [ ] **Step 3:** `npm run db:migrate` → tables created (re-running is safe).
- [ ] **Step 4:** `npm test` and `npm run build` → both pass.
- [ ] **Step 5:** `npx vercel deploy --prod` → note the URL.
- [ ] **Step 6: Smoke test** on the live URL: login as admin; Admin → AI setup: **owner** pastes the Gemini key from `gemini_key.txt`, Save, Test → OK; add manual food, water, weight; photo log on the phone; barcode scan on the phone; create a second user and confirm they see none of the admin's data.
- [ ] **Step 7:** Commit `docs: setup readme`.
