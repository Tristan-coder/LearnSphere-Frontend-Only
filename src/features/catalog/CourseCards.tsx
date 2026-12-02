import { Link } from "react-router-dom";
import { ArrowUpRight, Clock3, Layers3 } from "lucide-react";
import { useWorkspace } from "../../app/context";
import { byId } from "../../domain/learning";
import type { Course } from "../../domain/types";
import { Pct, Tag } from "../../components/ui";

export function CourseArt({ tone, index }: { tone: string; index: number }) {
  return (
    <svg
      aria-hidden="true"
      className="art"
      viewBox="0 0 310 125"
      preserveAspectRatio="xMidYMid slice"
    >
      <g fill="none" stroke="currentColor" opacity=".2">
        <path d="M-20 92h380M-20 64h380M-20 36h380M15 0v150M46 0v150M77 0v150M108 0v150M139 0v150M170 0v150M201 0v150M232 0v150M263 0v150M294 0v150" />
      </g>
      {tone === "peach" ? (
        <g transform="translate(177 60) rotate(-11)">
          <circle r="43" fill="currentColor" opacity=".2" />
          <rect
            x="-30"
            y="-30"
            width="60"
            height="60"
            rx="13"
            fill="currentColor"
            opacity=".74"
          />
          <path
            d="M-15 14l12-30 13 30m-21-9h18"
            stroke="#fff"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="22" cy="-15" r="13" fill="#fff" opacity=".75" />
        </g>
      ) : tone === "mint" ? (
        <g transform="translate(174 62) rotate(-9)">
          <rect
            x="-52"
            y="-35"
            width="104"
            height="70"
            rx="12"
            fill="#fff"
            opacity=".77"
          />
          <path
            d="M-34 19l20-16 15 8 28-30"
            stroke="currentColor"
            strokeWidth="5"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="27" cy="-18" r="8" fill="currentColor" opacity=".39" />
        </g>
      ) : tone === "sky" ? (
        <g transform="translate(174 60) rotate(-11)">
          <circle r="50" fill="currentColor" opacity=".15" />
          <rect
            x="-35"
            y="-27"
            width="70"
            height="55"
            rx="12"
            fill="currentColor"
            opacity=".78"
          />
          <path
            d="M-18 15v-13M0 15V-12m18 27v-22"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M45-32v18m-9-9h18"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g transform="translate(174 62) rotate(-10)">
          <circle r="46" fill="currentColor" opacity=".17" />
          <rect
            x="-43"
            y="-30"
            width="86"
            height="60"
            rx="11"
            fill="currentColor"
            opacity=".84"
          />
          <path d="M-32-17h64" stroke="#fff" opacity=".45" />
          <path
            d={
              index % 2 === 0
                ? "M-13-3l-9 8 9 8m26-16 9 8-9 8M4-4l-8 19"
                : "M-21-3h29m-29 9h42m-42 9h31"
            }
            stroke="#fff"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}
export function CourseCard({
  course,
  value,
}: {
  course: Course;
  value?: number;
}) {
  const { actor, db } = useWorkspace();
  const category = byId(db.categories, course.categoryId);
  const tone = category?.color ?? "violet";
  const url =
    "/" +
    actor.role +
    (actor.role === "student" ? "/courses/" : "/course/") +
    course.id;
  return (
    <article className="course-card">
      <Link
        to={url}
        className={"course-art " + tone}
        aria-label={"Open " + course.title}
      >
        {course.thumbnail ? (
          <img
            src={course.thumbnail}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        ) : (
          <CourseArt tone={tone} index={db.courses.indexOf(course)} />
        )}
        <span>{category?.name ?? "Course"}</span>
      </Link>
      <div className="course-info">
        <div className="course-meta">
          <Tag>{course.level}</Tag>
          <span>
            <Clock3 size={14} />
            {course.hours} hr
          </span>
          <span>
            <Layers3 size={14} />
            {course.modules.length} modules
          </span>
        </div>
        <h3>
          <Link to={url}>
            {course.title} <ArrowUpRight size={15} />
          </Link>
        </h3>
        <p>{course.summary}</p>
        {value !== undefined && (
          <div className="course-progress">
            <div>
              <span>Course progress</span>
              <b>{Math.round(value)}%</b>
            </div>
            <Pct value={value} />
          </div>
        )}
      </div>
    </article>
  );
}
