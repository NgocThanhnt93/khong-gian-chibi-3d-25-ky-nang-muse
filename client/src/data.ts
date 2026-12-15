// The 25 skills exactly as the user listed them (name + Vietnamese
// description verbatim). Links were truncated in the request, so each one
// was restored and verified live on GitHub at build time; three marketing
// skills had been renamed upstream (page-cro → cro, email-sequence →
// emails, social-content → social) and `renamedFrom` records that.

export type SkillStatus = "chua" | "da-tuyen" | "dang-dung";

export interface SkillGroup {
  id: number;
  name: string;
  short: string;
  role: string;
  color: string;
  soft: string;
  deep: string;
}

export interface Skill {
  n: number;
  name: string;
  desc: string;
  group: number;
  repo: string;
  slug: string;
  renamedFrom?: string;
}

export const GROUPS: SkillGroup[] = [
  { id: 1, name: "Thiết kế và video", short: "Thiết kế & video", role: "Nhà thiết kế · dựng phim", color: "#ff5a5f", soft: "#ffe3e3", deep: "#c93a40" },
  { id: 2, name: "Tài liệu và văn bản", short: "Tài liệu", role: "Người viết nội dung", color: "#ff9f43", soft: "#ffedd8", deep: "#c96f14" },
  { id: 3, name: "Marketing và thu hút khách hàng", short: "Marketing", role: "Người viết nội dung", color: "#2fbf71", soft: "#dcf5e8", deep: "#1d8a4f" },
  { id: 4, name: "Phát triển và công cụ", short: "Phát triển", role: "Lập trình viên", color: "#f5b301", soft: "#fdf0cd", deep: "#b07f00" },
  { id: 5, name: "Kiểm thử và bàn giao", short: "Kiểm thử", role: "Lập trình viên", color: "#8b5cf6", soft: "#ece4ff", deep: "#6a3fd4" },
];

// The sixth room on the island. It is not a skill department (the 25 skills
// stay in the five groups above); it is the coordination desk where tasks
// are assigned to those skills on a kanban board.
export const TASK_GROUP: SkillGroup = {
  id: 6,
  name: "Quản lý giao việc",
  short: "Giao việc",
  role: "Điều phối đội 25 kỹ năng",
  color: "#3b82f6",
  soft: "#dbeafe",
  deep: "#1d4ed8",
};

const ANTHROPIC = "anthropics/skills";
const MARKETING = "coreyhaines31/marketingskills";
const SUPERPOWERS = "obra/superpowers";
const REMOTION = "remotion-dev/skills";

