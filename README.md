# Crash Your Math

*Don't mark the mistake. Play it.*

Work out a physics problem and watch what would happen with exactly your numbers. Built for ConstructEd 2026; work in progress.

**Works now:** two braking problems, typed working (formula, numbers, result), step check, simulation, one guiding question.
**Not built yet:** reading handwriting from a photo, step-by-step hints, before/after view, chemistry.

```
npm install
npm run dev
npm test
npm run build
```

- `src/lib/check.ts` recalculates each step and finds the first wrong one
- `src/lib/simulate.ts` turns the student's number into motion
- `src/components/Scene.tsx` only draws

Reused from our earlier project StudySnap: `src/components/MathText.tsx`. Everything else is new. Built with help from AI (Claude Code).
