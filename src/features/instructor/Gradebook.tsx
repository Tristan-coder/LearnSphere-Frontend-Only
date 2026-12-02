import { useState } from "react";
import { useWorkspace } from "../../app/context";
import {
  Button,
  Empty,
  Field,
  LinkButton,
  Panel,
  Pct,
  shortDate,
  Status,
  Title,
  Trail,
} from "../../components/ui";
import {
  activitiesOf,
  attemptsFor,
  bestAttempt,
  byId,
  isDone,
  progress,
  submitted,
} from "../../domain/learning";
import type { Course } from "../../domain/types";
export function Gradebook({
  course,
  roster = false,
}: {
  course: Course;
  roster?: boolean;
}) {
  const { db, run } = useWorkspace();
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState(""),
    [assessment, setAssessment] = useState(""),
    [selected, setSelected] = useState("");
  const activities = activitiesOf(course),
    quizzes = activities.filter((a) => a.kind === "quiz");
  const rows = db.enrollments.filter((e) => e.courseId === course.id);
  const shown = rows.filter((e) => {
    const s = byId(db.users, e.studentId),
      p = progress(db, e, course);
    if (
      !(
        (s?.name ?? "").toLowerCase().includes(search.toLowerCase()) &&
        (!filter ||
          (filter === "risk"
            ? p.percent < 60 && e.status === "active"
            : e.status === filter))
      )
    )
      return false;
    if (!assessment) return true;
    const quiz = byId(quizzes, assessment);
    return Boolean(quiz && !isDone(db, e, quiz));
  });
  const focus = byId(rows, selected);
  return (
    <>
      <Trail
        to="/instructor/courses"
        label="My courses"
        current={course.title}
      />
      <Title
        eyebrow="TEACHING"
        title={roster ? "Enrollments" : "Gradebook"}
        sub={course.title}
        actions={
          <LinkButton
            variant="secondary"
            to={
              "/instructor/courses/" +
              course.id +
              (roster ? "/grades" : "/students")
            }
          >
            {roster ? "Open gradebook" : "View enrollments"}
          </LinkButton>
        }
      />
      <Panel
        title={roster ? "Student roster" : "Student results"}
        sub={rows.length + " enrollment records"}
      >
        <div className="filters">
          <Field label="Search students">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Field>
          <Field label="Progress filter">
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All progress</option>
              <option value="risk">At risk (under 60%)</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="withdrawn">Withdrawn</option>
              <option value="suspended">Suspended</option>
            </select>
          </Field>
          {!roster && (
            <Field label="Outstanding assessment">
              <select
                value={assessment}
                onChange={(e) => setAssessment(e.target.value)}
              >
                <option value="">All assessments</option>
                {quizzes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.title}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
        {shown.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Progress</th>
                  <th>Status</th>
                  {!roster && quizzes.map((q) => <th key={q.id}>{q.title}</th>)}
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((e) => {
                  const p = progress(db, e, course);
                  return (
                    <tr key={e.id}>
                      <td>
                        <b>
                          {byId(db.users, e.studentId)?.name ??
                            "Unknown student"}
                        </b>
                      </td>
                      <td>
                        {Math.round(p.percent)}%<Pct value={p.percent} />
                      </td>
                      <td>
                        <Status value={e.status} />
                      </td>
                      {!roster &&
                        quizzes.map((q) => {
                          const attempts = submitted(attemptsFor(db, e, q.id)),
                            best = bestAttempt(attempts);
                          return (
                            <td key={q.id}>
                              {best
                                ? Math.round(best.score ?? 0) +
                                  "% · " +
                                  attempts.length +
                                  " attempts"
                                : "—"}
                            </td>
                          );
                        })}
                      <td>
                        <Button
                          variant="ghost"
                          onClick={() => setSelected(e.id)}
                        >
                          View progress
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No matching students" />
        )}
      </Panel>
      {focus && (
        <Panel
          key={focus.id}
          title={byId(db.users, focus.studentId)?.name ?? "Student"}
          sub="Assessment history and outstanding required work"
          tools={
            <Button variant="ghost" onClick={() => setSelected("")}>
              Close details
            </Button>
          }
        >
          <h3>Still to complete</h3>
          <ul>
            {activities
              .filter((a) => a.required && !isDone(db, focus, a))
              .map((a) => (
                <li key={a.id}>{a.title}</li>
              ))}
          </ul>
          {progress(db, focus, course).complete && (
            <p>All required activities complete.</p>
          )}
          {quizzes.map((q) => (
            <div className="note" key={q.id}>
              <b>{q.title}</b>
              <p>
                {submitted(attemptsFor(db, focus, q.id))
                  .map(
                    (a, i) =>
                      "Attempt " +
                      (i + 1) +
                      ": " +
                      Math.round(a.score ?? 0) +
                      "%",
                  )
                  .join(" · ") || "No attempts yet"}
              </p>
            </div>
          ))}
          <form
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const result = await run(
                {
                  type: "feedback",
                  id: focus.id,
                  text: String(new FormData(form).get("text")),
                },
                "Feedback saved.",
              );
              if (result.ok) form.reset();
            }}
          >
            <Field label="Feedback">
              <textarea name="text" required minLength={3} maxLength={1000} />
            </Field>
            <Button type="submit">Save feedback</Button>
          </form>
          {db.feedback
            .filter((n) => n.enrollmentId === focus.id)
            .map((n) => (
              <div className="note" key={n.id}>
                <b>{shortDate(n.at)}</b>
                <p>{n.text}</p>
              </div>
            ))}
        </Panel>
      )}
    </>
  );
}