export const SKILLS: Skill[] = [
  { n: 1, name: "Frontend Design", desc: "Làm website và giao diện, điều chỉnh bố cục, phông chữ và phong cách thị giác.", group: 1, repo: ANTHROPIC, slug: "frontend-design" },
  { n: 2, name: "Canvas Design", desc: "Tạo poster và hình ảnh một trang, xuất PNG, PDF.", group: 1, repo: ANTHROPIC, slug: "canvas-design" },
  { n: 3, name: "Algorithmic Art", desc: "Dùng p5.js để tạo hình ảnh nghệ thuật từ mã.", group: 1, repo: ANTHROPIC, slug: "algorithmic-art" },
  { n: 4, name: "Theme Factory", desc: "Thống nhất màu sắc và phông chữ cho trang, tài liệu và slide.", group: 1, repo: ANTHROPIC, slug: "theme-factory" },
  { n: 5, name: "Remotion Create", desc: "Để AI viết mã React, tạo hoạt ảnh và kết xuất thành video.", group: 1, repo: REMOTION, slug: "remotion-create" },
  { n: 6, name: "DOCX", desc: "Tạo và chỉnh sửa tài liệu Word.", group: 2, repo: ANTHROPIC, slug: "docx" },
  { n: 7, name: "PPTX", desc: "Tạo và chỉnh sửa slide.", group: 2, repo: ANTHROPIC, slug: "pptx" },
  { n: 8, name: "XLSX", desc: "Xử lý bảng tính, công thức và biểu đồ.", group: 2, repo: ANTHROPIC, slug: "xlsx" },
  { n: 9, name: "PDF", desc: "Trích xuất nội dung, gộp và xử lý PDF.", group: 2, repo: ANTHROPIC, slug: "pdf" },
  { n: 10, name: "Doc Coauthoring", desc: "Sắp xếp những ý tưởng rời rạc thành tài liệu hoàn chỉnh.", group: 2, repo: ANTHROPIC, slug: "doc-coauthoring" },
  { n: 11, name: "Copywriting", desc: "Viết tiêu đề, nội dung và văn bản nút bấm cho trang đích.", group: 3, repo: MARKETING, slug: "copywriting" },
  { n: 12, name: "SEO Audit", desc: "Kiểm tra các vấn đề SEO kỹ thuật và trên trang của website.", group: 3, repo: MARKETING, slug: "seo-audit" },
  { n: 13, name: "Page CRO", desc: "Phân tích vì sao trang không chuyển đổi được người dùng, tìm ra những điểm có thể cải thiện.", group: 3, repo: MARKETING, slug: "cro", renamedFrom: "page-cro" },
  { n: 14, name: "Email Sequence", desc: "Thiết kế và viết chuỗi email.", group: 3, repo: MARKETING, slug: "emails", renamedFrom: "email-sequence" },
  { n: 15, name: "Social Content", desc: "Lên ý tưởng chủ đề, viết và điều chỉnh nội dung mạng xã hội.", group: 3, repo: MARKETING, slug: "social", renamedFrom: "social-content" },
  { n: 16, name: "Writing Plans", desc: "Chia nhỏ yêu cầu tính năng thành các bước phát triển cụ thể.", group: 4, repo: SUPERPOWERS, slug: "writing-plans" },
  { n: 17, name: "Subagent-Driven Development", desc: "Phân công nhiệm vụ phát triển, phối hợp đánh giá để đẩy tiến độ.", group: 4, repo: SUPERPOWERS, slug: "subagent-driven-development" },
  { n: 18, name: "Using Git Worktrees", desc: "Chia các tác vụ song song vào những thư mục làm việc khác nhau, giảm sự can thiệp lẫn nhau.", group: 4, repo: SUPERPOWERS, slug: "using-git-worktrees" },
  { n: 19, name: "MCP Builder", desc: "Xây dựng máy chủ MCP kết nối các công cụ và API bên ngoài.", group: 4, repo: ANTHROPIC, slug: "mcp-builder" },
  { n: 20, name: "Skill Creator", desc: "Đóng gói các quy trình thường dùng thành kỹ năng riêng của bạn.", group: 4, repo: ANTHROPIC, slug: "skill-creator" },
  { n: 21, name: "Webapp Testing", desc: "Dùng Playwright thao tác thực tế trên trang web, kiểm tra chức năng và hiệu quả.", group: 5, repo: ANTHROPIC, slug: "webapp-testing" },
  { n: 22, name: "Systematic Debugging", desc: "Truy tìm nguyên nhân gốc rễ của lỗi, giảm việc sửa đổi mù quáng.", group: 5, repo: SUPERPOWERS, slug: "systematic-debugging" },
  { n: 23, name: "Test-Driven Development", desc: "Viết kiểm thử trước, rồi mới triển khai chức năng.", group: 5, repo: SUPERPOWERS, slug: "test-driven-development" },
  { n: 24, name: "Requesting Code Review", desc: "Yêu cầu đánh giá mã, kiểm tra các thay đổi.", group: 5, repo: SUPERPOWERS, slug: "requesting-code-review" },
  { n: 25, name: "Verification Before Completion", desc: "Trước khi bàn giao, đối chiếu kết quả kiểm thử và chạy thử, đừng chỉ nói miệng “xong rồi”.", group: 5, repo: SUPERPOWERS, slug: "verification-before-completion" },
];

export function skillUrl(skill: Skill): string {
  return `https://github.com/${skill.repo}/tree/main/skills/${skill.slug}`;
}

export function installCommand(skill: Skill): string {
  return `npx skills add ${skill.repo} --skill ${skill.slug}`;
}

export function groupOf(skill: Skill): SkillGroup {
  if (skill.group === TASK_GROUP.id) return TASK_GROUP;
  return GROUPS.find((g) => g.id === skill.group) ?? GROUPS[0]!;
}

export const STATUS_LABEL: Record<SkillStatus, string> = {
  chua: "Chưa tuyển",
  "da-tuyen": "Đã tuyển",
  "dang-dung": "Đang dùng",
};

// ---- Xưởng hình Facebook (thêm 12/12/2026) ----
// Công cụ tạo/chỉnh hình ảnh mã nguồn mở trên GitHub, kiểm tra trực tiếp
// qua GitHub API ngày 12/12/2026. `stars` là số tại thời điểm kiểm tra,
// không phải số liệu trực tiếp. Konva được cài thật vào không gian này
// (động cơ dàn poster bên dưới). Nhóm "Tạo ảnh AI & 3D tốt nhất" gồm
// 29 ứng dụng (10 tạo ảnh AI + 8 ảnh thành 3D + 11 dựng/xem 3D), trong
// đó 5 ứng dụng tạo ảnh AI đã có từ đợt trước nên chỉ đánh dấu nổi bật,
// không nhân đôi thẻ và không mất trạng thái đã lưu. Máy hiện tại không
// có GPU mạnh: model AI/3D nặng chỉ nằm trong danh mục để dùng qua
// API/online hoặc máy GPU; trong nhóm mới chỉ Three.js, model-viewer và
// trimesh là đã cài thật trên máy làm việc.

export const IMAGE_GROUP: SkillGroup = {
  id: 7,
  name: "Xưởng hình Facebook",
  short: "Xưởng hình FB",
  role: "Tạo hình đăng Facebook xây kênh",
  color: "#ec4899",
  soft: "#fce7f3",
  deep: "#be185d",
};

export type ImageToolStatus = "chua-cai" | "da-cai" | "dang-dung";

export const IMAGE_TOOL_STATUS_LABEL: Record<ImageToolStatus, string> = {
  "chua-cai": "Chưa cài",
  "da-cai": "Đã cài",
  "dang-dung": "Đang dùng",
};

