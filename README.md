# Outfit Check

A mobile outfit check for dates and casual nights out. The goal: one occasion-specific verdict, one reason, and at most one change. The next question is whether another pair of shoes would work better.

## Current status

The first milestone is an interactive local preview: choose a photo, select an occasion, and see a clearly labeled sample verdict. The sample changes with the occasion, not the photo or venue text. Images stay in browser memory, and there is no upload endpoint, live AI, or shoe comparison yet. Follow [issue #1](https://github.com/Suryakarthik-1/outfit-check/issues/1) for progress.

## Local development

Use Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000>. For verification:

```sh
npx playwright install chromium
npm test
npm run build
```

## Pilot scope

- Start with one outfit photo, a date or casual night out, and optional venue detail.
- Do not rate people, guess about unseen items, or collect skin tone, photos, or accounts for the pilot.
- No real-photo AI processing until provider terms and the disclosure are verified. Before any external processing, show exactly what is sent and allow face exclusion.
- Pilot target: 10 real outings from at least 5 testers; continue if specific advice helps at least 7 decisions.
- Do not attach personal photos or credentials to this public repository or its issues.
