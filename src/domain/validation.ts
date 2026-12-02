import { z } from "zod";
import type { Activity, Course, CourseInfo, Database, Quiz } from "./types";
import { activitiesOf } from "./learning";
export class RuleError extends Error {}
export function requireRule(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) throw new RuleError(message);
}
const courseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Enter a course title of at least 3 characters.")
    .max(100),
  summary: z
    .string()
    .trim()
    .min(12, "Enter at least 12 characters for the description.")
    .max(1500),
  categoryId: z.string().min(1, "Select a category."),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]),
  hours: z
    .number()
    .min(0.25, "Enter an estimated duration of at least 0.25 hours.")
    .max(500),
  objectives: z
    .string()
    .trim()
    .min(4, "Enter at least one learning objective.")
    .max(2000),
  thumbnail: z.string().trim().max(600),
});
export const isHttps = (value: string) => {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
};
export function courseInfo(data: CourseInfo, db: Database) {
  const result = courseSchema.safeParse(data);
  requireRule(
    result.success,
    result.error?.issues[0]?.message ?? "Check the course details.",
  );
  requireRule(
    db.categories.some((c) => c.id === data.categoryId),
    "Choose an existing category.",
  );
  requireRule(
    !result.data.thumbnail || isHttps(result.data.thumbnail),
    "Use an HTTPS thumbnail URL.",
  );
  return result.data;
}
export function validateQuiz(q: Quiz) {
  requireRule(
    Number.isInteger(q.passing) && q.passing >= 0 && q.passing <= 100,
    "Passing percentage must be from 0 to 100.",
  );
  requireRule(
    Number.isInteger(q.limit) && q.limit >= 1 && q.limit <= 20,
    "Attempt limit must be from 1 to 20.",
  );
  requireRule(
    Number.isInteger(q.minutes) && q.minutes >= 0 && q.minutes <= 180,
    "Time limit must be from 0 to 180 minutes.",
  );
  requireRule(
    q.questions.length > 0 && q.questions.length <= 50,
    "Add 1–50 questions before publishing.",
  );
  requireRule(
    new Set(q.questions.map((item) => item.id)).size === q.questions.length,
    "Quiz question IDs must be unique.",
  );
  for (const item of q.questions) {
    requireRule(
      item.prompt.trim() &&
        item.options.length >= 2 &&
        item.options.length <= 6 &&
        item.options.every((o) => o.trim()) &&
        new Set(item.options.map((o) => o.trim().toLowerCase())).size ===
          item.options.length,
      "Every question needs a prompt and distinct, nonempty choices.",
    );
    requireRule(
      Number.isInteger(item.correct) &&
        item.correct >= 0 &&
        item.correct < item.options.length,
      "Select the correct choice for each question.",
    );
    requireRule(
      Number.isInteger(item.points) && item.points >= 1 && item.points <= 100,
      "Question points must be from 1 to 100.",
    );
  }
}
export function validateActivity(activity: Activity) {
  requireRule(activity.title.trim().length >= 2, "Enter an activity title.");
  if (activity.kind === "quiz") return validateQuiz(activity.quiz);
  requireRule(
    activity.body.trim() || activity.video || activity.resource,
    "Add lesson text, a video, or a resource.",
  );
  requireRule(
    !activity.video || isHttps(activity.video) || activity.video === "sample",
    "Use an HTTPS video URL.",
  );
  requireRule(
    !activity.resource || isHttps(activity.resource),
    "Use an HTTPS resource URL.",
  );
}
export function validateSubmission(course: Course, db: Database) {
  courseInfo(course, db);
  requireRule(
    course.modules.length > 0 && activitiesOf(course).some((a) => a.required),
    "Add a module with at least one required learning activity.",
  );
  for (const module of course.modules) {
    requireRule(
      module.title.trim() && module.activities.length,
      "Each module needs a title and an activity.",
    );
    module.activities.forEach(validateActivity);
  }
}
