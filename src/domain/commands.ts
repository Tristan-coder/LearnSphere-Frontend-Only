import {
  activitiesOf,
  attemptsFor,
  byId,
  enrollmentFor,
  progress,
  quizDeadline,
  readable,
  scoreQuiz,
  submitted,
  visitFor,
} from "./learning";
import {
  courseInfo,
  requireRule,
  validateQuiz,
  validateSubmission,
} from "./validation";
import type {
  Activity,
  Category,
  Course,
  CourseInfo,
  Database,
  Enrollment,
  EnrollmentStatus,
  Module,
  Role,
  User,
} from "./types";

export const uid = () => crypto.randomUUID();
export const emptyQuiz = () => ({
  instructions: "Choose the best answer for each question.",
  passing: 80,
  limit: 3,
  minutes: 0,
  reveal: true,
  questions: [],
});
export const newActivity = (kind: Activity["kind"]): Activity => ({
  id: uid(),
  kind,
  title: kind === "lesson" ? "New lesson" : "New quiz",
  required: true,
  body: "",
  video: "",
  resource: "",
  quiz: emptyQuiz(),
});
type UserForm = Pick<User, "name" | "email" | "role" | "active">;
type Settings = Database["settings"];
export type Command =
  | { type: "course"; info: CourseInfo }
  | { type: "saveCourse"; id: string; info: CourseInfo; modules: Module[] }
  | { type: "duplicate" | "submit" | "archive"; id: string }
  | { type: "enroll" | "withdraw"; id: string }
  | { type: "review"; id: string; approve: boolean; note: string }
  | {
      type: "open" | "complete" | "start" | "grade";
      courseId: string;
      activityId: string;
    }
  | {
      type: "answer";
      courseId: string;
      activityId: string;
      questionId: string;
      choice: number;
    }
  | { type: "user"; id?: string; values: UserForm }
  | { type: "category"; id?: string; name: string; color: Category["color"] }
  | { type: "removeCategory"; id: string }
  | {
      type: "enrollmentStatus";
      id: string;
      status: Extract<EnrollmentStatus, "active" | "suspended">;
    }
  | { type: "feedback"; id: string; text: string }
  | { type: "profile"; name: string }
  | { type: "settings"; values: Settings };

type Context = { db: Database; actor: User; now: string };
const requireRole = (u: User, role: Role) =>
  requireRule(
    u.role === role,
    "This action is not available in this workspace.",
  );
const courseOf = (db: Database, id: string) => {
  const c = byId(db.courses, id);
  requireRule(c, "Course not found.");
  return c;
};
function own({ db, actor }: Context, id: string) {
  requireRole(actor, "instructor");
  const course = courseOf(db, id);
  requireRule(
    course.instructorId === actor.id,
    "You can manage only your own courses.",
  );
  return course;
}
function issueIfComplete(
  { db, now, actor }: Context,
  e: Enrollment,
  c: Course,
) {
  if (e.status !== "active" || !progress(db, e, c).complete) return;
  e.status = "completed";
  e.completedAt = now;
  if (!db.certificates.some((x) => x.enrollmentId === e.id)) {
    db.certificates.push({
      id: "LS-" + uid().slice(0, 12).toUpperCase(),
      enrollmentId: e.id,
      at: now,
      student: actor.name,
      course: c.title,
      instructor:
        byId(db.users, c.instructorId)?.name ?? "LearnSphere instructor",
      academy: db.settings.academy,
    });
  }
}

function workOnActivity(
  ctx: Context,
  cmd: Extract<Command, { activityId: string }>,
) {
  const { db, actor, now } = ctx;
  requireRole(actor, "student");
  const course = courseOf(db, cmd.courseId);
  const e = enrollmentFor(db, course.id, actor.id);
  requireRule(readable(e), "An active enrollment is required.");
  const a = byId(activitiesOf(course), cmd.activityId);
  requireRule(a, "Activity not found.");
  if (cmd.type === "open" || cmd.type === "complete") {
    requireRule(a.kind === "lesson", "This activity is a quiz.");
    const visit = visitFor(db, e, a.id);
    if (cmd.type === "open") {
      if (!visit)
        db.visits.push({ enrollmentId: e.id, activityId: a.id, openedAt: now });
    } else {
      requireRule(visit, "Open the lesson before marking it complete.");
      visit.completedAt ??= now;
      issueIfComplete(ctx, e, course);
    }
    return;
  }
  requireRule(a.kind === "quiz", "This activity is a lesson.");
  validateQuiz(a.quiz);
  const prior = attemptsFor(db, e, a.id);
  const open = prior.find((row) => !row.submittedAt);
  const finalize = (attempt: NonNullable<typeof open>) => {
    const result = scoreQuiz(a.quiz, attempt.answers);
    attempt.submittedAt = now;
    attempt.score = result.score;
    attempt.passed = result.passed;
    issueIfComplete(ctx, e, course);
  };
  if (cmd.type === "start") {
    if (open) return;
    requireRule(
      submitted(prior).length < a.quiz.limit,
      "You have used all available attempts.",
    );
    db.attempts.push({
      id: uid(),
      enrollmentId: e.id,
      activityId: a.id,
      startedAt: now,
      answers: {},
    });
    return;
  }
  requireRule(open, "Start an attempt first.");
  const deadline = quizDeadline(a.quiz, open);
  if (deadline !== null && Date.parse(now) >= deadline) {
    finalize(open);
    return;
  }
  if (cmd.type === "grade") {
    finalize(open);
    return;
  }
  if (cmd.type !== "answer") return;
  const question = byId(a.quiz.questions, cmd.questionId);
  requireRule(
    question &&
      Number.isInteger(cmd.choice) &&
      cmd.choice >= 0 &&
      cmd.choice < question.options.length,
    "Choose an available answer.",
  );
  open.answers[question.id] = cmd.choice;
}

