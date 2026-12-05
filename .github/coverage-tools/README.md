# Authored coverage

From the repository root with Node.js 24:

```sh
npm ci --prefix .github/coverage-tools --ignore-scripts
npm run --prefix .github/coverage-tools report
```

Measures authored rules and UI in game.ts and app.ts. Excludes generated JavaScript, test fixtures, and tooling. No coverage threshold is enforced.

The shipped rules suite and deterministic DOM and timer fixture test setup, actual card actions, bot turns, scoring, and round transitions. The fixture seeds shuffles and stages some end-of-round states; it is not a browser test or an uninterrupted game.
