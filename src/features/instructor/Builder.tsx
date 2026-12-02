import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Copy, Eye, Plus, Save, Send, Trash2 } from "lucide-react";
import { useWorkspace } from "../../app/context";
import {
  Button,
  Field,
  LinkButton,
  Panel,
  Status,
  Title,
  Trail,
} from "../../components/ui";
import { newActivity, uid } from "../../domain/commands";
import type { Activity, Course, Module } from "../../domain/types";
import { ActivityEditor } from "./ActivityEditor";
import { CourseFields, emptyInfo } from "./CourseForm";
import { SortList } from "./SortList";

export function NewCourse() {
  const { run } = useWorkspace(),
    navigate = useNavigate(),
    [info, setInfo] = useState(emptyInfo),
    [busy, setBusy] = useState(false);
  return (
    <>
      <Trail
        to="/instructor/courses"
        label="My courses"
        current="Create course"
      />
      <Title
        eyebrow="COURSE STUDIO"
        title="Create course"
        sub="Start with the basics. Add your curriculum in the next step."
      />
      <Panel
        title="1. Course details"
        sub="Drafts stay private to your workspace until approved."
      >
        <form
          className="form"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            setBusy(true);
            const result = await run(
              { type: "course", info },
              "Draft created.",
            );
            setBusy(false);
            if (result.id)
              navigate("/instructor/courses/" + result.id + "/edit");
          }}
        >
          <CourseFields value={info} onChange={setInfo} />
          <Button type="submit" disabled={busy}>
            Create draft
          </Button>
        </form>
      </Panel>
    </>
  );
}
function duplicate(a: Activity) {
  const item = structuredClone(a);
  item.id = uid();
  item.title = a.title + " (copy)";
  item.quiz.questions = item.quiz.questions.map((q) => ({ ...q, id: uid() }));
  return item;
}
export function Builder({ course }: { course: Course }) {
  const { run, db } = useWorkspace(),
    navigate = useNavigate();
  const [info, setInfo] = useState(course),
    [modules, setModules] = useState(() => structuredClone(course.modules)),
    [open, setOpen] = useState(""),
    [busy, setBusy] = useState(false),
    [tab, setTab] = useState("curriculum");
  const feedback = db.reviews.find((r) => r.courseId === course.id);
  async function save(next: "stay" | "preview" | "submit") {
    if (busy) return;
    setBusy(true);
    const result = await run(
      { type: "saveCourse", id: course.id, info, modules },
      next === "stay" ? "Draft saved." : undefined,
    );
    if (result.ok && next === "preview")
      navigate("/instructor/course/" + course.id);
    if (result.ok && next === "submit")
      await run({ type: "submit", id: course.id }, "Submitted for review.");
    setBusy(false);
  }
  const change = (module: Module) =>
    setModules((rows) => rows.map((m) => (m.id === module.id ? module : m)));
  const addActivity = (m: Module, kind: Activity["kind"]) => {
    const a = newActivity(kind);
    change({ ...m, activities: [...m.activities, a] });
    setOpen(a.id);
  };
  const duplicateCourse = async () => {
    const result = await run(
      { type: "duplicate", id: course.id },
      "Draft copy created.",
    );
    if (result.id) navigate("/instructor/courses/" + result.id + "/edit");
  };
  if (course.status !== "draft")
    return (
      <>
        <Trail
          to="/instructor/courses"
          label="My courses"
          current={course.title}
        />
        <Title
          eyebrow="COURSE STUDIO"
          title={course.title}
          sub="This curriculum is locked. Duplicate the course to prepare a revised version."
        />
        <Panel title="Course status">
          <div className="actions">
            <Status value={course.status} />
            <LinkButton
              to={"/instructor/course/" + course.id}
              variant="secondary"
            >
              Preview course
            </LinkButton>
            <Button onClick={() => void duplicateCourse()}>
              <Copy size={17} /> Duplicate as draft
            </Button>
            {course.status === "published" && (
              <Button
                variant="danger"
                onClick={() => {
                  if (
                    confirm(
                      "Archive this course? Existing students keep access and history.",
                    )
                  )
                    void run(
                      { type: "archive", id: course.id },
                      "Course archived.",
                    );
                }}
              >
                Archive course
              </Button>
            )}
          </div>
        </Panel>
      </>
    );
  return (
    <>
      <Trail
        to="/instructor/courses"
        label="My courses"
        current={course.title}
      />
      <Title
        eyebrow="COURSE STUDIO"
        title="Course builder"
        sub={course.title}
        actions={
          <>
            <Status value={course.status} />
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => void save("preview")}
            >
              <Eye size={17} /> Preview course
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => void save("stay")}
            >
              <Save size={17} /> Save draft
            </Button>
            <Button disabled={busy} onClick={() => void save("submit")}>
              <Send size={17} /> Submit for review
            </Button>
          </>
        }
      />
      {feedback && !feedback.approved && (
        <div className="callout">
          <b>Review feedback</b>
          <p>{feedback.note}</p>
        </div>
      )}
      <div className="tabs" aria-label="Builder views">
        <Button
          variant={tab === "curriculum" ? "primary" : "ghost"}
          onClick={() => setTab("curriculum")}
        >
          Curriculum
        </Button>
        <Button
          variant={tab === "details" ? "primary" : "ghost"}
          onClick={() => setTab("details")}
        >
          Course details
        </Button>
      </div>
      {tab === "details" ? (
        <Panel title="Course details">
          <div className="form">
            <CourseFields
              value={info}
              onChange={(form) => setInfo({ ...info, ...form })}
            />
          </div>
        </Panel>
      ) : (
        <Panel
          title="Curriculum"
          sub="Drag items or use their up and down buttons. Save the draft before leaving."
          tools={
            <Button
              variant="secondary"
              onClick={() =>
                setModules((rows) => [
                  ...rows,
                  { id: uid(), title: "New module", activities: [] },
                ])
              }
            >
              <Plus size={17} /> Add module
            </Button>
          }
        >
          {!modules.length && (
            <p className="muted">
              Add a module, then add lessons and assessments.
            </p>
          )}
          <SortList
            rows={modules}
            onReorder={setModules}
            render={(m, i) => (
              <div className="builder-item">
                <div className="builder-heading">
                  <div>
                    <TagIndex index={i + 1} />
                    <Field label={"Module " + (i + 1) + " title"}>
                      <input
                        value={m.title}
                        onChange={(e) =>
                          change({ ...m, title: e.target.value })
                        }
                      />
                    </Field>
                  </div>
                  <div className="actions">
                    <Button
                      variant="ghost"
                      onClick={() =>
                        setModules((rows) => [
                          ...rows,
                          {
                            id: uid(),
                            title: m.title + " (copy)",
                            activities: m.activities.map(duplicate),
                          },
                        ])
                      }
                    >
                      <Copy size={16} /> Duplicate module
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        if (
                          confirm(
                            "Remove this module and its draft activities?",
                          )
                        )
                          setModules((rows) =>
                            rows.filter((item) => item.id !== m.id),
                          );
                      }}
                    >
                      <Trash2 size={16} /> Remove module
                    </Button>
                  </div>
                </div>
                <SortList
                  rows={m.activities}
                  onReorder={(activities) => change({ ...m, activities })}
                  render={(a) => (
                    <div className="builder-item">
                      <div className="builder-heading">
                        <button
                          className="text-btn"
                          type="button"
                          onClick={() => setOpen(open === a.id ? "" : a.id)}
                          aria-expanded={open === a.id}
                        >
                          <BookOpen size={16} /> {a.title}{" "}
                          <small>· {a.kind}</small>
                        </button>
                        <div className="actions">
                          <Button
                            variant="ghost"
                            onClick={() =>
                              change({
                                ...m,
                                activities: [...m.activities, duplicate(a)],
                              })
                            }
                          >
                            Duplicate
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={() => {
                              if (confirm("Remove this draft activity?"))
                                change({
                                  ...m,
                                  activities: m.activities.filter(
                                    (item) => item.id !== a.id,
                                  ),
                                });
                            }}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                      {open === a.id && (
                        <ActivityEditor
                          activity={a}
                          onChange={(item) =>
                            change({
                              ...m,
                              activities: m.activities.map((row) =>
                                row.id === item.id ? item : row,
                              ),
                            })
                          }
                        />
                      )}
                    </div>
                  )}
                />
                <div className="actions">
                  <Button
                    variant="secondary"
                    onClick={() => addActivity(m, "lesson")}
                  >
                    <Plus size={16} /> Add lesson
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => addActivity(m, "quiz")}
                  >
                    <Plus size={16} /> Add quiz
                  </Button>
                </div>
              </div>
            )}
          />
        </Panel>
      )}
    </>
  );
}
function TagIndex({ index }: { index: number }) {
  return <span className="module-number">{index}</span>;
}