function editCourse(
  ctx: Context,
  cmd: Extract<
    Command,
    { type: "course" | "saveCourse" | "duplicate" | "submit" | "archive" }
  >,
) {
  const { db, actor, now } = ctx;
  if (cmd.type === "course") {
    requireRole(actor, "instructor");
    const id = uid();
    db.courses.unshift({
      ...courseInfo(cmd.info, db),
      id,
      instructorId: actor.id,
      status: "draft",
      modules: [],
      createdAt: now,
    });
    return id;
  }
  const c = own(ctx, cmd.id);
  if (cmd.type === "saveCourse") {
    requireRule(
      c.status === "draft",
      "Only drafts can be changed. Duplicate this course to make a new version.",
    );
    const ids = cmd.modules.flatMap((m) => [
      m.id,
      ...m.activities.map((a) => a.id),
    ]);
    requireRule(
      ids.length === new Set(ids).size &&
        cmd.modules.length <= 30 &&
        ids.length <= 400,
      "The curriculum has too many entries or duplicate IDs.",
    );
    Object.assign(c, courseInfo(cmd.info, db), {
      modules: structuredClone(cmd.modules),
    });
  } else if (cmd.type === "duplicate") {
    const id = uid();
    db.courses.unshift({
      ...structuredClone(c),
      title: c.title.slice(0, 92) + " (copy)",
      id,
      status: "draft",
      createdAt: now,
      modules: c.modules.map((m) => ({
        ...m,
        id: uid(),
        activities: m.activities.map((a) => ({
          ...structuredClone(a),
          id: uid(),
          quiz: {
            ...a.quiz,
            questions: a.quiz.questions.map((q) => ({ ...q, id: uid() })),
          },
        })),
      })),
    });
    return id;
  } else if (cmd.type === "submit") {
    requireRule(c.status === "draft", "Only draft courses can be submitted.");
    validateSubmission(c, db);
    c.status = "pending";
  } else {
    requireRule(
      c.status === "published" || c.status === "draft",
      "Review a pending course before archiving it.",
    );
    c.status = "archived";
  }
}

function handleEnrollment(
  ctx: Context,
  cmd: Extract<Command, { type: "enroll" | "withdraw" }>,
) {
  const { db, actor, now } = ctx;
  requireRole(actor, "student");
  const c = courseOf(db, cmd.id);
  const e = enrollmentFor(db, c.id, actor.id);
  if (cmd.type === "withdraw") {
    requireRule(
      e?.status === "active",
      "Only an active enrollment can be withdrawn.",
    );
    e.status = "withdrawn";
    return;
  }
  requireRule(
    c.status === "published" && db.settings.allowEnrollment,
    "New enrollment is unavailable.",
  );
  requireRule(
    !e || e.status === "withdrawn",
    "You already have an enrollment in this course.",
  );
  if (e) {
    e.status = "active";
    issueIfComplete(ctx, e, c);
  } else
    db.enrollments.push({
      id: uid(),
      studentId: actor.id,
      courseId: c.id,
      status: "active",
      at: now,
    });
}

