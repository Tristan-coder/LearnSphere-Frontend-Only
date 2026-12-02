import { useState } from "react";
import {
  BookOpen,
  ClipboardCheck,
  GraduationCap,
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
  shortDate,
  Stat,
  Status,
  Title,
} from "../../components/ui";
import { activitiesOf, byId } from "../../domain/learning";
import type { Category, User } from "../../domain/types";
import { Analytics } from "../analytics/Analytics";

function AdminHome() {
  const { db } = useWorkspace();
  const pending = db.courses.filter((c) => c.status === "pending");
  return (
    <>
      <Title
        eyebrow="ADMIN WORKSPACE"
        title="Institution dashboard"
        sub={"Manage learning operations at " + db.settings.academy + "."}
        actions={
          <LinkButton to="/admin/approvals">
            <ClipboardCheck size={18} /> Review courses
          </LinkButton>
        }
      />
      <div className="stat-grid">
        <Stat
          icon={<Users />}
          label="Total users"
          value={db.users.length}
          detail={db.users.filter((u) => u.active).length + " active accounts"}
        />
        <Stat
          color="sky"
          icon={<BookOpen />}
          label="Published courses"
          value={db.courses.filter((c) => c.status === "published").length}
          detail="Visible in the course catalog"
        />
        <Stat
          color="peach"
          icon={<ClipboardCheck />}
          label="Pending approvals"
          value={pending.length}
          detail="Awaiting a decision"
        />
        <Stat
          color="mint"
          icon={<GraduationCap />}
          label="Completed enrollments"
          value={db.enrollments.filter((e) => e.status === "completed").length}
          detail="All requirements satisfied"
        />
      </div>
      <Panel
        title="Review queue"
        sub="Check metadata and curriculum before publishing."
      >
        {pending.length ? (
          pending.map((c) => (
            <div key={c.id} className="list-row">
              <div>
                <b>{c.title}</b>
                <small>{byId(db.users, c.instructorId)?.name}</small>
              </div>
              <Status value="pending" />
              <LinkButton variant="ghost" to="/admin/approvals">
                Review queue
              </LinkButton>
            </div>
          ))
        ) : (
          <Empty title="No courses awaiting review" />
        )}
      </Panel>
      <Panel title="Recent review decisions">
        {db.reviews.length ? (
          db.reviews.slice(0, 5).map((r) => (
            <div key={r.id} className="list-row">
              <div>
                <b>{byId(db.courses, r.courseId)?.title}</b>
                <small>{r.note || shortDate(r.at)}</small>
              </div>
              <Status value={r.approved ? "published" : "returned"} />
            </div>
          ))
        ) : (
          <Empty title="No review decisions yet" />
        )}
      </Panel>
    </>
  );
}
function UsersPage() {
  const { db } = useWorkspace();
  const [search, setSearch] = useState(""),
    [role, setRole] = useState(""),
    [person, setPerson] = useState<User | true | undefined>(),
    [limit, setLimit] = useState(20);
  const rows = db.users.filter(
    (u) =>
      (!role || u.role === role) &&
      (u.name + " " + u.email)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <Title
        eyebrow="INSTITUTION"
        title="User management"
        sub="Create and maintain fictional student and instructor accounts."
        actions={
          <Button onClick={() => setPerson(true)}>
            <Plus size={17} /> Add user
          </Button>
        }
      />
      {person && (
        <UserEditor
          key={person === true ? "new" : person.id}
          user={person === true ? undefined : person}
          close={() => setPerson(undefined)}
        />
      )}
      <Panel title="Users" sub={rows.length + " matching accounts"}>
        <div className="filters">
          <Field label="Search users">
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setLimit(20);
              }}
            />
          </Field>
          <Field label="Role">
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setLimit(20);
              }}
            >
              <option value="">All roles</option>
              <option value="admin">Admin</option>
              <option value="instructor">Instructor</option>
              <option value="student">Student</option>
            </select>
          </Field>
        </div>
        {rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Account status</th>
                  <th>Created</th>
                  <th>Edit</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, limit).map((u) => (
                  <tr key={u.id}>
                    <td>
                      <b>{u.name}</b>
                      <small>{u.email}</small>
                    </td>
                    <td>{u.role}</td>
                    <td>
                      <Status value={u.active ? "active" : "inactive"} />
                    </td>
                    <td>{shortDate(u.createdAt)}</td>
                    <td>
                      <Button variant="ghost" onClick={() => setPerson(u)}>
                        Edit {u.name}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty title="No matching users" />
        )}
        {rows.length > limit && (
          <Button variant="secondary" onClick={() => setLimit(limit + 20)}>
            Show more users
          </Button>
        )}
      </Panel>
    </>
  );
}
function UserEditor({ user, close }: { user?: User; close: () => void }) {
  const { run } = useWorkspace();
  return (
    <Panel
      title={user ? "Edit " + user.name : "Add demo user"}
      tools={
        <Button variant="ghost" onClick={close}>
          Close editor
        </Button>
      }
    >
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const values = {
            name: String(form.get("name")),
            email: String(form.get("email")),
            role: String(form.get("role")) as User["role"],
            active: form.has("active"),
          };
          const result = await run(
            { type: "user", id: user?.id, values },
            "User saved.",
          );
          if (result.ok) close();
        }}
      >
        <div className="form-grid">
          <Field label="Full name">
            <input
              name="name"
              required
              minLength={2}
              maxLength={80}
              defaultValue={user?.name}
            />
          </Field>
          <Field label="Email">
            <input
              name="email"
              type="email"
              required
              defaultValue={user?.email}
            />
          </Field>
          <Field label="Account role">
            <select name="role" defaultValue={user?.role ?? "student"}>
              <option value="student">Student</option>
              <option value="instructor">Instructor</option>
              <option value="admin">Admin</option>
            </select>
          </Field>
        </div>
        <label className="check">
          <input
            type="checkbox"
            name="active"
            defaultChecked={user?.active ?? true}
          />{" "}
          Active account
        </label>
        <Button type="submit">Save user</Button>
      </form>
    </Panel>
  );
}
function Approvals() {
  const { db, run } = useWorkspace();
  const [selected, setSelected] = useState("");
  const rows = db.courses.filter((c) => c.status === "pending");
  const focused = byId(rows, selected);
  return (
    <>
      <Title
        eyebrow="PUBLISHING"
        title="Course approvals"
        sub="Approve a course for the catalog or return it with feedback."
      />
      {!rows.length && (
        <Empty
          title="You’re all caught up"
          text="New instructor submissions will appear here."
        />
      )}
      {rows.map((c) => (
        <Panel
          key={c.id}
          title={c.title}
          sub={
            byId(db.users, c.instructorId)?.name +
            " · " +
            c.modules.length +
            " modules · " +
            activitiesOf(c).length +
            " activities"
          }
          tools={<Status value="pending" />}
        >
          <p>{c.summary}</p>
          <div className="actions">
            <LinkButton variant="secondary" to={"/admin/course/" + c.id}>
              Preview curriculum
            </LinkButton>
            <Button
              variant="secondary"
              onClick={() => setSelected(focused?.id === c.id ? "" : c.id)}
            >
              Review {c.title}
            </Button>
          </div>
          {focused?.id === c.id && (
            <form
              className="form decision"
              onSubmit={async (e) => {
                e.preventDefault();
                const submitter = (e.nativeEvent as SubmitEvent)
                  .submitter as HTMLButtonElement | null;
                const approve = submitter?.value === "approve";
                if (
                  approve &&
                  !confirm("Publish this course to the student catalog?")
                )
                  return;
                const r = await run(
                  {
                    type: "review",
                    id: c.id,
                    approve,
                    note: String(new FormData(e.currentTarget).get("note")),
                  },
                  approve ? "Course published." : "Returned to draft.",
                );
                if (r.ok) setSelected("");
              }}
            >
              <Field
                label="Review note"
                hint="Required when returning a draft."
              >
                <textarea name="note" maxLength={1200} />
              </Field>
              <div className="actions">
                <Button type="submit" value="approve">
                  Approve and publish
                </Button>
                <Button variant="secondary" type="submit" value="return">
                  Return to draft
                </Button>
              </div>
            </form>
          )}
        </Panel>
      ))}
    </>
  );
}
function Courses() {
  const { db, run } = useWorkspace(),
    [selected, setSelected] = useState(""),
    [filter, setFilter] = useState("");
  const list = db.courses.filter((c) => !filter || c.status === filter);
  const course = byId(db.courses, selected);
  return (
    <>
      <Title
        eyebrow="INSTITUTION"
        title="Course management"
        sub="Review course status and manage enrollment access."
      />
      <Panel title="All courses">
        <div className="filters">
          <Field label="Status">
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="pending">Pending review</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>Instructor</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <td>
                    <b>{c.title}</b>
                  </td>
                  <td>{byId(db.users, c.instructorId)?.name}</td>
                  <td>
                    <Status value={c.status} />
                  </td>
                  <td>
                    <div className="actions">
                      <LinkButton variant="ghost" to={"/admin/course/" + c.id}>
                        Preview
                      </LinkButton>
                      <Button variant="ghost" onClick={() => setSelected(c.id)}>
                        Enrollment access
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!list.length && <Empty title="No matching courses" />}
      </Panel>
      {course && (
        <Panel
          title={course.title}
          sub="Suspending access does not erase progress or grades."
          tools={
            <Button variant="ghost" onClick={() => setSelected("")}>
              Close access panel
            </Button>
          }
        >
          {db.enrollments
            .filter((e) => e.courseId === course.id)
            .map((e) => (
              <div className="list-row" key={e.id}>
                <b>{byId(db.users, e.studentId)?.name}</b>
                <Status value={e.status} />
                {["active", "suspended"].includes(e.status) && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      const status =
                        e.status === "active" ? "suspended" : "active";
                      if (
                        status === "active" ||
                        confirm("Suspend this learner’s access?")
                      )
                        void run(
                          { type: "enrollmentStatus", id: e.id, status },
                          "Enrollment access updated.",
                        );
                    }}
                  >
                    {e.status === "active"
                      ? "Suspend access"
                      : "Restore access"}
                  </Button>
                )}
              </div>
            ))}
          {!db.enrollments.some((e) => e.courseId === course.id) && (
            <Empty title="No enrollments" />
          )}
        </Panel>
      )}
    </>
  );
}
function Categories() {
  const { db, run } = useWorkspace();
  const [editing, setEditing] = useState<Category | true>();
  const category = editing === true ? undefined : editing;
  return (
    <>
      <Title
        eyebrow="INSTITUTION"
        title="Categories"
        sub="Organize catalog subjects and their card colors."
        actions={
          <Button onClick={() => setEditing(true)}>
            <Plus size={17} /> Add category
          </Button>
        }
      />
      {editing && (
        <Panel title={category ? "Edit category" : "New category"}>
          <form
            key={category?.id ?? "new"}
            className="form"
            onSubmit={async (e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              if (
                (
                  await run(
                    {
                      type: "category",
                      id: category?.id,
                      name: String(data.get("name")),
                      color: String(data.get("color")) as Category["color"],
                    },
                    "Category saved.",
                  )
                ).ok
              )
                setEditing(undefined);
            }}
          >
            <Field label="Category name">
              <input
                name="name"
                defaultValue={category?.name}
                required
                minLength={2}
                maxLength={40}
              />
            </Field>
            <Field label="Cover color">
              <select name="color" defaultValue={category?.color ?? "violet"}>
                <option value="violet">Violet</option>
                <option value="sky">Sky</option>
                <option value="mint">Mint</option>
                <option value="peach">Peach</option>
              </select>
            </Field>
            <div className="actions">
              <Button type="submit">Save category</Button>
              <Button variant="secondary" onClick={() => setEditing(undefined)}>
                Cancel
              </Button>
            </div>
          </form>
        </Panel>
      )}
      <Panel title="Catalog categories">
        {db.categories.map((cat) => (
          <div className="list-row" key={cat.id}>
            <div>
              <b>{cat.name}</b>
              <small>
                {db.courses.filter((c) => c.categoryId === cat.id).length}{" "}
                courses
              </small>
            </div>
            <div className="actions">
              <Button variant="secondary" onClick={() => setEditing(cat)}>
                Edit {cat.name}
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  if (confirm("Remove " + cat.name + "?"))
                    void run(
                      { type: "removeCategory", id: cat.id },
                      "Category removed.",
                    );
                }}
              >
                Remove
              </Button>
            </div>
          </div>
        ))}
      </Panel>
    </>
  );
}
function Settings() {
  const { db, run, reset } = useWorkspace();
  return (
    <>
      <Title
        eyebrow="INSTITUTION"
        title="Settings"
        sub="Configure the local academy and manage demo data."
      />
      <Panel title="Institution preferences">
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            await run(
              {
                type: "settings",
                values: {
                  academy: String(f.get("academy")),
                  description: String(f.get("description")),
                  allowEnrollment: f.has("enroll"),
                },
              },
              "Settings saved.",
            );
          }}
        >
          <Field label="Academy name">
            <input
              name="academy"
              required
              minLength={3}
              maxLength={80}
              defaultValue={db.settings.academy}
            />
          </Field>
          <Field label="Description">
            <textarea
              name="description"
              maxLength={350}
              defaultValue={db.settings.description}
            />
          </Field>
          <label className="check">
            <input
              type="checkbox"
              name="enroll"
              defaultChecked={db.settings.allowEnrollment}
            />{" "}
            Allow new student enrollments
          </label>
          <Button type="submit">Save settings</Button>
        </form>
      </Panel>
      <Panel
        title="Browser data"
        sub="Reset restores the original fictional workspace on this browser and address."
      >
        <Button
          variant="danger"
          onClick={() => {
            if (
              confirm(
                "Permanently replace your local courses, results and settings with the seed data?",
              )
            )
              void reset();
          }}
        >
          Reset demo data
        </Button>
      </Panel>
    </>
  );
}
export default function Admin({ page }: { page: string }) {
  switch (page) {
    case "dashboard":
      return <AdminHome />;
    case "users":
      return <UsersPage />;
    case "courses":
      return <Courses />;
    case "approvals":
      return <Approvals />;
    case "categories":
      return <Categories />;
    case "analytics":
      return <Analytics admin />;
    case "settings":
      return <Settings />;
    default:
      return <Empty title="Page not found" />;
  }
}
