import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  HashRouter,
  Navigate,
  Route,
  Routes,
  useParams,
} from "react-router-dom";
import { Repository } from "../data/database";
import { RuleError } from "../domain/validation";
import type { Database, Role } from "../domain/types";
import type { Command } from "../domain/commands";
import { WorkspaceContext, useWorkspace } from "./context";
import { Shell } from "../components/Shell";
import { Button, Empty } from "../components/ui";
const Student = lazy(() => import("../features/student/Student"));
const Instructor = lazy(() => import("../features/instructor/Instructor"));
const Admin = lazy(() => import("../features/admin/Admin"));
const CourseDetail = lazy(() => import("../features/catalog/CourseDetail"));
const Catalog = lazy(() => import("../features/catalog/Catalog"));
const views = { student: Student, instructor: Instructor, admin: Admin };
const home = (role: Role) => "/" + role + "/dashboard";

class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="startup">
        <Empty
          title="The workspace could not render"
          text="Reload the page to try again. Your saved records were not reset."
          action={<Button onClick={() => location.reload()}>Reload</Button>}
        />
      </div>
    ) : (
      this.props.children
    );
  }
}
function WorkspaceRoutes() {
  const { actor } = useWorkspace(),
    params = useParams();
  if (params.role !== actor.role)
    return <Navigate to={home(actor.role)} replace />;
  const View = views[actor.role];
  return params.page === "catalog" ? (
    <Catalog />
  ) : params.page === "course" ||
    (actor.role === "student" && params.page === "courses") ? (
    <CourseDetail id={params.id} />
  ) : (
    <View
      page={params.page ?? "dashboard"}
      id={params.id}
      child={params.child}
    />
  );
}
function Router() {
  const { actor } = useWorkspace();
  return (
    <HashRouter>
      <Suspense
        fallback={
          <div className="startup" role="status">
            Loading workspace…
          </div>
        }
      >
        <Routes>
          <Route element={<Shell />}>
            <Route path="/:role/:page" element={<WorkspaceRoutes />} />
            <Route path="/:role/:page/:id" element={<WorkspaceRoutes />} />
            <Route
              path="/:role/:page/:id/:child"
              element={<WorkspaceRoutes />}
            />
            <Route
              path="*"
              element={<Navigate to={home(actor.role)} replace />}
            />
          </Route>
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
export default function App() {
  const [repository] = useState(() => new Repository());
  const [db, setDb] = useState<Database>();
  const [fatal, setFatal] = useState("");
  const [notice, setNotice] = useState<{ text: string; error: boolean }>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [who, setWho] = useState(() => {
    try {
      return sessionStorage.getItem("learnsphere.account") ?? "alex";
    } catch {
      return "alex";
    }
  });
  useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;
    repository
      .initialize()
      .then(() => {
        if (!active) return;
        const sub = repository
          .observe()
          .subscribe({
            next: setDb,
            error: (err: unknown) =>
              setFatal(
                err instanceof Error
                  ? err.message
                  : "Browser storage is unavailable.",
              ),
          });
        stop = () => sub.unsubscribe();
      })
      .catch((err: unknown) => {
        if (active)
          setFatal(
            err instanceof Error
              ? err.message
              : "Browser storage is unavailable.",
          );
      });
    return () => {
      active = false;
      stop?.();
      clearTimeout(timer.current);
    };
  }, [repository]);
  const actor =
    db?.users.find((u) => u.id === who && u.active) ??
    db?.users.find((u) => u.role === "admin" && u.active);
  function notify(text: string, error = false) {
    setNotice({ text, error });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(undefined), 4200);
  }
  function switchTo(id: string) {
    setWho(id);
    try {
      sessionStorage.setItem("learnsphere.account", id);
    } catch {
      /* Current view still switches. */
    }
  }
  async function reset() {
    try {
      await repository.reset();
      switchTo("alex");
      await refresh();
      notify("Demo data reset.");
    } catch {
      notify("Could not reset browser storage.", true);
    }
  }
  async function refresh() {
    setDb(await repository.read());
  }
  async function run(command: Command, message?: string) {
    if (!actor) return { ok: false };
    try {
      const id = await repository.run(actor.id, command);
      await refresh();
      if (message) notify(message);
      return { ok: true, id };
    } catch (err) {
      notify(
        err instanceof RuleError
          ? err.message
          : "Could not update browser storage. Your change was not confirmed.",
        true,
      );
      return { ok: false };
    }
  }
  if (fatal)
    return (
      <div className="startup">
        <Empty
          title="Cannot open demo data"
          text={fatal}
          action={
            <Button
              variant="danger"
              onClick={async () => {
                if (
                  confirm(
                    "Permanently replace this browser’s LearnSphere demo records?",
                  )
                ) {
                  try {
                    await repository.reset();
                    location.reload();
                  } catch {
                    setFatal(
                      "Storage is blocked. Enable IndexedDB and reload.",
                    );
                  }
                }
              }}
            >
              Reset demo data
            </Button>
          }
        />
      </div>
    );
  if (!db || !actor)
    return (
      <div className="startup" role="status">
        Loading LearnSphere…
      </div>
    );
  return (
    <ErrorBoundary>
      <WorkspaceContext.Provider value={{ db, actor, run, switchTo, reset }}>
        <Router />
        {notice && (
          <div
            className={"toast " + (notice.error ? "error" : "")}
            role={notice.error ? "alert" : "status"}
          >
            <b>{notice.error ? "Check this change" : "LearnSphere"}</b>
            <span>{notice.text}</span>
            <button
              className="icon-btn"
              onClick={() => setNotice(undefined)}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}
      </WorkspaceContext.Provider>
    </ErrorBoundary>
  );
}
