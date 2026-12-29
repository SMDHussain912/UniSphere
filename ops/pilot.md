# UniSphere pilot notes

## Try the learner journey

1. From the repository root, run `npm run setup` and `npm run doctor` using Node 24. Configure a local MongoDB URL and a fresh JWT secret in .env. Run `npm run seed:projects` to add any missing practice projects. Start both apps as described in the README.
2. Open Explore or press Ctrl / Cmd + K. The phone dock has Home, Learn, Practice, Community and Profile. Use the grid in the header to find Build, Code Lab and other pages. Staff tools require a staff account.
3. Sign in, choose a course goal and open a lesson. Add a note and wait for Synced before switching devices. A new goal changes the recommendation while the resume card keeps the last unfinished activity. On the phone, Chapters opens the course outline.
4. Open the array lesson at `/#/learn/javascript-fundamentals/m1-l0` and choose Practice. Try a constant return value. The example can pass while other inputs fail. Read the hint and correct the function. Attempt logs retain digests and scores. The separate private draft collection stores editable text. Guest drafts remain in session storage. Save conflicts require a choice between drafts.
5. Open the study streak project, keep the starter function name, and print the required lines for any input. Paste a short exact excerpt, explain a design decision and submit. Run the checks. The three seed rubrics require all criteria across multiple inputs. Other projects still use legacy output matching. All results are practice evidence.
6. Preview the revision before inviting a second account by email. The reviewer sees the selected excerpt, notes, date, score and checks in their inbox. They can leave one review per revision. New invitations require revoking existing access. The author can acknowledge feedback and create a fresh revision. Passing revisions support a public link. Anyone with the link can view the preview until revoked. Revoking access cannot retract copies already made.
7. Block controls apply to peer reviews. Reports go to the admin-only GET /api/v1/projects/revisions/reports endpoint. Assign a moderator and implement triage and resolution before opening enrollment.

## Native companion

In apps/mobile use `npm ci`, set EXPO_PUBLIC_API_URL to the reachable API URL including /api/v1 and run `npx expo start`. Use HTTPS off the local development machine. Phones cannot reach a developer laptop through localhost. Use a development build with the matching Expo SDK 58. Run `npm run lint` and `npx tsc --noEmit` before exporting.

The app reads the same workspace, lessons and feedback as the web client. Open a lesson online before going offline. Save notes explicitly. Native SecureStore can retain a pending note when sync fails. Large drafts may exceed device limits. Reopen the lesson online and save again to sync it. Challenge editing and review requests remain web tasks. Test session expiry, native captcha cookies, network changes, accessibility and offline recovery on physical devices before release.

## Execution service

Local development runs a short-lived WASM child per request. Production code execution fails closed without LAB_SOCKET. Start the service before switching the API. The repository includes an example Linux systemd unit in ops/unisphere-lab.service. It assumes a dedicated unisphere-lab user and shared unisphere-run group, with the API user in that group. Install only scripts/labService.js, utils/executeWasm.js, utils/wasmWorker.mjs, utils/AppError.js and the required runtime dependencies in /opt/unisphere-lab. Keep database and provider credentials out of the service directory and environment.

For a local socket smoke test use a private directory. In both shells set LAB_SOCKET to the same absolute unused socket path. Run `npm run lab:worker` in one shell and `npm start` in the other. Configure RUN_CONCURRENCY, LAB_MEMORY_LIMIT_MB, RUN_TIMEOUT_MS and COMPILED_RUN_TIMEOUT_MS consistently. The sample unit limits aggregate service resources. Verify systemd controls and worker egress on the deployment host. Restrict every caller with Unix socket permissions. An overloaded worker rejects jobs without queueing. Test overload, cancellation and memory pressure before allowing public execution. The service logs an ID, elapsed time, runtime, active jobs and exit code without code or stdin.

## Optional challenge hints

The default curated hints work without a provider. Enable the additional hint button with TUTOR_ENABLED=true and OPENAI_API_KEY on the API server only. A user must preview and select the sharing action. The server reconstructs the prompt from the public example, lesson title and fixed feedback for a failed attempt owned by the learner. It omits source, private notes, hidden tests and identity. This switch covers challenge hints only. The existing legacy AI endpoints are separate. Paid hint requests have per-process rolling limits of 8 per learner and 100 total per day, and a 120-token output cap. Use a provider spending cap and shared counters before scaling instances. Tests use a provider mock.

## Verification and rollout

Run the README tests against an isolated database. For browser checks install Python Playwright and Chromium, build the frontend, leave ports 3000 and 4173 free and run `python tests/browser/learning.py`. It starts a test-only local API, uses a deterministic captcha fixture, and cleans up its own random Mongo database. CHROMIUM can point to a local Chromium binary.

Back up Mongo before rollout. Confirm unique indexes for learning states, challenge attempts and sparse revision links. Existing lesson keys are unchanged. No destructive content migration is required. Existing scores are retained. Newly awarded project credit uses one badge per project per user. Reconcile earlier passes before credit-bearing use. The primary points update is atomic on the user record. XP and skill evidence are separate writes and still need reconciliation after interruptions.

Rollback by disabling hints and execution, draining worker calls, and reverting both web and API releases together. Retain learning states, submissions and safety records. Do not expose older review routes or public listings without their access checks. Confirm revoked links stay inaccessible. Rehearse database restoration and rollback on staging first.

Still required for a pilot are deployed isolation and load testing, moderator operations, a privacy and accessibility audit, a staging restore drill, and observation with real learners. The longer-term career, formal exam, institution, team collaboration and research phases remain separate projects.

## Aggregate measures and performance

Run `node scripts/pilotMetrics.js` against the pilot database. The rolling seven-day count includes each learner once. Eligibility means opening a JavaScript lesson or challenge, completing a linked lesson, passing a challenge, or submitting a linked project. The remaining counts require a linked lesson completion, then a passing attempt, then a project submission in that order within the window. Older lesson completions without dates are excluded. The report outputs counts only. Keep staff and demonstration accounts separate from the pilot database.

Run `npm run build:rust` and `node scripts/benchmarkRank.js` on each deployment target. The benchmark includes startup and serialization, checks parity with JavaScript, and reports median time over five runs. Memory is cumulative peak Node RSS, excluding the Rust child. A local run took about 40 ms in JavaScript and 58 ms in Rust at 5,000 candidates × 32 requirements, and 179 ms in JavaScript and 97 ms in Rust at 5,000 × 80. The 200,000 comparison threshold is provisional. Recheck it with real workload distributions.
