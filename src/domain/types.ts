export type Role = "admin" | "instructor" | "student";
export type CourseStatus = "draft" | "pending" | "published" | "archived";
export type EnrollmentStatus =
  | "active"
  | "completed"
  | "withdrawn"
  | "suspended";
export type Level = "Beginner" | "Intermediate" | "Advanced";
export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
};
export type Category = {
  id: string;
  name: string;
  color: "violet" | "sky" | "mint" | "peach";
};
export type Question = {
  id: string;
  prompt: string;
  options: string[];
  correct: number;
  points: number;
  explanation: string;
};
export type Quiz = {
  instructions: string;
  passing: number;
  limit: number;
  minutes: number;
  reveal: boolean;
  questions: Question[];
};
export type Activity = {
  id: string;
  title: string;
  required: boolean;
  kind: "lesson" | "quiz";
  body: string;
  video: string;
  resource: string;
  quiz: Quiz;
};
export type Module = { id: string; title: string; activities: Activity[] };
export type CourseInfo = {
  title: string;
  summary: string;
  categoryId: string;
  level: Level;
  hours: number;
  objectives: string;
  thumbnail: string;
};
export type Course = CourseInfo & {
  id: string;
  instructorId: string;
  status: CourseStatus;
  modules: Module[];
  createdAt: string;
};
export type Enrollment = {
  id: string;
  studentId: string;
  courseId: string;
  status: EnrollmentStatus;
  at: string;
  completedAt?: string;
};
export type Visit = {
  enrollmentId: string;
  activityId: string;
  openedAt: string;
  completedAt?: string;
};
export type Attempt = {
  id: string;
  enrollmentId: string;
  activityId: string;
  startedAt: string;
  answers: Record<string, number>;
  submittedAt?: string;
  score?: number;
  passed?: boolean;
};
export type Review = {
  id: string;
  courseId: string;
  reviewerId: string;
  at: string;
  approved: boolean;
  note: string;
};
export type Certificate = {
  id: string;
  enrollmentId: string;
  at: string;
  student: string;
  course: string;
  instructor: string;
  academy: string;
};
export type Feedback = {
  id: string;
  enrollmentId: string;
  authorId: string;
  at: string;
  text: string;
};
export type Database = {
  schema: 1;
  users: User[];
  categories: Category[];
  courses: Course[];
  enrollments: Enrollment[];
  visits: Visit[];
  attempts: Attempt[];
  reviews: Review[];
  certificates: Certificate[];
  feedback: Feedback[];
  settings: { academy: string; description: string; allowEnrollment: boolean };
};
