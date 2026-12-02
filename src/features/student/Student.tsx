import {
  Award,
  BookOpen,
  CircleCheck,
  Compass,
  Download,
  ListChecks,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useWorkspace } from "../../app/context";
import {
  Button,
  Empty,
  Field,
  LinkButton,
  More,
  Panel,
  Pct,
  shortDate,
  Stat,
  Status,
  Tag,
  Title,
} from "../../components/ui";
import { CourseCard } from "../catalog/CourseCards";
import { activityLink } from "../catalog/CourseDetail";
import {
  activitiesOf,
  byId,
  isDone,
  progress,
  submitted,
} from "../../domain/learning";
import { HeroArt } from "./Hero";
import { Lesson } from "./Learning";
import { QuizPlayer } from "./QuizPlayer";

function StudentHome() {
  const { actor, db } = useWorkspace();
  const rows = db.enrollments.filter((e) => e.studentId === actor.id);
  const active = rows.filter((e) => e.status === "active"),
    completed = rows.filter((e) => e.status === "completed");
  const certs = db.certificates.filter((c) =>
    rows.some((e) => e.id === c.enrollmentId),
  );
  const cards = active.flatMap((e) => {
    const course = byId(db.courses, e.courseId);
    return course ? [{ course, e }] : [];
  });
  const first = cards[0];
  const next =
    first &&
    activitiesOf(first.course).find(
      (a) => a.required && !isDone(db, first.e, a),
    );
  return (
    <>
      <Title
        eyebrow="STUDENT WORKSPACE"
        title={"Welcome back, " + actor.name.split(" ")[0] + "!"}
        sub="Pick up where you left off and build your next skill."
        actions={
          <LinkButton to="/student/catalog" variant="secondary">
            <Compass size={17} /> Browse catalog
          </LinkButton>
        }
      />
      <section className="student-hero">
        <div>
          <span className="hero-label">
            <Sparkles size={15} /> YOUR NEXT STEP
          </span>
          <h2>
            Good things grow
            <br />
            with practice.
          </h2>
          <p>
            {next
              ? "Continue " + first.course.title + " with " + next.title + "."
              : "Pick a course and make a little progress today."}
          </p>
          <LinkButton
            to={next ? activityLink(first.course.id, next) : "/student/catalog"}
          >
            {next ? "Continue learning" : "Explore courses"}
          </LinkButton>
        </div>
        <HeroArt />
      </section>
      <div className="stat-grid">
        <Stat
          icon={<BookOpen />}
          label="In progress"
          value={active.length}
          detail="Courses you're learning"
        />
        <Stat
          color="mint"
          icon={<CircleCheck />}
          label="Completed"
          value={completed.length}
          detail="Finished requirements"
        />
        <Stat
          color="peach"
          icon={<Award />}
          label="Demo certificates"
          value={certs.length}
          detail="Ready to download"
        />
      </div>
      <div className="dashboard-grid">
        <div className="stack">
          <div className="section-head">
            <div>
              <h2>Continue learning</h2>
              <p>Your active courses</p>
            </div>
            <More to="/student/my-learning">All learning</More>
          </div>
          {cards.length ? (
            <div className="course-grid two">
              {cards.slice(0, 2).map(({ course, e }) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  value={progress(db, e, course).percent}
                />
              ))}
            </div>
          ) : (
            <Empty
              title="Your learning starts here"
              action={
                <LinkButton to="/student/catalog">Browse courses</LinkButton>
              }
            />
          )}
        </div>
        <Panel title="Learning checklist" sub="Small steps, steady progress">
          <div className="checklist">
            <span>
              <Compass size={18} />
            </span>
            <div>
              <b>Find a skill to build</b>
              <small>Explore the catalog and enroll.</small>
            </div>
            <span>
              <BookOpen size={18} />
            </span>
            <div>
              <b>Finish required lessons</b>
              <small>Mark lessons complete as you go.</small>
            </div>
            <span>
              <ListChecks size={18} />
            </span>
            <div>
              <b>Pass required quizzes</b>
              <small>Earn your demo certificate.</small>
            </div>
          </div>
          <More to="/student/grades">See my grades</More>
        </Panel>
      </div>
    </>
  );
}
function MyLearning() {
  const { db, actor } = useWorkspace();
  const rows = db.enrollments.filter((e) => e.studentId === actor.id);
  return (
    <>
      <Title
        eyebrow="LEARNING"
        title="My learning"
        sub="View progress and access your enrolled courses."
      />
      <div className="stack">
        {rows.map((e) => {
          const c = byId(db.courses, e.courseId);
          if (!c) return null;
          const p = progress(db, e, c);
          return (
            <section className="panel learning-row" key={e.id}>
              <div>
                <Tag tone="violet">
                  {byId(db.categories, c.categoryId)?.name ?? "Course"}
                </Tag>
                <h2>
                  <Link to={"/student/courses/" + c.id}>{c.title}</Link>
                </h2>
                <Status value={e.status} />
              </div>
              <div>
                <b>{Math.round(p.percent)}% complete</b>
                <p>
                  {p.done} of {p.total} required
                </p>
                <Pct value={p.percent} />
              </div>
              <LinkButton to={"/student/courses/" + c.id} variant="secondary">
                View course
              </LinkButton>
            </section>
          );
        })}
        {!rows.length && (
          <Empty
            title="No enrollments yet"
            action={
              <LinkButton to="/student/catalog">Browse catalog</LinkButton>
            }
          />
        )}
      </div>
    </>
  );
}
function Grades() {
  const { db, actor } = useWorkspace();
  const mine = db.enrollments.filter((e) => e.studentId === actor.id);
  const rows = submitted(db.attempts)
    .filter((a) => mine.some((e) => e.id === a.enrollmentId))
    .reverse();
  const notes = db.feedback.filter((f) =>
    mine.some((e) => e.id === f.enrollmentId),
  );
  return (
    <>
      <Title
        eyebrow="RESULTS"
        title="My grades"
        sub="Keep track of assessment results, including retakes."
      />
      <Panel title="Assessment history">
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Assessment</th>
                  <th>Score</th>
                  <th>Result</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a) => {
                  const c = byId(
                    db.courses,
                    byId(mine, a.enrollmentId)?.courseId,
                  );
                  return (
                    <tr key={a.id}>
                      <td>{c?.title}</td>
                      <td>
                        <Link to={"/student/quizzes/" + a.activityId}>
                          {c && byId(activitiesOf(c), a.activityId)?.title}
                        </Link>
                      </td>
                      <td>{Math.round(a.score ?? 0)}%</td>
                      <td>
                        <Status value={a.passed ? "passed" : "failed"} />
                      </td>
                      <td>{shortDate(a.submittedAt!)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No quiz attempts yet" />
        )}
      </Panel>
      <Panel
        title="Instructor feedback"
        sub="Feedback recorded in this browser"
      >
        {notes.length ? (
          notes.map((n) => (
            <div className="note" key={n.id}>
              <b>
                {byId(db.users, n.authorId)?.name} · {shortDate(n.at)}
              </b>
              <p>{n.text}</p>
            </div>
          ))
        ) : (
          <Empty title="No feedback yet" />
        )}
      </Panel>
    </>
  );
}
function Certificates() {
  const { db, actor } = useWorkspace();
  const certs = db.certificates.filter((c) =>
    db.enrollments.some(
      (e) => e.id === c.enrollmentId && e.studentId === actor.id,
    ),
  );
  return (
    <>
      <Title
        eyebrow="ACHIEVEMENTS"
        title="Certificates"
        sub="Download demonstration awards for completed courses."
      />
      {certs.length ? (
        <div className="course-grid two">
          {certs.map((c) => (
            <Panel
              key={c.id}
              title={c.course}
              sub={"Completed " + shortDate(c.at)}
            >
              <div className="certificate-card">
                <Award size={39} />
                <Tag tone="violet">Demo certificate</Tag>
                <p>
                  {c.student} · {c.id}
                </p>
                <Button
                  onClick={async () => {
                    const { downloadCertificate } = await import(
                      "./certificate"
                    );
                    downloadCertificate(c);
                  }}
                >
                  <Download size={17} /> Download PDF
                </Button>
              </div>
            </Panel>
          ))}
        </div>
      ) : (
        <Empty
          title="No certificates yet"
          text="Complete every required lesson and pass the required quizzes to earn a certificate."
          action={
            <LinkButton to="/student/my-learning">Go to my learning</LinkButton>
          }
        />
      )}
    </>
  );
}
function Profile() {
  const { actor, run } = useWorkspace();
  return (
    <>
      <Title
        eyebrow="ACCOUNT"
        title="Profile"
        sub="Manage your local learning identity."
      />
      <Panel title="Your details">
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            void run(
              {
                type: "profile",
                name: String(new FormData(e.currentTarget).get("name")),
              },
              "Profile updated.",
            );
          }}
        >
          <Field label="Display name">
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              defaultValue={actor.name}
            />
          </Field>
          <Field label="Demo email">
            <input value={actor.email} readOnly />
          </Field>
          <Button type="submit">Save profile</Button>
        </form>
      </Panel>
    </>
  );
}
export default function Student({
  page,
  id,
  child,
}: {
  page: string;
  id?: string;
  child?: string;
}) {
  switch (page) {
    case "dashboard":
      return <StudentHome />;
    case "my-learning":
      return <MyLearning />;
    case "learn":
      return <Lesson courseId={id} activityId={child} />;
    case "quizzes":
      return <QuizPlayer id={id} />;
    case "grades":
      return <Grades />;
    case "certificates":
      return <Certificates />;
    case "profile":
      return <Profile />;
    default:
      return (
        <Empty
          title="Page not found"
          action={<LinkButton to="/student/dashboard">Dashboard</LinkButton>}
        />
      );
  }
}
