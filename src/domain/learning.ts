import type {
  Activity,
  Attempt,
  Course,
  Database,
  Enrollment,
  Quiz,
} from "./types";
export const activitiesOf = (course: Course) =>
  course.modules.flatMap((module) => module.activities);
export const byId = <T extends { id: string }>(
  items: T[],
  id: string | undefined,
) => items.find((item) => item.id === id);
export const enrollmentFor = (
  db: Database,
  courseId: string,
  studentId: string,
) =>
  db.enrollments.find(
    (row) => row.courseId === courseId && row.studentId === studentId,
  );
export const attemptsFor = (db: Database, e: Enrollment, activityId: string) =>
  db.attempts.filter(
    (a) => a.enrollmentId === e.id && a.activityId === activityId,
  );
export const visitFor = (db: Database, e: Enrollment, activityId: string) =>
  db.visits.find((v) => v.enrollmentId === e.id && v.activityId === activityId);
export const isDone = (db: Database, e: Enrollment, a: Activity) =>
  a.kind === "quiz"
    ? attemptsFor(db, e, a.id).some((row) => row.passed === true)
    : Boolean(visitFor(db, e, a.id)?.completedAt);
export function progress(db: Database, e: Enrollment, course: Course) {
  const required = activitiesOf(course).filter((a) => a.required);
  const done = required.filter((a) => isDone(db, e, a)).length;
  return {
    done,
    total: required.length,
    percent: required.length ? (done / required.length) * 100 : 0,
    complete: required.length > 0 && done === required.length,
  };
}
export function scoreQuiz(quiz: Quiz, answers: Record<string, number>) {
  const possible = quiz.questions.reduce((n, q) => n + q.points, 0);
  const earned = quiz.questions.reduce(
    (n, q) => n + (answers[q.id] === q.correct ? q.points : 0),
    0,
  );
  const score = possible ? (earned / possible) * 100 : 0;
  return {
    earned,
    possible,
    score,
    passed: possible > 0 && earned * 100 >= quiz.passing * possible,
  };
}
export const submitted = (rows: Attempt[]) =>
  rows.filter((a) => a.submittedAt !== undefined);
export const bestAttempt = (rows: Attempt[]) =>
  submitted(rows).sort(
    (a, b) =>
      Number(b.passed) - Number(a.passed) || (b.score ?? 0) - (a.score ?? 0),
  )[0];
export const quizDeadline = (quiz: Quiz, attempt: Attempt) =>
  quiz.minutes ? Date.parse(attempt.startedAt) + quiz.minutes * 60000 : null;
export const readable = (
  e: Enrollment | undefined,
): e is Enrollment & { status: "active" | "completed" } =>
  Boolean(e && (e.status === "active" || e.status === "completed"));
export const round = (n: number) => Math.round(n);
