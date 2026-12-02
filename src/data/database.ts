import Dexie, { liveQuery, type Table } from "dexie";
import { applyCommand, type Command } from "../domain/commands";
import type { Database } from "../domain/types";
import { seed } from "./seed";

type Entry = { id: "main"; value: Database };
export class LearnSphereStore extends Dexie {
  workspace!: Table<Entry, string>;
  constructor(name = "learnsphere-portfolio") {
    super(name);
    this.version(1).stores({ workspace: "id" });
  }
}
function valid(value: Database | undefined): value is Database {
  if (
    !value ||
    value.schema !== 1 ||
    ![
      value.users,
      value.courses,
      value.categories,
      value.enrollments,
      value.visits,
      value.attempts,
      value.certificates,
      value.feedback,
      value.reviews,
    ].every(Array.isArray) ||
    typeof value.settings?.academy !== "string" ||
    typeof value.settings.allowEnrollment !== "boolean"
  )
    return false;
  const records = [
    value.users,
    value.courses,
    value.categories,
    value.enrollments,
    value.attempts,
    value.certificates,
    value.feedback,
    value.reviews,
  ];
  if (
    !records.every((rows) =>
      rows.every((row) => row && typeof row.id === "string"),
    )
  )
    return false;
  return (
    value.users.some((user) => user.role === "admin" && user.active) &&
    value.users.every(
      (user) =>
        typeof user.name === "string" &&
        typeof user.email === "string" &&
        ["admin", "instructor", "student"].includes(user.role),
    ) &&
    value.courses.every(
      (course) =>
        typeof course.title === "string" &&
        typeof course.summary === "string" &&
        typeof course.objectives === "string" &&
        Array.isArray(course.modules) &&
        course.modules.every(
          (module) =>
            module &&
            typeof module.title === "string" &&
            Array.isArray(module.activities) &&
            module.activities.every(
              (activity) =>
                activity &&
                typeof activity.title === "string" &&
                typeof activity.body === "string" &&
                ["quiz", "lesson"].includes(activity.kind) &&
                Array.isArray(activity.quiz?.questions),
            ),
        ),
    ) &&
    value.visits.every(
      (visit) => visit && typeof visit.activityId === "string",
    ) &&
    value.attempts.every(
      (attempt) =>
        attempt.answers &&
        typeof attempt.answers === "object" &&
        !Array.isArray(attempt.answers),
    )
  );
}

export class Repository {
  constructor(private store = new LearnSphereStore()) {}
  async initialize() {
    await this.store.transaction("rw", this.store.workspace, async () => {
      const row = await this.store.workspace.get("main");
      if (!row) await this.store.workspace.put({ id: "main", value: seed() });
      else this.readValid(row);
    });
  }
  private readValid(row: Entry | undefined) {
    if (!valid(row?.value))
      throw Error(
        "The saved workspace could not be read. Reset demo data only if you no longer need it.",
      );
    return row!.value;
  }
  async read() {
    return this.readValid(await this.store.workspace.get("main"));
  }
  observe() {
    return liveQuery(() => this.read());
  }
  async run(actorId: string, command: Command) {
    return this.store.transaction("rw", this.store.workspace, async () => {
      const result = applyCommand(await this.read(), actorId, command);
      await this.store.workspace.put({ id: "main", value: result.db });
      return result.id;
    });
  }
  async reset() {
    await this.store.workspace.put({ id: "main", value: seed() });
  }
}
