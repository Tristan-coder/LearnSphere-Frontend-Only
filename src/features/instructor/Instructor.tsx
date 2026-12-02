import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ClipboardCheck,
  LibraryBig,
  Plus,
  Users,
} from "lucide-react";
import { useWorkspace } from "../../app/context";
import {
  Button,
  Empty,
  Field,
  LinkButton,
  Panel,
  Stat,
  Status,
  Title,
} from "../../components/ui";
import { byId } from "../../domain/learning";
import { Analytics } from "../analytics/Analytics";
import { Builder, NewCourse } from "./Builder";
import { Gradebook } from "./Gradebook";

function CourseList({ home = false }: { home?: boolean }) {
  const { actor, db, run } = useWorkspace(),
    navigate = useNavigate();
  const [filter, setFilter] = useState(""),
    [query, setQuery] = useState("");
  const own = db.courses.filter((c) => c.instructorId === actor.id),
    ids = new Set(own.map((c) => c.id));
  const rows = own
    .filter(
      (c) =>
        (!filter || filter === c.status) &&
        c.title.toLowerCase().includes(query.toLowerCase()),
    )
    .slice(0, home ? 5 : undefined);
  return (
    <>
      <Title
        eyebrow="INSTRUCTOR WORKSPACE"
        title={home ? "Teaching dashboard" : "My courses"}
        sub={
          home
            ? "See the courses you teach and what needs attention."
            : "Create, revise, and track the courses you teach."
        }
        actions={
          <LinkButton to="/instructor/courses/new">
            <Plus size={17} /> Create course
          </LinkButton>
        }
      />
      {home && (
        <div className="stat-grid">
          <Stat
            icon={<LibraryBig />}
            label="My courses"
            value={own.length}
            detail="Across all statuses"
          />
          <Stat
            color="mint"
            icon={<BookOpen />}
            label="Published"
            value={own.filter((c) => c.status === "published").length}
            detail="Available to learners"
          />
          <Stat
            color="peach"
            icon={<ClipboardCheck />}
            label="In review"
            value={own.filter((c) => c.status === "pending").length}
            detail="Waiting for an Admin"
          />
          <Stat
            color="sky"
            icon={<Users />}
            label="Enrollments"
            value={db.enrollments.filter((e) => ids.has(e.courseId)).length}
            detail="Across your courses"
          />
        </div>
      )}
      <Panel
        title={home ? "Your course workspace" : "Manage courses"}
        sub="Published curricula stay locked. Duplicate a course to revise it."
      >
        {!home && (
          <div className="filters">
            <Field label="Search my courses">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </Field>
            <Field label="Status">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="">All statuses</option>
                <option value="draft">Draft</option>
                <option value="pending">Pending review</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </Field>
          </div>
        )}
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Status</th>
                  <th>Modules</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={"/instructor/courses/" + c.id + "/edit"}>
                        <b>{c.title}</b>
                      </Link>
                      <small>{byId(db.categories, c.categoryId)?.name}</small>
                    </td>
                    <td>
                      <Status value={c.status} />
                    </td>
                    <td>{c.modules.length}</td>
                    <td>
                      <div className="actions">
                        <LinkButton
                          variant="ghost"
                          to={"/instructor/courses/" + c.id + "/edit"}
                        >
                          {c.status === "draft" ? "Edit draft" : "Manage"}
                        </LinkButton>
                        <LinkButton
                          variant="ghost"
                          to={"/instructor/courses/" + c.id + "/students"}
                        >
                          Enrollments
                        </LinkButton>
                        <LinkButton
                          variant="ghost"
                          to={"/instructor/courses/" + c.id + "/grades"}
                        >
                          Gradebook
                        </LinkButton>
                        <Button
                          variant="ghost"
                          onClick={async () => {
                            const r = await run(
                              { type: "duplicate", id: c.id },
                              "Draft copy created.",
                            );
                            if (r.id)
                              navigate("/instructor/courses/" + r.id + "/edit");
                          }}
                        >
                          Duplicate
                        </Button>
                        {c.status === "draft" && (
                          <Button
                            variant="ghost"
                            onClick={() => {
                              if (confirm("Archive this draft?"))
                                void run(
                                  { type: "archive", id: c.id },
                                  "Draft archived.",
                                );
                            }}
                          >
                            Archive
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No matching courses" />
        )}
      </Panel>
    </>
  );
}
export default function Instructor({
  page,
  id,
  child,
}: {
  page: string;
  id?: string;
  child?: string;
}) {
  const { actor, db } = useWorkspace();
  if (page === "dashboard") return <CourseList home />;
  if (page === "analytics") return <Analytics />;
  if (page === "courses" && !id) return <CourseList />;
  if (page === "courses" && id === "new") return <NewCourse />;
  const course = byId(db.courses, id);
  if (page === "courses" && course?.instructorId === actor.id) {
    if (child === "grades" || child === "students")
      return (
        <Gradebook
          key={course.id + child}
          course={course}
          roster={child === "students"}
        />
      );
    if (child === "edit") return <Builder key={course.id} course={course} />;
  }
  return (
    <Empty
      title="Course workspace unavailable"
      text="This course may belong to another instructor."
      action={<LinkButton to="/instructor/courses">My courses</LinkButton>}
    />
  );
}
