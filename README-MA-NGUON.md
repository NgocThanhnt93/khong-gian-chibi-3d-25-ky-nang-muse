# Không Gian Chibi 3D — 25 Kỹ Năng Muse · Gói mã nguồn

Đóng gói ngày 15/12/2026 theo yêu cầu của Bối Bối. Đây là toàn bộ mã nguồn
đang chạy trong không gian làm việc chibi 3D (30 file, gồm file hướng dẫn này
và bản ZIP lồng ở client/src/assets/).

## Công nghệ

- Giao diện: React 19.2.5 + TypeScript + Tailwind CSS 4, đóng gói bằng Bun
- Dữ liệu phía máy chủ: SQLite qua Drizzle ORM 0.45.2, kiểm tra dữ liệu bằng Zod 4
- Kéo-thả kanban: @dnd-kit/core 6.3.1, @dnd-kit/sortable 10.0.0, @dnd-kit/utilities 3.2.2
- Bàn dàn poster: Konva 10.14.0
- Sân khấu 3D (Scene.tsx) vẽ tay trên canvas 2D theo phép chiếu isometric,
  không dùng Three.js dù gói three có mặt trong package.json

## Cấu trúc

- `client/src/App.tsx` — khung chính: giới thiệu, tiến độ tuyển 25 kỹ năng,
  điều hướng 3 phòng, hồ sơ kỹ năng, sổ đội hình
- `client/src/Scene.tsx` — đảo văn phòng 3D trên canvas: 7 phòng, kéo xoay,
  chạm nhân vật/phòng để mở
- `client/src/TaskRoom.tsx` — phòng Quản lý giao việc: kanban kéo-thả 4 cột
- `client/src/ImageRoom.tsx` — Xưởng hình Facebook: danh mục 40 công cụ
  GitHub và bàn dàn poster Konva xuất PNG đúng khổ Facebook
- `client/src/SourcePackage.tsx` — thẻ tải chính gói mã nguồn này
- `client/src/assets/khong-gian-chibi-3d-ma-nguon.zip` — bản ZIP lồng chứa
  cùng bộ mã nguồn, đặt đúng vị trí SourcePackage.tsx import, nên giải nén
  gói này ra là dựng lại được ngay (bản lồng nông hơn một lớp: nó không chứa
  thêm bản lồng nữa)
- `client/src/data.ts` — dữ liệu 25 kỹ năng, 5 nhóm và 40 công cụ hình ảnh
- `client/src/api.ts`, `main.tsx`, `theme.css`, `globals.d.ts` — nối máy chủ,
  điểm khởi động, màu sắc/giao diện, khai báo kiểu file
- `server/src/actions.ts` — 9 action máy chủ: trạng thái kỹ năng, trạng thái
  công cụ hình, và 5 action kanban (liệt kê/tạo/sửa/xóa/di chuyển việc)
- `server/src/schema.ts` — cấu trúc 3 bảng dữ liệu (skill_states, tasks,
  image_tool_states)
- `drizzle/*.sql` — các bước tạo/cập nhật bảng dữ liệu theo thứ tự
- `space.json`, `package.json`, `bun.lock`, `bunfig.toml`, `tsconfig*.json`,
  `client/build.mjs`, `client/index.html` — cấu hình không gian và bản dựng
- `DATA-PLAN.md` — nguồn gốc dữ liệu và cách kiểm chứng link/công cụ GitHub
- `AGENTS.md` — ghi chú cách dựng không gian này trong Muse

## Không kèm trong gói

- `node_modules/` (thư viện cài sẵn) và bản build — cài lại từ package.json
- `app.db` — dữ liệu đã lưu của Bối Bối (trạng thái kỹ năng, việc kanban),
  không đưa vào gói mã nguồn
- Icon của không gian (do Muse quản lý)

## Lưu ý về package.json

Một số thư viện trong package.json trỏ tới đường dẫn `file:` nội bộ của Muse
(@hatch/space-sdk, konva, @dnd-kit/*, three, lucide-react) vì Muse cài qua
kho riêng đã rà soát. Khi chạy ngoài Muse, thay các dòng đó bằng phiên bản
npm tương ứng (Konva 10.14.0, @dnd-kit/core 6.3.1, @dnd-kit/sortable 10.0.0,
@dnd-kit/utilities 3.2.2, three 0.183.0); riêng @hatch/space-sdk là SDK của
Muse, không có trên npm công khai.
