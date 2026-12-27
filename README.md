# Crash Your Math

*Don't mark the mistake. Play it.*

Work out a physics or chemistry problem by hand and watch what would happen with exactly your numbers. A car that should stop at the line drives backwards out of the picture. You find the mistake, fix it and play again. Built for ConstructEd 2026; work in progress.

**Try it: https://swulfen13.github.io/crash-your-math/** No account, no key. This online version has no server and therefore no AI: everything works except reading handwriting and drawings. For that, run it yourself with a Gemini key.

## What it does

- 44 ready-made problems: braking, throwing, reaction equations, solution volumes, atoms, bonds, ions, metals
- Shows charge: a wrong number of protons builds another element, extra charges stay visible, electrons that find no ion are left over
- Four ways to answer: example sheet (one click), photo, drawing, typing
- Shows what it read, so you can correct it before anything is played
- Finds the first wrong step and asks a question. Three hints, the solution only on request
- Plays the run before and after the fix side by side. No grades

## Detective

Backwards: you see the crash first and find out which mistake caused it. A wrong suspicion is played as well, so you see why it does not fit. 18 kinds of problems, three to four typical mistakes each, all without AI. Tests make sure that every mistake leads to a clearly different result.

## Class

One problem, everybody's results at once. Collect the results of a class, start them all together and talk about why car 3 goes backwards. Equal results share a lane. No names, no accounts, no marks. On request the app says which typical mistake would lead to a number, and admits when none fits. 55 ready problems of 18 kinds. A link holds the problem and the results.

## My notes

A free page for any problem of a known kind. Write the problem and your calculation as you would on paper, draw them, or take a photo, then press Visualize.

- With a calculation: it plays exactly your numbers, mistakes included, and asks about the first wrong step
- With the problem alone: it shows what is going on. Pull a slider and watch the picture and a graph follow. The answer itself is never shown
- Physics it knows: steady speed, speeding up, braking, falling, throwing, sliding down a slope, pendulums, crashes, pushing, springs, lifting, seesaws, levers, current, electric power, density, squeezing and heating a gas
- Chemistry it knows: amounts and solutions, pH of strong acids, mixing acid and base, electron dots for 14 molecules, any reaction equation made of known elements (20 are ready to pick), atoms and ions of the first 20 elements, salts from 14 plus ions and 12 minus ions, and metals that pass on electrons
- Share: a link holds the notes themselves. Nothing is uploaded, and the reader's own notes stay untouched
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

## Offline

The built app can be installed and works without a connection: typing, library, detective, class, all simulations. Reading printed photos also works offline once it has been used online. Only the AI needs the internet.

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

## Evaluation

What was measured, on 27 December 2026. Nothing here involves students yet.

| What | Result |
|---|---|
| Typed notes from our 55 class problems, each once right and once with every typical mistake (227 notes) | 227 understood, 172 of 172 mistakes noticed, 0 false alarms on 55 right ones |
| Printed problems as rendered test pictures, read on the device | 8 of 9 without AI (the ninth uses a handwriting font) |
| Automated tests | 336 pass |

The notes and pictures were made by us, for problems the app was built for, so these numbers show that the code does what it should, not how well it copes with real sheets. The first row is a test and can be repeated: `src/lib/evaluation.test.ts`.

Not measured yet: real handwriting, photos of real books, learning in a class.

## Limits

- Reading real handwriting has not been evaluated yet. On-device reading was only tried with nine rendered test pictures, not with real photos of a book.
- For your own equations the app checks whether the atoms add up, not whether the reaction really happens. Molecules are drawn as packed atoms, not in their real shape.
- The example sheets are set in a handwriting font with a stored reading. They are not student work.
- Atoms use the simple shell model, with a nucleus drawn far too big. Metals react in a fixed order (magnesium, aluminium, zinc, iron, copper, silver); acids and water are left out.
- Electron dots follow the octet rule and are drawn flat. Molecules that break the rule are left out.
- pH and mixing hold for strong acids and bases with one H⁺ or OH⁻ each. The colours show the direction, not a measured value.
- Motion ignores air resistance and rubbing. Some pictures are not to scale.
- Pictures go to Google Gemini. This app does not store them, but Google may use inputs from the free tier to improve its products.

## Third-party parts

[tesseract.js](https://github.com/naptha/tesseract.js) and its English and German language data read printed text (Apache-2.0, data packages MIT). The files are served by this app, so the picture stays on the device.

## Reused and new

From our earlier project StudySnap: `api/_lib/gemini.ts`, `api/_lib/http.ts`, `dev/apiMiddleware.ts`, `src/lib/api.ts`, `src/lib/image.ts`, `src/components/MathText.tsx`, some of them changed. Everything else is new. Built with help from AI (Claude Code).
