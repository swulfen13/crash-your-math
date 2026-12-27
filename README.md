# Crash Your Math

*Don't mark the mistake. Play it.*

Work out a physics or chemistry problem by hand and watch what would happen with exactly your numbers. A car that should stop at the line drives backwards out of the picture. You find the mistake, fix it and play again. Built for ConstructEd 2026; work in progress.

## What it does

- Seven problems: braking, throwing, reaction equations, solution volumes
- Four ways to answer: example sheet (one click), photo, drawing, typing
- Shows what it read, so you can correct it before anything is played
- Finds the first wrong step and asks a question. Three hints, the solution only on request
- Plays the run before and after the fix side by side. No grades

## How it works

The AI only reads the sheet. Tested code does all calculating, checking and moving.

- `api/read.ts` sends the picture to Gemini and gets back the lines as written, mistakes included
- `src/lib/check.ts` recalculates each step and finds the first wrong one
- `src/lib/simulate.ts` and `src/lib/reaction.ts` turn the student's numbers into motion
- `src/components/scenes/` only draws

## Run it

```
npm install
npm run dev
npm test
npm run build
```

Example sheets, typing and all simulations work without a key. To read photos and drawings, copy `.env.example` to `.env` and add a Gemini key.

## Limits

- Reading real handwriting has not been evaluated yet.
- The example sheets are set in a handwriting font with a stored reading. They are not student work.
- Motion ignores air resistance. Some pictures are not to scale.
- Pictures go to Google Gemini. This app does not store them, but Google may use inputs from the free tier to improve its products.

## Reused and new

From our earlier project StudySnap: `api/_lib/gemini.ts`, `api/_lib/http.ts`, `dev/apiMiddleware.ts`, `src/lib/api.ts`, `src/lib/image.ts`, `src/components/MathText.tsx`, some of them changed. Everything else is new. Built with help from AI (Claude Code).
