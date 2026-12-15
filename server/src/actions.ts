import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, eq } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import * as schema from "./schema";

// The 25 skill slugs from the user's list (folder names as they exist in
// their GitHub repos today; page-cro/email-sequence/social-content were
// renamed upstream to cro/emails/social).
const SKILL_SLUGS = [
  "frontend-design",
  "canvas-design",
  "algorithmic-art",
  "theme-factory",
  "remotion-create",
  "docx",
  "pptx",
  "xlsx",
  "pdf",
  "doc-coauthoring",
  "copywriting",
  "seo-audit",
  "cro",
  "emails",
  "social",
  "writing-plans",
  "subagent-driven-development",
  "using-git-worktrees",
  "mcp-builder",
  "skill-creator",
  "webapp-testing",
  "systematic-debugging",
  "test-driven-development",
  "requesting-code-review",
  "verification-before-completion",
] as const;

const statusEnum = z.enum(["chua", "da-tuyen", "dang-dung"]);

// GitHub image tools in the "Xưởng hình Facebook" room (checked
// 12/12/2026). Konva is installed inside the artifact itself;
// Three.js/model-viewer/trimesh are installed on the work machine; the
// rest are catalog entries (heavy AI/3D models need a GPU or API/online).
// The last 24 slugs are the "Tạo ảnh AI & 3D tốt nhất" additions; the
// first 16 stay untouched so saved statuses/notes keep working.
const IMAGE_TOOL_SLUGS = [
  "comfyui",
  "stable-diffusion-webui",
  "fooocus",
  "invokeai",
  "controlnet",
  "rembg",
  "background-removal-js",
  "segment-anything",
  "real-esrgan",
  "upscayl",
  "konva",
  "fabric",
  "satori",
  "sharp",
  "jimp",
  "paddleocr",
  "diffusers",
  "flux",
  "sd-webui-forge",
  "qwen-image",
  "bagel",
  "hunyuan3d-2",
  "trellis",
  "trellis-2",
  "triposr",
  "hunyuan3d-2-1",
  "instantmesh",
  "lgm",
  "stable-fast-3d",
  "three-js",
  "babylon-js",
  "gaussian-splatting",
  "blender",
  "open3d",
  "colmap",
  "nerfstudio",
  "pytorch3d",
  "model-viewer",
  "gsplat",
  "trimesh",
] as const;

const imageToolStatusEnum = z.enum(["chua-cai", "da-cai", "dang-dung"]);

const imageToolStateShape = z.object({
  slug: z.string(),
  status: imageToolStatusEnum,
  note: z.string(),
  updated_at: z.string(),
});

const stateShape = z.object({
  slug: z.string(),
  status: statusEnum,
  note: z.string(),
  updated_at: z.string(),
});

// ---- Kanban tasks ("Quản lý giao việc" room) ----

const taskStatusEnum = z.enum(["cho-nhan", "dang-lam", "cho-duyet", "hoan-thanh"]);
const taskPriorityEnum = z.enum(["thap", "trung-binh", "cao", "gap"]);

const dueDateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Hạn chót cần dạng YYYY-MM-DD")
  .refine((value) => {
    const [y = 0, m = 0, d = 0] = value.split("-").map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }, "Hạn chót không phải ngày hợp lệ");

const taskShape = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  assignee_slug: z.enum(SKILL_SLUGS).nullable(),
  status: taskStatusEnum,
  priority: taskPriorityEnum,
  due_date: z.string().nullable(),
  project: z.string(),
  sort_order: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
  completed_at: z.string().nullable(),
});

type TaskRow = typeof schema.tasks.$inferSelect;

