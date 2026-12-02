import { useState } from "react";
import { CourseCard } from "./CourseCards";
import { useWorkspace } from "../../app/context";
import { Empty, Field, Title } from "../../components/ui";
export default function Catalog() {
  const { db } = useWorkspace();
  const [q, setQ] = useState(""),
    [category, setCategory] = useState(""),
    [level, setLevel] = useState("");
  const courses = db.courses.filter(
    (c) =>
      c.status === "published" &&
      (!category || c.categoryId === category) &&
      (!level || c.level === level) &&
      [c.title, c.summary].some((value) =>
        value.toLowerCase().includes(q.trim().toLowerCase()),
      ),
  );
  return (
    <>
      <Title
        eyebrow="EXPLORE"
        title="Course catalog"
        sub="Find your next skill in the BrightPath course library."
      />
      <div className="filters">
        <Field label="Search courses">
          <input
            type="search"
            placeholder="Try React or design"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </Field>
        <Field label="Category">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {db.categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Difficulty">
          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">All levels</option>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </Field>
      </div>
      <p className="result-count">
        {courses.length} {courses.length === 1 ? "course" : "courses"}
      </p>
      {courses.length ? (
        <div className="course-grid">
          {courses.map((c) => (
            <CourseCard course={c} key={c.id} />
          ))}
        </div>
      ) : (
        <Empty
          title="No matching courses"
          text="Try another search or clear the filters."
        />
      )}
    </>
  );
}
