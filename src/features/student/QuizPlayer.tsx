import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CircleCheck, Clock3 } from "lucide-react";
import { useWorkspace } from "../../app/context";
import {
  Button,
  Empty,
  LinkButton,
  Panel,
  Status,
  Tag,
} from "../../components/ui";
import {
  activitiesOf,
  attemptsFor,
  byId,
  enrollmentFor,
  quizDeadline,
  readable,
  submitted,
} from "../../domain/learning";
import type { Activity, Attempt, Course, Enrollment } from "../../domain/types";
import { LearningFrame } from "./Learning";

export function QuizPlayer({ id }: { id?: string }) {
  const { db, actor } = useWorkspace();
  const course = db.courses.find((c) =>
      activitiesOf(c).some((a) => a.id === id),
    ),
    activity = course && byId(activitiesOf(course), id),
    e = course && enrollmentFor(db, course.id, actor.id);
  if (!course || !activity || activity.kind !== "quiz" || !readable(e))
    return (
      <Empty
        title="Quiz unavailable"
        text="An active enrollment is required."
        action={<LinkButton to="/student/my-learning">My learning</LinkButton>}
      />
    );
  return <QuizBody key={id} course={course} activity={activity} entry={e} />;
}
function QuizBody({
  course,
  activity,
  entry,
}: {
  course: Course;
  activity: Activity;
  entry: Enrollment;
}) {
  const { db, run } = useWorkspace();
  const q = activity.quiz;
  const attempts = attemptsFor(db, entry, activity.id),
    finished = submitted(attempts),
    current = attempts.find((a) => !a.submittedAt);
  const args = { courseId: course.id, activityId: activity.id };
  const [view, setView] = useState<string>();
  const result = finished.find((a) => a.id === view) ?? finished.at(-1);
  return (
    <LearningFrame course={course} activity={activity} entry={entry}>
      <article className="panel reading">
        <div className="metadata">
          <Tag tone="violet">Assessment</Tag>
          <Tag>{activity.required ? "Required" : "Optional"}</Tag>
        </div>
        <h1>{activity.title}</h1>
        <p className="muted">{q.instructions}</p>
        {current ? (
          <AttemptForm
            key={current.id}
            attempt={current}
            activity={activity}
            courseId={course.id}
          />
        ) : (
          <>
            <div className="metadata quiz-meta">
              <span>{q.questions.length} questions</span>
              <span>{q.passing}% to pass</span>
              <span>
                {finished.length} / {q.limit} attempts used
              </span>
              {q.minutes > 0 && <span>{q.minutes} min limit</span>}
            </div>
            {result && (
              <div
                className={"quiz-result " + (result.passed ? "pass" : "fail")}
              >
                <strong>{Math.round(result.score ?? 0)}%</strong>
                <div>
                  <h2>
                    {result.passed ? "Assessment passed" : "Not yet passed"}
                  </h2>
                  <p>
                    {result.passed
                      ? "This assessment now counts toward your progress."
                      : "Review the material and try again if you have attempts remaining."}
                  </p>
                </div>
              </div>
            )}
            {result && q.reveal && (
              <details className="module-outline">
                <summary>Review answers and explanations</summary>
                {q.questions.map((question) => (
                  <div className="answer-review" key={question.id}>
                    <b>{question.prompt}</b>
                    <p>
                      Your answer:{" "}
                      {question.options[result.answers[question.id]] ??
                        "Unanswered"}
                    </p>
                    <p>Correct: {question.options[question.correct]}</p>
                    {question.explanation && (
                      <small>{question.explanation}</small>
                    )}
                  </div>
                ))}
              </details>
            )}
            {finished.length < q.limit ? (
              <Button
                onClick={() =>
                  void run({ type: "start", ...args }, "Attempt started.")
                }
              >
                {finished.length ? "Retake quiz" : "Start quiz"}
              </Button>
            ) : (
              <p className="muted">No attempts remaining.</p>
            )}
          </>
        )}
      </article>
      {finished.length > 0 && (
        <Panel
          title="Attempt history"
          sub="Retakes do not replace earlier results."
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Attempt</th>
                  <th>Score</th>
                  <th>Result</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {finished.map((a, i) => (
                  <tr key={a.id}>
                    <td>Attempt {i + 1}</td>
                    <td>{Math.round(a.score ?? 0)}%</td>
                    <td>
                      <Status value={a.passed ? "passed" : "failed"} />
                    </td>
                    <td>
                      {!current && (
                        <Button variant="ghost" onClick={() => setView(a.id)}>
                          Review attempt {i + 1}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </LearningFrame>
  );
}
function AttemptForm({
  attempt,
  activity,
  courseId,
}: {
  attempt: Attempt;
  activity: Activity;
  courseId: string;
}) {
  const { run } = useWorkspace();
  const q = activity.quiz,
    [index, setIndex] = useState(0),
    [time, setTime] = useState(Date.now);
  const deadline = quizDeadline(q, attempt),
    remaining =
      deadline === null
        ? null
        : Math.max(0, Math.ceil((deadline - time) / 1000));
  const fired = useRef(false);
  const args = { courseId, activityId: activity.id };
  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => setTime(Date.now()), 350);
    return () => clearInterval(timer);
  }, [deadline]);
  useEffect(() => {
    if (remaining !== 0 || fired.current) return;
    fired.current = true;
    void run(
      { type: "grade", courseId, activityId: activity.id },
      "Time expired. Your saved answers were submitted.",
    );
  }, [remaining, run, courseId, activity.id]);
  const selected = q.questions[index];
  const answered = Object.keys(attempt.answers).length;
  return (
    <div className="attempt">
      <div className="metadata">
        <b>
          Question {index + 1} of {q.questions.length}
        </b>
        <span>{answered} answered</span>
        {remaining !== null && (
          <span>
            <Clock3 size={16} />
            {Math.floor(remaining / 60)}:
            {String(remaining % 60).padStart(2, "0")}
          </span>
        )}
      </div>
      <fieldset>
        <legend>{selected.prompt}</legend>
        {selected.options.map((option, i) => (
          <label key={i} className="option">
            <input
              type="radio"
              name={"answer-" + selected.id}
              checked={attempt.answers[selected.id] === i}
              disabled={remaining === 0}
              onChange={() =>
                void run({
                  type: "answer",
                  ...args,
                  questionId: selected.id,
                  choice: i,
                })
              }
            />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
      <div className="actions">
        <Button
          variant="secondary"
          disabled={!index}
          onClick={() => setIndex(index - 1)}
        >
          <ArrowLeft size={16} /> Previous question
        </Button>
        <Button
          variant="secondary"
          disabled={index === q.questions.length - 1}
          onClick={() => setIndex(index + 1)}
        >
          Next question <ArrowRight size={16} />
        </Button>
        <Button
          onClick={() => {
            if (
              answered === q.questions.length ||
              confirm(
                "Submit with unanswered questions? They earn zero points.",
              )
            )
              void run({ type: "grade", ...args }, "Quiz submitted.");
          }}
        >
          <CircleCheck size={16} /> Submit quiz
        </Button>
      </div>
    </div>
  );
}
