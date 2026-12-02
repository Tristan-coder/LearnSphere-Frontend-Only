import type { Activity, Course, Database, Quiz, User } from "../domain/types";
import { progress } from "../domain/learning";
const sampleDate = (offset: number) =>
  new Date(Date.now() + offset * 86400000).toISOString();

export function seed(): Database {
  const db: Database = {
    schema: 1,
    users: [],
    categories: [
      { id: "development", name: "Development", color: "violet" },
      { id: "design", name: "Design", color: "peach" },
      { id: "data", name: "Data & AI", color: "sky" },
      { id: "skills", name: "Digital Skills", color: "mint" },
    ],
    courses: [],
    enrollments: [],
    attempts: [],
    visits: [],
    reviews: [],
    certificates: [],
    feedback: [],
    settings: {
      academy: "BrightPath Learning Academy",
      description:
        "A practical academy for the next generation of digital creators.",
      allowEnrollment: true,
    },
  };
  const add = (id: string, name: string, role: User["role"]) =>
    db.users.push({
      id,
      name,
      role,
      email: id + "@brightpath.example",
      active: true,
      createdAt: sampleDate(-40),
    });
  add("admin", "Morgan Reyes", "admin");
  add("admin-2", "Clara Beck", "admin");
  for (const [index, name] of [
    "Andrea Chen",
    "Jamie Cruz",
    "Noah Lim",
    "Isabel Santos",
    "Theo Scott",
    "Mei Ramos",
    "Aria Tan",
    "Nina Cole",
  ].entries())
    add(index ? "instructor-" + index : "andrea", name, "instructor");
  add("alex", "Alex Rivera", "student");
  const given = [
    "Maria",
    "John",
    "Sam",
    "Lia",
    "Amira",
    "Lucas",
    "Jules",
    "Rafael",
    "Zoe",
    "Ava",
  ];
  const family = [
    "Santos",
    "Dela Cruz",
    "Rivera",
    "Mendoza",
    "Castillo",
    "Lee",
    "Garcia",
    "Lim",
    "Flores",
  ];
  for (let i = 1; i < 80; i++)
    add(
      "student-" + i,
      given[(i - 1) % given.length] +
        " " +
        family[Math.floor((i - 1) / given.length)],
      "student",
    );
  const entries = [
    [
      "react",
      "React Fundamentals",
      "development",
      "Build interactive interfaces with components, props and state.",
      "Beginner",
    ],
    [
      "ui",
      "UI Design Essentials",
      "design",
      "Learn hierarchy, spacing and accessible interface patterns.",
      "Beginner",
    ],
    [
      "js",
      "Modern JavaScript",
      "development",
      "Write readable JavaScript for everyday web applications.",
      "Intermediate",
    ],
    [
      "data",
      "Data Literacy",
      "data",
      "Turn everyday data into clear, actionable decisions.",
      "Beginner",
    ],
    [
      "figma",
      "Figma for Teams",
      "design",
      "Organize design systems and hand off work with confidence.",
      "Intermediate",
    ],
    [
      "web",
      "HTML & CSS Studio",
      "development",
      "Build responsive interfaces that work on any device.",
      "Beginner",
    ],
    [
      "ai",
      "Practical AI Skills",
      "data",
      "Evaluate outputs and use AI thoughtfully at work.",
      "Beginner",
    ],
    [
      "research",
      "User Research Methods",
      "design",
      "Plan a small study and turn observations into useful insights.",
      "Intermediate",
    ],
    [
      "writing",
      "Writing for the Web",
      "skills",
      "Write clear copy that helps readers take the next step.",
      "Beginner",
    ],
    [
      "sql",
      "SQL Foundations",
      "data",
      "Query tables, join records and summarize your results.",
      "Beginner",
    ],
    [
      "docs",
      "Technical Documentation",
      "skills",
      "Create documentation developers can use without guessing.",
      "Intermediate",
    ],
    [
      "git",
      "Git in Practice",
      "development",
      "Coordinate changes with branching, commits and code review.",
      "Intermediate",
    ],
    [
      "mobile",
      "Accessible Mobile Design",
      "design",
      "Design for touch, readable text and assistive technology.",
      "Advanced",
    ],
    [
      "strategy",
      "Learning Strategy Lab",
      "skills",
      "Design a study plan and evaluate what you learned.",
      "Advanced",
    ],
    [
      "git-old",
      "Git Basics (2025)",
      "development",
      "Archived version of the original Git workshop.",
      "Beginner",
    ],
  ] as const;
  entries.forEach(([id, title, categoryId, summary, level], index) => {
    const moduleNames =
      index === 0
        ? [
            "Getting started",
            "Components & props",
            "State and user actions",
            "Practice and review",
          ]
        : [
            "Orientation",
            "Core concepts",
            "Applied practice",
            "Review and extension",
          ];
    const course: Course = {
      id,
      title,
      categoryId,
      summary,
      level,
      hours: 3 + (index % 5),
      objectives:
        "Explain the core ideas in your own words.\nApply the concepts in a small practical exercise.\nReview your work against a checklist.",
      thumbnail: "",
      instructorId:
        index % 3 === 0 ? "andrea" : "instructor-" + ((index % 7) + 1),
      status:
        index === 14
          ? "archived"
          : index === 13
            ? "draft"
            : index === 12
              ? "pending"
              : "published",
      createdAt: sampleDate(-30 + index),
      modules: [],
    };
    course.modules = moduleNames.map((moduleTitle, m) => {
      const quiz: Quiz = {
        instructions: "Use the ideas from the lesson to answer each question.",
        passing: 80,
        limit: 3,
        minutes: 0,
        reveal: true,
        questions: [
          {
            id: id + "-q" + m + "a",
            prompt:
              index === 0 && m === 0
                ? "Which design makes a React interface easier to reuse?"
                : "What is a useful first step before applying a new concept?",
            options:
              index === 0 && m === 0
                ? [
                    "Break the UI into focused components",
                    "Put every detail in one component",
                    "Repeat the same markup everywhere",
                  ]
                : [
                    "Define what success looks like",
                    "Skip the practice",
                    "Copy a result without checking it",
                  ],
            correct: 0,
            points: 2,
            explanation:
              "Clear boundaries and a concrete goal make your work easier to test and reuse.",
          },
          {
            id: id + "-q" + m + "b",
            prompt: "How can you check that you understand the material?",
            options: [
              "Only reread the heading",
              "Explain it and apply it to a small example",
              "Assume the first attempt is correct",
            ],
            correct: 1,
            points: 3,
            explanation:
              "Explaining and practicing exposes gaps that passive reading can miss.",
          },
        ],
      };
      const reactTitles = [
        ["What is React?", "Set up your workspace", "Your first component"],
        ["JSX fundamentals", "Pass data with props", "Compose components"],
        ["Work with state", "Handle events", "Render conditional views"],
        ["Build a small interface", "Review your work", "Next learning steps"],
      ];
      const names =
        index === 0
          ? reactTitles[m]
          : [
              "The key ideas",
              "A practical walkthrough",
              "Reflection and practice",
            ];
      const reactBody = [
        [
          "React helps you build user interfaces from reusable pieces called components. A component describes what to show based on its props and state.\n\nStart by naming the parts of a familiar app: a search box, a result card, and a list. Each part can become a focused component.",
          "Create a project with Vite, install its dependencies, and run the development server. Change a heading in your component and confirm it updates in the browser.",
          "A component is a function that returns UI. Start with a Greeting component that receives a name. Render it twice with different names to check that it is reusable.",
        ],
        [
          "JSX describes the UI structure in JavaScript. Wrap sibling elements in a parent or fragment, use className for CSS classes, and put expressions inside braces.",
          "Props are inputs passed by a parent. Treat them as read-only. Use a named prop such as title rather than making the child fetch it from unrelated state.",
          "Composition means building a bigger UI out of smaller components. Pass children when a reusable frame does not need to know the exact content inside it.",
        ],
        [
          "React state represents data that changes over time. Call useState at the top level and use its setter instead of mutating an object or list directly.",
          "Pass a callback to an event such as onClick. When the user clicks, update state and let React render the result. Avoid calling the handler during rendering.",
          "Return different JSX depending on the current state. Test the empty, loading, and populated states before calling the UI complete.",
        ],
        [
          "Make a small search interface using a list of mock records. Keep the search text in state and derive filtered records rather than storing both.",
          "Try the interface with a keyboard and at a narrow width. Check one normal example, one edge case, and one empty result.",
          "Write down what you can now build independently and where you still need practice. Choose a small new project that uses the same concepts.",
        ],
      ];
      const activities: Activity[] = names.map((name, n) => ({
        id: id + "-l" + m + "-" + n,
        title: name,
        kind: "lesson",
        required: m < 3 && n === 0,
        body:
          index === 0
            ? reactBody[m][n]
            : summary +
              "\n\n" +
              (n === 0
                ? "Write down what you expect to learn and identify one practical use in your own work."
                : n === 1
                  ? "Pick a small example. Work through the smallest change that lets you observe a meaningful result. Keep your noted assumptions beside the example."
                  : "Explain your example in two sentences. Compare your result with the objectives and write down one thing you would change on a second attempt."),
        video: index === 0 && m === 0 && n === 1 ? "sample" : "",
        resource: "",
        quiz,
      }));
      if (m < 3)
        activities.push({
          id: id + "-quiz" + m,
          title:
            m === 0
              ? "Getting started quiz"
              : m === 1
                ? "Core concepts quiz"
                : "Applied practice quiz",
          kind: "quiz",
          required: m === 0,
          body: "",
          video: "",
          resource: "",
          quiz,
        });
      return { id: id + "-module" + m, title: moduleTitle, activities };
    });
    db.courses.push(course);
  });
  const addProgress = (studentId: string, course: Course, index: number) => {
    const id = studentId + "-" + course.id;
    const status =
      index % 21 === 0
        ? "withdrawn"
        : index % 23 === 0
          ? "suspended"
          : "active";
    const e = {
      id,
      studentId,
      courseId: course.id,
      status,
      at: sampleDate(-((index % 20) + 1)),
    } as Database["enrollments"][number];
    db.enrollments.push(e);
    if (index % 3 !== 0 || studentId === "alex") {
      for (const m of course.modules.slice(
        0,
        studentId === "alex" ? 1 : (index % 4) + 1,
      )) {
        const a = m.activities[0];
        db.visits.push({
          enrollmentId: id,
          activityId: a.id,
          openedAt: e.at,
          completedAt: e.at,
        });
      }
    }
    if (studentId !== "alex") {
      for (const [i, a] of course.modules
        .flatMap((m) => m.activities)
        .filter((a) => a.kind === "quiz")
        .entries()) {
        if ((i + index) % 3 === 0) continue;
        const passing = (index + i) % 4 !== 0;
        db.attempts.push({
          id: id + "-attempt-" + i,
          enrollmentId: id,
          activityId: a.id,
          startedAt: e.at,
          submittedAt: e.at,
          answers: Object.fromEntries(
            a.quiz.questions.map((q) => [
              q.id,
              passing ? q.correct : (q.correct + 1) % q.options.length,
            ]),
          ),
          score: passing ? 100 : 0,
          passed: passing,
        });
      }
    }
    if (e.status === "active" && progress(db, e, course).complete) {
      e.status = "completed";
      e.completedAt = e.at;
      db.certificates.push({
        id: "LS-DEMO-" + String(index).padStart(4, "0"),
        enrollmentId: id,
        at: e.at,
        student: db.users.find((u) => u.id === studentId)!.name,
        course: course.title,
        instructor: db.users.find((u) => u.id === course.instructorId)!.name,
        academy: db.settings.academy,
      });
    }
  };
  addProgress("alex", db.courses[0], 1);
  addProgress("alex", db.courses[1], 2);
  for (let i = 0; i < 198; i++) {
    const studentId = "student-" + ((i % 79) + 1);
    const course = db.courses[((i % 79) + Math.floor(i / 79) * 3) % 12];
    addProgress(studentId, course, i + 3);
  }
  return db;
}
