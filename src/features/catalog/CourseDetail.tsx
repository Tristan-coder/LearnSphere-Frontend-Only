import { useWorkspace } from "../../app/context";
import {
  Button,
  Empty,
  LinkButton,
  Panel,
  Pct,
  Status,
  Tag,
  Trail,
} from "../../components/ui";
import { BookOpen, Clock3, GraduationCap, ListChecks } from "lucide-react";
import {
  activitiesOf,
  byId,
  enrollmentFor,
  isDone,
  progress,
  readable,
} from "../../domain/learning";
import { CourseArt } from "./CourseCards";
import type { Activity } from "../../domain/types";
export const activityLink = (courseId: string, a: Activity) =>
  a.kind === "quiz"
    ? "/student/quizzes/" + a.id
    : "/student/learn/" + courseId + "/" + a.id;
export default function CourseDetail({ id }: { id?: string }) {
  const { actor, db, run } = useWorkspace(),
    c = byId(db.courses, id);
  const e =
    c && actor.role === "student"
      ? enrollmentFor(db, c.id, actor.id)
      : undefined;
  if (
    !c ||
    !(
      c.status === "published" ||
      Boolean(e) ||
      actor.role === "admin" ||
      c.instructorId === actor.id
    )
  )
    return (
      <Empty
        title="Course unavailable"
        action={
          <LinkButton to={"/" + actor.role + "/catalog"}>
            Back to catalog
          </LinkButton>
        }
      />
    );
  const p = e && progress(db, e, c),
    list = activitiesOf(c),
    next = e
      ? (list.find((a) => a.required && !isDone(db, e, a)) ?? list[0])
      : list[0];
  const category = byId(db.categories, c.categoryId);
  const canReview = actor.role === "admin" || c.instructorId === actor.id;
  return (
    <>
      <Trail
        to={"/" + actor.role + "/catalog"}
        label="Course catalog"
        current={c.title}
      />
      <div className="course-cover">
        <div>
          <Tag tone="violet">{category?.name ?? "Course"}</Tag>
          <h1>{c.title}</h1>
          <p>{c.summary}</p>
          <div className="metadata">
            <span>
              <Clock3 size={17} />
              {c.hours} estimated hours
            </span>
            <span>
              <BookOpen size={17} />
              {c.modules.length} modules
            </span>
            <span>
              <GraduationCap size={17} />
              {byId(db.users, c.instructorId)?.name}
            </span>
          </div>
        </div>
        <div className={"cover-art " + (category?.color ?? "violet")}>
          {c.thumbnail ? (
            <img alt="" src={c.thumbnail} referrerPolicy="no-referrer" />
          ) : (
            <CourseArt tone={category?.color ?? "violet"} index={0} />
          )}
        </div>
      </div>
      <div className="detail-grid">
        <div className="stack">
          <Panel title="What you’ll learn">
            {c.objectives
              .split("\n")
              .filter(Boolean)
              .map((x, i) => (
                <p className="objective" key={i}>
                  <span>✓</span>
                  {x}
                </p>
              ))}
          </Panel>
          <Panel
            title="Course curriculum"
            sub={
              list.length +
              " activities · required work counts toward completion"
            }
          >
            {c.modules.map((m, i) => (
              <details className="module-outline" key={m.id} open={i === 0}>
                <summary>
                  {i + 1}. {m.title}
                  <small>{m.activities.length} activities</small>
                </summary>
                {m.activities.map((a) => (
                  <div className="outline-row" key={a.id}>
                    {a.kind === "lesson" ? (
                      <BookOpen size={16} />
                    ) : (
                      <ListChecks size={16} />
                    )}
                    <span>{a.title}</span>
                    <small>{a.required ? "Required" : "Optional"}</small>
                    {readable(e) && (
                      <LinkButton variant="ghost" to={activityLink(c.id, a)}>
                        {isDone(db, e, a) ? "Review" : "Open"}
                      </LinkButton>
                    )}
                  </div>
                ))}
              </details>
            ))}
          </Panel>
          {canReview && (
            <Panel
              title="Review learning materials"
              sub="Visible to the author and administrators in this demo."
            >
              {list.map((a) => (
                <details className="module-outline" key={a.id}>
                  <summary>{a.title}</summary>
                  <div className="lesson-text">
                    {a.kind === "lesson" ? (
                      <>
                        <p>{a.body || "No written material."}</p>
                        {a.video && (
                          <p>
                            {a.video === "sample"
                              ? "Bundled sample video"
                              : a.video}
                          </p>
                        )}
                        {a.resource && <p>{a.resource}</p>}
                      </>
                    ) : (
                      <>
                        <p>
                          {a.quiz.instructions} · Passing {a.quiz.passing}% ·{" "}
                          {a.quiz.limit} attempts
                        </p>
                        <ol>
                          {a.quiz.questions.map((q) => (
                            <li key={q.id}>
                              {q.prompt} ({q.points} pts)
                              <br />
                              <small>Answer: {q.options[q.correct]}</small>
                            </li>
                          ))}
                        </ol>
                      </>
                    )}
                  </div>
                </details>
              ))}
            </Panel>
          )}
        </div>
        <div className="stack">
          <Panel title="Course access" sub={c.level + " level"}>
            <Status value={e?.status ?? c.status} />
            {p && (
              <div className="access-progress">
                <b>{Math.round(p.percent)}% complete</b>
                <Pct value={p.percent} />
              </div>
            )}
            {actor.role === "student" &&
              (readable(e) ? (
                next && (
                  <LinkButton to={activityLink(c.id, next)}>
                    {p?.complete ? "Review course" : "Continue learning"}
                  </LinkButton>
                )
              ) : (!e || e.status === "withdrawn") &&
                c.status === "published" &&
                db.settings.allowEnrollment ? (
                <Button
                  onClick={() =>
                    void run(
                      { type: "enroll", id: c.id },
                      "Enrolled successfully.",
                    )
                  }
                >
                  {e ? "Re-enroll" : "Enroll in course"}
                </Button>
              ) : (
                <p className="muted">Enrollment is not available.</p>
              ))}
            {e?.status === "active" && (
              <Button
                variant="ghost"
                onClick={() => {
                  if (
                    confirm(
                      "Withdraw from this course? Your work will remain in history.",
                    )
                  )
                    void run(
                      { type: "withdraw", id: c.id },
                      "Enrollment withdrawn.",
                    );
                }}
              >
                Withdraw
              </Button>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