export function applyCommand(
  source: Database,
  actorId: string,
  cmd: Command,
  clock = new Date(),
) {
  const db = structuredClone(source);
  const actor = byId(db.users, actorId);
  requireRule(actor?.active, "This demo account is inactive.");
  const now = clock.toISOString();
  const ctx = { db, actor, now };
  let id: string | undefined;
  switch (cmd.type) {
    case "course":
    case "saveCourse":
    case "duplicate":
    case "submit":
    case "archive":
      id = editCourse(ctx, cmd);
      break;
    case "enroll":
    case "withdraw":
      handleEnrollment(ctx, cmd);
      break;
    case "open":
    case "complete":
    case "start":
    case "answer":
    case "grade":
      workOnActivity(ctx, cmd);
      break;
    case "review": {
      requireRole(actor, "admin");
      const c = courseOf(db, cmd.id);
      requireRule(
        c.status === "pending",
        "This course is no longer awaiting review.",
      );
      requireRule(
        cmd.approve || cmd.note.trim().length >= 3,
        "Give the instructor a reason for returning the draft.",
      );
      if (cmd.approve) validateSubmission(c, db);
      db.reviews.unshift({
        id: uid(),
        courseId: c.id,
        reviewerId: actor.id,
        at: now,
        approved: cmd.approve,
        note: cmd.note.trim().slice(0, 1200),
      });
      c.status = cmd.approve ? "published" : "draft";
      break;
    }
    case "user": {
      requireRole(actor, "admin");
      const old = byId(db.users, cmd.id);
      requireRule(!cmd.id || old, "User not found.");
      const name = cmd.values.name.trim(),
        email = cmd.values.email.trim().toLowerCase();
      requireRule(
        name.length >= 2 &&
          name.length <= 80 &&
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
        "Enter a name and valid demo email.",
      );
      requireRule(
        ["admin", "instructor", "student"].includes(cmd.values.role),
        "Select a valid role.",
      );
      requireRule(
        !db.users.some(
          (u) => u.id !== cmd.id && u.email.toLowerCase() === email,
        ),
        "That email already exists.",
      );
      requireRule(
        old?.id !== actor.id ||
          (cmd.values.active && cmd.values.role === "admin"),
        "You cannot deactivate or downgrade your current administrator.",
      );
      if (old && old.role !== cmd.values.role)
        requireRule(
          !db.courses.some((c) => c.instructorId === old.id) &&
            !db.enrollments.some((e) => e.studentId === old.id),
          "This user has historical records; keep their role and deactivate them instead.",
        );
      const row = {
        ...cmd.values,
        name,
        email,
        id: old?.id ?? uid(),
        createdAt: old?.createdAt ?? now,
      };
      if (old) Object.assign(old, row);
      else db.users.push(row);
      break;
    }
    case "category": {
      requireRole(actor, "admin");
      const name = cmd.name.trim(),
        old = byId(db.categories, cmd.id);
      requireRule(
        name.length >= 2 &&
          name.length <= 40 &&
          (old || !cmd.id) &&
          ["violet", "sky", "mint", "peach"].includes(cmd.color),
        "Enter a valid category.",
      );
      requireRule(
        !db.categories.some(
          (c) => c.id !== cmd.id && c.name.toLowerCase() === name.toLowerCase(),
        ),
        "That category already exists.",
      );
      if (old) Object.assign(old, { name, color: cmd.color });
      else db.categories.push({ id: uid(), name, color: cmd.color });
      break;
    }
    case "removeCategory":
      requireRole(actor, "admin");
      requireRule(
        !db.courses.some((c) => c.categoryId === cmd.id),
        "A course is using this category.",
      );
      db.categories = db.categories.filter((c) => c.id !== cmd.id);
      break;
    case "enrollmentStatus": {
      requireRole(actor, "admin");
      const e = byId(db.enrollments, cmd.id);
      requireRule(
        e && (e.status === "active" || e.status === "suspended"),
        "Only active or suspended enrollments can be changed.",
      );
      e.status = cmd.status;
      break;
    }
    case "feedback": {
      const e = byId(db.enrollments, cmd.id);
      requireRule(e, "Enrollment not found.");
      own(ctx, e.courseId);
      const text = cmd.text.trim();
      requireRule(
        text.length >= 3 && text.length <= 1000,
        "Enter feedback between 3 and 1,000 characters.",
      );
      db.feedback.unshift({
        id: uid(),
        enrollmentId: e.id,
        authorId: actor.id,
        text,
        at: now,
      });
      break;
    }
    case "profile": {
      requireRole(actor, "student");
      const name = cmd.name.trim();
      requireRule(
        name.length >= 2 && name.length <= 80,
        "Enter a name between 2 and 80 characters.",
      );
      actor.name = name;
      break;
    }
    case "settings": {
      requireRole(actor, "admin");
      const academy = cmd.values.academy.trim();
      requireRule(
        academy.length >= 3 && academy.length <= 80,
        "Enter an academy name of 3–80 characters.",
      );
      db.settings = {
        academy,
        description: cmd.values.description.trim().slice(0, 350),
        allowEnrollment: cmd.values.allowEnrollment,
      };
      break;
    }
  }
  return { db, id };
}
