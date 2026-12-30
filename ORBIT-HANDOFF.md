# UniSphere · Orbit Run handoff

The game is on `feature/orbit-run`. Keep development on this branch until reviewed for merge.

## Current gameplay

- Eight programming missions, daily puzzles, hints, rewind, variable playback speed and optional synthesized sound effects.
- Four campaign sectors with JavaScript repair challenges, pilot ranks and badges. Signed-in campaigns sync through `/api/v1/orbit`. The server replays flight programs and checks boss expressions using `Frontend/public/orbit/rules.js`. Atomic best scores and one badge per sector determine XP. Keep this rules file available to the backend when packaging it. Guest campaigns and daily streaks remain local. Drafts use session storage. These rewards are separate from course grades.
- Drag the 3D board or use the rotation slider. Top view switches to the original grid. Reduced motion disables interpolation. Arrow keys program the ship and 2 or 3 add loops when unlocked.
- Local checks passed with Chromium at 1360px and 360px, including Web Audio activation, guest play, account sync and repeat rewards. Logic checks cover 366 daily puzzles and all 108 boss answer combinations.

## Local checks

From the repository root, inspect the working tree first and preserve local changes. Use a current Node.js LTS version compatible with Vite.

```sh
git status -sb
npm ci --prefix Frontend --include=dev
node --test Frontend/tests/orbit.test.mjs
npm run test:auth --prefix Frontend
npm run build --prefix Frontend
npm run dev --prefix Frontend
```

Open /orbit.html at the address Vite prints. Check the home and Explore links, mobile layout at 360px, keyboard controls, reduced motion, sound toggle, pause during a loop, rewind across a pickup, daily draft recovery, boss unlocks and repeat rewards. Check the browser console and fix failures before merging. Run `python tests/browser/orbit.py` and `python tests/browser/learning.py` separately. Each requires a production frontend build, backend dependencies, local MongoDB, Playwright, Chromium and free ports 3000 and 4173.

## Next development work

Extend the playful learning experience across the web and mobile learner journeys. Prioritize durable offline retries. Pending submissions currently stay in memory until synced or the page closes. Preserve guest play, accessibility and optional sound.

An earlier cloud workspace became unavailable before its separate learner-pilot changes were committed. Local branch and unreachable commit checks found no matching pilot snapshot. Compare the repository against the intended features, especially native mobile challenge editing and peer reviews, moderation, privacy controls, lesson bookmarks, community threads, and Python and SQL practice. Do not assume those changes are included in this branch.
