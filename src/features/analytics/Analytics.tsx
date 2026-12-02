import { BookOpen, CircleCheck, ListChecks, Users } from "lucide-react";
import { useWorkspace } from "../../app/context";
import { Empty, Panel, Stat, Title } from "../../components/ui";
import { submitted } from "../../domain/learning";

export function Analytics({ admin = false }: { admin?: boolean }) {
  const { actor, db } = useWorkspace();
  const courses = db.courses.filter(
    (c) => admin || c.instructorId === actor.id,
  );
  const ids = new Set(courses.map((c) => c.id)),
    enrollments = db.enrollments.filter((e) => ids.has(e.courseId));
  const enrollmentIds = new Set(enrollments.map((e) => e.id));
  const attempts = submitted(db.attempts).filter((a) =>
    enrollmentIds.has(a.enrollmentId),
  );
  const complete = enrollments.filter((e) => e.status === "completed").length;
  const average = attempts.length
    ? Math.round(
        attempts.reduce((n, a) => n + (a.score ?? 0), 0) / attempts.length,
      )
    : 0;
  const bars = courses
    .map((course) => ({
      course,
      total: enrollments.filter((e) => e.courseId === course.id).length,
      complete: enrollments.filter(
        (e) => e.courseId === course.id && e.status === "completed",
      ).length,
    }))
    .sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...bars.map((b) => b.total));
  const trend = Array.from({ length: 4 }, (_, i) => {
    const end = Date.now() - (3 - i) * 7 * 86400000,
      start = end - 7 * 86400000;
    const inWeek = (date: string) =>
      Date.parse(date) > start && Date.parse(date) <= end;
    return {
      label: new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
      }).format(end),
      registered: enrollments.filter((e) => inWeek(e.at)).length,
      finished: enrollments.filter(
        (e) => e.completedAt && inWeek(e.completedAt),
      ).length,
    };
  });
  return (
    <>
      <Title
        eyebrow={admin ? "INSTITUTION" : "TEACHING"}
        title="Analytics"
        sub={
          admin
            ? "Enrollment and assessment trends across the institution."
            : "Learning activity and quiz results for your own courses."
        }
      />
      <div className="stat-grid">
        <Stat
          icon={<BookOpen />}
          label="Published courses"
          value={courses.filter((c) => c.status === "published").length}
          detail={
            admin
              ? db.users.length + " total users"
              : courses.length + " courses you teach"
          }
        />
        <Stat
          icon={<Users />}
          color="sky"
          label="Active enrollments"
          value={enrollments.filter((e) => e.status === "active").length}
          detail={enrollments.length + " total enrollment records"}
        />
        <Stat
          icon={<CircleCheck />}
          color="mint"
          label="Completion rate"
          value={
            (enrollments.length
              ? Math.round((complete / enrollments.length) * 100)
              : 0) + "%"
          }
          detail={complete + " completed enrollments"}
        />
        <Stat
          icon={<ListChecks />}
          color="peach"
          label="Average quiz score"
          value={attempts.length ? average + "%" : "—"}
          detail={attempts.length + " submitted attempts"}
        />
      </div>
      <div className="detail-grid">
        <Panel
          title="Enrollments by course"
          sub="Counts include all enrollment statuses."
        >
          {bars.length ? (
            <div className="bar-list">
              {bars.map(({ course, total, complete }) => (
                <div key={course.id}>
                  <p>
                    <b>{course.title}</b>
                    <span>
                      {total} enrolled · {complete} completed
                    </span>
                  </p>
                  <div className="plot-track">
                    <div style={{ width: (total / max) * 100 + "%" }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty title="No courses yet" />
          )}
        </Panel>
        <Panel
          title="Four-week activity"
          sub="Grouped by enrollment and completion date."
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Week ending</th>
                  <th>Enrolled</th>
                  <th>Completed</th>
                </tr>
              </thead>
              <tbody>
                {trend.map((item) => (
                  <tr key={item.label}>
                    <td>{item.label}</td>
                    <td>{item.registered}</td>
                    <td>{item.finished}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