export type ImageToolCategory =
  | "tao-anh-ai"
  | "anh-thanh-3d"
  | "dung-xem-3d"
  | "tach-nen"
  | "nang-net"
  | "dan-trang"
  | "xuat-ban";

export const IMAGE_TOOL_CATEGORIES: { id: ImageToolCategory; label: string }[] = [
  { id: "tao-anh-ai", label: "Tạo ảnh AI" },
  { id: "anh-thanh-3d", label: "Ảnh thành 3D" },
  { id: "dung-xem-3d", label: "Dựng/xem 3D" },
  { id: "tach-nen", label: "Tách nền & chủ thể" },
  { id: "nang-net", label: "Nâng nét & sửa ảnh" },
  { id: "dan-trang", label: "Dàn trang poster" },
  { id: "xuat-ban", label: "Xuất đúng khổ FB" },
];

/** Ba phân loại của nhóm "Tạo ảnh AI & 3D tốt nhất". */
export const AI_3D_CATEGORIES: ImageToolCategory[] = [
  "tao-anh-ai",
  "anh-thanh-3d",
  "dung-xem-3d",
];

export interface ImageTool {
  slug: string;
  name: string;
  repo: string;
  url: string;
  stars: number;
  license: string;
  category: ImageToolCategory;
  /** Việc cụ thể khi làm hình đăng Facebook xây kênh. */
  useFor: string;
  /** Máy cần có để chạy. */
  machine: string;
  install: string;
  /** true nếu thuộc nhóm "Tạo ảnh AI & 3D tốt nhất" (29 ứng dụng). */
  featuredAi3d?: boolean;
  /** Khả năng chính: tạo ảnh AI / ảnh thành 3D / dựng-xem 3D. */
  capability?: string;
  /** true nếu đã cài thật (trong không gian này hoặc trên máy làm việc). */
  installedHere?: boolean;
  /** Nhãn trạng thái cài thật kèm phiên bản/nơi cài, nếu có. */
  installedLabel?: string;
}

export const IMAGE_TOOLS_CHECKED_AT = "12/12/2026";

