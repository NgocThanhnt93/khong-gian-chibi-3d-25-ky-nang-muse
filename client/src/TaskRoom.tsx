import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { GROUPS, SKILLS, TASK_GROUP, groupOf, type Skill } from "./data";

const FIELDS = actionFields<typeof Actions>();

type Task = ApiResponse<typeof api, "listTasks">["tasks"][number];
type TaskStatus = Task["status"];
type TaskPriority = Task["priority"];

const COLUMNS: { id: TaskStatus; label: string; color: string; soft: string }[] = [
  { id: "cho-nhan", label: "Chờ nhận", color: "#3b82f6", soft: "#dbeafe" },
  { id: "dang-lam", label: "Đang làm", color: "#f59e0b", soft: "#fef3c7" },
  { id: "cho-duyet", label: "Chờ duyệt", color: "#8b5cf6", soft: "#ece4ff" },
  { id: "hoan-thanh", label: "Hoàn thành", color: "#2fbf71", soft: "#dcf5e8" },
];

const PRIORITIES: { id: TaskPriority; label: string; classes: string }[] = [
  { id: "thap", label: "Thấp", classes: "bg-[var(--surface-2)] text-[var(--dim)] ring-[var(--border)]" },
  { id: "trung-binh", label: "Trung bình", classes: "bg-[#dbeafe] text-[#1d4ed8] ring-[#3b82f6]/40" },
  { id: "cao", label: "Cao", classes: "bg-[#fef3c7] text-[#92400e] ring-[#f59e0b]/50" },
  { id: "gap", label: "Gấp", classes: "bg-[#ffe3e3] text-[#a52a30] ring-[#ff5a5f]/50" },
];

function priorityOf(id: TaskPriority) {
  return PRIORITIES.find((p) => p.id === id) ?? PRIORITIES[1]!;
}

function columnOf(id: TaskStatus) {
  return COLUMNS.find((c) => c.id === id) ?? COLUMNS[0]!;
}

function skillOf(task: Task): Skill | null {
  return SKILLS.find((s) => s.slug === task.assignee_slug) ?? null;
}

function todayStr(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isOverdue(task: Task, today: string): boolean {
  return Boolean(task.due_date) && task.due_date! < today && task.status !== "hoan-thanh";
}

function formatDue(due: string): string {
  const [y = "", m = "", d = ""] = due.split("-");
  return `${d}/${m}/${y}`;
}

function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at),
  );
}

function errorText(error: unknown): string {
  return error instanceof Error && error.message
    ? error.message
    : "Chưa lưu được, Bối Bối thử lại giúp Thần Tài nhé.";
}

interface TaskForm {
  title: string;
  description: string;
  assignee: string; // skill slug, "" = chưa giao
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
  project: string;
}

const EMPTY_FORM: TaskForm = {
  title: "",
  description: "",
  assignee: "",
  status: "cho-nhan",
  priority: "trung-binh",
  dueDate: "",
  project: "",
};

function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

interface CardProps {
  task: Task;
  today: string;
  busy: boolean;
  onOpenSkill: (skill: Skill) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
}

