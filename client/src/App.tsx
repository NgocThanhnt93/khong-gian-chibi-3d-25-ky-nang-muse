import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import { Scene, type SceneFocus } from "./Scene";
import { TaskRoom } from "./TaskRoom";
import { ImageRoom } from "./ImageRoom";
import { SourcePackage } from "./SourcePackage";
import {
GROUPS,
IMAGE_GROUP,
IMAGE_TOOLS,
SKILLS,
TASK_GROUP,
STATUS_LABEL,
groupOf,
installCommand,
skillUrl,
type Skill,
type SkillStatus,
} from "./data";

const FIELDS = actionFields<typeof Actions>();

const HAIR = ["#5b3a29", "#2e2a4f", "#b5651d", "#e88ca0", "#3a7ca5", "#6d4c9f", "#274156", "#c94f6d"];
const SKIN = ["#ffe3c2", "#ffd9b3", "#f7c79b", "#ffe9d2"];

function ChibiAvatar({ skill, size = 46 }: { skill: Skill; size?: number }) {
  const group = groupOf(skill);
  const hair = HAIR[skill.n % HAIR.length]!;
  const skin = SKIN[skill.n % SKIN.length]!;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="shrink-0">
      <circle cx="32" cy="32" r="30" fill={group.soft} />
      <ellipse cx="32" cy="56" rx="15" ry="11" fill={group.color} />
      <circle cx="32" cy="30" r="17" fill={skin} />
      <path d="M15 29a17 17 0 0 1 34 0c-5-6-11-8-17-8s-12 2-17 8Z" fill={hair} />
      {skill.n % 4 === 1 && <circle cx="32" cy="11" r="6" fill={hair} />}
      <circle cx="26" cy="32" r="2.1" fill="#26324d" />
      <circle cx="38" cy="32" r="2.1" fill="#26324d" />
      <ellipse cx="21.5" cy="37" rx="3.4" ry="2" fill="rgba(255,130,150,.6)" />
      <ellipse cx="42.5" cy="37" rx="3.4" ry="2" fill="rgba(255,130,150,.6)" />
      <path d="M28.5 37.5a4.5 4.5 0 0 0 7 0" fill="none" stroke="#b5546a" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const ROLES: { label: string; sub: string; group: number; color: string }[] = [
  { label: "Nhà thiết kế", sub: "4 kỹ năng thiết kế", group: 1, color: "#ff5a5f" },
  { label: "Người dựng phim", sub: "Remotion Create · nhóm 1", group: 1, color: "#ff8a5c" },
  { label: "Người viết nội dung", sub: "10 kỹ năng", group: 3, color: "#2fbf71" },
  { label: "Lập trình viên", sub: "10 kỹ năng", group: 4, color: "#8b5cf6" },
  { label: "Quản lý giao việc", sub: "Bảng kanban điều phối đội", group: 6, color: "#3b82f6" },
  { label: "Xưởng hình Facebook", sub: `${IMAGE_TOOLS.length} công cụ GitHub · AI & 3D tốt nhất`, group: 7, color: "#ec4899" },
];

export function App() {
  const queryClient = useQueryClient();
  const statesQuery = useQuery({ queryKey: ["skill-states"], queryFn: () => api.getStates({}) });
  const [view, setView] = useState<"office" | "tasks" | "image">("office");
  const [selected, setSelected] = useState<Skill>(SKILLS[0]!);
  const [focus, setFocus] = useState<SceneFocus | null>(null);
  const [groupFilter, setGroupFilter] = useState(0);
  const [statusFilter, setStatusFilter] = useState<"all" | "chua" | "hired">("all");
  const [search, setSearch] = useState("");
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [notice, setNotice] = useState("");
  const detailRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const roomRef = useRef<HTMLDivElement | null>(null);

  const states = useMemo(() => {
    const map: Record<string, SkillStatus> = {};
    const notes: Record<string, string> = {};
    for (const row of statesQuery.data?.states ?? []) {
      map[row.slug] = row.status;
      notes[row.slug] = row.note;
    }
    return { map, notes };
  }, [statesQuery.data]);

  const statusOf = (skill: Skill): SkillStatus => states.map[skill.slug] ?? "chua";
  const hiredCount = SKILLS.filter((s) => statusOf(s) !== "chua").length;
  const usingCount = SKILLS.filter((s) => statusOf(s) === "dang-dung").length;

  const update = useMutation({
    mutationFn: (args: { slug: string; status?: SkillStatus; note?: string }) =>
      api.updateSkill(args as Parameters<typeof api.updateSkill>[0]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skill-states"] });
      setNotice("");
    },
    onError: () => setNotice("Chưa lưu được, Bối Bối thử lại giúp Thần Tài nhé."),
  });

  const selectSkill = (skill: Skill, fly: boolean) => {
    setSelected(skill);
    setNoteDraft(null);
    setCopied("");
    if (fly) setFocus({ group: skill.group, nonce: Date.now() });
  };

  const pickFromList = (skill: Skill) => {
    selectSkill(skill, true);
    sceneRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openTaskRoom = () => {
    setView("tasks");
    window.setTimeout(
      () => roomRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      60,
    );
  };

  const openImageRoom = () => {
    setView("image");
    window.setTimeout(
      () => roomRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      60,
    );
  };

  const openSkillFromRoom = (skill: Skill) => {
    setView("office");
    selectSkill(skill, true);
    window.setTimeout(
      () => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      80,
    );
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
    } catch {
      setCopied("");
      setNotice(`Không sao chép tự động được — Bối Bối chép tay giúp Thần Tài: ${text}`);
    }
  };

  const filtered = SKILLS.filter((skill) => {
    if (groupFilter !== 0 && skill.group !== groupFilter) return false;
    if (statusFilter === "chua" && statusOf(skill) !== "chua") return false;
    if (statusFilter === "hired" && statusOf(skill) === "chua") return false;
    const q = search.trim().toLowerCase();
    if (q && !`${skill.name} ${skill.desc} ${skill.slug}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const selGroup = groupOf(selected);
  const selStatus = statusOf(selected);
  const savedNote = states.notes[selected.slug] ?? "";
  const noteValue = noteDraft ?? savedNote;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="mx-auto w-full max-w-5xl px-3 pb-10 sm:px-5">
        <SourcePackage />
        {/* Intro + recruitment progress */}
        <section className="pt-4">
          <h1 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            Đội Muse của Bối Bối: 25 bạn nhỏ, phòng giao việc và xưởng hình Facebook
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
            Năm phòng ban kỹ năng, mỗi phòng 5 bạn: nhà thiết kế, người dựng phim, người viết nội dung
            và lập trình viên — cộng phòng Quản lý giao việc trên bảng kanban và Xưởng hình Facebook
            với {IMAGE_TOOLS.length} công cụ tạo hình GitHub, gồm nhóm Tạo ảnh AI &amp; 3D tốt nhất
            (tạo ảnh AI, ảnh thành 3D, dựng/xem 3D) để làm hình đăng kênh. Chạm vào một bạn chibi để
            xem hồ sơ, chạm bảng kanban để giao việc, hoặc chạm studio hồng phía trước đảo để vào
            xưởng hình.
          </p>
          <div className="mt-4 rounded-[var(--radius)] bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-display text-lg font-bold">
                Đã tuyển {hiredCount}/25
                <span className="ml-2 text-sm font-semibold text-[var(--dim)]">đang dùng {usingCount}</span>
              </p>
              <p className="text-sm font-semibold text-[var(--dim)]">
                {hiredCount === 25 ? "Đủ đội rồi, xuất phát thôi!" : `Còn ${25 - hiredCount} bạn nữa là đủ đội`}
              </p>
            </div>
            <div
              className="mt-2.5 flex h-4 overflow-hidden rounded-full bg-[var(--surface-2)] ring-1 ring-[var(--border)]"
              role="progressbar"
              aria-valuenow={hiredCount}
              aria-valuemin={0}
              aria-valuemax={25}
              aria-label={`Đã tuyển ${hiredCount} trên 25 kỹ năng`}
            >
              {GROUPS.map((group) => {
                const count = SKILLS.filter((s) => s.group === group.id && statusOf(s) !== "chua").length;
                return (
                  <div
                    key={group.id}
                    className="h-full transition-all duration-500"
                    style={{ width: `${(count / 25) * 100}%`, backgroundColor: group.color }}
                  />
                );
              })}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
              {ROLES.map((role) => (
                <button
                  key={role.label}
                  type="button"
                  onClick={() => {
                    if (role.group === TASK_GROUP.id) {
                      openTaskRoom();
                      return;
                    }
                    if (role.group === IMAGE_GROUP.id) {
                      openImageRoom();
                      return;
                    }
                    setView("office");
                    setGroupFilter(role.group);
                    const first =
                      role.label === "Người dựng phim"
                        ? SKILLS.find((s) => s.slug === "remotion-create")!
                        : SKILLS.find((s) => s.group === role.group)!;
                    selectSkill(first, true);
                    sceneRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="flex items-center gap-2.5 rounded-2xl bg-[var(--surface-2)] px-3 py-2.5 text-left ring-1 ring-[var(--border)] transition active:scale-[0.98]"
                >
                  <span className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white" style={{ backgroundColor: role.color }} />
                  <span className="min-w-0">
                    <span className="block text-[13px] font-bold leading-tight">{role.label}</span>
                    <span className="block text-xs text-[var(--dim)]">{role.sub}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Room navigation */}
        <nav
          aria-label="Chọn phòng trong không gian làm việc"
          className="sticky top-2 z-30 mt-4 grid grid-cols-3 gap-1 rounded-full bg-[var(--surface)]/95 p-1 shadow-md ring-1 ring-[var(--border)] backdrop-blur"
        >
          <button
            type="button"
            aria-pressed={view === "office"}
            onClick={() => setView("office")}
            className={`min-h-11 rounded-full px-3 py-2.5 text-sm font-extrabold transition active:scale-[0.98] ${
              view === "office" ? "bg-[#26324d] text-white" : "text-[var(--dim)]"
            }`}
          >
            Văn phòng 3D
          </button>
          <button
            type="button"
            aria-pressed={view === "tasks"}
            onClick={openTaskRoom}
            className="min-h-11 rounded-full px-3 py-2.5 text-sm font-extrabold transition active:scale-[0.98]"
            style={
              view === "tasks"
                ? { backgroundColor: TASK_GROUP.color, color: "#fff" }
                : { color: TASK_GROUP.deep }
            }
          >
            Giao việc
          </button>
          <button
            type="button"
            aria-pressed={view === "image"}
            onClick={openImageRoom}
            className="min-h-11 rounded-full px-2 py-2.5 text-sm font-extrabold transition active:scale-[0.98]"
            style={
              view === "image"
                ? { backgroundColor: IMAGE_GROUP.color, color: "#fff" }
                : { color: IMAGE_GROUP.deep }
            }
          >
            Xưởng hình FB
          </button>
        </nav>

        {view === "tasks" ? (
          <div ref={roomRef} className="scroll-mt-16">
            <TaskRoom onOpenSkill={openSkillFromRoom} />
          </div>
        ) : view === "image" ? (
          <div ref={roomRef} className="scroll-mt-16">
            <ImageRoom />
          </div>
        ) : (
          <>
        {/* 3D stage */}
        <section ref={sceneRef} className="mt-4 scroll-mt-3">
          <div
            className="relative h-[430px] overflow-hidden rounded-[26px] shadow-lg ring-1 ring-black/5 sm:h-[520px]"
            style={{ background: "linear-gradient(180deg,#bfe6ff 0%,#dff2ff 45%,#efe6ff 100%)" }}
          >
            <div className="pointer-events-none absolute -left-10 top-8 h-36 w-36 rounded-full bg-[#ffe9a8]/70 blur-2xl" />
            <div className="pointer-events-none absolute -right-8 bottom-10 h-40 w-40 rounded-full bg-[#ffc7dd]/60 blur-2xl" />
            <Scene
              selectedSlug={selected.slug}
              statuses={states.map}
              focus={focus}
              onSelect={(skill) => {
                selectSkill(skill, false);
                detailRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
              }}
              onOpenTaskRoom={openTaskRoom}
              onOpenImageRoom={openImageRoom}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={groupFilter === 0}
              onClick={() => {
                setGroupFilter(0);
                setFocus(null);
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold shadow-sm ring-1 transition active:scale-95 ${
                groupFilter === 0
                  ? "bg-[#26324d] text-white ring-[#26324d]"
                  : "bg-[var(--surface)] text-[var(--text)] ring-[var(--border)]"
              }`}
            >
              Cả văn phòng
            </button>
            {GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                aria-pressed={groupFilter === group.id}
                onClick={() => {
                  setGroupFilter(group.id);
                  setFocus({ group: group.id, nonce: Date.now() });
                }}
                className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold shadow-sm ring-1 transition active:scale-95"
                style={
                  groupFilter === group.id
                    ? { backgroundColor: group.color, color: "#fff", borderColor: group.color }
                    : { backgroundColor: "var(--surface)", color: "var(--text)", borderColor: "var(--border)" }
                }
              >
                <span className="h-2.5 w-2.5 rounded-full bg-white/90 ring-1 ring-black/10" style={{ backgroundColor: groupFilter === group.id ? "#fff" : group.color }} />
                {group.name}
              </button>
            ))}
            <button
              type="button"
              onClick={openTaskRoom}
              className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white shadow-sm ring-1 transition active:scale-95"
              style={{ backgroundColor: TASK_GROUP.color, borderColor: TASK_GROUP.color }}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
              {TASK_GROUP.name} →
            </button>
            <button
              type="button"
              onClick={openImageRoom}
              className="flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white shadow-sm ring-1 transition active:scale-95"
              style={{ backgroundColor: IMAGE_GROUP.color, borderColor: IMAGE_GROUP.color }}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
              {IMAGE_GROUP.name} →
            </button>
          </div>
        </section>

        {/* Selected skill dossier */}
        <section
          ref={detailRef}
          className="mt-3 scroll-mt-3 rounded-[var(--radius)] bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)] sm:p-5"
          aria-live="polite"
        >
          <div className="flex items-start gap-3.5">
            <ChibiAvatar skill={selected} size={62} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-xl font-extrabold leading-tight">
                  {selected.n}. {selected.name}
                </h2>
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
                  style={{ backgroundColor: selGroup.color }}
                >
                  {selGroup.name}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${
                    selStatus === "dang-dung"
                      ? "bg-[#dcf5e8] text-[#1d8a4f] ring-[#2fbf71]/40"
                      : selStatus === "da-tuyen"
                        ? "bg-[#fdf0cd] text-[#8a6100] ring-[#f5b301]/50"
                        : "bg-[var(--surface-2)] text-[var(--dim)] ring-[var(--border)]"
                  }`}
                >
                  {STATUS_LABEL[selStatus]}
                </span>
              </div>
              <p className="mt-1 text-sm leading-relaxed">{selected.desc}</p>
              <p className="mt-1.5 break-all text-xs text-[var(--dim)]">
                {selected.repo} · thư mục skills/{selected.slug}
                {selected.renamedFrom && (
                  <> · trước đây tên là {selected.renamedFrom}, repo đã đổi tên</>
                )}
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <a
              href={skillUrl(selected)}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98]"
              style={{ backgroundColor: selGroup.color }}
            >
              <Icon d="M7 17L17 7M9 7h8v8" />
              Mở trên GitHub
            </a>
            <button
              type="button"
              onClick={() => copyText(installCommand(selected), "lenh-cai")}
              className="flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-[var(--surface-2)] px-4 py-2.5 text-sm font-bold ring-1 ring-[var(--border)] transition active:scale-[0.98]"
            >
              <Icon d="M9 9h11v11H9zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              {copied === "lenh-cai" ? "Đã chép lệnh cài" : "Chép lệnh cài"}
            </button>
            <button
              type="button"
              onClick={() => copyText(skillUrl(selected), "link")}
              className="flex min-h-11 items-center justify-center gap-2 rounded-2xl bg-[var(--surface-2)] px-4 py-2.5 text-sm font-bold ring-1 ring-[var(--border)] transition active:scale-[0.98]"
            >
              <Icon d="M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
              {copied === "link" ? "Đã chép link" : "Chép link"}
            </button>
          </div>
          <p className="mt-2.5 break-all rounded-xl bg-[#26324d] px-3 py-2 font-mono text-xs text-[#ffe9a8]">
            {installCommand(selected)}
          </p>

          <div className="mt-4">
            <p className="text-sm font-bold" id="status-label">
              Trạng thái tuyển dụng
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-labelledby="status-label">
              {(Object.keys(STATUS_LABEL) as SkillStatus[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  aria-pressed={selStatus === status}
                  disabled={update.isPending}
                  onClick={() => update.mutate({ slug: selected.slug, status })}
                  className={`min-h-11 rounded-2xl px-2 py-2.5 text-sm font-bold ring-1 transition active:scale-[0.98] ${
                    selStatus === status
                      ? status === "dang-dung"
                        ? "bg-[#2fbf71] text-white ring-[#2fbf71]"
                        : status === "da-tuyen"
                          ? "bg-[#ffc93c] text-[#5c4300] ring-[#ffc93c]"
                          : "bg-[#26324d] text-white ring-[#26324d]"
                      : "bg-[var(--surface-2)] text-[var(--dim)] ring-[var(--border)]"
                  }`}
                >
                  {STATUS_LABEL[status]}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="skill-note" className="text-sm font-bold">
              Ghi chú cho kỹ năng này
            </label>
            <div className="mt-2 flex gap-2">
              <input
                {...FIELDS.updateSkill.note}
                id="skill-note"
                value={noteValue}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="Ví dụ: dùng cho kênh Cây Đề, cài sau khi xong video…"
                className="min-h-11 min-w-0 flex-1 rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm ring-1 ring-[var(--border)] outline-none placeholder:text-[var(--dim)] focus:ring-2 focus:ring-[#ffc93c]"
              />
              <button
                type="button"
                disabled={update.isPending || noteValue === savedNote}
                onClick={() => {
                  update.mutate(
                    { slug: selected.slug, note: noteValue },
                    { onSuccess: () => setNoteDraft(null) },
                  );
                }}
                className="min-h-11 shrink-0 rounded-2xl bg-[#26324d] px-4 py-2.5 text-sm font-bold text-white transition active:scale-[0.98] disabled:opacity-40"
              >
                Lưu ghi chú
              </button>
            </div>
          </div>
          {notice && (
            <p role="status" className="mt-3 rounded-xl bg-[#ffe3e3] px-3 py-2 text-sm font-semibold text-[#a52a30]">
              {notice}
            </p>
          )}
          {statesQuery.isError && (
            <p role="status" className="mt-3 rounded-xl bg-[#fdf0cd] px-3 py-2 text-sm font-semibold text-[#8a6100]">
              Chưa tải được trạng thái đã lưu — danh sách kỹ năng vẫn xem bình thường, Bối Bối tải lại trang giúp Thần Tài nhé.
            </p>
          )}
        </section>

        {/* Roster */}
        <section className="mt-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold">Sổ đội hình 25 kỹ năng</h2>
            <p className="text-sm font-semibold text-[var(--dim)]">Đang hiện {filtered.length} bạn</p>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <label className="relative flex-1">
              <span className="sr-only">Tìm kỹ năng</span>
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--dim)]">
                <Icon d="M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12ZM20 20l-3.8-3.8" />
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên hoặc việc cần làm…"
                className="min-h-11 w-full rounded-full bg-[var(--surface)] py-2.5 pl-10 pr-4 text-sm shadow-sm ring-1 ring-[var(--border)] outline-none placeholder:text-[var(--dim)] focus:ring-2 focus:ring-[#ffc93c]"
              />
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-full bg-[var(--surface)] p-1 shadow-sm ring-1 ring-[var(--border)]" role="group" aria-label="Lọc theo trạng thái">
              {(
                [
                  ["all", "Tất cả"],
                  ["chua", "Chưa tuyển"],
                  ["hired", "Đã tuyển"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={statusFilter === value}
                  onClick={() => setStatusFilter(value)}
                  className={`min-h-9 rounded-full px-3 py-1.5 text-sm font-bold transition active:scale-95 ${
                    statusFilter === value ? "bg-[#26324d] text-white" : "text-[var(--dim)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-4 rounded-[var(--radius)] bg-[var(--surface)] p-6 text-center shadow-sm ring-1 ring-[var(--border)]">
              <p className="font-display text-lg font-bold">Không thấy bạn nào khớp cả</p>
              <p className="mt-1 text-sm text-[var(--dim)]">Bối Bối thử xóa chữ tìm kiếm hoặc chọn phòng ban khác nhé.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setGroupFilter(0);
                  setStatusFilter("all");
                  setFocus(null);
                }}
                className="mt-3 min-h-11 rounded-full bg-[#26324d] px-5 py-2.5 text-sm font-bold text-white transition active:scale-95"
              >
                Xem lại cả đội
              </button>
            </div>
          ) : (
            GROUPS.filter((g) => groupFilter === 0 || g.id === groupFilter).map((group) => {
              const members = filtered.filter((s) => s.group === group.id);
              if (members.length === 0) return null;
              const groupHired = SKILLS.filter((s) => s.group === group.id && statusOf(s) !== "chua").length;
              return (
                <div key={group.id} className="mt-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="h-3.5 w-3.5 rounded-full ring-2 ring-white" style={{ backgroundColor: group.color }} />
                    <h3 className="font-display text-lg font-extrabold">{group.name}</h3>
                    <span className="text-xs font-semibold text-[var(--dim)]">
                      {group.role} · đã tuyển {groupHired}/5
                    </span>
                  </div>
                  <ul className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {members.map((skill) => {
                      const status = statusOf(skill);
                      const isSel = skill.slug === selected.slug;
                      return (
                        <li key={skill.slug} className="min-w-0">
                          <button
                            type="button"
                            aria-pressed={isSel}
                            onClick={() => pickFromList(skill)}
                            className={`flex w-full items-center gap-3 rounded-[var(--radius)] bg-[var(--surface)] p-3 text-left shadow-sm ring-1 transition active:scale-[0.99] ${
                              isSel ? "ring-2" : "ring-[var(--border)]"
                            }`}
                            style={isSel ? { ["--tw-ring-color" as string]: group.color } : undefined}
                          >
                            <ChibiAvatar skill={skill} size={48} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-bold">
                                {skill.n}. {skill.name}
                              </span>
                              <span className="mt-0.5 line-clamp-2 block text-xs leading-relaxed text-[var(--dim)]">
                                {skill.desc}
                              </span>
                              {states.notes[skill.slug] && (
                                <span className="mt-1 block truncate text-xs font-semibold text-[#8a6100]">
                                  Ghi chú: {states.notes[skill.slug]}
                                </span>
                              )}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-bold ${
                                status === "dang-dung"
                                  ? "bg-[#dcf5e8] text-[#1d8a4f]"
                                  : status === "da-tuyen"
                                    ? "bg-[#fdf0cd] text-[#8a6100]"
                                    : "bg-[var(--surface-2)] text-[var(--dim)]"
                              }`}
                            >
                              {STATUS_LABEL[status]}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </section>

        <footer className="mt-8 rounded-[var(--radius)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--dim)] shadow-sm ring-1 ring-[var(--border)]">
          <p>
            <span className="font-bold text-[var(--text)]">Về các link:</span> link trong bài gốc bị cắt ngắn nên
            Thần Tài đã khôi phục và kiểm tra từng link trên GitHub — cả 25 đều mở được. Ba kỹ năng marketing đã
            được repo đổi tên thư mục (Page CRO → <span className="font-mono text-xs">cro</span>, Email Sequence →{" "}
            <span className="font-mono text-xs">emails</span>, Social Content →{" "}
            <span className="font-mono text-xs">social</span>) nên link và lệnh cài dùng tên mới.
          </p>
          <p className="mt-2">
            <span className="font-bold text-[var(--text)]">Xưởng hình Facebook:</span>{" "}
            {IMAGE_TOOLS.length} công cụ tạo/chỉnh hình trên GitHub khi kiểm tra trực tiếp ngày
            12/12/2026, gồm 16 công cụ đợt đầu và nhóm Tạo ảnh AI &amp; 3D tốt nhất 29 ứng dụng
            (10 tạo ảnh AI, 8 ảnh thành 3D, 11 dựng/xem 3D; 5 ứng dụng AI đã có từ đợt đầu nên
            không nhân đôi). Konva 10.14.0 (MIT) đã cài thật trong không gian này làm bàn dàn
            poster; trong nhóm mới chỉ Three.js 0.183.0, model-viewer 4.4.0 và trimesh 5.2.4 đã
            cài thật trên máy làm việc. Máy hiện tại không có GPU mạnh nên model AI/3D nặng chỉ
            nằm trong danh mục để dùng qua API/online, mỗi thẻ ghi rõ máy cần có và lệnh cài.
          </p>
          <p className="mt-2">
            <span className="font-bold text-[var(--text)]">Phòng Quản lý giao việc:</span> bảng kanban
            kéo-thả dùng thư viện dnd-kit từ GitHub (khoảng 17,9k stars khi kiểm tra 12/12/2026, MIT) —
            việc, người nhận, ưu tiên và hạn chót lưu ngay trong không gian này.
          </p>
        </footer>
          </>
        )}
      </main>
    </div>
  );
}
