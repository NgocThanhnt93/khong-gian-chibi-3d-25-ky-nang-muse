import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// One row per skill the user has touched (status and/or note). The 25-skill
// catalog itself is fixed reference data in the client; only the user's own
// recruitment state lives here.
export const skillStates = sqliteTable("skill_states", {
  slug: text("slug").primaryKey(),
  status: text("status", { enum: ["chua", "da-tuyen", "dang-dung"] })
    .notNull()
    .default("chua"),
  note: text("note").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Install state for the GitHub image tools in the "Xưởng hình Facebook"
// room. The tool catalog itself is fixed reference data in the client
// (verified on GitHub at build time); only the user's own install marks
// live here. Konva ships installed inside the artifact, but its row still
// records how the user marks it.
export const imageToolStates = sqliteTable("image_tool_states", {
  slug: text("slug").primaryKey(),
  status: text("status", { enum: ["chua-cai", "da-cai", "dang-dung"] })
    .notNull()
    .default("chua-cai"),
  note: text("note").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Kanban tasks for the "Quản lý giao việc" room. `assigneeSlug` references
// one of the 25 catalog skills (validated in the actions); null means the
// task has not been assigned yet. `dueDate` is a plain local calendar date
// (YYYY-MM-DD), not an instant. `sortOrder` orders cards within a column.
export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  assigneeSlug: text("assignee_slug"),
  status: text("status", {
    enum: ["cho-nhan", "dang-lam", "cho-duyet", "hoan-thanh"],
  })
    .notNull()
    .default("cho-nhan"),
  priority: text("priority", {
    enum: ["thap", "trung-binh", "cao", "gap"],
  })
    .notNull()
    .default("trung-binh"),
  dueDate: text("due_date"),
  project: text("project").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
});
