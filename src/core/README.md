# Garnish core

What the site (TheGarnish) and Garnish Venue share: the drinks, the bottles, the nine worlds,
the drink maths, the alcohol-free stand-ins, the glass drawings and the logo.

- **Changed only in TheGarnish.** Venue holds an exact copy, made with `npm run core` in the
  site (`scripts/core-copy.mjs`), with `CORE.json` beside it: the site's commit and a hash of
  every file. Venue's tests refuse a copy edited in place: change the core here, copy it over,
  and open a PR in both.
- **Self-contained.** Files here import only each other, by relative paths: no `@/`, no
  packages, nothing from Next.js, no `"use client"`, no browser or server globals.
  `tests/core.test.mjs` checks it. A component here is a plain drawing without hooks, so the
  server, share cards and Venue can all render it.
- **Languages.** Every text is an `L`: Turkish and English required, Russian, German, Arabic,
  French and Spanish optional (Venue's guest menus; English when one is missing).

| Path | What |
| --- | --- |
| `types.ts` | Shared types: `Lang`, `L`, `WorldId`, `Ingredient`, `Cocktail`, `Glass`, `Method`, `Ice`, `Root`, `Mood`, `BottleShape`, `SeasonId` |
| `data/cocktails.ts`, `seasonDrinks.ts` | Every drink, garnishes, the six families, moods; the season's drinks |
| `data/ingredients.ts`, `ingredientsMore.ts`, `bottleGuide.ts` | Every bottle, with what to look for on its label (never a brand) |
| `data/worlds.ts`, `worlds/` | The nine worlds: one folder each (`index.ts` who it is, `kit.ts` its motifs, `world.css` its rules) |
| `balance.ts` | Dilution, strength, sugar and acid, calories, colour |
| `zero.ts` | The alcohol-free stand-ins |
| `themeKit.ts` | The worlds' motifs as CSS variables |
| `components/glassSvg.tsx`, `Logo.tsx` | The glass drawings and the logo |
