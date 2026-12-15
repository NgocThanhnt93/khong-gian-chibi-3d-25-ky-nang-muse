import sourceZipUrl from "./assets/khong-gian-chibi-3d-ma-nguon.zip";

// Gói mã nguồn đóng gói ngày 15/12/2026 theo yêu cầu của Bối Bối.
// File ZIP chứa toàn bộ mã nguồn đang chạy (client, server, drizzle,
// cấu hình) kèm README-MA-NGUON.md và một bản ZIP lồng tại đúng vị trí
// asset này để giải nén ra là dựng lại được; không chứa node_modules,
// bản build và dữ liệu người dùng (app.db).
const PACKAGE_FILES = [
  "README-MA-NGUON.md",
  "AGENTS.md",
  "DATA-PLAN.md",
  "space.json",
  "package.json",
  "bun.lock",
  "bunfig.toml",
  "tsconfig.base.json",
  "client/index.html",
  "client/build.mjs",
  "client/tsconfig.json",
  "client/src/App.tsx",
  "client/src/Scene.tsx",
  "client/src/TaskRoom.tsx",
  "client/src/ImageRoom.tsx",
  "client/src/SourcePackage.tsx",
  "client/src/data.ts",
  "client/src/api.ts",
  "client/src/main.tsx",
  "client/src/globals.d.ts",
  "client/src/theme.css",
  "client/src/assets/khong-gian-chibi-3d-ma-nguon.zip",
  "server/tsconfig.json",
  "server/src/actions.ts",
  "server/src/schema.ts",
  "drizzle/0001_initial.sql",
  "drizzle/0002_skill_states.sql",
  "drizzle/0003_add_tasks_kanban.sql",
  "drizzle/0004_add_image_tool_states.sql",
  "drizzle/meta/_journal.json",
] as const;

export function SourcePackage() {
  return (
    <section
      aria-label="Tải gói mã nguồn"
      className="mt-4 rounded-[var(--radius)] bg-[#fff7dd] p-4 shadow-sm ring-1 ring-[#f5b301]/50 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg font-extrabold leading-tight text-[#5c4300]">
            Gói mã nguồn đã đóng xong
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-[#7a5c00]">
            Toàn bộ mã đang chạy trong không gian này: giao diện React, sân khấu 3D,
            phòng giao việc, xưởng hình, máy chủ và cấu trúc dữ liệu —{" "}
            {PACKAGE_FILES.length} file trong một file ZIP, kèm file hướng dẫn
            README-MA-NGUON.md ở bên trong.
          </p>
        </div>
        <a
          href={sourceZipUrl}
          download="khong-gian-chibi-3d-ma-nguon.zip"
          className="flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#f5b301] px-5 py-3 text-sm font-extrabold text-[#4a3500] shadow-sm transition active:scale-[0.98] sm:w-auto"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v12m0 0 5-5m-5 5-5-5M4 21h16" />
          </svg>
          Tải mã nguồn (.zip)
        </a>
      </div>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm font-bold text-[#7a5c00]">
          Xem danh sách {PACKAGE_FILES.length} file trong gói
        </summary>
        <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 font-mono text-xs text-[#5c4300] sm:grid-cols-2">
          {PACKAGE_FILES.map((file) => (
            <li key={file} className="break-all">
              {file}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs leading-relaxed text-[#7a5c00]">
          Gói không kèm thư viện cài sẵn (node_modules), bản build và dữ liệu đã lưu
          của Bối Bối (app.db) — chỉ có mã nguồn và cấu hình.
        </p>
      </details>
    </section>
  );
}