export const IMAGE_TOOLS: ImageTool[] = [
  {
    slug: "comfyui",
    name: "ComfyUI",
    repo: "Comfy-Org/ComfyUI",
    url: "https://github.com/Comfy-Org/ComfyUI",
    stars: 151003,
    license: "GPL-3.0",
    category: "tao-anh-ai",
    useFor: "Tạo ảnh AI theo sơ đồ nút: ảnh bìa, hình minh họa bài viết, nhân vật nhất quán cho kênh.",
    machine: "Cần GPU mạnh (khuyến nghị VRAM từ 8GB) để tạo ảnh nhanh; CPU chạy được nhưng rất chậm.",
    install: "git clone https://github.com/Comfy-Org/ComfyUI.git",
    featuredAi3d: true,
    capability: "Tạo ảnh AI theo sơ đồ nút, mạnh cho FLUX/Stable Diffusion/video",
  },
  {
    slug: "stable-diffusion-webui",
    name: "Stable Diffusion WebUI (AUTOMATIC1111)",
    repo: "AUTOMATIC1111/stable-diffusion-webui",
    url: "https://github.com/AUTOMATIC1111/stable-diffusion-webui",
    stars: 165429,
    license: "AGPL-3.0",
    category: "tao-anh-ai",
    useFor: "Giao diện tạo ảnh AI phổ biến nhất, nhiều tiện ích mở rộng: vẽ lại ảnh món ăn, đổi nền, phóng to.",
    machine: "Cần GPU NVIDIA rời; bản cập nhật gần nhất chậm hơn ComfyUI.",
    install: "git clone https://github.com/AUTOMATIC1111/stable-diffusion-webui.git",
    featuredAi3d: true,
    capability: "Giao diện Stable Diffusion đầy đủ tính năng để tạo/sửa ảnh AI",
  },
  {
    slug: "fooocus",
    name: "Fooocus",
    repo: "lllyasviel/Fooocus",
    url: "https://github.com/lllyasviel/Fooocus",
    stars: 54103,
    license: "GPL-3.0",
    category: "tao-anh-ai",
    useFor: "Tạo ảnh AI kiểu Midjourney nhưng đơn giản: gõ mô tả là có hình đăng bài, ít phải chỉnh thông số.",
    machine: "Cần GPU rời (từ khoảng 4GB VRAM); hợp người mới bắt đầu.",
    install: "git clone https://github.com/lllyasviel/Fooocus.git",
    featuredAi3d: true,
    capability: "Tạo ảnh AI dễ như Midjourney, ít phải chỉnh thông số",
  },
  {
    slug: "invokeai",
    name: "InvokeAI",
    repo: "invoke-ai/InvokeAI",
    url: "https://github.com/invoke-ai/InvokeAI",
    stars: 29330,
    license: "Apache-2.0",
    category: "tao-anh-ai",
    useFor: "Studio tạo và sửa ảnh AI có lớp (layer) như Photoshop: vẽ thêm, xóa chi tiết, giữ bố cục poster.",
    machine: "Cần GPU rời để chạy mượt; giao diện web chạy trên máy của Bối Bối.",
    install: "pip install InvokeAI",
    featuredAi3d: true,
    capability: "Studio tạo và sửa ảnh/video AI chuyên nghiệp, có lớp như Photoshop",
  },
  {
    slug: "controlnet",
    name: "ControlNet",
    repo: "lllyasviel/ControlNet",
    url: "https://github.com/lllyasviel/ControlNet",
    stars: 34177,
    license: "Apache-2.0",
    category: "tao-anh-ai",
    useFor: "Giữ đúng tư thế, đường nét, bố cục mẫu khi AI vẽ lại — hợp giữ tổng quan hình mẫu của kênh.",
    machine: "Chạy kèm ComfyUI hoặc Stable Diffusion WebUI, cần GPU mạnh.",
    install: "Cài như tiện ích/workflow trong ComfyUI hoặc Stable Diffusion WebUI",
    featuredAi3d: true,
    capability: "Điều khiển bố cục, tư thế, đường nét khi AI tạo/vẽ lại ảnh",
  },
  {
    slug: "rembg",
    name: "rembg",
    repo: "danielgatis/rembg",
    url: "https://github.com/danielgatis/rembg",
    stars: 26123,
    license: "MIT",
    category: "tach-nen",
    useFor: "Tách nền món ăn/sản phẩm/nhân vật để ghép lên nền poster Facebook, xử lý hàng loạt bằng dòng lệnh.",
    machine: "Chạy được trên CPU máy thường; có GPU thì nhanh hơn.",
    install: 'pip install "rembg[cpu,cli]"',
  },
  {
    slug: "background-removal-js",
    name: "IMG.LY Background Removal (JS)",
    repo: "imgly/background-removal-js",
    url: "https://github.com/imgly/background-removal-js",
    stars: 7401,
    license: "AGPL-3.0",
    category: "tach-nen",
    useFor: "Tách nền ngay trong trình duyệt, không gửi ảnh lên máy chủ — ghép chủ thể vào poster nhanh.",
    machine: "Chạy trong trình duyệt, tải mô hình lần đầu; máy thường dùng được.",
    install: "npm install @imgly/background-removal",
  },
  {
    slug: "segment-anything",
    name: "Segment Anything (SAM)",
    repo: "facebookresearch/segment-anything",
    url: "https://github.com/facebookresearch/segment-anything",
    stars: 55245,
    license: "Apache-2.0",
    category: "tach-nen",
    useFor: "Khoanh và tách đúng một chủ thể trong ảnh phức tạp (món ăn trên mâm, người trong đám đông).",
    machine: "Cần GPU để chạy nhanh; mô hình khá nặng.",
    install: "pip install git+https://github.com/facebookresearch/segment-anything.git",
  },
  {
    slug: "real-esrgan",
    name: "Real-ESRGAN",
    repo: "xinntao/Real-ESRGAN",
    url: "https://github.com/xinntao/Real-ESRGAN",
    stars: 38105,
    license: "BSD-3-Clause",
    category: "nang-net",
    useFor: "Nâng nét và phóng to ảnh mờ/nhỏ thành ảnh rõ để đăng Facebook không bị vỡ.",
    machine: "Khuyến nghị GPU; CPU chạy được nhưng chậm với ảnh lớn.",
    install: "pip install realesrgan",
  },
  {
    slug: "upscayl",
    name: "Upscayl",
    repo: "upscayl/upscayl",
    url: "https://github.com/upscayl/upscayl",
    stars: 54228,
    license: "AGPL-3.0",
    category: "nang-net",
    useFor: "Ứng dụng desktop nâng nét ảnh AI kéo-thả, dễ dùng cho ảnh chụp điện thoại trước khi đăng.",
    machine: "Cài ứng dụng desktop Windows/macOS/Linux; cần GPU rời để nhanh.",
    install: "Tải bản desktop từ trang Releases của repo GitHub",
  },
  {
    slug: "konva",
    name: "Konva",
    repo: "konvajs/konva",
    url: "https://github.com/konvajs/konva",
    stars: 15114,
    license: "MIT",
    category: "dan-trang",
    useFor: "Động cơ dàn poster kéo-thả đang chạy ngay trong phòng này: chữ, ảnh, huy hiệu, xuất PNG đúng khổ Facebook.",
    machine: "Đã cài trong không gian này (konva 10.14.0), chạy ngay trong trình duyệt.",
    install: "npm install konva",
    installedHere: true,
    installedLabel: "Đã cài trong phòng này · konva 10.14.0",
  },
  {
    slug: "fabric",
    name: "Fabric.js",
    repo: "fabricjs/fabric.js",
    url: "https://github.com/fabricjs/fabric.js",
    stars: 31582,
    license: "MIT",
    category: "dan-trang",
    useFor: "Thư viện canvas làm trình sửa poster/thiết kế kéo-thả, xuất PNG/SVG cho bài đăng.",
    machine: "Chạy trong trình duyệt hoặc Node.js; máy thường dùng được.",
    install: "npm install fabric",
  },
  {
    slug: "satori",
    name: "Satori",
    repo: "vercel/satori",
    url: "https://github.com/vercel/satori",
    stars: 14280,
    license: "MPL-2.0",
    category: "dan-trang",
    useFor: "Biến HTML/CSS thành hình: tạo hàng loạt ảnh trích dẫn, ảnh bìa bài viết, thumbnail theo một mẫu.",
    machine: "Chạy bằng Node.js trên máy thường, không cần GPU.",
    install: "npm install satori",
  },
  {
    slug: "sharp",
    name: "Sharp",
    repo: "lovell/sharp",
    url: "https://github.com/lovell/sharp",
    stars: 32916,
    license: "Apache-2.0",
    category: "xuat-ban",
    useFor: "Cắt, đổi kích thước, nén ảnh hàng loạt đúng khổ Facebook (1080×1350, 1080×1080, 1200×630) mà vẫn nét.",
    machine: "Node.js trên máy thường, rất nhanh, không cần GPU.",
    install: "npm install sharp",
  },
  {
    slug: "jimp",
    name: "Jimp",
    repo: "jimp-dev/jimp",
    url: "https://github.com/jimp-dev/jimp",
    stars: 14733,
    license: "MIT",
    category: "xuat-ban",
    useFor: "Xử lý ảnh JavaScript thuần: đổi khổ, xoay, chèn chữ/watermark logo trước khi đăng.",
    machine: "Chạy trong trình duyệt hoặc Node.js, không cần cài thêm thư viện hệ thống.",
    install: "npm install jimp",
  },
  {
    slug: "paddleocr",
    name: "PaddleOCR",
    repo: "PaddlePaddle/PaddleOCR",
    url: "https://github.com/PaddlePaddle/PaddleOCR",
    stars: 94256,
    license: "Apache-2.0",
    category: "xuat-ban",
    useFor: "Đọc chữ trong hình để kiểm tra chính tả/dấu tiếng Việt trên poster trước khi đăng Facebook.",
    machine: "Chạy được trên CPU máy thường; có GPU thì nhanh hơn.",
    install: "pip install paddleocr",
  },
  // ---- Nhóm "Tạo ảnh AI & 3D tốt nhất" bổ sung 12/12/2026 ----
  // 5 ứng dụng tạo ảnh AI ở trên (ComfyUI, AUTOMATIC1111, Fooocus,
  // InvokeAI, ControlNet) đã được đánh dấu featuredAi3d; dưới đây là
  // 24 ứng dụng còn lại của nhóm 29.
  {
    slug: "diffusers",
    name: "Diffusers",
    repo: "huggingface/diffusers",
    url: "https://github.com/huggingface/diffusers",
    stars: 35093,
    license: "Apache-2.0",
    category: "tao-anh-ai",
    useFor: "Thư viện lập trình chạy nhiều model tạo/sửa ảnh AI, hợp tự động hóa tạo hình hàng loạt cho kênh khi có GPU/API.",
    machine: "Cần GPU để chạy model tại máy, hoặc dùng API Hugging Face/online; máy hiện tại không GPU mạnh nên chỉ dùng qua API.",
    install: "pip install diffusers",
    featuredAi3d: true,
    capability: "Thư viện model diffusion cho lập trình tạo ảnh AI",
  },
  {
    slug: "flux",
    name: "FLUX.1",
    repo: "black-forest-labs/flux",
    url: "https://github.com/black-forest-labs/flux",
    stars: 26107,
    license: "Apache-2.0 (bản dev phi thương mại)",
    category: "tao-anh-ai",
    useFor: "Model tạo ảnh chất lượng cao cho ảnh bìa, minh họa bài viết và nhân vật kênh; thường chạy qua ComfyUI hoặc API.",
    machine: "Cần GPU khoảng 12–24GB VRAM để chạy tại máy, hoặc dùng API/online; máy hiện tại không chạy nổi tại chỗ.",
    install: "git clone https://github.com/black-forest-labs/flux.git",
    featuredAi3d: true,
    capability: "Model tạo ảnh AI chất lượng cao từ mô tả chữ",
  },
  {
    slug: "sd-webui-forge",
    name: "SD WebUI Forge",
    repo: "lllyasviel/stable-diffusion-webui-forge",
    url: "https://github.com/lllyasviel/stable-diffusion-webui-forge",
    stars: 13208,
    license: "AGPL-3.0",
    category: "tao-anh-ai",
    useFor: "Bản Stable Diffusion WebUI tối ưu tốc độ và VRAM, tạo/sửa ảnh AI với giao diện quen thuộc của AUTOMATIC1111.",
    machine: "Cần GPU rời; nhẹ VRAM hơn bản gốc nhưng máy hiện tại không GPU mạnh nên chưa cài tại chỗ.",
    install: "git clone https://github.com/lllyasviel/stable-diffusion-webui-forge.git",
    featuredAi3d: true,
    capability: "Tạo ảnh AI Stable Diffusion tối ưu tốc độ/VRAM",
  },
  {
    slug: "qwen-image",
    name: "Qwen-Image",
    repo: "QwenLM/Qwen-Image",
    url: "https://github.com/QwenLM/Qwen-Image",
    stars: 8532,
    license: "Apache-2.0",
    category: "tao-anh-ai",
    useFor: "Tạo và sửa ảnh AI, đặc biệt tốt ở chữ trong ảnh — hợp poster có tiêu đề tiếng Việt khi dùng qua API.",
    machine: "Model lớn, cần GPU lớn để chạy tại máy; máy hiện tại chỉ dùng qua API/dịch vụ online.",
    install: "git clone https://github.com/QwenLM/Qwen-Image.git",
    featuredAi3d: true,
    capability: "Tạo/sửa ảnh AI, chữ trong ảnh tốt",
  },
  {
    slug: "bagel",
    name: "BAGEL",
    repo: "ByteDance-Seed/Bagel",
    url: "https://github.com/ByteDance-Seed/Bagel",
    stars: 6234,
    license: "Apache-2.0",
    category: "tao-anh-ai",
    useFor: "Model đa phương thức vừa hiểu vừa tạo ảnh: đọc ảnh mẫu rồi sinh biến thể hình cho kênh.",
    machine: "Cần GPU lớn để chạy tại máy; máy hiện tại không GPU mạnh nên chỉ ghi danh mục/API.",
    install: "git clone https://github.com/ByteDance-Seed/Bagel.git",
    featuredAi3d: true,
    capability: "Model đa phương thức hiểu + tạo ảnh AI",
  },
  {
    slug: "hunyuan3d-2",
    name: "Hunyuan3D-2",
    repo: "Tencent-Hunyuan/Hunyuan3D-2",
    url: "https://github.com/Tencent-Hunyuan/Hunyuan3D-2",
    stars: 15774,
    license: "Tencent license (NOASSERTION)",
    category: "anh-thanh-3d",
    useFor: "Biến ảnh nhân vật/sản phẩm hoặc mô tả chữ thành mô hình 3D độ phân giải cao để dựng hình/video kênh.",
    machine: "Cần GPU khoảng 6–16GB VRAM trở lên, có bản online; máy hiện tại không GPU mạnh nên dùng online/API.",
    install: "git clone https://github.com/Tencent-Hunyuan/Hunyuan3D-2.git",
    featuredAi3d: true,
    capability: "Ảnh/chữ thành mô hình 3D độ phân giải cao",
  },
  {
    slug: "trellis",
    name: "TRELLIS",
    repo: "microsoft/TRELLIS",
    url: "https://github.com/microsoft/TRELLIS",
    stars: 14544,
    license: "MIT",
    category: "anh-thanh-3d",
    useFor: "Từ một ảnh tạo mô hình 3D dạng mesh hoặc Gaussian, hợp biến nhân vật chibi thành vật thể 3D.",
    machine: "Cần GPU từ khoảng 16GB VRAM; máy hiện tại không chạy tại chỗ, dùng máy GPU/API khi cần.",
    install: "git clone https://github.com/microsoft/TRELLIS.git",
    featuredAi3d: true,
    capability: "Ảnh thành 3D mesh/Gaussian",
  },
  {
    slug: "trellis-2",
    name: "TRELLIS.2",
    repo: "microsoft/TRELLIS.2",
    url: "https://github.com/microsoft/TRELLIS.2",
    stars: 13633,
    license: "MIT",
    category: "anh-thanh-3d",
    useFor: "Thế hệ 2 của TRELLIS, tạo 3D chất lượng cao từ ảnh cho nhân vật/sản phẩm của kênh.",
    machine: "Cần GPU lớn; máy hiện tại không GPU mạnh nên chỉ ghi danh mục/API.",
    install: "git clone https://github.com/microsoft/TRELLIS.2.git",
    featuredAi3d: true,
    capability: "Ảnh thành 3D chất lượng cao, thế hệ 2",
  },
  {
    slug: "triposr",
    name: "TripoSR",
    repo: "VAST-AI-Research/TripoSR",
    url: "https://github.com/VAST-AI-Research/TripoSR",
    stars: 7645,
    license: "MIT",
    category: "anh-thanh-3d",
    useFor: "Một ảnh thành mô hình 3D nhanh, hợp thử biến ảnh món/sản phẩm/nhân vật thành 3D.",
    machine: "Cần GPU từ khoảng 6GB VRAM; máy hiện tại không GPU mạnh nên dùng online/API.",
    install: "git clone https://github.com/VAST-AI-Research/TripoSR.git",
    featuredAi3d: true,
    capability: "Một ảnh thành mô hình 3D nhanh",
  },
  {
    slug: "hunyuan3d-2-1",
    name: "Hunyuan3D-2.1",
    repo: "Tencent-Hunyuan/Hunyuan3D-2.1",
    url: "https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1",
    stars: 4715,
    license: "Tencent license",
    category: "anh-thanh-3d",
    useFor: "Tạo 3D kèm vật liệu PBR sẵn sàng sản xuất, hợp mô hình nhân vật/sản phẩm dùng lâu dài cho kênh.",
    machine: "Cần GPU lớn; máy hiện tại không GPU mạnh nên chỉ ghi danh mục/online.",
    install: "git clone https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1.git",
    featuredAi3d: true,
    capability: "Ảnh thành 3D + vật liệu PBR",
  },
  {
    slug: "instantmesh",
    name: "InstantMesh",
    repo: "TencentARC/InstantMesh",
    url: "https://github.com/TencentARC/InstantMesh",
    stars: 4642,
    license: "Apache-2.0",
    category: "anh-thanh-3d",
    useFor: "Một ảnh thành mesh 3D, dùng làm vật thể xoay/xem trong video hoặc hình 3D cho kênh.",
    machine: "Cần GPU; máy hiện tại không GPU mạnh nên chưa cài tại chỗ.",
    install: "git clone https://github.com/TencentARC/InstantMesh.git",
    featuredAi3d: true,
    capability: "Một ảnh thành mesh 3D",
  },
  {
    slug: "lgm",
    name: "LGM",
    repo: "3DTopia/LGM",
    url: "https://github.com/3DTopia/LGM",
    stars: 2127,
    license: "MIT",
    category: "anh-thanh-3d",
    useFor: "Ảnh thành Gaussian 3D độ phân giải cao, hợp dựng vật thể/nhân vật xem xoay nhiều góc.",
    machine: "Cần GPU; máy hiện tại không GPU mạnh nên chỉ ghi danh mục.",
    install: "git clone https://github.com/3DTopia/LGM.git",
    featuredAi3d: true,
    capability: "Ảnh thành Gaussian 3D độ phân giải cao",
  },
  {
    slug: "stable-fast-3d",
    name: "Stable Fast 3D",
    repo: "Stability-AI/stable-fast-3d",
    url: "https://github.com/Stability-AI/stable-fast-3d",
    stars: 1997,
    license: "Stability license",
    category: "anh-thanh-3d",
    useFor: "Ảnh thành mesh 3D kèm UV nhanh, hợp tạo vật thể 3D từ ảnh sản phẩm/nhân vật.",
    machine: "Cần GPU từ khoảng 6GB VRAM hoặc dùng API; máy hiện tại không chạy tại chỗ.",
    install: "git clone https://github.com/Stability-AI/stable-fast-3d.git",
    featuredAi3d: true,
    capability: "Ảnh thành mesh 3D + UV nhanh",
  },
  {
    slug: "three-js",
    name: "Three.js",
    repo: "mrdoob/three.js",
    url: "https://github.com/mrdoob/three.js",
    stars: 120953,
    license: "MIT",
    category: "dung-xem-3d",
    useFor: "Dựng và xem cảnh 3D trên web — chính là động cơ của văn phòng chibi 3D trong không gian này.",
    machine: "Chạy trong trình duyệt, máy thường dùng được; đã cài thật three 0.183.0 trên máy làm việc.",
    install: "npm install three@0.183.0",
    featuredAi3d: true,
    capability: "Dựng/xem 3D trên web",
    installedHere: true,
    installedLabel: "Đã cài thật · three 0.183.0",
  },
  {
    slug: "babylon-js",
    name: "Babylon.js",
    repo: "BabylonJS/Babylon.js",
    url: "https://github.com/BabylonJS/Babylon.js",
    stars: 26642,
    license: "Apache-2.0",
    category: "dung-xem-3d",
    useFor: "Engine 3D web/game đầy đủ: dựng cảnh, nhân vật, ánh sáng cho trải nghiệm 3D tương tác của kênh.",
    machine: "Chạy trong trình duyệt; cài npm khi cần, chưa cài trong không gian này.",
    install: "npm install @babylonjs/core",
    featuredAi3d: true,
    capability: "Engine dựng/xem 3D web và game",
  },
  {
    slug: "gaussian-splatting",
    name: "3D Gaussian Splatting",
    repo: "graphdeco-inria/gaussian-splatting",
    url: "https://github.com/graphdeco-inria/gaussian-splatting",
    stars: 24714,
    license: "Nghiên cứu (NOASSERTION)",
    category: "dung-xem-3d",
    useFor: "Quét nhiều ảnh thành cảnh 3D thật để xem xoay quanh quán/nhân vật như không gian thật.",
    machine: "Cần GPU CUDA để huấn luyện cảnh; máy hiện tại không GPU mạnh nên chỉ ghi danh mục.",
    install: "git clone https://github.com/graphdeco-inria/gaussian-splatting.git",
    featuredAi3d: true,
    capability: "Ảnh chụp thành cảnh 3D thật (Gaussian Splatting)",
  },
  {
    slug: "blender",
    name: "Blender",
    repo: "blender/blender",
    url: "https://github.com/blender/blender",
    stars: 23398,
    license: "GPL",
    category: "dung-xem-3d",
    useFor: "Dựng 3D chuyên nghiệp đầy đủ: mô hình nhân vật, vật liệu, ánh sáng, render hình/video cho kênh.",
    machine: "Ứng dụng desktop Windows/macOS/Linux, CPU chạy được, GPU giúp render nhanh; gói lớn nên chưa cài trên máy hiện tại.",
    install: "Cài ứng dụng Blender cho Windows/macOS/Linux từ trang phát hành của repo",
    featuredAi3d: true,
    capability: "Dựng, sửa và render 3D chuyên nghiệp",
  },
  {
    slug: "open3d",
    name: "Open3D",
    repo: "isl-org/Open3D",
    url: "https://github.com/isl-org/Open3D",
    stars: 14318,
    license: "MIT",
    category: "dung-xem-3d",
    useFor: "Xử lý point cloud và mesh 3D bằng Python: làm sạch, đo, chuyển đổi mô hình trước khi dùng cho kênh.",
    machine: "Cài bằng pip; tác vụ nặng hưởng lợi từ GPU, máy hiện tại chưa cài.",
    install: "pip install open3d",
    featuredAi3d: true,
    capability: "Xử lý point cloud/mesh 3D",
  },
  {
    slug: "colmap",
    name: "COLMAP",
    repo: "colmap/colmap",
    url: "https://github.com/colmap/colmap",
    stars: 13427,
    license: "BSD",
    category: "dung-xem-3d",
    useFor: "Từ nhiều ảnh chụp dựng lại mô hình 3D của quán/vật thể bằng Structure-from-Motion.",
    machine: "Cần biên dịch hoặc bản phát hành sẵn; phần dựng dày (MVS) cần GPU CUDA.",
    install: "Cài bản phát hành COLMAP cho hệ điều hành, hoặc biên dịch từ mã nguồn trong repo",
    featuredAi3d: true,
    capability: "Nhiều ảnh thành mô hình 3D (SfM/MVS)",
  },
  {
    slug: "nerfstudio",
    name: "Nerfstudio",
    repo: "nerfstudio-project/nerfstudio",
    url: "https://github.com/nerfstudio-project/nerfstudio",
    stars: 12322,
    license: "Apache-2.0",
    category: "dung-xem-3d",
    useFor: "Studio NeRF/Gaussian Splatting: biến ảnh/video quay quanh cảnh thành không gian 3D xem được.",
    machine: "Cần GPU CUDA; máy hiện tại không GPU mạnh nên chỉ ghi danh mục.",
    install: "pip install nerfstudio",
    featuredAi3d: true,
    capability: "Dựng cảnh 3D NeRF/Gaussian Splatting",
  },
  {
    slug: "pytorch3d",
    name: "PyTorch3D",
    repo: "facebookresearch/pytorch3d",
    url: "https://github.com/facebookresearch/pytorch3d",
    stars: 10020,
    license: "BSD",
    category: "dung-xem-3d",
    useFor: "Thư viện 3D deep learning để nghiên cứu/tự xây pipeline tạo và sửa mô hình 3D bằng AI.",
    machine: "Cần PyTorch và GPU để chạy hiệu quả; máy hiện tại chưa cài.",
    install: "Cài theo hướng dẫn INSTALL.md trong repo (cần PyTorch + GPU)",
    featuredAi3d: true,
    capability: "Thư viện 3D deep learning",
  },
  {
    slug: "model-viewer",
    name: "model-viewer",
    repo: "google/model-viewer",
    url: "https://github.com/google/model-viewer",
    stars: 8390,
    license: "Apache-2.0",
    category: "dung-xem-3d",
    useFor: "Xem mô hình 3D/AR ngay trên web bằng thẻ HTML, hợp trình bày nhân vật/sản phẩm 3D cho kênh.",
    machine: "Chạy trong trình duyệt; đã cài thật @google/model-viewer 4.4.0 trên máy làm việc.",
    install: "npm install @google/model-viewer@4.4.0",
    featuredAi3d: true,
    capability: "Xem 3D/AR trên web",
    installedHere: true,
    installedLabel: "Đã cài thật · @google/model-viewer 4.4.0",
  },
  {
    slug: "gsplat",
    name: "gsplat",
    repo: "nerfstudio-project/gsplat",
    url: "https://github.com/nerfstudio-project/gsplat",
    stars: 6048,
    license: "Apache-2.0",
    category: "dung-xem-3d",
    useFor: "Gaussian Splatting CUDA nhanh cho lập trình viên dựng cảnh 3D từ ảnh.",
    machine: "Cần GPU CUDA; máy hiện tại không GPU mạnh nên chỉ ghi danh mục.",
    install: "pip install gsplat",
    featuredAi3d: true,
    capability: "Gaussian Splatting CUDA hiệu năng cao",
  },
  {
    slug: "trimesh",
    name: "trimesh",
    repo: "mikedh/trimesh",
    url: "https://github.com/mikedh/trimesh",
    stars: 3758,
    license: "MIT",
    category: "dung-xem-3d",
    useFor: "Đọc, sửa và xuất mesh GLB/STL bằng Python; đã kiểm chứng xuất file mau-3d-box.glb trên máy làm việc.",
    machine: "Chạy CPU máy thường; đã cài thật trimesh 5.2.4 trên máy làm việc.",
    install: "pip install trimesh==5.2.4",
    featuredAi3d: true,
    capability: "Đọc/sửa/xuất mesh 3D GLB/STL",
    installedHere: true,
    installedLabel: "Đã cài thật · trimesh 5.2.4",
  },
];

export function formatStars(stars: number): string {
  return stars.toLocaleString("vi-VN");
}
