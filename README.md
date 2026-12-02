<p align="center"><img src="public/mark.svg" alt="" width="60"></p>
<h1 align="center">LearnSphere LMS</h1>
<p align="center">A browser-only learning workspace for BrightPath Learning Academy.</p>

LearnSphere is a React and TypeScript portfolio project. The Admin, Instructor, and Student views share the same fictional data. A course can go from draft to published, then from enrollment to a completed course and a downloadable demo certificate.

![LearnSphere student dashboard](docs/student-dashboard.png)

## Quick start on Windows

1. Install **Node.js 24** if needed.
2. Extract the full ZIP, including the `dist/` folder.
3. Double-click **`Start LearnSphere.cmd`** and leave that window open.
4. Go to **[http://127.0.0.1:4176](http://127.0.0.1:4176)**. The demo opens as Student Alex Rivera.

The bundled launcher only serves static files on your computer. You do not need `npm install` for the prebuilt application. Do not open `dist/index.html` directly.

## What you can do

| Workspace | Workflows |
| --- | --- |
| **Admin** · Morgan Reyes | Add and edit demo users; manage categories and academy settings; approve or return a course with feedback; suspend or restore enrollment access; view analytics. |
| **Instructor** · Andrea Chen | Create, preview, duplicate, and submit courses; build and reorder modules, lessons, and quizzes; archive courses; view rosters and gradebooks; give local feedback. |
| **Student** · Alex Rivera | Browse and enroll; open lessons and manually mark them complete; answer and retake quizzes; see grades, progress, and demo certificates. |

Use the account button in the top right to switch between roles or choose another active demo account. The academy starts with 90 accounts, 15 courses, 60 modules, 180 lessons, 45 quizzes, and 200 enrollment records.

## Try a complete learning workflow

1. Switch to **Andrea Chen**. Select **Create course**, fill in the course details, then **Create draft**.
2. In the builder, add a module and a required lesson with written content. Add a required quiz with a passing score of **80%** and **2 attempts**.
3. Add three multiple-choice questions worth **5**, **3**, and **2** points. Mark each answer key. Select **Submit for review**.
4. Switch to **Morgan Reyes**. Open **Course approvals**, preview the material, then **Approve and publish**.
5. Switch to **Alex Rivera**. Find the course in the **Course catalog**, enroll, and complete the lesson. Progress should be **50%**.
6. Answer only the 5- and 2-point questions correctly. The quiz scores **70%**, progress stays at **50%**, and no certificate is issued. On the retake, get the 5- and 3-point questions right for **80%**. Progress reaches **100%** and **Certificates** offers a PDF.
7. Switch back to Andrea. Open the course **Gradebook** to see both attempts and the best result. You can leave feedback, which Alex sees under **My grades**.

For a shorter demo, use **React Fundamentals**, which Alex is already enrolled in. The lesson **Set up your workspace** includes a bundled sample video, captions, and a downloadable checklist.

## Develop and test

```powershell
npm.cmd ci
npm.cmd run dev
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

For the Chromium end-to-end test:

```powershell
npx.cmd playwright install chromium
node scripts/serve.mjs
```

Leave the static preview running, then open a second terminal and run `npm.cmd run test:browser`. Test artifacts are written under `test-results/`. You can override the target with `TEST_URL` or the executable with `CHROMIUM_PATH`. On macOS or Linux use `npm` and `npx` instead of the `.cmd` wrappers.

To deploy the demo, publish the contents of `dist/` to a static host. Hash routing works without rewrites. No backend deployment is required. Data is tied to the exact browser profile and URL, including hostname and port.

## Architecture

- `src/app/`: routing, demo workspace and role guard.
- `src/features/`: course catalog, Student experience, Instructor studio, Admin tools, and analytics.
- `src/domain/`: types, validation, command rules, scoring, and progress calculations, independent of React.
- `src/data/`: sample data and a Dexie repository. Read-modify-write mutations run in one IndexedDB transaction and views subscribe to repository changes.
- `src/components/` and `src/styles/`: reusable native controls, navigation, design tokens, and responsive layouts.
- `tests/`: Vitest business-rule and IndexedDB tests, plus Playwright browser coverage.

Read [Business rules and verification](docs/VERIFICATION.md) for details.

## Demo limits

Accounts, answer keys, grades, and awards are stored in this browser and are not secure or independently verified. Do not enter real learner information. There is no server login, multi-device sync, messaging infrastructure, assignment-file grading, secure video hosting, or production credential verification. The local settings reset is destructive; it requires confirmation.