function TaskCard({ task, today, busy, onOpenSkill, onEdit, onDelete, onStatusChange }: CardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { status: task.status },
  });
  const skill = skillOf(task);
  const group = skill ? groupOf(skill) : null;
  const priority = priorityOf(task.priority);
  const overdue = isOverdue(task, today);
  const dueToday = task.due_date === today && task.status !== "hoan-thanh";

  return (
    <article
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.45 : 1,
      }}
      className="rounded-2xl bg-[var(--surface)] p-3 shadow-sm ring-1 ring-[var(--border)]"
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Kéo để chuyển việc “${task.title}” sang cột khác`}
          className="mt-0.5 flex h-9 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-[var(--dim)] ring-1 ring-[var(--border)] active:cursor-grabbing"
        >
          <svg width="14" height="18" viewBox="0 0 14 18" fill="currentColor" aria-hidden="true">
            <circle cx="4" cy="3" r="1.6" />
            <circle cx="10" cy="3" r="1.6" />
            <circle cx="4" cy="9" r="1.6" />
            <circle cx="10" cy="9" r="1.6" />
            <circle cx="4" cy="15" r="1.6" />
            <circle cx="10" cy="15" r="1.6" />
          </svg>
        </button>
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-bold leading-snug">{task.title}</h4>
          {task.description && (
            <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[var(--dim)]">
              {task.description}
            </p>
          )}
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${priority.classes}`}>
          {priority.label}
        </span>
        {task.project && (
          <span className="max-w-full truncate rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--dim)] ring-1 ring-[var(--border)]">
            {task.project}
          </span>
        )}
        {task.due_date && (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${
              overdue
                ? "bg-[#ffe3e3] text-[#a52a30] ring-[#ff5a5f]/50"
                : dueToday
                  ? "bg-[#fef3c7] text-[#92400e] ring-[#f59e0b]/50"
                  : "bg-[var(--surface-2)] text-[var(--dim)] ring-[var(--border)]"
            }`}
          >
            {overdue ? "Quá hạn " : dueToday ? "Hạn hôm nay " : "Hạn "}
            {formatDue(task.due_date)}
          </span>
        )}
      </div>

      <div className="mt-2.5">
        {skill && group ? (
          <button
            type="button"
            onClick={() => onOpenSkill(skill)}
            aria-label={`Mở hồ sơ kỹ năng ${skill.name}`}
            className="flex max-w-full items-center gap-2 rounded-full py-1 pl-1 pr-2.5 text-left ring-1 transition active:scale-[0.98]"
            style={{ backgroundColor: group.soft, ["--tw-ring-color" as string]: group.color }}
          >
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white"
              style={{ backgroundColor: group.color }}
            >
              {skill.n}
            </span>
            <span className="truncate text-xs font-bold" style={{ color: group.deep }}>
              {skill.name}
            </span>
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--dim)] ring-1 ring-dashed ring-[var(--border)]">
            Chưa giao cho ai
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-1.5">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Trạng thái của việc “{task.title}”</span>
          <select
            value={task.status}
            disabled={busy}
            onChange={(e) => onStatusChange(task, e.target.value as TaskStatus)}
            className="min-h-9 w-full rounded-xl bg-[var(--surface-2)] px-2 py-1.5 text-xs font-bold ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[#3b82f6]"
          >
            {COLUMNS.map((col) => (
              <option key={col.id} value={col.id}>
                {col.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={() => onEdit(task)}
          aria-label={`Sửa việc “${task.title}”`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)] ring-1 ring-[var(--border)] transition active:scale-95"
        >
          <Icon d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" size={15} />
        </button>
        <button
          type="button"
          onClick={() => onDelete(task)}
          aria-label={`Xóa việc “${task.title}”`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#ffe3e3] text-[#a52a30] ring-1 ring-[#ff5a5f]/40 transition active:scale-95"
        >
          <Icon d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6" size={15} />
        </button>
      </div>
    </article>
  );
}

function BoardColumn({
  column,
  tasks,
  children,
}: {
  column: (typeof COLUMNS)[number];
  tasks: Task[];
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column:${column.id}`,
    data: { status: column.id },
  });
  return (
    <section
      ref={setNodeRef}
      aria-label={`Cột ${column.label}, ${tasks.length} việc`}
      className="flex min-h-40 flex-col rounded-[var(--radius)] p-2.5 ring-1 transition"
      style={{
        backgroundColor: isOver ? column.soft : "var(--surface-2)",
        ["--tw-ring-color" as string]: isOver ? column.color : "var(--border)",
        boxShadow: isOver ? `inset 0 0 0 2px ${column.color}` : undefined,
      }}
    >
      <header className="flex items-center gap-2 px-1 pb-2">
        <span className="h-3 w-3 rounded-full ring-2 ring-white" style={{ backgroundColor: column.color }} />
        <h3 className="font-display text-base font-extrabold">{column.label}</h3>
        <span
          className="ml-auto rounded-full px-2 py-0.5 text-xs font-extrabold text-white"
          style={{ backgroundColor: column.color }}
        >
          {tasks.length}
        </span>
      </header>
      <div className="flex flex-1 flex-col gap-2">
        {children}
        {tasks.length === 0 && (
          <p className="flex flex-1 items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border)] px-3 py-5 text-center text-xs font-semibold leading-relaxed text-[var(--dim)]">
            Chưa có việc nào.
            <br />
            Kéo thẻ vào đây hoặc đổi trạng thái trên thẻ.
          </p>
        )}
      </div>
    </section>
  );
}

