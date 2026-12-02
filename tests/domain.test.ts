import { afterEach, describe, expect, it } from "vitest";
import "fake-indexeddb/auto";
import { Repository, LearnSphereStore } from "../src/data/database";
import { seed } from "../src/data/seed";
import {
  applyCommand,
  newActivity,
  type Command,
} from "../src/domain/commands";
import {
  attemptsFor,
  byId,
  enrollmentFor,
  progress,
  scoreQuiz,
} from "../src/domain/learning";
import type { CourseInfo, Database } from "../src/domain/types";

const info: CourseInfo = {
  title: "Weighted Quiz Lab",
  summary: "A compact course for testing the full learning workflow.",
  categoryId: "development",
  level: "Beginner",
  hours: 1,
  objectives: "Use the quiz to apply each concept.",
  thumbnail: "",
};
const lesson = {
  ...newActivity("lesson"),
  id: "weighted-lesson",
  title: "Practice lesson",
  body: "A lesson must be opened before completion.",
};
const quiz = {
  ...newActivity("quiz"),
  id: "weighted-quiz",
  title: "Weighted check",
};
quiz.quiz = {
  ...quiz.quiz,
  limit: 2,
  passing: 80,
  questions: [5, 3, 2].map((points, i) => ({
    id: "w" + i,
    prompt: "Question " + (i + 1),
    options: ["Correct", "Incorrect"],
    points,
    correct: 0,
    explanation: "Check the definition.",
  })),
};
const fixed = new Date("2026-12-02T12:00:00Z");
const run = (db: Database, actor: string, cmd: Command, clock = fixed) =>
  applyCommand(db, actor, cmd, clock).db;
