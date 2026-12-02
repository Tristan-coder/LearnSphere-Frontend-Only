import { useWorkspace } from "../../app/context";
import { Field } from "../../components/ui";
import type { CourseInfo } from "../../domain/types";
export const emptyInfo: CourseInfo = {
  title: "",
  summary: "",
  categoryId: "",
  level: "Beginner",
  hours: 2,
  objectives: "",
  thumbnail: "",
};
export function CourseFields({
  value,
  onChange,
}: {
  value: CourseInfo;
  onChange: (value: CourseInfo) => void;
}) {
  const { db } = useWorkspace();
  return (
    <>
      <Field label="Course title">
        <input
          required
          maxLength={100}
          placeholder="e.g. React Starter Workshop"
          value={value.title}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
        />
      </Field>
      <Field label="Description">
        <textarea
          required
          minLength={12}
          maxLength={1500}
          value={value.summary}
          onChange={(e) => onChange({ ...value, summary: e.target.value })}
        />
      </Field>
      <div className="form-grid">
        <Field label="Category">
          <select
            required
            value={value.categoryId}
            onChange={(e) => onChange({ ...value, categoryId: e.target.value })}
          >
            <option value="">Choose a category</option>
            {db.categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Difficulty">
          <select
            value={value.level}
            onChange={(e) =>
              onChange({
                ...value,
                level: e.target.value as CourseInfo["level"],
              })
            }
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>
        </Field>
        <Field label="Estimated hours">
          <input
            type="number"
            required
            min=".25"
            max="500"
            step=".25"
            value={value.hours}
            onChange={(e) =>
              onChange({ ...value, hours: Number(e.target.value) })
            }
          />
        </Field>
      </div>
      <Field label="Learning objectives" hint="One objective per line.">
        <textarea
          required
          minLength={4}
          maxLength={2000}
          value={value.objectives}
          onChange={(e) => onChange({ ...value, objectives: e.target.value })}
        />
      </Field>
      <Field
        label="Thumbnail URL (optional)"
        hint="HTTPS only. Leave blank for a category illustration."
      >
        <input
          type="url"
          value={value.thumbnail}
          onChange={(e) => onChange({ ...value, thumbnail: e.target.value })}
        />
      </Field>
    </>
  );
}
