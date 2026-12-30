# UniSphere · Orbit Run handoff

The game is on `feature/orbit-run`. The latest gameplay commit at handoff is `8339df8`. Keep the branch separate from main until the web build and browser checks pass.

## What works in the logic checks

- Eight programming missions, daily puzzles, hints, rewind, variable playback speed and optional synthesized sound effects.
- Four campaign sectors with JavaScript repair challenges, pilot ranks and badges. Stars, XP and badges are browser-local. Drafts use session storage. These rewards are separate from course grades.
- The previous checks used a JavaScript runtime and a simulated page. They covered 366 daily puzzles and all 108 boss answer combinations. Real browser rendering and audio still need verification.

## First local checks

From the repository root, inspect the working tree first and preserve local changes. Use a current Node.js LTS version compatible with Vite.

```sh
git status -sb
npm ci --prefix Frontend --include=dev
node --test Frontend/tests/orbit.test.mjs
npm run test:auth --prefix Frontend
npm run build --prefix Frontend
npm run dev --prefix Frontend
```

Open /orbit.html at the address Vite prints. Check the home and Explore links, mobile layout at 360px, keyboard controls, reduced motion, sound toggle, pause during a loop, rewind across a pickup, daily draft recovery, boss unlocks and repeat rewards. Check the browser console and fix failures before merging. The separate full learning flow in tests/browser/learning.py requires a production frontend build, backend dependencies, local MongoDB, Playwright, Chromium and free ports 3000 and 4173.

## Next development work

Extend the playful learning experience across the web and mobile learner journeys. Prioritize account-backed progress with server validation and duplicate reward prevention. Preserve guest play, accessibility and optional sound.

An earlier cloud workspace became unavailable before its separate learner-pilot changes were committed. Check for recoverable work before rebuilding. Compare the repository against the intended features, especially native mobile challenge editing and peer reviews, moderation, privacy controls, lesson bookmarks, community threads, and Python and SQL practice. Do not assume those changes are included in this branch.
