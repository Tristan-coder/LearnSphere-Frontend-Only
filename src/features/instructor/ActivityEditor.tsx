import { Plus, Trash2 } from "lucide-react";
import { Button, Field } from "../../components/ui";
import { uid } from "../../domain/commands";
import type { Activity, Question, Quiz } from "../../domain/types";

export function ActivityEditor({
  activity,
  onChange,
}: {
  activity: Activity;
  onChange: (a: Activity) => void;
}) {
  const [a, set] = [activity, onChange];
  return (
    <div className="form activity-editor">
      <Field label="Activity title">
        <input
          maxLength={120}
          value={a.title}
          onChange={(e) => set({ ...a, title: e.target.value })}
        />
      </Field>
      <label className="check">
        <input
          type="checkbox"
          checked={a.required}
          onChange={(e) => set({ ...a, required: e.target.checked })}
        />{" "}
        Required for completion
      </label>
      {a.kind === "lesson" ? (
        <>
          <Field
            label="Lesson text"
            hint="Separate paragraphs with a blank line."
          >
            <textarea
              rows={5}
              value={a.body}
              onChange={(e) => set({ ...a, body: e.target.value })}
            />
          </Field>
          <Field
            label="Video URL (optional)"
            hint="Direct HTTPS video file such as MP4, not a watch page."
          >
            <input
              value={a.video}
              onChange={(e) => set({ ...a, video: e.target.value })}
            />
          </Field>
          <Field label="Resource link (optional)">
            <input
              value={a.resource}
              onChange={(e) => set({ ...a, resource: e.target.value })}
            />
          </Field>
        </>
      ) : (
        <QuizBuilder quiz={a.quiz} onChange={(q) => set({ ...a, quiz: q })} />
      )}
    </div>
  );
}
function QuizBuilder({
  quiz,
  onChange,
}: {
  quiz: Quiz;
  onChange: (q: Quiz) => void;
}) {
  function update(next: Question) {
    onChange({
      ...quiz,
      questions: quiz.questions.map((q) => (q.id === next.id ? next : q)),
    });
  }
  return (
    <>
      <Field label="Quiz instructions">
        <textarea
          value={quiz.instructions}
          onChange={(e) => onChange({ ...quiz, instructions: e.target.value })}
        />
      </Field>
      <div className="form-grid">
        <Field label="Passing percentage">
          <input
            type="number"
            min={0}
            max={100}
            value={quiz.passing}
            onChange={(e) =>
              onChange({ ...quiz, passing: Number(e.target.value) })
            }
          />
        </Field>
        <Field label="Maximum attempts">
          <input
            type="number"
            min={1}
            max={20}
            value={quiz.limit}
            onChange={(e) =>
              onChange({ ...quiz, limit: Number(e.target.value) })
            }
          />
        </Field>
        <Field label="Time limit (minutes)" hint="0 means untimed.">
          <input
            type="number"
            min={0}
            max={180}
            value={quiz.minutes}
            onChange={(e) =>
              onChange({ ...quiz, minutes: Number(e.target.value) })
            }
          />
        </Field>
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={quiz.reveal}
          onChange={(e) => onChange({ ...quiz, reveal: e.target.checked })}
        />{" "}
        Show correct answers and explanations after submission
      </label>
      {quiz.questions.map((q, i) => (
        <fieldset className="question-card" key={q.id}>
          <legend>Question {i + 1}</legend>
          <Field label={"Question " + (i + 1) + " prompt"}>
            <input
              value={q.prompt}
              onChange={(e) => update({ ...q, prompt: e.target.value })}
            />
          </Field>
          {q.options.map((option, k) => (
            <Field key={k} label={"Choice " + (k + 1)}>
              <input
                value={option}
                onChange={(e) =>
                  update({
                    ...q,
                    options: q.options.map((o, j) =>
                      j === k ? e.target.value : o,
                    ),
                  })
                }
              />
            </Field>
          ))}
          <div className="actions">
            <Button
              variant="secondary"
              disabled={q.options.length >= 6}
              onClick={() => update({ ...q, options: [...q.options, ""] })}
            >
              Add choice
            </Button>
            <Button
              variant="secondary"
              disabled={q.options.length <= 2}
              onClick={() =>
                update({
                  ...q,
                  options: q.options.slice(0, -1),
                  correct: Math.min(q.correct, q.options.length - 2),
                })
              }
            >
              Remove last choice
            </Button>
          </div>
          <div className="form-grid">
            <Field label="Correct choice">
              <select
                value={q.correct}
                onChange={(e) =>
                  update({ ...q, correct: Number(e.target.value) })
                }
              >
                {q.options.map((_, j) => (
                  <option key={j} value={j}>
                    Choice {j + 1}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Points">
              <input
                type="number"
                min={1}
                max={100}
                value={q.points}
                onChange={(e) =>
                  update({ ...q, points: Number(e.target.value) })
                }
              />
            </Field>
          </div>
          <Field label="Explanation">
            <textarea
              value={q.explanation}
              onChange={(e) => update({ ...q, explanation: e.target.value })}
            />
          </Field>
          <Button
            variant="ghost"
            onClick={() => {
              if (confirm("Remove this question from the draft?"))
                onChange({
                  ...quiz,
                  questions: quiz.questions.filter((x) => x.id !== q.id),
                });
            }}
          >
            <Trash2 size={16} /> Remove question
          </Button>
        </fieldset>
      ))}
      <Button
        variant="secondary"
        disabled={quiz.questions.length >= 50}
        onClick={() =>
          onChange({
            ...quiz,
            questions: [
              ...quiz.questions,
              {
                id: uid(),
                prompt: "",
                options: ["", "", ""],
                correct: 0,
                points: 1,
                explanation: "",
              },
            ],
          })
        }
      >
        <Plus size={16} /> Add question
      </Button>
    </>
  );
}
