import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
const base = process.env.TEST_URL || "http://127.0.0.1:4176";
const chromiumPath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch({
  executablePath: chromiumPath || undefined,
  args: ["--no-sandbox"],
});
const errors = [];
const urls = {
  student: "Alex Rivera",
  instructor: "Andrea Chen",
  admin: "Morgan Reyes",
};
await mkdir("test-results", { recursive: true });
const heading = (page, name) =>
  page.getByRole("heading", { name, exact: true }).waitFor();
const go = async (page, path) => {
  await page.goto(base + "/#/" + path);
};
const noOverflow = async (page) =>
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
async function as(page, role) {
  await page.getByRole("button", { name: "Switch demo account" }).click();
  await page.locator(".account-option").filter({ hasText: urls[role] }).click();
}
async function choose(page, path, name) {
  await go(page, path);
  await heading(page, name);
}
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("dialog", (dialog) => dialog.accept());
  page.setDefaultTimeout(9500);
  await choose(page, "student/dashboard", "Welcome back, Alex!");
  const logo = page.locator(".sidebar .brand img");
  await logo.evaluate((img) => img.decode());
  const favicon = await page.locator('link[rel="icon"]').getAttribute("href");
  assert.match(favicon || "", /brand\/learnsphere-mark[.]svg$/);
  assert.equal(
    await logo.evaluate((img) => img.currentSrc),
    new URL(favicon, page.url()).href,
  );
  const icon = await page.request.get(new URL(favicon, page.url()).href);
  assert.equal(icon.status(), 200);
  assert.match(await icon.text(), /LearnSphere icon/);
  await page.evaluate(() => document.fonts.ready);
  await noOverflow(page);
  await page.screenshot({
    path: "test-results/student-dashboard.png",
    fullPage: true,
    animations: "disabled",
  });
  await choose(page, "student/learn/react/react-l0-1", "Set up your workspace");
  await page.getByRole("button", { name: "Start lesson" }).click();
  await page.locator("video").waitFor();
  const media = await page.request.get(base + "/sample-intro.mp4");
  assert.match(media.headers()["content-type"], /^video\/mp4/);
  assert((await media.body()).length > 500);
  await page.getByRole("link", { name: "Download study checklist" }).waitFor();
  await as(page, "instructor");
  await heading(page, "Teaching dashboard");
  await page.getByRole("link", { name: "Create course" }).click();
  await heading(page, "Create course");
  await page
    .getByLabel("Course title", { exact: true })
    .fill("Weighted Quiz Lab");
  await page
    .getByLabel("Description", { exact: true })
    .fill("A practical course about applying weighted assessments.");
  await page.locator("form select").first().selectOption("development");
  await page
    .getByLabel(/Learning objectives/)
    .fill("Apply the concepts in a weighted quiz.");
  await page.getByRole("button", { name: "Create draft" }).click();
  await heading(page, "Course builder");
  const courseId = page.url().split("/").at(-2);
  assert(courseId && courseId !== "courses");
  await page.getByRole("button", { name: "Add module" }).click();
  await page.getByLabel("Module 1 title").fill("Workshop");
  await page.getByRole("button", { name: "Add module" }).click();
  await page.getByLabel("Module 2 title").fill("Temporary unit");
  await page.getByRole("button", { name: "Move Temporary unit up" }).focus();
  await page.keyboard.press("Enter");
  assert.equal(
    await page.getByLabel("Module 1 title").inputValue(),
    "Temporary unit",
  );
  await page.getByRole("button", { name: "Remove module" }).first().click();
  await page.getByRole("button", { name: "Add lesson", exact: true }).click();
  await page.getByLabel("Activity title").fill("Practice lesson");
  await page
    .getByLabel(/Lesson text/)
    .fill("This lesson prepares you for the final assessment.");
  await page.getByRole("button", { name: "Add quiz", exact: true }).click();
  await page.getByLabel("Activity title").fill("Weighted check");
  await page.getByLabel("Maximum attempts").fill("2");
  for (const [i, points] of [5, 3, 2].entries()) {
    await page
      .getByRole("button", { name: "Add question", exact: true })
      .click();
    const field = page.locator(".question-card").nth(i);
    await field
      .getByLabel("Question " + (i + 1) + " prompt")
      .fill("Choose option for checkpoint " + (i + 1));
    await field.getByLabel("Choice 1", { exact: true }).fill("Correct choice");
    await field
      .getByLabel("Choice 2", { exact: true })
      .fill("Incorrect choice");
    await field
      .getByLabel("Choice 3", { exact: true })
      .fill("Not enough information");
    await field.getByLabel("Points", { exact: true }).fill(String(points));
  }
  await page.getByRole("button", { name: "Save draft" }).click();
  await page.getByText("Draft saved.", { exact: true }).waitFor();
  await page.reload();
  await heading(page, "Course builder");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await heading(page, "Weighted Quiz Lab");
  await as(page, "admin");
  await heading(page, "Institution dashboard");
  await choose(page, "admin/approvals", "Course approvals");
  const approval = page
    .locator(".panel")
    .filter({
      has: page.getByRole("heading", {
        name: "Weighted Quiz Lab",
        exact: true,
      }),
    });
  await approval.getByRole("link", { name: "Preview curriculum" }).click();
  await heading(page, "Weighted Quiz Lab");
  await page
    .getByRole("heading", { name: "Review learning materials" })
    .waitFor();
  await choose(page, "admin/approvals", "Course approvals");
  await page.getByRole("button", { name: "Review Weighted Quiz Lab" }).click();
  await page.getByRole("button", { name: "Approve and publish" }).click();
  await page.getByText("Course published.", { exact: true }).waitFor();
  await as(page, "student");
  await heading(page, "Welcome back, Alex!");
  await choose(page, "student/catalog", "Course catalog");
  await page.getByLabel("Search courses").fill("Weighted Quiz Lab");
  await page.getByRole("link", { name: "Open Weighted Quiz Lab" }).click();
  await heading(page, "Weighted Quiz Lab");
  await page.getByRole("button", { name: "Enroll in course" }).click();
  await page
    .getByRole("link", { name: "Continue learning", exact: true })
    .click();
  await heading(page, "Practice lesson");
  await page.getByRole("button", { name: "Start lesson" }).click();
  await page.getByRole("button", { name: "Mark lesson complete" }).click();
  await page
    .locator(".learning-nav")
    .getByText("50%", { exact: true })
    .waitFor();
  await page.getByRole("link", { name: "Next activity" }).click();
  await heading(page, "Weighted check");
  const quizURL = page.url();
  async function attempt(choices, first) {
    await page
      .getByRole("button", { name: first ? "Start quiz" : "Retake quiz" })
      .click();
    for (const [i, choice] of choices.entries()) {
      await page
        .getByRole("radio", {
          name: choice ? "Incorrect choice" : "Correct choice",
          exact: true,
        })
        .click();
      await page
        .getByText(String(i + 1) + " answered", { exact: true })
        .waitFor();
      if (i < choices.length - 1)
        await page.getByRole("button", { name: "Next question" }).click();
    }
    await page.getByRole("button", { name: "Submit quiz" }).click();
  }
  await attempt([0, 1, 0], true);
  await page
    .locator(".quiz-result")
    .getByText("70%", { exact: true })
    .waitFor();
  await page
    .locator(".learning-nav")
    .getByText("50%", { exact: true })
    .waitFor();
  await choose(page, "student/certificates", "Certificates");
  await page.getByRole("heading", { name: "No certificates yet" }).waitFor();
  await page.goto(quizURL);
  await heading(page, "Weighted check");
  await attempt([0, 0, 1], false);
  await page
    .locator(".quiz-result")
    .getByText("80%", { exact: true })
    .waitFor();
  await page
    .locator(".learning-nav")
    .getByText("100%", { exact: true })
    .waitFor();
  await page.getByText("No attempts remaining.", { exact: true }).waitFor();
  await page.reload();
  await heading(page, "Weighted check");
  assert.equal(await page.locator("tbody tr").count(), 2);
  await choose(page, "student/certificates", "Certificates");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF", exact: true }).click();
  const file = await download;
  assert.match(file.suggestedFilename(), /^LS-.+\.pdf$/);
  await file.saveAs("test-results/weighted-certificate.pdf");
  await as(page, "instructor");
  await heading(page, "Teaching dashboard");
  await choose(page, "instructor/courses/" + courseId + "/grades", "Gradebook");
  await page.getByText("80% · 2 attempts", { exact: true }).waitFor();
  await page.getByRole("button", { name: "View progress" }).click();
  await page
    .getByLabel("Feedback", { exact: true })
    .fill("Review the second checkpoint before your next course.");
  await page.getByRole("button", { name: "Save feedback" }).click();
  await page.getByText("Feedback saved.", { exact: true }).waitFor();
  await as(page, "student");
  await choose(page, "student/grades", "My grades");
  await page
    .getByText("Review the second checkpoint before your next course.", {
      exact: true,
    })
    .waitFor();
  await go(page, "admin/users");
  await heading(page, "Welcome back, Alex!");
  assert(!page.url().includes("/admin/"));
  await as(page, "admin");
  await choose(page, "admin/users", "User management");
  await page.getByRole("button", { name: "Add user", exact: true }).click();
  await page.getByLabel("Full name", { exact: true }).fill("Demo Maya");
  await page
    .getByLabel("Email", { exact: true })
    .fill("demo-maya@example.test");
  await page.getByRole("button", { name: "Save user" }).click();
  await page.getByLabel("Search users").fill("Demo Maya");
  await page.getByRole("button", { name: "Edit Demo Maya" }).click();
  await page.getByLabel("Active account").uncheck();
  await page.getByRole("button", { name: "Save user" }).click();
  await page.getByText("Inactive", { exact: true }).waitFor();
  for (const [path, title] of [
    ["admin/courses", "Course management"],
    ["admin/categories", "Categories"],
    ["admin/analytics", "Analytics"],
    ["admin/settings", "Settings"],
    ["admin/catalog", "Course catalog"],
  ]) {
    await choose(page, path, title);
    await noOverflow(page);
  }
  await as(page, "instructor");
  await heading(page, "Teaching dashboard");
  for (const [path, title] of [
    ["instructor/courses", "My courses"],
    ["instructor/analytics", "Analytics"],
    ["instructor/catalog", "Course catalog"],
    ["instructor/courses/" + courseId + "/students", "Enrollments"],
  ]) {
    await choose(page, path, title);
    await noOverflow(page);
  }
  await as(page, "student");
  await heading(page, "Welcome back, Alex!");
  await choose(page, "student/my-learning", "My learning");
  await page.getByText("100% complete", { exact: true }).waitFor();
  await choose(page, "student/profile", "Profile");
  for (const width of [820, 390]) {
    const mobile = await browser.newPage({ viewport: { width, height: 880 } });
    mobile.on("pageerror", (e) => errors.push(e.message));
    await choose(mobile, "student/dashboard", "Welcome back, Alex!");
    await noOverflow(mobile);
    if (width === 390)
      await mobile.screenshot({
        path: "test-results/student-mobile.png",
        fullPage: true,
        animations: "disabled",
      });
    await mobile.getByRole("button", { name: "Open navigation" }).click();
    await mobile
      .getByRole("navigation")
      .getByRole("link", { name: "Course catalog" })
      .click();
    await heading(mobile, "Course catalog");
    await noOverflow(mobile);
    await mobile.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Chromium passed: authoring and keyboard reorder, approval, enrollment, 70% fail and 80% pass, persistence, attempt limit, PDF, gradebook, feedback, route guard, account deactivation, assets, and responsive navigation.",
  );
} finally {
  await browser.close();
}
