# UniSphere

UniSphere combines self-paced courses, hands-on coding, project assessments, exams and job applications. The React frontend lives in `Frontend/`. The Express API uses MongoDB.

See the [pilot guide](ops/pilot.md) for the workspace, native companion, review controls, optional tutor and lab service.

## Local setup

Use Node.js 22.12 or newer, npm and a local MongoDB instance. Run the following commands from the repository root.

```sh
npm run setup
npm run doctor
cp -n .env.example .env
```

Set `MONGO_URL` and a unique `JWT_SECRET` in `.env`. Use `npm run seed:projects` to insert missing starter projects without replacing existing ones. The course catalog loads directly from YAML. The separate legacy `npm run seed` command is for disposable demo databases only.

Run `npm start` and `npm run dev --prefix Frontend` in separate terminals. Visit [the web app](http://localhost:5173/). Ctrl or Cmd + K opens search. Signed-in users can save progress, take module quizzes and open JavaScript and SQL exercises in Code Lab.

The setup command installs both dependency trees from their lockfiles, including development dependencies and local binaries. It replaces existing node_modules directories. Run `npm run doctor` for a read-only check if Vite or a bundled font cannot be found.

## Challenges

Open `/#/challenges` or `/#/challenges/study-days`. Each JavaScript exercise includes a linked lesson and project. Guest drafts stay in the current tab. Signed-in challenge drafts and lesson notes sync to the learner’s account. Running the sample uses Code Lab. Submitting evaluates additional inputs in the same WebAssembly sandbox. Practice checks compare returned values on the server and award learning points once per challenge. They are not formal qualifications. Attempt history stores a digest, version and score. Private drafts are stored separately.

Course lessons need explicit permanent IDs in the form `m0-l0`. Preserve each ID when moving a lesson. Assign unused IDs to new lessons. The original IDs are retained for all existing courses.

## Code Lab

Authenticated `POST /api/v1/code/run` accepts `language`, `code` and optional `input`. The response data includes `output`, `error`, `exitCode` and `language`. JavaScript uses QuickJS, Python, Ruby, C and C++ use Runno WASI runtimes, and SQL uses a fresh SQLite database via sql.js. QuickJS supports standalone programs without the Node.js API, browser DOM or JSX. Existing Java, Go and Rust snippets remain editable. Ctrl or Cmd + Enter runs the editor contents.

Each run uses a short-lived child process with an empty environment. Guest code runs inside WebAssembly with a virtual filesystem. The three starter projects run the submitted function on multiple inputs. Legacy projects still use output matching. It does not execute repository commands. These checks provide practice feedback and cannot verify how a solution was implemented.

Production execution requires a separate service configured with LAB_SOCKET. See [the worker instructions](ops/pilot.md). The runner has no Docker or WebSocket terminal dependency. Pro study sessions use `sessionType=practice` and open `/#/code`. If upgrading a live deployment, drain legacy desktop and code-server sessions and remove old containers and socket mounts before switching. Delete obsolete `DOCKER_HOST` and `TERMINAL_ENABLED` settings.

- `LAB_ENABLED=false` disables runs and new practice sessions.
- `RUN_CONCURRENCY` limits simultaneous runs per API process. Only one run per learner is allowed at a time.
- `RUN_TIMEOUT_MS` defaults to 10 seconds. `COMPILED_RUN_TIMEOUT_MS` allows 30 seconds for C and C++ compilation and execution combined.
- `LAB_MEMORY_LIMIT_MB` sets V8 old-space and per-WebAssembly-memory limits separately. The default is 256 MiB for each. Compilers and worker threads can use additional memory. Apply OS resource limits and a dedicated low-privilege service account before offering public execution. The response clips each output stream to 32,000 characters after execution.

## Rust candidate ranking

With a Rust toolchain installed, run `npm run build:rust` before starting the API. Package the resulting `native/rank` executable for the target platform. It processes batches with at least 200,000 candidate–requirement comparisons and keeps the top 50 in stable order. Only numeric skill vectors and requirements cross the process boundary. Small batches and installations without the binary use JavaScript. The API logs a warning if native execution fails.

## Verification

The backend suites delete their test databases. Use a separate local test database, never a development or production connection.

```sh
MONGO_URL=mongodb://127.0.0.1:27017/unisphere_disposable_test npm test
npm run test:auth --prefix Frontend
npm run build --prefix Frontend
```

## Staff Roles

| Role | Email (seed) | Responsibilities |
| --- | --- | --- |
| Super Admin | superadmin@unisphere.com | Everything, plus creating and managing admin accounts |
| Administrator | admin@unisphere.com | Full operations access except admin account management |
| Exam Officer | exam@unisphere.com | Exams, exam centers, enrollment review and confirmation |
| Hall Ticket Officer | hallticket@unisphere.com | Hall ticket generation, reprinting and issuing for confirmed enrollments |
| Question Setter | question_admin | Question banks, question papers, official answer key upload and publication |
| Answer Evaluator | grader@unisphere.com | Answer sheet verification, descriptive marking and result publication |

All seeded staff accounts use the password UniSphere@123.

## Selection Workflow

1. Candidate registers and enrolls for an exam and receives a registration number.
2. Exam Officer confirms the enrollment, assigns an exam center and records fee payment.
3. Hall Ticket Officer generates the hall ticket with roll number, venue and reporting time.
4. Candidate takes the exam online; MCQs are auto scored and descriptive answers are stored.
5. Answer Evaluator verifies the sheet against the official answer key, awards descriptive marks and publishes the final result with pass or fail status.
6. Question Setter manages question papers and publishes official answer keys after the exam.

## Learning Platform (Courses and Quizzes)

Course content lives in YAML files under `content/courses/`. Each file defines a course with modules, lessons and module quizzes. The server validates, caches and hot-reloads the catalog on file change, so a new course file appears without a restart.

- `GET /api/v1/courses` public catalog with search, category and level filters plus pagination.
- `GET /api/v1/courses/:slug` full course detail with modules, lessons and starter code.
- `POST /api/v1/courses/:slug/lessons/:lessonId/complete` records progress and awards learning points (+5 per lesson, +50 on completion).
- `GET /api/v1/courses/my/progress` lists the signed-in learner's progress.
- `GET /api/v1/quizzes/course/:slug` module quizzes for a course; correct answers are never exposed.
- `POST /api/v1/quizzes/:id/attempt` submits and auto-grades an attempt; retakes are allowed and the best score counts. Points equal half the improvement over your previous best score.
- `GET /api/v1/quizzes/:id/attempts/mine` attempt history.

Learning points accumulate on the user and will power the leaderboard and learner directory.
