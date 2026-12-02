import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, ChevronRight } from "lucide-react";

export const Pct = ({
  value,
  label = "Progress",
}: {
  value: number;
  label?: string;
}) => <progress aria-label={label} max={100} value={value} />;
export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}) {
  return (
    <button
      type="button"
      {...props}
      className={"btn " + variant + " " + className}
    >
      {children}
    </button>
  );
}
export const LinkButton = ({
  to,
  children,
  variant = "primary",
}: {
  to: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
}) => (
  <Link className={"btn " + variant} to={to}>
    {children}
  </Link>
);
export const Tag = ({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: string;
}) => <span className={"tag " + tone}>{children}</span>;
export const Status = ({ value }: { value: string }) => (
  <Tag
    tone={
      ["active", "completed", "published", "passed"].includes(value)
        ? "success"
        : value === "pending"
          ? "warning"
          : ["suspended", "failed", "inactive"].includes(value)
            ? "danger"
            : "neutral"
    }
  >
    {value === "pending"
      ? "Pending review"
      : value[0].toUpperCase() + value.slice(1)}
  </Tag>
);
export const Field = ({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) => (
  <label className="field">
    <span>{label}</span>
    {children}
    {hint && <small>{hint}</small>}
  </label>
);
export const Title = ({
  eyebrow,
  title,
  sub,
  actions,
}: {
  eyebrow: string;
  title: string;
  sub: string;
  actions?: ReactNode;
}) => (
  <header className="page-title">
    <div>
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{sub}</p>
    </div>
    {actions && <div className="actions">{actions}</div>}
  </header>
);
export const Panel = ({
  title,
  sub,
  children,
  tools,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
  tools?: ReactNode;
}) => (
  <section className="panel">
    <div className="panel-head">
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {tools}
    </div>
    {children}
  </section>
);
export const Empty = ({
  title = "Nothing to show",
  text = "There are no matching records.",
  action,
}: {
  title?: string;
  text?: string;
  action?: ReactNode;
}) => (
  <div className="empty">
    <BookOpen size={23} />
    <h3>{title}</h3>
    <p>{text}</p>
    {action}
  </div>
);
export const Stat = ({
  icon,
  label,
  value,
  detail,
  color = "violet",
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  detail: string;
  color?: string;
}) => (
  <div className="stat">
    <span className={"stat-icon " + color}>{icon}</span>
    <p>{label}</p>
    <strong>{value}</strong>
    <small>{detail}</small>
  </div>
);
export const More = ({ to, children }: { to: string; children: ReactNode }) => (
  <Link className="more" to={to}>
    {children}
    <ArrowRight size={15} />
  </Link>
);
export const Trail = ({
  to,
  label,
  current,
}: {
  to: string;
  label: string;
  current: string;
}) => (
  <div className="trail">
    <Link to={to}>{label}</Link>
    <ChevronRight size={14} />
    <span>{current}</span>
  </div>
);
export const shortDate = (date: string) =>
  new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0]?.toUpperCase())
    .join("");