export function TaskRoom({ onOpenSkill }: { onOpenSkill: (skill: Skill) => void }) {
  const queryClient = useQueryClient();
  const tasksQuery = useQuery({ queryKey: ["tasks"], queryFn: () => api.listTasks({}) });
  const tasks = useMemo(() => tasksQuery.data?.tasks ?? [], [tasksQuery.data]);
  const today = todayStr();

  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>("all");
  const [notice, setNotice] = useState("");
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskForm>(EMPTY_FORM);
  const [titleError, setTitleError] = useState("");
  const [formError, setFormError] = useState("");
  const [deleting, setDeleting] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["tasks"] });

  const saveMutation = useMutation({
    mutationFn: async (args: { editingId: string | null; form: TaskForm }) => {
      const payload = {
        title: args.form.title.trim(),
        description: args.form.description.trim(),
        assignee_slug: (args.form.assignee || null) as Task["assignee_slug"],
        status: args.form.status,
        priority: args.form.priority,
        due_date: args.form.dueDate || null,
        project: args.form.project.trim(),
      };
      return args.editingId
        ? await api.updateTask({ id: args.editingId, ...payload })
        : await api.createTask(payload);
    },
    onSuccess: (_data, args) => {
      invalidate();
      setFormOpen(false);
      setEditing(null);
      setFormError("");
      setNotice(args.editingId ? "Đã lưu thay đổi của việc." : "Đã tạo việc mới trong phòng giao việc.");
    },
    onError: (error) => setFormError(errorText(error)),
  });

  const statusMutation = useMutation({
    mutationFn: (args: { task: Task; status: TaskStatus }) =>
      api.updateTask({ id: args.task.id, status: args.status }),
    onSuccess: (_data, args) => {
      invalidate();
      setNotice(`Đã chuyển “${args.task.title}” sang cột ${columnOf(args.status).label}.`);
    },
    onError: (error) => setNotice(errorText(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (task: Task) => api.deleteTask({ id: task.id }),
    onSuccess: (_data, task) => {
      invalidate();
      setDeleting(null);
      setNotice(`Đã xóa việc “${task.title}”.`);
    },
    onError: (error) => setNotice(errorText(error)),
  });

  const moveMutation = useMutation({
    mutationFn: (args: { id: string; status: TaskStatus; ordered_ids: string[] }) =>
      api.moveTask(args),
    onSuccess: () => invalidate(),
    onError: (error) => {
      invalidate();
      setNotice(errorText(error));
    },
  });

  const stats = useMemo(
    () => ({
      total: tasks.length,
      doing: tasks.filter((t) => t.status === "dang-lam").length,
      review: tasks.filter((t) => t.status === "cho-duyet").length,
      overdue: tasks.filter((t) => isOverdue(t, today)).length,
      done: tasks.filter((t) => t.status === "hoan-thanh").length,
    }),
    [tasks, today],
  );

  const workload = useMemo(() => {
    const open = tasks.filter((t) => t.status !== "hoan-thanh");
    const bySkill = SKILLS.map((skill) => ({
      skill,
      count: open.filter((t) => t.assignee_slug === skill.slug).length,
    }))
      .filter((row) => row.count > 0)
      .sort((a, b) => b.count - a.count || a.skill.n - b.skill.n);
    const byGroup = GROUPS.map((group) => ({
      group,
      count: open.filter((t) => {
        const skill = SKILLS.find((s) => s.slug === t.assignee_slug);
        return skill?.group === group.id;
      }).length,
    }));
    const unassigned = open.filter((t) => !t.assignee_slug).length;
    return { bySkill, byGroup, unassigned };
  }, [tasks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== "all" && task.status !== statusFilter) return false;
      if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
      if (assigneeFilter === "unassigned" && task.assignee_slug) return false;
      if (
        assigneeFilter !== "all" &&
        assigneeFilter !== "unassigned" &&
        task.assignee_slug !== assigneeFilter
      )
        return false;
      if (q) {
        const skill = skillOf(task);
        const haystack =
          `${task.title} ${task.description} ${task.project} ${skill?.name ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, search, assigneeFilter, statusFilter, priorityFilter]);

  const hasFilters =
    search.trim() !== "" ||
    assigneeFilter !== "all" ||
    statusFilter !== "all" ||
    priorityFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setAssigneeFilter("all");
    setStatusFilter("all");
    setPriorityFilter("all");
  };

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setTitleError("");
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditing(task);
    setForm({
      title: task.title,
      description: task.description,
      assignee: task.assignee_slug ?? "",
      status: task.status,
      priority: task.priority,
      dueDate: task.due_date ?? "",
      project: task.project,
    });
    setTitleError("");
    setFormError("");
    setFormOpen(true);
  };

  const submitForm = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setTitleError("Bối Bối đặt tên cho việc này trước nhé — tiêu đề không để trống được.");
      return;
    }
    setTitleError("");
    saveMutation.mutate({ editingId: editing?.id ?? null, form });
  };

  const onDragStart = (event: DragStartEvent) => {
    setActiveTask(tasks.find((t) => t.id === String(event.active.id)) ?? null);
  };

  const onDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;
    const task = tasks.find((t) => t.id === String(active.id));
    if (!task) return;
    const overId = String(over.id);
    let destStatus: TaskStatus;
    let overTask: Task | null = null;
    if (overId.startsWith("column:")) {
      destStatus = overId.slice("column:".length) as TaskStatus;
    } else {
      overTask = tasks.find((t) => t.id === overId) ?? null;
      if (!overTask) return;
      destStatus = overTask.status;
    }
    if (overTask && overTask.id === task.id) return;

    const sourceColumn = sortTasks(tasks.filter((t) => t.status === task.status));
    const destIds = sortTasks(tasks.filter((t) => t.status === destStatus && t.id !== task.id)).map(
      (t) => t.id,
    );
    let insertAt = destIds.length;
    if (overTask) {
      insertAt = destIds.indexOf(overTask.id);
      const sourceIndex = sourceColumn.findIndex((t) => t.id === task.id);
      const overIndex = sourceColumn.findIndex((t) => t.id === overTask.id);
      if (destStatus === task.status && sourceIndex >= 0 && overIndex > sourceIndex) {
        insertAt += 1;
      }
    }
    destIds.splice(Math.max(0, insertAt), 0, task.id);

    const currentIds = sortTasks(tasks.filter((t) => t.status === destStatus)).map((t) => t.id);
    if (
      destStatus === task.status &&
      currentIds.length === destIds.length &&
      currentIds.every((id, i) => id === destIds[i])
    ) {
      return;
    }

    // Optimistic: reflect the new column/order immediately, then persist.
    queryClient.setQueryData<{ tasks: Task[] }>(["tasks"], (old) => {
      if (!old) return old;
      const orderById = new Map(destIds.map((id, i) => [id, i]));
      return {
        tasks: old.tasks.map((t) =>
          orderById.has(t.id)
            ? { ...t, status: t.id === task.id ? destStatus : t.status, sort_order: orderById.get(t.id)! }
            : t,
        ),
      };
    });
    setNotice(`Đã chuyển “${task.title}” sang cột ${columnOf(destStatus).label}.`);
    moveMutation.mutate({ id: task.id, status: destStatus, ordered_ids: destIds });
  };

  const inputClasses =
    "min-h-11 w-full rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm ring-1 ring-[var(--border)] outline-none placeholder:text-[var(--dim)] focus:ring-2 focus:ring-[#3b82f6]";

  return (
    <section aria-label="Phòng Quản lý giao việc" className="mt-4">
      <div
        className="rounded-[26px] p-4 shadow-sm ring-1 ring-[var(--border)] sm:p-5"
        style={{ background: `linear-gradient(180deg, ${TASK_GROUP.soft} 0%, var(--surface) 180px)` }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold leading-tight">
              Phòng Quản lý giao việc
            </h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-[var(--dim)]">
              Giao việc cho từng bạn trong đội 25 kỹ năng, kéo thẻ qua các cột Chờ nhận → Đang làm →
              Chờ duyệt → Hoàn thành. Việc được lưu lại, tải lại trang vẫn còn nguyên.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-extrabold text-white shadow-md transition active:scale-95"
            style={{ backgroundColor: TASK_GROUP.color }}
          >
            <Icon d="M12 5v14M5 12h14" />
            Tạo việc mới
          </button>
        </div>
        <p className="mt-2.5 text-xs font-semibold text-[var(--dim)]">
          Nền kéo-thả:{" "}
          <a
            href="https://github.com/clauderic/dnd-kit"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-[#1d4ed8] underline decoration-dotted underline-offset-2"
          >
            dnd-kit (clauderic/dnd-kit)
          </a>{" "}
          · khoảng 17,9k GitHub stars khi kiểm tra 12/12/2026 · giấy phép MIT
        </p>

        {/* Stats */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5" aria-label="Thống kê việc">
          {[
            { label: "Tổng việc", value: stats.total, color: TASK_GROUP.color },
            { label: "Đang làm", value: stats.doing, color: "#f59e0b" },
            { label: "Chờ duyệt", value: stats.review, color: "#8b5cf6" },
            { label: "Quá hạn", value: stats.overdue, color: "#ff5a5f" },
            { label: "Hoàn thành", value: stats.done, color: "#2fbf71" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-[var(--surface)] px-3 py-2.5 text-center shadow-sm ring-1 ring-[var(--border)]"
            >
              <p className="font-display text-2xl font-extrabold leading-none" style={{ color: stat.color }}>
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-bold text-[var(--dim)]">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="relative">
            <span className="sr-only">Tìm việc theo từ khóa</span>
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]">
              <Icon d="M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM20 20l-3.8-3.8" />
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm việc, dự án, người nhận…"
              className="min-h-11 w-full rounded-full bg-[var(--surface)] py-2.5 pl-10 pr-4 text-sm shadow-sm ring-1 ring-[var(--border)] outline-none placeholder:text-[var(--dim)] focus:ring-2 focus:ring-[#3b82f6]"
            />
          </label>
          <label>
            <span className="sr-only">Lọc theo người nhận việc</span>
            <select
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="min-h-11 w-full rounded-full bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold shadow-sm ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[#3b82f6]"
            >
              <option value="all">Mọi người nhận</option>
              <option value="unassigned">Chưa giao cho ai</option>
              {GROUPS.map((group) => (
                <optgroup key={group.id} label={group.name}>
                  {SKILLS.filter((s) => s.group === group.id).map((skill) => (
                    <option key={skill.slug} value={skill.slug}>
                      {skill.n}. {skill.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Lọc theo trạng thái</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | TaskStatus)}
              className="min-h-11 w-full rounded-full bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold shadow-sm ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[#3b82f6]"
            >
              <option value="all">Mọi trạng thái</option>
              {COLUMNS.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Lọc theo mức ưu tiên</span>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as "all" | TaskPriority)}
              className="min-h-11 w-full rounded-full bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold shadow-sm ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[#3b82f6]"
            >
              <option value="all">Mọi ưu tiên</option>
              {PRIORITIES.map((p) => (
                <option key={p.id} value={p.id}>
                  Ưu tiên {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {hasFilters && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-[var(--dim)]">
              Đang hiện {filtered.length}/{tasks.length} việc theo bộ lọc.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="min-h-9 rounded-full bg-[var(--surface)] px-3.5 py-1.5 text-sm font-bold shadow-sm ring-1 ring-[var(--border)] transition active:scale-95"
            >
              Xóa bộ lọc
            </button>
          </div>
        )}

        {notice && (
          <p role="status" className="mt-3 rounded-xl bg-[#dbeafe] px-3 py-2 text-sm font-semibold text-[#1d4ed8]">
            {notice}
          </p>
        )}
        {tasksQuery.isError && (
          <div role="status" className="mt-3 rounded-xl bg-[#fdf0cd] px-3 py-2.5 text-sm font-semibold text-[#8a6100]">
            Chưa tải được danh sách việc.{" "}
            <button type="button" onClick={() => tasksQuery.refetch()} className="font-extrabold underline underline-offset-2">
              Thử tải lại
            </button>
          </div>
        )}

        {/* Workload summary */}
        {tasks.length > 0 && (
          <div className="mt-4 rounded-2xl bg-[var(--surface)] p-3.5 shadow-sm ring-1 ring-[var(--border)]">
            <h3 className="font-display text-base font-extrabold">Tải việc đang mở theo phòng ban</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {workload.byGroup.map(({ group, count }) => (
                <span
                  key={group.id}
                  className="rounded-full px-2.5 py-1 text-xs font-bold ring-1"
                  style={{
                    backgroundColor: group.soft,
                    color: group.deep,
                    ["--tw-ring-color" as string]: group.color,
                  }}
                >
                  {group.short}: {count} việc
                </span>
              ))}
              {workload.unassigned > 0 && (
                <button
                  type="button"
                  onClick={() => setAssigneeFilter("unassigned")}
                  className="rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--dim)] ring-1 ring-dashed ring-[var(--border)] transition active:scale-95"
                >
                  Chưa giao: {workload.unassigned} việc
                </button>
              )}
            </div>
            {workload.bySkill.length > 0 ? (
              <>
                <p className="mt-3 text-xs font-bold text-[var(--dim)]">
                  Theo từng kỹ năng (chạm để lọc việc của bạn đó):
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {workload.bySkill.map(({ skill, count }) => {
                    const group = groupOf(skill);
                    return (
                      <button
                        key={skill.slug}
                        type="button"
                        onClick={() => setAssigneeFilter(skill.slug)}
                        aria-pressed={assigneeFilter === skill.slug}
                        className="flex items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-xs font-bold ring-1 transition active:scale-95"
                        style={{
                          backgroundColor: group.soft,
                          color: group.deep,
                          ["--tw-ring-color" as string]: group.color,
                        }}
                      >
                        <span
                          className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                          style={{ backgroundColor: group.color }}
                        >
                          {skill.n}
                        </span>
                        {skill.name} · {count}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-[var(--dim)]">
                Chưa bạn nào đang giữ việc mở — giao việc đầu tiên cho đội nhé.
              </p>
            )}
          </div>
        )}

        {/* Board / empty states */}
        {tasksQuery.isPending ? (
          <p className="mt-6 pb-4 text-center text-sm font-semibold text-[var(--dim)]">
            Đang mở phòng giao việc…
          </p>
        ) : (
          <>
          {tasks.length === 0 && (
          <div className="mt-5 rounded-[var(--radius)] bg-[var(--surface)] p-6 text-center shadow-sm ring-1 ring-[var(--border)]">
            <div
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
              style={{ backgroundColor: TASK_GROUP.soft, color: TASK_GROUP.deep }}
            >
              <Icon d="M9 5h11M9 12h11M9 19h11M4 5h.01M4 12h.01M4 19h.01" size={30} />
            </div>
            <h3 className="mt-3 font-display text-xl font-extrabold">Tạo việc đầu tiên cho đội</h3>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-[var(--dim)]">
              Phòng đang trống. Bối Bối tạo một việc, chọn bạn kỹ năng nhận việc, đặt ưu tiên và hạn
              chót — thẻ việc sẽ nằm ở cột Chờ nhận để kéo qua các cột khi tiến triển.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full px-6 py-2.5 text-sm font-extrabold text-white shadow-md transition active:scale-95"
              style={{ backgroundColor: TASK_GROUP.color }}
            >
              <Icon d="M12 5v14M5 12h14" />
              Tạo việc đầu tiên
            </button>
          </div>
          )}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragCancel={() => setActiveTask(null)}
            accessibility={{
              announcements: {
                onDragStart: ({ active }) => {
                  const task = tasks.find((t) => t.id === String(active.id));
                  return task ? `Đã nhấc việc ${task.title}. Dùng phím mũi tên để di chuyển, Enter để thả.` : undefined;
                },
                onDragOver: ({ over }) => {
                  if (!over) return "Đang ở ngoài các cột.";
                  const overId = String(over.id);
                  if (overId.startsWith("column:")) {
                    return `Đang ở trên cột ${columnOf(overId.slice(7) as TaskStatus).label}.`;
                  }
                  const overTask = tasks.find((t) => t.id === overId);
                  return overTask
                    ? `Đang ở trên việc ${overTask.title}, cột ${columnOf(overTask.status).label}.`
                    : undefined;
                },
                onDragEnd: ({ active, over }) => {
                  const task = tasks.find((t) => t.id === String(active.id));
                  if (!task || !over) return "Đã hủy kéo, việc giữ nguyên vị trí.";
                  const overId = String(over.id);
                  const dest = overId.startsWith("column:")
                    ? columnOf(overId.slice(7) as TaskStatus)
                    : columnOf(tasks.find((t) => t.id === overId)?.status ?? task.status);
                  return `Đã thả việc ${task.title} vào cột ${dest.label}.`;
                },
                onDragCancel: () => "Đã hủy kéo, việc giữ nguyên vị trí.",
              },
            }}
          >
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {COLUMNS.map((column) => {
                const columnTasks = sortTasks(filtered.filter((t) => t.status === column.id));
                return (
                  <BoardColumn key={column.id} column={column} tasks={columnTasks}>
                    <SortableContext
                      items={columnTasks.map((t) => t.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      {columnTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          today={today}
                          busy={statusMutation.isPending || moveMutation.isPending}
                          onOpenSkill={onOpenSkill}
                          onEdit={openEdit}
                          onDelete={setDeleting}
                          onStatusChange={(t, status) => statusMutation.mutate({ task: t, status })}
                        />
                      ))}
                    </SortableContext>
                  </BoardColumn>
                );
              })}
            </div>
            <DragOverlay>
              {activeTask ? (
                <div className="w-64 rounded-2xl bg-[var(--surface)] p-3 shadow-xl ring-2 ring-[#3b82f6]">
                  <p className="text-sm font-bold leading-snug">{activeTask.title}</p>
                  <p className="mt-1 text-xs font-semibold text-[var(--dim)]">
                    {skillOf(activeTask)?.name ?? "Chưa giao cho ai"} · {priorityOf(activeTask.priority).label}
                  </p>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
          </>
        )}
        {tasks.length > 0 && filtered.length === 0 && (
          <p className="mt-3 text-center text-sm font-semibold text-[var(--dim)]">
            Không có việc nào khớp bộ lọc — Bối Bối thử xóa bộ lọc nhé.
          </p>
        )}
      </div>

      {/* Create / edit form */}
      {formOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#26324d]/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editing ? "Sửa việc" : "Tạo việc mới"}
        >
          <form
            onSubmit={submitForm}
            noValidate
            className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[26px] bg-[var(--surface)] p-5 shadow-2xl sm:rounded-[26px]"
          >
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-display text-xl font-extrabold">
                {editing ? "Sửa việc" : "Tạo việc mới"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Đóng form việc"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)] ring-1 ring-[var(--border)] transition active:scale-95"
              >
                <Icon d="M6 6l12 12M18 6L6 18" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3.5">
              <div>
                <label htmlFor="task-title" className="text-sm font-bold">
                  Tiêu đề việc <span className="text-[#a52a30]">*</span>
                </label>
                <input
                  {...FIELDS.createTask.title}
                  id="task-title"
                  value={form.title}
                  onChange={(e) => {
                    setForm({ ...form, title: e.target.value });
                    if (e.target.value.trim()) setTitleError("");
                  }}
                  placeholder="Ví dụ: Viết caption cho bài đăng cuối tuần"
                  className={`${inputClasses} mt-1.5`}
                  autoFocus
                />
                {titleError && (
                  <p role="alert" className="mt-1.5 text-sm font-semibold text-[#a52a30]">
                    {titleError}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="task-desc" className="text-sm font-bold">
                  Mô tả
                </label>
                <textarea
                  {...FIELDS.createTask.description}
                  id="task-desc"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Chi tiết cần làm, kết quả mong đợi…"
                  rows={3}
                  className={`${inputClasses} mt-1.5 resize-y`}
                />
              </div>

              <div>
                <label htmlFor="task-assignee" className="text-sm font-bold">
                  Người nhận việc (25 kỹ năng)
                </label>
                <select
                  id="task-assignee"
                  value={form.assignee}
                  onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                  className={`${inputClasses} mt-1.5 font-semibold`}
                >
                  <option value="">Chưa giao cho ai</option>
                  {GROUPS.map((group) => (
                    <optgroup key={group.id} label={group.name}>
                      {SKILLS.filter((s) => s.group === group.id).map((skill) => (
                        <option key={skill.slug} value={skill.slug}>
                          {skill.n}. {skill.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task-status" className="text-sm font-bold">
                    Trạng thái
                  </label>
                  <select
                    id="task-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
                    className={`${inputClasses} mt-1.5 font-semibold`}
                  >
                    {COLUMNS.map((col) => (
                      <option key={col.id} value={col.id}>
                        {col.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="task-priority" className="text-sm font-bold">
                    Ưu tiên
                  </label>
                  <select
                    id="task-priority"
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                    className={`${inputClasses} mt-1.5 font-semibold`}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="task-due" className="text-sm font-bold">
                    Hạn chót
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className={`${inputClasses} mt-1.5`}
                  />
                </div>
                <div>
                  <label htmlFor="task-project" className="text-sm font-bold">
                    Dự án / nhãn
                  </label>
                  <input
                    {...FIELDS.createTask.project}
                    id="task-project"
                    value={form.project}
                    onChange={(e) => setForm({ ...form, project: e.target.value })}
                    placeholder="Ví dụ: Cây Đề, Phong Thủy Chibi…"
                    className={`${inputClasses} mt-1.5`}
                  />
                </div>
              </div>

              {formError && (
                <p role="alert" className="rounded-xl bg-[#ffe3e3] px-3 py-2 text-sm font-semibold text-[#a52a30]">
                  {formError}
                </p>
              )}

              <div className="flex gap-2 pb-safe">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-11 flex-1 rounded-2xl bg-[var(--surface-2)] px-4 py-2.5 text-sm font-bold ring-1 ring-[var(--border)] transition active:scale-[0.98]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="min-h-11 flex-[2] rounded-2xl px-4 py-2.5 text-sm font-extrabold text-white shadow-md transition active:scale-[0.98] disabled:opacity-50"
                  style={{ backgroundColor: TASK_GROUP.color }}
                >
                  {saveMutation.isPending
                    ? "Đang lưu…"
                    : editing
                      ? "Lưu thay đổi"
                      : "Tạo việc"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Delete confirmation */}
      {deleting && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-[#26324d]/50 sm:items-center sm:p-4"
          role="alertdialog"
          aria-modal="true"
          aria-label="Xác nhận xóa việc"
        >
          <div className="w-full max-w-md rounded-t-[26px] bg-[var(--surface)] p-5 shadow-2xl sm:rounded-[26px]">
            <h3 className="font-display text-xl font-extrabold">Xóa việc này?</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
              Việc <span className="font-bold text-[var(--text)]">“{deleting.title}”</span> sẽ bị xóa
              hẳn khỏi phòng giao việc và không khôi phục được.
            </p>
            <div className="mt-4 flex gap-2 pb-safe">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="min-h-11 flex-1 rounded-2xl bg-[var(--surface-2)] px-4 py-2.5 text-sm font-bold ring-1 ring-[var(--border)] transition active:scale-[0.98]"
              >
                Giữ lại
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleting)}
                className="min-h-11 flex-1 rounded-2xl bg-[#ff5a5f] px-4 py-2.5 text-sm font-extrabold text-white shadow-md transition active:scale-[0.98] disabled:opacity-50"
              >
                {deleteMutation.isPending ? "Đang xóa…" : "Xóa hẳn"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
