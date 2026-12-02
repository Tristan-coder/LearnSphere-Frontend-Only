import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Award,
  BarChart3,
  BookOpen,
  ChevronDown,
  Compass,
  GraduationCap,
  LayoutDashboard,
  LibraryBig,
  ListChecks,
  Menu,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { useWorkspace } from "../app/context";
import { initials } from "./ui";
import type { Role } from "../domain/types";
const mark = import.meta.env.BASE_URL + "brand/learnsphere-mark.svg";
const items = {
  student: [
    ["Dashboard", "dashboard", LayoutDashboard],
    ["Course catalog", "catalog", Compass],
    ["My learning", "my-learning", BookOpen],
    ["My grades", "grades", ListChecks],
    ["Certificates", "certificates", Award],
    ["Profile", "profile", UserRound],
  ],
  instructor: [
    ["Dashboard", "dashboard", LayoutDashboard],
    ["My courses", "courses", LibraryBig],
    ["Course catalog", "catalog", Compass],
    ["Analytics", "analytics", BarChart3],
  ],
  admin: [
    ["Dashboard", "dashboard", LayoutDashboard],
    ["User management", "users", Users],
    ["Course management", "courses", LibraryBig],
    ["Course approvals", "approvals", ShieldCheck],
    ["Categories", "categories", ListChecks],
    ["Course catalog", "catalog", Compass],
    ["Analytics", "analytics", BarChart3],
    ["Settings", "settings", Settings],
  ],
} as const;
export function Shell() {
  const { actor, db, switchTo } = useWorkspace();
  const [open, setOpen] = useState(false),
    [profile, setProfile] = useState(false),
    [showPeople, setShowPeople] = useState(false);
  const location = useLocation(),
    navigate = useNavigate();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setProfile(false);
        setShowPeople(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const nav = items[actor.role];
  const pending = db.courses.filter((c) => c.status === "pending").length;
  function choose(id: string, role: Role) {
    switchTo(id);
    setProfile(false);
    setShowPeople(false);
    setOpen(false);
    navigate("/" + role + "/dashboard");
  }
  return (
    <div className="shell">
      <a
        className="skip"
        href="#primary"
        onClick={(event) => {
          event.preventDefault();
          document.getElementById("primary")?.focus();
        }}
      >
        Skip to content
      </a>
      {open && (
        <button
          className="scrim"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
      <aside className={"sidebar " + (open ? "open" : "")}>
        <Link
          to={"/" + actor.role + "/dashboard"}
          className="brand"
          onClick={() => setOpen(false)}
        >
          <img src={mark} width="42" height="42" alt="" />
          <div>
            <strong>LearnSphere</strong>
            <small>LEARNING WORKSPACE</small>
          </div>
        </Link>
        <div className="academy">
          <span>
            <GraduationCap size={18} />
          </span>
          <div>
            <strong>{db.settings.academy}</strong>
            <small>Demo institution</small>
          </div>
        </div>
        <p className="nav-label">{actor.role} workspace</p>
        <nav aria-label="Workspace navigation">
          {nav.map(([text, path, Icon]) => (
            <NavLink
              end={path === "courses" ? false : undefined}
              key={path}
              to={"/" + actor.role + "/" + path}
              onClick={() => setOpen(false)}
            >
              <Icon size={18} />
              {text}
              {path === "approvals" && pending > 0 && <b>{pending}</b>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className="local-dot" /> Local demo <span>v1.0</span>
        </div>
      </aside>
      <div className="shell-main">
        <header className="topbar">
          <button
            className="icon-btn mobile-toggle"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Menu size={22} />
          </button>
          <div className="crumb">
            <span>Workspace</span>
            <span>/</span>
            <b>{actor.role[0].toUpperCase() + actor.role.slice(1)}</b>
          </div>
          <div className="top-actions">
            <span className="demo-label">
              <span className="local-dot" /> Demo mode
            </span>
            <button
              className="account"
              aria-expanded={profile}
              onClick={() => setProfile(!profile)}
              aria-label="Switch demo account"
            >
              <span className="avatar">{initials(actor.name)}</span>
              <span>
                <b>{actor.name}</b>
                <small>{actor.role}</small>
              </span>
              <ChevronDown size={15} />
            </button>
            {profile && (
              <div
                className="account-pop"
                role="region"
                aria-label="Demo accounts"
              >
                <div className="pop-title">
                  <div>
                    <b>Demo accounts</b>
                    <small>Switch roles without signing in.</small>
                  </div>
                  <button
                    className="icon-btn"
                    aria-label="Close account menu"
                    onClick={() => setProfile(false)}
                  >
                    <X size={16} />
                  </button>
                </div>
                {(["student", "instructor", "admin"] as const).map((role) => {
                  const person = db.users.find(
                    (u) => u.role === role && u.active,
                  );
                  return (
                    person && (
                      <button
                        key={role}
                        className="account-option"
                        onClick={() => choose(person.id, role)}
                      >
                        <span className="avatar">{initials(person.name)}</span>
                        <span>
                          <b>{person.name}</b>
                          <small>{role}</small>
                        </span>
                        {person.id === actor.id && <small>Current</small>}
                      </button>
                    )
                  );
                })}
                <button
                  className="text-btn"
                  onClick={() => setShowPeople(!showPeople)}
                >
                  {showPeople ? "Hide other accounts" : "Show other accounts"}
                </button>
                {showPeople && (
                  <label className="field">
                    <span>Choose an active account</span>
                    <select
                      value={actor.id}
                      onChange={(event) => {
                        const u = db.users.find(
                          (user) => user.id === event.target.value,
                        );
                        if (u) choose(u.id, u.role);
                      }}
                    >
                      {db.users
                        .filter((u) => u.active)
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} · {u.role}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
              </div>
            )}
          </div>
        </header>
        <main id="primary" tabIndex={-1} className="page">
          <Outlet />
        </main>
        <footer>
          LearnSphere · Browser-only demo. Accounts, grades, and awards are not
          verified.
        </footer>
      </div>
    </div>
  );
}
