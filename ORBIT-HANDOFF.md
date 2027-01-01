# UniSphere · Orbit Run and Cargo Lab handoff

The web games are on `feature/orbit-run`. Keep development on this branch until reviewed for merge.

## Current gameplay

- Eight programming missions, daily puzzles, hints, rewind, variable playback speed and optional synthesized sound effects.
- Four campaign sectors with JavaScript repair challenges, pilot ranks and badges. Signed-in campaigns sync through `/api/v1/orbit`. The server replays flight programs and checks boss expressions using `Frontend/public/orbit/rules.js`. Keep both rules.js and cargo.js from that folder available to the backend when packaging it. Guest campaigns and daily streaks remain local. Drafts use session storage. These rewards are separate from course grades.
- Cargo Lab at `/cargo.html` teaches Python list operations in eight dispatches. Click a source and destination bay to write a transfer, or edit the Python subset directly. The client and server share the same bounded interpreter for transfers, reversal and single-level range loops. It never runs arbitrary code.
- Each dispatch awards 25 XP once. A perfect campaign across both games earns 600 XP and the Fleet master rank. The server derives XP from best scores, boss badges and dispatch flags. Account submissions retry on reconnect or reload within the same tab using account-scoped session storage. Close the tab only after the campaign syncs.
- Drag the 3D board or use the rotation slider. Top view switches to the original grid. Reduced motion disables interpolation. Arrow keys program the ship and 2 or 3 add loops when unlocked.
- Local checks passed with Chromium at 1360px and 360px, including Web Audio activation, guest play, account sync and repeat rewards. Logic checks cover 366 daily puzzles and all 108 boss answer combinations.

## Local checks

From the repository root, inspect the working tree first and preserve local changes. Use a current Node.js LTS version compatible with Vite.

```sh
git status -sb
npm ci --prefix Frontend --include=dev
node --test Frontend/tests/*.test.mjs
npm run test:auth --prefix Frontend
npm run build --prefix Frontend
npm run dev --prefix Frontend
```

Open /orbit.html and /cargo.html at the address Vite prints. Check the home and Explore links, mobile layout at 360px, keyboard controls, reduced motion, sound toggle, pause during a loop, rewind across a pickup, daily draft recovery, boss unlocks and repeat rewards. Check the browser console and fix failures before merging. Run `python tests/browser/orbit.py` and `python tests/browser/learning.py` separately. Each requires a production frontend build, backend dependencies, local MongoDB, Playwright, Chromium and free ports 3000 and 4173.

## Next development work

Extend the playful learning experience across the web and mobile learner journeys. Consider extending pending submission recovery across browser restarts. Preserve guest play, accessibility and optional sound.

An earlier cloud workspace became unavailable before its separate learner-pilot changes were committed. Local branch and unreachable commit checks found no matching pilot snapshot. Compare the repository against the intended features, especially native mobile challenge editing and peer reviews, moderation, privacy controls, lesson bookmarks, community threads, and Python and SQL practice. Do not assume those changes are included in this branch.

## Interactive campus

The guest homepage and #/campus use a draggable orthographic city. The signed-in dashboard has a campus entrance. The original course globe stays at #/map. The campus offers 10 hands-on activities, including a local two-player duel. Exploration markers are browser-local, independent of grades and XP. SQL, JSX and Markdown exports are generated in the browser.

Run node --test Frontend/tests/campus.test.mjs and the expanded tests/browser/learning.py. The campus needs visual review at desktop and phone sizes before merge.

## Campus street view

Choose Walk in 3D on the campus. WebGL draws a boulevard with ten doors. Focus the canvas and use arrows or WASD, then press Enter at a door. The touch pad and Visit button are alternatives. City map remains available without GPU support. Day or night is initialized from local time. Rain and synthesized audio effects are opt-in.

Daily and weekly challenges use UTC dates, with weeks starting Monday. Repeat an existing workshop to count it for the current challenge. Campus ranks and suit colors use unique completed labs, separately from account XP. Campus history now syncs for signed-in learners. Guest history and suit choice remain browser-local. Run node --test Frontend/tests/journey.test.mjs and tests/browser/learning.py as described above. Verify WebGL rendering and touch input on hardware before merging.

## Campus skill paths

Six learning paths share ten labs. POST /api/v1/orbit/campus merges the most recent UTC day per lab using MongoDB $max. The current account ID must match the session. Self-reported visits never grant game XP or verified grades. Legacy completions without dates count toward rank only. Guests keep separate progress. Sync retries on focus, reconnect or manual retry while the campus is open. Path preference stays on device.

Run node --test Frontend/tests/progress.test.mjs and the Orbit browser suite. Verify offline edits and login switching on a real server before merging.
