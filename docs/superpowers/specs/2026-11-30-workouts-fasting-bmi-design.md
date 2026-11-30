# Workouts, fasting and BMI (short design)

Approved by the owner 2026-11-30 ("A, go ahead"). Builds two items from the main spec's "Next phase" plus BMI.

## Why

The owner wants calories out next to calories in, a fasting timer, and BMI from their weight.

## Decided by the owner

- Workouts give food back: calories left = goal − eaten + burned (option A).
- Height in Settings (cm), BMI on the Weight page.
- Fasting as its own tab with a timer and history.

## Design

- **Height and BMI.** `users.height_cm` (100–250). BMI = latest weight ÷ (height in m)², one decimal, with WHO bands: under 18.5 underweight, under 25 healthy, under 30 overweight, else obese. No height or no weight → a hint instead.
- **Workouts.** Table `workouts` (user, date, kind, minutes 1–600, calories 0–5000). Kinds: walk, run, cycle, swim, strength, yoga, other, each with a MET value. Estimate = MET × latest kg (70 when none) × hours. The add form shows the estimate live; leaving calories blank saves the estimate. Today shows a Workouts card (list, delete, add). The ring and the mascot use goal + burned.
- **Fasting.** Table `fasts` (user, started_at, ended_at null while running, target_hours 12–72). At most one running fast per user (partial unique index). Fasting tab: pick 14/16/18/20 h and Start, or while running a live ring toward the target with End and an editable start time (not in the future, not before 72 h ago). History of the last 20 fasts with duration and hit/miss, each deletable.

## Approaches

- Calories from a MET table (chosen): instant, free, no AI quota.
- AI estimate per workout: uses the small Gemini quota for a number the table gives just as well.
- Sets/reps/weight logging: much more UI for little gain now. Left for later.

## Left to the builder

Wording, exact MET numbers, layout.