function serializeTask(row: TaskRow): z.infer<typeof taskShape> {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    assignee_slug:
      row.assigneeSlug && (SKILL_SLUGS as readonly string[]).includes(row.assigneeSlug)
        ? (row.assigneeSlug as (typeof SKILL_SLUGS)[number])
        : null,
    status: row.status,
    priority: row.priority,
    due_date: row.dueDate,
    project: row.project,
    sort_order: row.sortOrder,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    completed_at: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

async function loadTask(ctx: Ctx, id: string): Promise<TaskRow> {
  const rows = await ctx
    .db<typeof schema>()
    .select()
    .from(schema.tasks)
    .where(eq(schema.tasks.id, id));
  const row = rows[0];
  if (!row) throw new Error("Không tìm thấy việc này — có thể đã bị xóa, Bối Bối tải lại trang giúp Thần Tài nhé.");
  return row;
}

export const Actions = {
  getStates: defineAction({
    description:
      "Returns the saved recruitment status and note for every skill the user has marked.",
    request: z.object({}),
    response: z.object({ states: z.array(stateShape) }),
    async handler(ctx) {
      const rows = await ctx.db<typeof schema>().select().from(schema.skillStates);
      return {
        states: rows.map((row) => ({
          slug: row.slug,
          status: row.status,
          note: row.note,
          updated_at: row.updatedAt.toISOString(),
        })),
      };
    },
  }),

  updateSkill: defineAction({
    description:
      "Sets the recruitment status (chua / da-tuyen / dang-dung) and/or note for one of the 25 skills.",
    request: z.object({
      slug: z.enum(SKILL_SLUGS),
      status: statusEnum.optional(),
      note: z.string().max(500).optional(),
    }),
    response: z.object({ state: stateShape }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.skillStates)
        .where(eq(schema.skillStates.slug, args.slug));
      const current = existing[0];
      const next = {
        slug: args.slug,
        status: args.status ?? current?.status ?? ("chua" as const),
        note: args.note ?? current?.note ?? "",
        updatedAt: new Date(),
      };
      await db
        .insert(schema.skillStates)
        .values(next)
        .onConflictDoUpdate({
          target: schema.skillStates.slug,
          set: { status: next.status, note: next.note, updatedAt: next.updatedAt },
        });
      ctx.invalidateQueries();
      return {
        state: {
          slug: next.slug,
          status: next.status,
          note: next.note,
          updated_at: next.updatedAt.toISOString(),
        },
      };
    },
  }),

  getImageToolStates: defineAction({
    description:
      "Returns the saved install status and note for every GitHub image tool in the Xưởng hình Facebook room that the user has marked.",
    request: z.object({}),
    response: z.object({ states: z.array(imageToolStateShape) }),
    async handler(ctx) {
      const rows = await ctx.db<typeof schema>().select().from(schema.imageToolStates);
      return {
        states: rows.map((row) => ({
          slug: row.slug,
          status: row.status,
          note: row.note,
          updated_at: row.updatedAt.toISOString(),
        })),
      };
    },
  }),

  updateImageTool: defineAction({
    description:
      "Sets the install status (chua-cai / da-cai / dang-dung) and/or note for one GitHub image tool in the Xưởng hình Facebook room.",
    request: z.object({
      slug: z.enum(IMAGE_TOOL_SLUGS),
      status: imageToolStatusEnum.optional(),
      note: z.string().max(500).optional(),
    }),
    response: z.object({ state: imageToolStateShape }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.imageToolStates)
        .where(eq(schema.imageToolStates.slug, args.slug));
      const current = existing[0];
      const next = {
        slug: args.slug,
        status: args.status ?? current?.status ?? ("chua-cai" as const),
        note: args.note ?? current?.note ?? "",
        updatedAt: new Date(),
      };
      await db
        .insert(schema.imageToolStates)
        .values(next)
        .onConflictDoUpdate({
          target: schema.imageToolStates.slug,
          set: { status: next.status, note: next.note, updatedAt: next.updatedAt },
        });
      ctx.invalidateQueries();
      return {
        state: {
          slug: next.slug,
          status: next.status,
          note: next.note,
          updated_at: next.updatedAt.toISOString(),
        },
      };
    },
  }),

  listTasks: defineAction({
    description:
      "Lists every kanban task in the Quản lý giao việc room, ordered within each column (cho-nhan / dang-lam / cho-duyet / hoan-thanh).",
    request: z.object({}),
    response: z.object({ tasks: z.array(taskShape) }),
    async handler(ctx) {
      const rows = await ctx
        .db<typeof schema>()
        .select()
        .from(schema.tasks)
        .orderBy(asc(schema.tasks.sortOrder), asc(schema.tasks.createdAt));
      return { tasks: rows.map(serializeTask) };
    },
  }),

  createTask: defineAction({
    description:
      "Creates a kanban task, optionally assigned to one of the 25 skills, with priority, due date (YYYY-MM-DD) and project label.",
    request: z.object({
      title: z.string().trim().min(1, "Việc cần có tiêu đề").max(200),
      description: z.string().max(2000).default(""),
      assignee_slug: z.enum(SKILL_SLUGS).nullable().default(null),
      status: taskStatusEnum.default("cho-nhan"),
      priority: taskPriorityEnum.default("trung-binh"),
      due_date: dueDateField.nullable().default(null),
      project: z.string().trim().max(100).default(""),
    }),
    response: z.object({ task: taskShape }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const column = await db
        .select()
        .from(schema.tasks)
        .where(eq(schema.tasks.status, args.status));
      const sortOrder = column.reduce((max, row) => Math.max(max, row.sortOrder), -1) + 1;
      const now = new Date();
      const row: TaskRow = {
        id: crypto.randomUUID(),
        title: args.title,
        description: args.description,
        assigneeSlug: args.assignee_slug,
        status: args.status,
        priority: args.priority,
        dueDate: args.due_date,
        project: args.project,
        sortOrder,
        createdAt: now,
        updatedAt: now,
        completedAt: args.status === "hoan-thanh" ? now : null,
      };
      await db.insert(schema.tasks).values(row);
      ctx.invalidateQueries();
      return { task: serializeTask(row) };
    },
  }),

  updateTask: defineAction({
    description:
      "Updates a kanban task's title, description, assignee skill, status, priority, due date or project label; omitted fields stay unchanged, null clears assignee/due date.",
    request: z.object({
      id: z.string().min(1),
      title: z.string().trim().min(1, "Việc cần có tiêu đề").max(200).optional(),
      description: z.string().max(2000).optional(),
      assignee_slug: z.enum(SKILL_SLUGS).nullable().optional(),
      status: taskStatusEnum.optional(),
      priority: taskPriorityEnum.optional(),
      due_date: dueDateField.nullable().optional(),
      project: z.string().trim().max(100).optional(),
    }),
    response: z.object({ task: taskShape }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const current = await loadTask(ctx, args.id);
      const now = new Date();
      const status = args.status ?? current.status;
      // Moving to another column via the form/select puts the card at the
      // end of that column; drag-and-drop ordering goes through moveTask.
      let sortOrder = current.sortOrder;
      if (status !== current.status) {
        const column = await db
          .select()
          .from(schema.tasks)
          .where(eq(schema.tasks.status, status));
        sortOrder = column.reduce((max, row) => Math.max(max, row.sortOrder), -1) + 1;
      }
      const next: TaskRow = {
        ...current,
        title: args.title ?? current.title,
        description: args.description ?? current.description,
        assigneeSlug: args.assignee_slug === undefined ? current.assigneeSlug : args.assignee_slug,
        status,
        priority: args.priority ?? current.priority,
        dueDate: args.due_date === undefined ? current.dueDate : args.due_date,
        project: args.project ?? current.project,
        sortOrder,
        updatedAt: now,
        completedAt:
          status === "hoan-thanh" ? (current.completedAt ?? now) : null,
      };
      await db.update(schema.tasks).set(next).where(eq(schema.tasks.id, args.id));
      ctx.invalidateQueries();
      return { task: serializeTask(next) };
    },
  }),

  deleteTask: defineAction({
    description: "Permanently deletes one kanban task by id.",
    request: z.object({ id: z.string().min(1) }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      await loadTask(ctx, args.id);
      await ctx.db<typeof schema>().delete(schema.tasks).where(eq(schema.tasks.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  moveTask: defineAction({
    description:
      "Moves a kanban task to a column and persists the target column's full card order (ordered_ids must include the moved task).",
    request: z.object({
      id: z.string().min(1),
      status: taskStatusEnum,
      ordered_ids: z.array(z.string().min(1)).min(1).max(500),
    }),
    response: z.object({ task: taskShape }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const current = await loadTask(ctx, args.id);
      if (!args.ordered_ids.includes(args.id)) {
        throw new Error("Thứ tự cột mới thiếu việc đang kéo — Bối Bối thử kéo lại giúp Thần Tài nhé.");
      }
      if (new Set(args.ordered_ids).size !== args.ordered_ids.length) {
        throw new Error("Thứ tự cột mới bị trùng việc — Bối Bối thử kéo lại giúp Thần Tài nhé.");
      }
      const now = new Date();
      const statements: BatchItem<"sqlite">[] = args.ordered_ids.map((taskId, index) =>
        taskId === args.id
          ? db
              .update(schema.tasks)
              .set({
                status: args.status,
                sortOrder: index,
                updatedAt: now,
                completedAt:
                  args.status === "hoan-thanh" ? (current.completedAt ?? now) : null,
              })
              .where(eq(schema.tasks.id, taskId))
          : db
              .update(schema.tasks)
              .set({ sortOrder: index, updatedAt: now })
              .where(eq(schema.tasks.id, taskId)),
      );
      const [first, ...rest] = statements;
      if (first) await db.batch([first, ...rest]);
      ctx.invalidateQueries();
      return {
        task: serializeTask({
          ...current,
          status: args.status,
          sortOrder: args.ordered_ids.indexOf(args.id),
          updatedAt: now,
          completedAt: args.status === "hoan-thanh" ? (current.completedAt ?? now) : null,
        }),
      };
    },
  }),
} satisfies ActionsModule;
