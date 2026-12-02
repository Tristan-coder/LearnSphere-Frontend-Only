<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/learnsphere-logo-dark.svg">
    <img src="public/brand/learnsphere-logo.svg" alt="LearnSphere Learning Management System" width="420">
  </picture>
</p>

# LearnSphere LMS

A frontend-only learning management system for the fictional **BrightPath Learning Academy**. Instructors build courses, admins review and publish them, and students enroll, learn, take quizzes, and download demo certificates. All three workspaces use the same data in one browser.

> This is a portfolio demo, not a production LMS. The account switcher simulates roles; there is no sign-in server, access-control boundary, or cloud storage. Do not enter real student information.

[Windows quick start](#windows-quick-start) · [Demo walkthrough](#demo-walkthrough) · [Development](#development) · [Logo files](#logo-files)

![LearnSphere student dashboard showing course progress, lessons and learning activity](docs/student-dashboard.png)

## Windows quick start

1. Install **Node.js 24**.
2. Extract the entire release ZIP. Keep the `dist` folder next to **Start LearnSphere.cmd**.
3. Double-click **Start LearnSphere.cmd**, then open **[http://127.0.0.1:4176](http://127.0.0.1:4176/)**. Leave the launcher window open while you use the demo.

The prebuilt release does **not** need `npm install`. If you cloned the source instead of downloading the release, follow [Development](#development) below. Opening `dist/index.html` directly will not work.

## Demo walkthrough

Use the **account button at the top right** to switch accounts. The app opens as Alex Rivera.

| Try as | What to do |
| --- | --- |
| **Alex Rivera · Student** | Open **My learning → React Fundamentals → Set up your workspace**. Try the sample video and checklist, then mark the lesson complete. Browse the catalog, take quizzes, and check grades, progress, and certificates. |
| **Andrea Chen · Instructor** | Create a draft, add or reorder modules, write lessons and weighted quizzes, then submit for review. Check your roster and gradebook and leave feedback. |
| **Morgan Reyes · Admin** | Open **Course approvals**, preview a submitted course, then publish it or return it with feedback. You can also manage demo users, categories, and enrollments. |

**Try all three roles:** As Andrea, create a course with one required lesson and a required quiz. Set the quiz to **80% to pass**, **2 attempts**, and three questions worth **5**, **3**, and **2** points. Submit the course, publish it as Morgan, and enroll as Alex. Completing the lesson gives **50%** progress. A **7/10** quiz result leaves progress at **50%**; an **8/10** retake completes the course and unlocks the [demo certificate](docs/sample-demo-certificate.pdf). Back as Andrea, the gradebook shows both attempts and the best result.

## Development

Open the folder containing `package.json` in VS Code and run in PowerShell:

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the local URL that Vite prints. Stop Vite with **Ctrl+C** when finished. On macOS or Linux, use `npm` and `npx` instead of the `.cmd` wrappers.

### Verification

Run these commands from the project folder:

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

For the Playwright browser test, run `npx.cmd playwright install chromium`, then `node scripts/serve.mjs`. Leave the preview running. In a second terminal in the same folder, run `npm.cmd run test:browser`. The suite uses the built app at port **4176** and writes screenshots under `test-results/`. See [business rules and verification](docs/VERIFICATION.md) for coverage and limitations.

### Static hosting and local data

The production build is in `dist/`. Publish **the contents** of that folder to a static host. Hash routes do not require rewrite rules; there is no backend to deploy.

IndexedDB records are tied to the **browser profile and origin**. For example, `localhost` and `127.0.0.1` do not share records, and neither do different ports. Use the same URL and browser profile to keep your demo changes. Clearing site data or confirming **Reset demo data** replaces local work. Certificates are demonstration PDFs and are not independently verifiable.

## Project structure

| Path | Responsibility |
| --- | --- |
| `src/app/` | App shell, routing and the simulated workspace session |
| `src/features/` | Student, Instructor, Admin, catalog and analytics workflows |
| `src/domain/` | Business rules, validation, scoring and progress, independent of React |
| `src/data/` | Fictional seed data and Dexie/IndexedDB operations |
| `src/components/`, `src/styles/` | Shared controls, navigation and responsive styles |
| `public/brand/` | App icon and light/dark logo artwork |
| `tests/`, `docs/` | Unit and browser tests, screenshots, verification notes and third-party notices |

**Stack:** React, TypeScript, Vite, React Router, Dexie, Lucide, Vitest and Playwright.

## Logo files

The open book represents learning; the orbital trail represents the shared workspace. The app uses the square mark in the sidebar and browser tab.

| Asset | For | Downloads |
| --- | --- | --- |
| **LearnSphere wordmark** | Light backgrounds, README and presentations | [SVG](public/brand/learnsphere-logo.svg) · [Transparent PNG](docs/brand/learnsphere-logo.png) |
| **Light-text wordmark** | Dark backgrounds | [SVG](public/brand/learnsphere-logo-dark.svg) · [Transparent PNG](docs/brand/learnsphere-logo-dark.png) |
| **Square icon** | App icon, avatar and favicon | [SVG](public/brand/learnsphere-mark.svg) · [Transparent PNG](docs/brand/learnsphere-mark.png) |

Keep `public/brand/` and `docs/` alongside this README so the graphics and references work after copying it to GitHub.