function draft() {
  const result = applyCommand(
    seed(),
    "andrea",
    { type: "course", info },
    fixed,
  );
  const id = result.id!;
  return {
    id,
    db: run(result.db, "andrea", {
      type: "saveCourse",
      id,
      info,
      modules: [
        {
          id: "weighted-module",
          title: "Workshop",
          activities: [lesson, quiz],
        },
      ],
    }),
  };
}
function enrolled() {
  const { db, id } = draft();
  const pending = run(db, "andrea", { type: "submit", id });
  const published = run(pending, "admin", {
    type: "review",
    id,
    approve: true,
    note: "",
  });
  return { id, db: run(published, "alex", { type: "enroll", id }) };
}
describe("LearnSphere domain", () => {
  it("seeds fictional people, curricula and enrollments with no duplicate enrollment pairs", () => {
    const db = seed();
    expect(db.users).toHaveLength(90);
    expect(db.courses).toHaveLength(15);
    expect(db.enrollments).toHaveLength(200);
    expect(
      new Set(db.enrollments.map((e) => e.studentId + ":" + e.courseId)).size,
    ).toBe(200);
  });
  it("grades by points, not the number correct, and recognizes the exact passing threshold", () => {
    expect(scoreQuiz(quiz.quiz, { w0: 0, w1: 1, w2: 0 })).toMatchObject({
      score: 70,
      passed: false,
    });
    expect(scoreQuiz(quiz.quiz, { w0: 0, w1: 0, w2: 1 })).toMatchObject({
      score: 80,
      passed: true,
    });
    expect(scoreQuiz(quiz.quiz, {})).toMatchObject({ score: 0, passed: false });
  });
  it("guards ownership, validates publishing, requires rejection reasons, and locks published data", () => {
    const { id, db } = draft();
    expect(() => run(db, "instructor-1", { type: "submit", id })).toThrow(
      /own courses/,
    );
    expect(() => run(db, "alex", { type: "enroll", id })).toThrow(
      /unavailable/,
    );
    const partial = run(db, "andrea", {
      type: "saveCourse",
      id,
      info,
      modules: [],
    });
    expect(() => run(partial, "andrea", { type: "submit", id })).toThrow(
      /required learning activity/,
    );
    const pending = run(db, "andrea", { type: "submit", id });
    expect(() =>
      run(pending, "admin", { type: "review", id, approve: false, note: "" }),
    ).toThrow(/reason/);
    const rejected = run(pending, "admin", {
      type: "review",
      id,
      approve: false,
      note: "Needs context",
    });
    expect(byId(rejected.courses, id)?.status).toBe("draft");
    expect(rejected.reviews[0].note).toBe("Needs context");
    const published = run(pending, "admin", {
      type: "review",
      id,
      approve: true,
      note: "",
    });
    expect(() =>
      run(published, "andrea", { type: "saveCourse", id, info, modules: [] }),
    ).toThrow(/Only drafts/);
  });
  it("links review, lesson progress, retakes, exhaustion and certificate issuance", () => {
    let { id, db } = enrolled();
    const args = { courseId: id, activityId: lesson.id },
      qs = { courseId: id, activityId: quiz.id };
    expect(() => run(db, "alex", { type: "enroll", id })).toThrow(
      /already have/,
    );
    expect(() => run(db, "alex", { type: "complete", ...args })).toThrow(
      /Open the lesson/,
    );
    db = run(db, "alex", { type: "open", ...args });
    db = run(db, "alex", { type: "complete", ...args });
    const percent = () =>
      progress(db, enrollmentFor(db, id, "alex")!, byId(db.courses, id)!)
        .percent;
    expect(percent()).toBe(50);
    function attempt(choices: number[]) {
      db = run(db, "alex", { type: "start", ...qs });
      choices.forEach((choice, i) => {
        db = run(db, "alex", {
          type: "answer",
          ...qs,
          questionId: "w" + i,
          choice,
        });
      });
      db = run(db, "alex", { type: "grade", ...qs });
    }
    attempt([0, 1, 0]);
    expect(percent()).toBe(50);
    expect(
      db.certificates.some(
        (c) => c.enrollmentId === enrollmentFor(db, id, "alex")!.id,
      ),
    ).toBe(false);
    attempt([0, 0, 1]);
    expect(percent()).toBe(100);
    const e = enrollmentFor(db, id, "alex")!;
    expect(e.status).toBe("completed");
    expect(attemptsFor(db, e, quiz.id).map((a) => a.score)).toEqual([70, 80]);
    expect(db.certificates.filter((c) => c.enrollmentId === e.id)).toHaveLength(
      1,
    );
    expect(() => run(db, "alex", { type: "start", ...qs })).toThrow(
      /available attempts/,
    );
    db = run(db, "andrea", { type: "archive", id });
    expect(db.certificates.filter((c) => c.enrollmentId === e.id)).toHaveLength(
      1,
    );
  });
  it("timestamps timed attempts and ignores answers submitted after the deadline", () => {
    const db = seed(),
      a = db.courses[0].modules[0].activities.find((a) => a.kind === "quiz")!;
    a.quiz.minutes = 1;
    const args = { courseId: "react", activityId: a.id };
    const started = run(db, "alex", { type: "start", ...args });
    const result = run(
      started,
      "alex",
      {
        type: "answer",
        ...args,
        questionId: a.quiz.questions[0].id,
        choice: 0,
      },
      new Date(+fixed + 60000),
    );
    expect(result.attempts.at(-1)).toMatchObject({
      score: 0,
      passed: false,
      answers: {},
      submittedAt: "2026-12-02T12:01:00.000Z",
    });
  });
  it("retains old work during suspension, withdrawal and re-enrollment", () => {
    let { id, db } = enrolled();
    const e = enrollmentFor(db, id, "alex")!,
      args = { courseId: id, activityId: lesson.id };
    db = run(db, "alex", { type: "open", ...args });
    db = run(db, "admin", {
      type: "enrollmentStatus",
      id: e.id,
      status: "suspended",
    });
    expect(() => run(db, "alex", { type: "complete", ...args })).toThrow(
      /active enrollment/,
    );
    db = run(db, "admin", {
      type: "enrollmentStatus",
      id: e.id,
      status: "active",
    });
    db = run(db, "alex", { type: "withdraw", id });
    db = run(db, "alex", { type: "enroll", id });
    expect(enrollmentFor(db, id, "alex")?.id).toBe(e.id);
    expect(db.visits.some((v) => v.enrollmentId === e.id)).toBe(true);
  });
  it("keeps unique emails and prevents an inactive account from starting work", () => {
    let db = seed();
    const alex = byId(db.users, "alex")!;
    expect(() =>
      run(db, "admin", {
        type: "user",
        values: { ...alex, email: alex.email.toUpperCase() },
      }),
    ).toThrow(/already exists/);
    db = run(db, "admin", {
      type: "user",
      id: alex.id,
      values: { ...alex, active: false },
    });
    expect(() => run(db, "alex", { type: "enroll", id: "js" })).toThrow(
      /inactive/,
    );
    expect(enrollmentFor(db, "react", "alex")).toBeDefined();
  });
});
const stores: LearnSphereStore[] = [];
afterEach(async () => {
  for (const store of stores.splice(0)) await store.delete();
});
it("serializes IndexedDB commands, survives reopen and does not reseed existing records", async () => {
  const name = "test-" + crypto.randomUUID();
  const store = new LearnSphereStore(name);
  stores.push(store);
  const repository = new Repository(store);
  await repository.initialize();
  const race = await Promise.allSettled([
    repository.run("alex", { type: "enroll", id: "js" }),
    repository.run("alex", { type: "enroll", id: "js" }),
  ]);
  expect(race.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  store.close();
  const reopenedStore = new LearnSphereStore(name);
  const reopened = new Repository(reopenedStore);
  await reopened.initialize();
  expect(
    (await reopened.read()).enrollments.filter(
      (e) => e.studentId === "alex" && e.courseId === "js",
    ),
  ).toHaveLength(1);
  reopenedStore.close();
});
it("does not overwrite a corrupt snapshot on startup", async () => {
  const store = new LearnSphereStore("corrupt-" + crypto.randomUUID());
  stores.push(store);
  const repository = new Repository(store);
  await repository.initialize();
  await store.workspace.update("main", {
    value: { ...seed(), schema: 99 } as unknown as Database,
  });
  await expect(repository.initialize()).rejects.toThrow(/could not be read/);
  expect((await store.workspace.get("main"))?.value.schema).toBe(99);
});
