# Crash Your Math

*Don't mark the mistake. Play it.*

Work out a physics or chemistry problem by hand and watch what would happen with exactly your numbers. A car that should stop at the line drives backwards out of the picture. You find the mistake, fix it and play again. Built for ConstructEd 2026; work in progress.

## What it does

- 38 ready-made problems: braking, throwing, reaction equations, solution volumes, atoms, ions, metals
- Shows charge: a wrong number of protons builds another element, extra charges stay visible, electrons that find no ion are left over
- Four ways to answer: example sheet (one click), photo, drawing, typing
- Shows what it read, so you can correct it before anything is played
- Finds the first wrong step and asks a question. Three hints, the solution only on request
- Plays the run before and after the fix side by side. No grades

## My notes

A free page for any problem of a known kind. Write the problem and your calculation as you would on paper, draw them, or take a photo, then press Visualize.

- With a calculation: it plays exactly your numbers, mistakes included, and asks about the first wrong step
- With the problem alone: it shows what is going on. Halve or double a value and watch what changes. The answer itself is never shown
- Physics it knows: steady speed, speeding up, braking, falling, throwing, pushing, springs, lifting, current, electric power, density
- Chemistry it knows: amounts and solutions, any reaction equation made of known elements (20 are ready to pick), atoms and ions of the first 20 elements, salts from 14 plus ions and 12 minus ions, and metals that pass on electrons
- Library: pick a kind of problem, fill in your numbers, done
- Photo of printed text: read on the device first, the AI only helps if that fails

## How it works

The AI only reads the sheet. Tested code does all calculating, checking and moving.

- `api/read.ts` sends the picture to Gemini and gets back the lines as written, mistakes included
- `src/lib/check.ts` recalculates each step and finds the first wrong one
- `src/lib/simulate.ts` and `src/lib/reaction.ts` turn the student's numbers into motion
- `src/lib/notes.ts` and `src/lib/understand.ts` read typed notes in English or German with plain code, no AI
- `src/lib/balance.ts` finds the numbers for any equation
- `src/lib/ocr.ts` reads printed text in the browser with Tesseract and repairs typical slips such as `m/s?` for `m/s²`
- `src/library/` holds the vehicles, balls, glasses and molecules. All drawn in advance, nothing is generated
- `src/components/scenes/` only draws

## AI use

In My notes, a photo of printed text is read in the browser and needs no AI if every number was found. Handwriting, drawings and photos of an answer sheet use one request each, with no automatic second try unless Gemini reports too many requests. The browser remembers the text of the last 40 readings, not the pictures, so the same picture is never sent twice. Typing, the library, examples, hints and all animations use none.

## Run it

```
npm install
npm run dev
npm test
npm run build
```

Example sheets, typing and all simulations work without a key. To read photos and drawings, copy `.env.example` to `.env` and add a Gemini key.

## Limits

- Reading real handwriting has not been evaluated yet. On-device reading was only tried with nine rendered test pictures, not with real photos of a book.
- For your own equations the app checks whether the atoms add up, not whether the reaction really happens. Molecules are drawn as packed atoms, not in their real shape.
- The example sheets are set in a handwriting font with a stored reading. They are not student work.
- Atoms use the simple shell model, with a nucleus drawn far too big. Metals react in a fixed order (magnesium, aluminium, zinc, iron, copper, silver); acids and water are left out.
- Motion ignores air resistance. Some pictures are not to scale.
- Pictures go to Google Gemini. This app does not store them, but Google may use inputs from the free tier to improve its products.

## Third-party parts

[tesseract.js](https://github.com/naptha/tesseract.js) and its English and German language data read printed text (Apache-2.0, data packages MIT). The files are served by this app, so the picture stays on the device.

## Reused and new

From our earlier project StudySnap: `api/_lib/gemini.ts`, `api/_lib/http.ts`, `dev/apiMiddleware.ts`, `src/lib/api.ts`, `src/lib/image.ts`, `src/components/MathText.tsx`, some of them changed. Everything else is new. Built with help from AI (Claude Code).
