# LearnSphere 1.0: rules and verification

## Rules that matter

- A draft with valid metadata, a nonempty curriculum, and at least one required activity can enter review. A rejection must explain why and returns the course to Draft. Approved courses appear in the catalog.
- Only authors can edit their own drafts. Pending, published, and archived curricula are locked. Duplicate a course to create a revised draft; historical enrollment, quiz, and certificate records remain attached to the original. Archiving removes it from new enrollment but preserves access for already enrolled active or completed learners.
- Modules and activities can be reordered with dnd-kit or explicit up/down buttons. Draft content can be deleted with confirmation. Lesson content is plain text rendered in paragraphs, with an optional direct HTTPS video and resource link. The supplied React course includes local captioned sample media.
- Students can enroll only in published, available courses. Suspension blocks new learning actions while retaining progress. Withdrawal retains the same enrollment record and allows re-enrollment when the course is still available. Account deactivation does not remove grades.
- A lesson must be opened before it can be marked complete. Watched time is not inferred. Required activities alone determine the completion percentage. A quiz counts once when any recorded attempt passes. The Gradebook reports the best passing attempt, or the best nonpassing attempt if none passed.
- Quiz grading uses configured points; no answers earn zero. A timer is measured from the saved start time, so reopening does not reset it. When time expires, saved answers are scored. Results are retained separately and do not exceed the instructor’s configured attempt limit. Explanations are optional.
- Completing all required work records the completion timestamp and a single demo certificate. PDFs contain the learner, course, instructor, date, and local reference ID. They are marked as unverified demo credentials.
- Data lives behind a structured, versioned IndexedDB repository. The browser store is seeded only on first use. Invalid snapshots are not silently overwritten. For real deployment, replace demo identity, commands, clock, and storage with authenticated server operations.

## Verified

- TypeScript check and Vite production build.
- 9 Vitest checks: seed integrity, weighted threshold, role and course lifecycle rules, progress and certificate eligibility, timed submission, enrollment lifecycle, account protection, concurrent IndexedDB operations/reopen, and corrupt-data handling.
- Playwright/Chromium on the local production build: Instructor creates a course, uses keyboard reorder, saves and reloads, submits it; Admin previews and approves; Alex enrolls and completes a lesson, scores **70% then exactly 80%**, reaches **100%**, retains both attempts after refresh, and downloads a PDF. Andrea sees the gradebook and leaves feedback Alex can read. The suite also exercises route restrictions, account creation and deactivation, lesson assets, and desktop/tablet/mobile navigation at 1440, 820, and 390 px.
- Downloaded PDF inspected for the demo label, learner, course, instructor, completion date, and reference.

The UI uses semantic controls, focus indicators and responsive layouts; this is not a formal WCAG audit. Chromium was tested; the Windows batch launcher itself was not executed in the cloud, and no public site was deployed. Chart rendering uses lightweight semantic HTML/CSS. Shared demo state uses React context, with IndexedDB as the persistent source of truth.
