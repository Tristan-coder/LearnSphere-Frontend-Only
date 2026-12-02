import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CircleCheck,
  Download,
  ListChecks,
  Play,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useWorkspace } from "../../app/context";
import {
  Button,
  Empty,
  LinkButton,
  Panel,
  Pct,
  Tag,
  Trail,
} from "../../components/ui";
import {
  activitiesOf,
  byId,
  enrollmentFor,
  isDone,
  progress,
  readable,
  visitFor,
} from "../../domain/learning";
import { activityLink } from "../catalog/CourseDetail";
import type { Activity, Course, Enrollment } from "../../domain/types";

export function LearningFrame({
  course,
  activity,
  entry,
  children,
}: {
  course: Course;
  activity: Activity;
  entry: Enrollment;
  children: React.ReactNode;
}) {
  const { db } = useWorkspace();
  const p = progress(db, entry, course);
  const list = activitiesOf(course),
    index = list.findIndex((a) => a.id === activity.id);
  const prev = list[index - 1],
    next = list[index + 1];
  return (
    <>
      <Trail
        to={"/student/courses/" + course.id}
        label={course.title}
        current={activity.title}
      />
      <div className="learning-grid">
        <aside className="panel learning-nav">
          <h2>Course content</h2>
          <p>
            <b>{Math.round(p.percent)}%</b> · {p.done} of {p.total} required
          </p>
          <Pct value={p.percent} />
          {course.modules.map((m) => (
            <details
              key={m.id}
              open={m.activities.some((a) => a.id === activity.id)}
            >
              <summary>{m.title}</summary>
              {m.activities.map((a) => (
                <NavLink key={a.id} to={activityLink(course.id, a)}>
                  {isDone(db, entry, a) ? (
                    <CircleCheck size={16} />
                  ) : a.kind === "lesson" ? (
                    <BookOpen size={16} />
                  ) : (
                    <ListChecks size={16} />
                  )}
                  <span>{a.title}</span>
                </NavLink>
              ))}
            </details>
          ))}
        </aside>
        <div className="stack">
          {children}
          <div className="lesson-navigation">
            {prev && (
              <LinkButton
                to={activityLink(course.id, prev)}
                variant="secondary"
              >
                <ArrowLeft size={17} /> Previous activity
              </LinkButton>
            )}
            {next && (
              <LinkButton
                to={activityLink(course.id, next)}
                variant="secondary"
              >
                Next activity <ArrowRight size={17} />
              </LinkButton>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
export function Lesson({
  courseId,
  activityId,
}: {
  courseId?: string;
  activityId?: string;
}) {
  const { db, actor, run } = useWorkspace();
  const course = byId(db.courses, courseId),
    a = course && byId(activitiesOf(course), activityId),
    e = course && enrollmentFor(db, course.id, actor.id);
  if (!course || !a || a.kind !== "lesson" || !readable(e))
    return (
      <Empty
        title="Lesson unavailable"
        text="An active enrollment is required to open this lesson."
        action={<LinkButton to="/student/my-learning">My learning</LinkButton>}
      />
    );
  const visit = visitFor(db, e, a.id);
  const command = { courseId: course.id, activityId: a.id };
  return (
    <LearningFrame course={course} activity={a} entry={e}>
      <article className="panel reading">
        <div className="metadata">
          <Tag tone="violet">Lesson</Tag>
          <Tag>{a.required ? "Required" : "Optional"}</Tag>
        </div>
        <h1>{a.title}</h1>
        {!visit ? (
          <Empty
            title="Ready to start?"
            text="Open this lesson to access the material and record progress."
            action={
              <Button onClick={() => void run({ type: "open", ...command })}>
                <Play size={17} /> Start lesson
              </Button>
            }
          />
        ) : (
          <>
            {a.video && (
              <>
                <video
                  controls
                  preload="metadata"
                  src={
                    a.video === "sample"
                      ? import.meta.env.BASE_URL + "sample-intro.mp4"
                      : a.video
                  }
                >
                  {a.video === "sample" && (
                    <track
                      default
                      kind="captions"
                      src={import.meta.env.BASE_URL + "sample-intro.vtt"}
                      srcLang="en"
                      label="English"
                    />
                  )}
                </video>
                <p className="muted">
                  Video playback does not mark this lesson complete.
                </p>
              </>
            )}
            <div className="lesson-text">
              {a.body
                .split("\n\n")
                .filter(Boolean)
                .map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
            </div>
            {a.resource && (
              <a
                className="btn secondary"
                href={a.resource}
                target="_blank"
                rel="noreferrer"
              >
                Open resource
              </a>
            )}
            {a.video === "sample" && (
              <a
                className="btn secondary"
                href={import.meta.env.BASE_URL + "study-checklist.txt"}
                download
              >
                <Download size={16} /> Download study checklist
              </a>
            )}
            <div className="lesson-bottom">
              {visit.completedAt ? (
                <Tag tone="success">Completed</Tag>
              ) : (
                <Button
                  onClick={() =>
                    void run(
                      { type: "complete", ...command },
                      "Lesson marked complete.",
                    )
                  }
                >
                  <CircleCheck size={18} /> Mark lesson complete
                </Button>
              )}
            </div>
          </>
        )}
      </article>
      {progress(db, e, course).complete && (
        <Panel
          title="Course complete"
          sub="Your demonstration certificate is available."
        >
          <LinkButton to="/student/certificates">View certificates</LinkButton>
        </Panel>
      )}
    </LearningFrame>
  );
}
