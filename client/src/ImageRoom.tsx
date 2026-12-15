import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Konva from "konva";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import {
  AI_3D_CATEGORIES,
  IMAGE_GROUP,
  IMAGE_TOOLS,
  IMAGE_TOOLS_CHECKED_AT,
  IMAGE_TOOL_CATEGORIES,
  IMAGE_TOOL_STATUS_LABEL,
  formatStars,
  type ImageTool,
  type ImageToolCategory,
  type ImageToolStatus,
} from "./data";

const FIELDS = actionFields<typeof Actions>();

// ---- Poster studio (Konva, installed in this artifact) ----

interface Preset {
  id: string;
  label: string;
  use: string;
  w: number;
  h: number;
}

const PRESETS: Preset[] = [
  { id: "feed-45", label: "Bài đăng 4:5", use: "Chiếm nhiều màn hình nhất trên feed", w: 1080, h: 1350 },
  { id: "square", label: "Vuông 1:1", use: "Bài đăng, album, quảng cáo", w: 1080, h: 1080 },
  { id: "link", label: "Ngang 1200×630", use: "Ảnh bìa bài viết / link chia sẻ", w: 1200, h: 630 },
  { id: "story", label: "Story / Reel 9:16", use: "Story và bìa video dọc", w: 1080, h: 1920 },
];

interface Theme {
  id: string;
  label: string;
  bg: string;
  fg: string;
  sub: string;
  accent: string;
  accentText: string;
}

const THEMES: Theme[] = [
  { id: "xanh-la", label: "Xanh lá", bg: "#14532d", fg: "#ffffff", sub: "#d9f99d", accent: "#facc15", accentText: "#422006" },
  { id: "hong-sen", label: "Hồng sen", bg: "#fdf2f8", fg: "#831843", sub: "#9d4a6b", accent: "#ec4899", accentText: "#ffffff" },
  { id: "vang-nang", label: "Vàng nắng", bg: "#fef3c7", fg: "#713f12", sub: "#92600f", accent: "#f59e0b", accentText: "#ffffff" },
  { id: "xanh-troi", label: "Xanh trời", bg: "#e0f2fe", fg: "#0c4a6e", sub: "#38637f", accent: "#0284c7", accentText: "#ffffff" },
  { id: "tim", label: "Tím mộng", bg: "#4c1d95", fg: "#ffffff", sub: "#ddd6fe", accent: "#f472b6", accentText: "#500724" },
  { id: "trang", label: "Trắng sạch", bg: "#ffffff", fg: "#26324d", sub: "#68738c", accent: "#2fbf71", accentText: "#ffffff" },
];

interface StudioNodes {
  bg: Konva.Rect;
  frame: Konva.Rect;
  frameLabel: Konva.Text;
  headline: Konva.Text;
  sub: Konva.Text;
  badge: Konva.Group;
  badgeRect: Konva.Rect;
  badgeText: Konva.Text;
  photo: Konva.Image | null;
  frameBox: { x: number; y: number; w: number; h: number };
}

function PosterStudio() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const layerRef = useRef<Konva.Layer | null>(null);
  const transformerRef = useRef<Konva.Transformer | null>(null);
  const nodesRef = useRef<StudioNodes | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [preset, setPreset] = useState<Preset>(PRESETS[0]!);
  const [theme, setTheme] = useState<Theme>(THEMES[0]!);
  const [headline, setHeadline] = useState("Ăn chay nhẹ bụng");
  const [sub, setSub] = useState("Ngon chuẩn vị, tươi mỗi ngày");
  const [badge, setBadge] = useState("100% thực vật");
  const [hasPhoto, setHasPhoto] = useState(false);
  const [hasSelection, setHasSelection] = useState(false);
  const [notice, setNotice] = useState("");
  const [displayW, setDisplayW] = useState(340);

  const presetRef = useRef(preset);
  presetRef.current = preset;

  // Measure the available width so the stage scales to the phone screen
  // while internal coordinates stay at full Facebook pixel size.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => setDisplayW(Math.max(260, Math.min(wrap.clientWidth, 560)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  const buildScene = (p: Preset, t: Theme, texts: { headline: string; sub: string; badge: string }) => {
    const host = stageHostRef.current;
    if (!host) return;
    stageRef.current?.destroy();
    const scale = displayW / p.w;
    const stage = new Konva.Stage({
      container: host,
      width: displayW,
      height: Math.round(p.h * scale),
      scaleX: scale,
      scaleY: scale,
    });
    const layer = new Konva.Layer();
    stage.add(layer);

    const margin = p.w * 0.07;
    const landscape = p.w > p.h;
    const frameBox = landscape
      ? { x: margin, y: margin, w: p.w * 0.4, h: p.h - margin * 2 }
      : { x: margin, y: margin, w: p.w - margin * 2, h: p.h * (p.h > p.w ? 0.44 : 0.4) };
    const frameH = frameBox.h;
    const bg = new Konva.Rect({ x: 0, y: 0, width: p.w, height: p.h, fill: t.bg, name: "background" });
    layer.add(bg);
    // soft decorative circles
    for (const [cx, cy, r, opacity] of [
      [p.w * 0.92, p.h * 0.06, p.w * 0.22, 0.16],
      [p.w * 0.04, p.h * 0.94, p.w * 0.26, 0.13],
      [p.w * 0.88, p.h * 0.9, p.w * 0.12, 0.2],
    ] as const) {
      layer.add(
        new Konva.Circle({ x: cx, y: cy, radius: r, fill: t.accent, opacity, listening: false }),
      );
    }
    const frame = new Konva.Rect({
      x: frameBox.x,
      y: frameBox.y,
      width: frameBox.w,
      height: frameH,
      cornerRadius: p.w * 0.045,
      fill: "rgba(255,255,255,0.22)",
      stroke: t.accent,
      strokeWidth: Math.max(4, p.w * 0.006),
      dash: [18, 14],
      listening: false,
    });
    layer.add(frame);
    const frameLabel = new Konva.Text({
      x: frameBox.x,
      y: frameBox.y + frameH / 2 - p.w * 0.035,
      width: frameBox.w,
      text: "Thêm ảnh món / sản phẩm / nhân vật ở đây",
      fontSize: p.w * 0.04,
      fontFamily: "Be Vietnam Pro, sans-serif",
      fontStyle: "bold",
      fill: t.fg,
      opacity: 0.75,
      align: "center",
      listening: false,
    });
    layer.add(frameLabel);

    const textX = landscape ? p.w * 0.5 : margin;
    const textW = landscape ? p.w * 0.43 : p.w - margin * 2;
    const headlineY = landscape ? margin + p.h * 0.04 : margin + frameH + p.h * 0.035;
    const headlineNode = new Konva.Text({
      x: textX,
      y: headlineY,
      width: textW,
      text: texts.headline,
      fontSize: p.w * (landscape ? 0.06 : p.h <= p.w ? 0.075 : 0.09),
      fontFamily: "Baloo 2, Be Vietnam Pro, sans-serif",
      fontStyle: "bold",
      fill: t.fg,
      align: landscape ? "left" : "center",
      wrap: "word",
      lineHeight: 1.12,
      draggable: true,
      name: "editable",
    });
    layer.add(headlineNode);
    const subNode = new Konva.Text({
      x: textX,
      y: headlineY + headlineNode.height() + p.h * 0.025,
      width: textW,
      text: texts.sub,
      fontSize: p.w * (landscape ? 0.034 : 0.045),
      fontFamily: "Be Vietnam Pro, sans-serif",
      fill: t.sub,
      align: landscape ? "left" : "center",
      wrap: "word",
      lineHeight: 1.25,
      draggable: true,
      name: "editable",
    });
    layer.add(subNode);

    const badgeText = new Konva.Text({
      text: texts.badge,
      fontSize: p.w * (landscape ? 0.034 : 0.042),
      fontFamily: "Baloo 2, Be Vietnam Pro, sans-serif",
      fontStyle: "bold",
      fill: t.accentText,
      padding: p.w * 0.022,
    });
    const badgeRect = new Konva.Rect({
      width: badgeText.width(),
      height: badgeText.height(),
      cornerRadius: badgeText.height() / 2,
      fill: t.accent,
    });
    const badgeGroup = new Konva.Group({
      x: landscape ? textX : p.w / 2 - badgeText.width() / 2,
      y: landscape
        ? Math.min(p.h - margin - badgeText.height(), subNode.y() + subNode.height() + p.h * 0.04)
        : p.h - margin - badgeText.height(),
      draggable: true,
      name: "editable",
    });
    badgeGroup.add(badgeRect, badgeText);
    layer.add(badgeGroup);

    const transformer = new Konva.Transformer({
      rotateEnabled: true,
      anchorSize: 16,
      borderStroke: "#ec4899",
      anchorStroke: "#ec4899",
      anchorFill: "#ffffff",
    });
    layer.add(transformer);

    stage.on("click tap", (e) => {
      if (e.target === stage || e.target.name() === "background") {
        transformer.nodes([]);
        setHasSelection(false);
        return;
      }
      if (e.target.name() === "editable" || e.target.getParent()?.name() === "editable") {
        const node =
          e.target.getParent()?.name() === "editable" ? (e.target.getParent() as Konva.Node) : e.target;
        transformer.nodes([node]);
        transformer.moveToTop();
        setHasSelection(true);
      }
    });

    stageRef.current = stage;
    layerRef.current = layer;
    transformerRef.current = transformer;
    nodesRef.current = {
      bg,
      frame,
      frameLabel,
      headline: headlineNode,
      sub: subNode,
      badge: badgeGroup,
      badgeRect,
      badgeText,
      photo: null,
      frameBox,
    };
    setHasPhoto(false);
    setHasSelection(false);
    layer.draw();
  };

  // Rebuild when the preset changes (photo is cleared; user re-adds it).
  useEffect(() => {
    buildScene(preset, theme, { headline, sub, badge });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  // Keep the stage sized to the screen without rebuilding the scene.
  useEffect(() => {
    const stage = stageRef.current;
    const p = presetRef.current;
    if (!stage) return;
    const scale = displayW / p.w;
    stage.width(displayW);
    stage.height(Math.round(p.h * scale));
    stage.scale({ x: scale, y: scale });
    stage.batchDraw();
  }, [displayW]);

  // Live text + theme updates.
  useEffect(() => {
    const n = nodesRef.current;
    if (!n) return;
    n.headline.text(headline || " ");
    n.sub.text(sub || " ");
    n.badgeText.text(badge || " ");
    n.badgeRect.width(n.badgeText.width());
    n.badgeRect.height(n.badgeText.height());
    n.badgeRect.cornerRadius(n.badgeText.height() / 2);
    layerRef.current?.batchDraw();
  }, [headline, sub, badge]);

  useEffect(() => {
    const n = nodesRef.current;
    if (!n) return;
    n.bg.fill(theme.bg);
    n.frame.stroke(theme.accent);
    n.frameLabel.fill(theme.fg);
    n.headline.fill(theme.fg);
    n.sub.fill(theme.sub);
    n.badgeRect.fill(theme.accent);
    n.badgeText.fill(theme.accentText);
    layerRef.current?.batchDraw();
  }, [theme]);

  useEffect(
    () => () => {
      stageRef.current?.destroy();
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    },
    [],
  );

  const addPhoto = (file: File) => {
    const layer = layerRef.current;
    const n = nodesRef.current;
    if (!layer || !n) return;
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    const img = new window.Image();
    img.onload = () => {
      const p = presetRef.current;
      const frameW = n.frameBox.w;
      const frameH = n.frameBox.h;
      // Cover-fit the photo into the frame.
      const cover = Math.max(frameW / img.naturalWidth, frameH / img.naturalHeight);
      const cropW = frameW / cover;
      const cropH = frameH / cover;
      n.photo?.destroy();
      const photo = new Konva.Image({
        image: img,
        x: n.frameBox.x,
        y: n.frameBox.y,
        width: frameW,
        height: frameH,
        crop: {
          x: (img.naturalWidth - cropW) / 2,
          y: (img.naturalHeight - cropH) / 2,
          width: cropW,
          height: cropH,
        },
        cornerRadius: p.w * 0.045,
        draggable: true,
        name: "editable",
      });
      layer.add(photo);
      photo.moveToTop();
      n.headline.moveToTop();
      n.sub.moveToTop();
      n.badge.moveToTop();
      transformerRef.current?.moveToTop();
      n.frame.visible(false);
      n.frameLabel.visible(false);
      n.photo = photo;
      setHasPhoto(true);
      setNotice("");
      layer.batchDraw();
    };
    img.onerror = () => setNotice("Chưa mở được ảnh này — Bối Bối thử ảnh JPG/PNG khác giúp Thần Tài nhé.");
    img.src = url;
  };

  const addSticker = (kind: "star" | "circle") => {
    const layer = layerRef.current;
    if (!layer) return;
    const p = presetRef.current;
    const shape =
      kind === "star"
        ? new Konva.Star({
            x: p.w * 0.88,
            y: p.h * 0.16,
            numPoints: 5,
            innerRadius: p.w * 0.045,
            outerRadius: p.w * 0.09,
            fill: theme.accent,
            draggable: true,
            name: "editable",
          })
        : new Konva.Circle({
            x: p.w * 0.12,
            y: p.h * 0.16,
            radius: p.w * 0.07,
            fill: theme.accent,
            opacity: 0.9,
            draggable: true,
            name: "editable",
          });
    layer.add(shape);
    transformerRef.current?.nodes([shape]);
    transformerRef.current?.moveToTop();
    setHasSelection(true);
    layer.batchDraw();
  };

  const deleteSelected = () => {
    const transformer = transformerRef.current;
    const node = transformer?.nodes()[0];
    if (!node) return;
    const n = nodesRef.current;
    if (n && node === n.photo) {
      n.photo = null;
      n.frame.visible(true);
      n.frameLabel.visible(true);
      setHasPhoto(false);
    }
    node.destroy();
    transformer?.nodes([]);
    setHasSelection(false);
    layerRef.current?.batchDraw();
  };

  const download = () => {
    const stage = stageRef.current;
    const transformer = transformerRef.current;
    if (!stage) return;
    transformer?.nodes([]);
    setHasSelection(false);
    stage.batchDraw();
    const p = presetRef.current;
    const dataUrl = stage.toDataURL({
      mimeType: "image/png",
      pixelRatio: p.w / stage.width(),
    });
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `hinh-facebook-${p.w}x${p.h}.png`;
    a.click();
    setNotice(`Đã xuất hình ${p.w}×${p.h} PNG — Bối Bối đăng Facebook luôn được rồi.`);
  };

  const inputClass =
    "min-h-11 w-full rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm ring-1 ring-[var(--border)] outline-none placeholder:text-[var(--dim)] focus:ring-2 focus:ring-[#ec4899]";
  const smallBtn =
    "min-h-11 rounded-2xl bg-[var(--surface-2)] px-3.5 py-2.5 text-sm font-bold ring-1 ring-[var(--border)] transition active:scale-[0.98]";

  return (
    <section className="rounded-[var(--radius)] bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)] sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-extrabold">Bàn dàn poster Facebook</h3>
        <p className="text-xs font-semibold text-[var(--dim)]">
          Chạy bằng Konva {formatStars(15114)} sao · đã cài trong phòng này
        </p>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
        Chọn khổ, thêm ảnh thật, sửa chữ, kéo-thả từng phần rồi xuất PNG đúng kích thước Facebook.
        Chạm vào chữ/ảnh để hiện khung kéo giãn và xoay.
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4" role="group" aria-label="Chọn khổ hình Facebook">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={preset.id === p.id}
            onClick={() => setPreset(p)}
            className={`rounded-2xl px-3 py-2.5 text-left ring-1 transition active:scale-[0.98] ${
              preset.id === p.id
                ? "bg-[#ec4899] text-white ring-[#ec4899]"
                : "bg-[var(--surface-2)] ring-[var(--border)]"
            }`}
          >
            <span className="block text-sm font-extrabold">
              {p.label} · {p.w}×{p.h}
            </span>
            <span className={`block text-xs ${preset.id === p.id ? "text-white/85" : "text-[var(--dim)]"}`}>
              {p.use}
            </span>
          </button>
        ))}
      </div>

      <div ref={wrapRef} className="mt-4 flex justify-center">
        <div
          className="overflow-hidden rounded-2xl shadow-md ring-1 ring-black/10"
          style={{ width: displayW, height: Math.round((preset.h * displayW) / preset.w) }}
        >
          <div ref={stageHostRef} aria-label={`Khung dàn poster ${preset.w} nhân ${preset.h}`} role="img" />
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="text-sm font-bold">Tiêu đề lớn</span>
          <input
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            maxLength={80}
            placeholder="Ví dụ: Ăn chay nhẹ bụng"
            className={`${inputClass} mt-1.5`}
          />
        </label>
        <label className="block">
          <span className="text-sm font-bold">Dòng phụ</span>
          <input
            value={sub}
            onChange={(e) => setSub(e.target.value)}
            maxLength={100}
            placeholder="Ví dụ: Ngon chuẩn vị, tươi mỗi ngày"
            className={`${inputClass} mt-1.5`}
          />
        </label>
        <label className="block">
          <span className="text-sm font-bold">Huy hiệu</span>
          <input
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            maxLength={40}
            placeholder="Ví dụ: 100% thực vật"
            className={`${inputClass} mt-1.5`}
          />
        </label>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold">Màu nền:</span>
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-label={`Màu nền ${t.label}`}
            aria-pressed={theme.id === t.id}
            onClick={() => setTheme(t)}
            className={`h-10 w-10 rounded-full ring-2 transition active:scale-95 ${
              theme.id === t.id ? "ring-[#ec4899]" : "ring-black/10"
            }`}
            style={{ backgroundColor: t.bg }}
          >
            <span className="mx-auto block h-3.5 w-3.5 rounded-full" style={{ backgroundColor: t.accent }} />
          </button>
        ))}
        <span className="text-xs font-semibold text-[var(--dim)]">{theme.label}</span>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Chọn ảnh để đưa vào poster"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) addPhoto(file);
          e.target.value = "";
        }}
      />
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => fileRef.current?.click()} className={smallBtn}>
          {hasPhoto ? "Đổi ảnh" : "Thêm ảnh"}
        </button>
        <button type="button" onClick={() => addSticker("star")} className={smallBtn}>
          Thêm ngôi sao
        </button>
        <button type="button" onClick={() => addSticker("circle")} className={smallBtn}>
          Thêm vòng tròn
        </button>
        <button
          type="button"
          onClick={deleteSelected}
          disabled={!hasSelection}
          className={`${smallBtn} disabled:opacity-40`}
        >
          Xóa phần đang chọn
        </button>
        <button
          type="button"
          onClick={() => buildScene(preset, theme, { headline, sub, badge })}
          className={smallBtn}
        >
          Dàn lại từ đầu
        </button>
        <button
          type="button"
          onClick={download}
          className="min-h-11 flex-1 rounded-2xl bg-[#ec4899] px-4 py-2.5 text-sm font-extrabold text-white shadow-sm transition active:scale-[0.98] sm:flex-none sm:px-6"
        >
          Xuất PNG {preset.w}×{preset.h}
        </button>
      </div>
      {notice && (
        <p role="status" className="mt-3 rounded-xl bg-[#fce7f3] px-3 py-2 text-sm font-semibold text-[#831843]">
          {notice}
        </p>
      )}
    </section>
  );
}

// ---- Tool catalog ----

function categoryLabel(id: ImageToolCategory): string {
  return IMAGE_TOOL_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export function ImageRoom() {
  const queryClient = useQueryClient();
  const statesQuery = useQuery({
    queryKey: ["image-tool-states"],
    queryFn: () => api.getImageToolStates({}),
  });
  const [search, setSearch] = useState("");
  const [collection, setCollection] = useState<"all" | "ai-3d-best">("all");
  const [category, setCategory] = useState<"all" | ImageToolCategory>("all");
  const catalogRef = useRef<HTMLElement | null>(null);
  const [sort, setSort] = useState<"stars" | "name">("stars");
  const [copied, setCopied] = useState("");
  const [notice, setNotice] = useState("");
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const states = useMemo(() => {
    const map: Record<string, ImageToolStatus> = {};
    const notes: Record<string, string> = {};
    for (const row of statesQuery.data?.states ?? []) {
      map[row.slug] = row.status;
      notes[row.slug] = row.note;
    }
    return { map, notes };
  }, [statesQuery.data]);

  const statusOf = (tool: ImageTool): ImageToolStatus =>
    states.map[tool.slug] ?? (tool.installedHere ? "dang-dung" : "chua-cai");
  const readyCount = IMAGE_TOOLS.filter((t) => statusOf(t) !== "chua-cai").length;
  const featuredTools = IMAGE_TOOLS.filter((t) => t.featuredAi3d);
  const featuredCountByCategory = (id: ImageToolCategory) =>
    featuredTools.filter((t) => t.category === id).length;

  const showFeatured = (nextCategory: "all" | ImageToolCategory) => {
    setCollection("ai-3d-best");
    setCategory(nextCategory);
    window.setTimeout(
      () => catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
      60,
    );
  };

  const update = useMutation({
    mutationFn: (args: { slug: string; status?: ImageToolStatus; note?: string }) =>
      api.updateImageTool(args as Parameters<typeof api.updateImageTool>[0]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["image-tool-states"] });
      setNotice("");
    },
    onError: (error) =>
      setNotice(
        error instanceof Error && error.message
          ? error.message
          : "Chưa lưu được, Bối Bối thử lại giúp Thần Tài nhé.",
      ),
  });

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
    } catch {
      setCopied("");
      setNotice(`Không sao chép tự động được — Bối Bối chép tay giúp Thần Tài: ${text}`);
    }
  };

  const filtered = IMAGE_TOOLS.filter((tool) => {
    if (collection === "ai-3d-best" && !tool.featuredAi3d) return false;
    if (category !== "all" && tool.category !== category) return false;
    const q = search.trim().toLowerCase();
    if (
      q &&
      !`${tool.name} ${tool.repo} ${tool.useFor} ${tool.capability ?? ""} ${tool.license} ${categoryLabel(tool.category)}`
        .toLowerCase()
        .includes(q)
    )
      return false;
    return true;
  }).sort((a, b) => (sort === "stars" ? b.stars - a.stars : a.name.localeCompare(b.name, "vi")));

  return (
    <div className="mt-4">
      <section className="rounded-[var(--radius)] bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)] sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="h-3.5 w-3.5 rounded-full ring-2 ring-white"
            style={{ backgroundColor: IMAGE_GROUP.color }}
          />
          <h2 className="font-display text-xl font-extrabold">Xưởng hình Facebook</h2>
          <span className="rounded-full bg-[#fce7f3] px-2.5 py-0.5 text-xs font-bold text-[#be185d]">
            {IMAGE_TOOLS.length} công cụ GitHub · {featuredTools.length} ứng dụng AI &amp; 3D tốt nhất
          </span>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">
          Bộ công cụ tạo và chỉnh hình để đăng Facebook xây kênh: tạo ảnh AI, ảnh thành 3D, dựng/xem
          3D, tách nền, nâng nét, dàn poster và xuất đúng khổ. Số sao kiểm tra trực tiếp trên GitHub
          ngày {IMAGE_TOOLS_CHECKED_AT}. Konva đã cài sẵn và chạy ngay ở bàn dàn poster bên dưới; máy
          hiện tại không có GPU mạnh nên các model AI/3D nặng chỉ nằm trong danh mục để dùng qua
          API/online hoặc máy GPU — trong nhóm mới chỉ Three.js, model-viewer và trimesh là đã cài
          thật. Mỗi thẻ đều có link GitHub, giấy phép, yêu cầu máy và trạng thái cài đặt lưu bền.
        </p>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-display text-lg font-bold">
            Sẵn sàng dùng {readyCount}/{IMAGE_TOOLS.length}
          </p>
          <p className="text-sm font-semibold text-[var(--dim)]">
            Công cụ cần GPU mạnh đã ghi rõ trong từng thẻ
          </p>
        </div>
        <div
          className="mt-2 h-4 overflow-hidden rounded-full bg-[var(--surface-2)] ring-1 ring-[var(--border)]"
          role="progressbar"
          aria-valuenow={readyCount}
          aria-valuemin={0}
          aria-valuemax={IMAGE_TOOLS.length}
          aria-label={`Sẵn sàng dùng ${readyCount} trên ${IMAGE_TOOLS.length} công cụ hình ảnh`}
        >
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${(readyCount / IMAGE_TOOLS.length) * 100}%`,
              backgroundColor: IMAGE_GROUP.color,
            }}
          />
        </div>
        {statesQuery.isError && (
          <p role="status" className="mt-3 rounded-xl bg-[#fdf0cd] px-3 py-2 text-sm font-semibold text-[#8a6100]">
            Chưa tải được trạng thái đã lưu — danh mục vẫn xem bình thường, Bối Bối tải lại trang giúp Thần Tài nhé.
          </p>
        )}
        {notice && (
          <p role="status" className="mt-3 rounded-xl bg-[#ffe3e3] px-3 py-2 text-sm font-semibold text-[#a52a30]">
            {notice}
          </p>
        )}
      </section>

      <section className="mt-4 rounded-[var(--radius)] bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)] sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-lg font-extrabold">Tạo ảnh AI &amp; 3D tốt nhất</h3>
          <button
            type="button"
            onClick={() => showFeatured("all")}
            className="min-h-10 rounded-full bg-[#ec4899] px-4 py-2 text-sm font-extrabold text-white shadow-sm transition active:scale-95"
          >
            Xem cả {featuredTools.length} ứng dụng
          </button>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
          Ba phân loại mạnh nhất hiện nay trên GitHub. Chạm một phân loại để lọc kho bên dưới; thẻ nào
          cần GPU/API đều ghi rõ, không tuyên bố đã cài khi máy hiện tại chưa chạy được.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {(
            [
              {
                id: "tao-anh-ai" as const,
                title: "Tạo ảnh AI",
                desc: "Vẽ ảnh bìa, minh họa, nhân vật nhất quán cho kênh.",
                examples: "AUTOMATIC1111 · ComfyUI · Fooocus · FLUX.1",
                color: "#ec4899",
                soft: "#fce7f3",
              },
              {
                id: "anh-thanh-3d" as const,
                title: "Ảnh thành 3D",
                desc: "Biến ảnh nhân vật/sản phẩm thành mô hình 3D xoay được.",
                examples: "Hunyuan3D-2 · TRELLIS · TripoSR",
                color: "#8b5cf6",
                soft: "#ece4ff",
              },
              {
                id: "dung-xem-3d" as const,
                title: "Dựng/xem 3D",
                desc: "Dựng cảnh, xem mô hình/AR, quét không gian thành 3D.",
                examples: "Three.js · Babylon.js · Blender · model-viewer",
                color: "#0284c7",
                soft: "#e0f2fe",
              },
            ]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => showFeatured(item.id)}
              className="rounded-2xl p-3.5 text-left ring-1 ring-[var(--border)] transition active:scale-[0.98]"
              style={{ backgroundColor: item.soft }}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-extrabold" style={{ color: item.color }}>
                  {item.title}
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-xs font-extrabold text-white"
                  style={{ backgroundColor: item.color }}
                >
                  {featuredCountByCategory(item.id)} ứng dụng
                </span>
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-[var(--text)]">{item.desc}</span>
              <span className="mt-1.5 block text-xs font-semibold text-[var(--dim)]">{item.examples}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="mt-4">
        <PosterStudio />
      </div>

      <section ref={catalogRef} className="mt-6 scroll-mt-16">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h3 className="font-display text-xl font-extrabold">Kho công cụ tạo hình</h3>
          <p className="text-sm font-semibold text-[var(--dim)]">Đang hiện {filtered.length} công cụ</p>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <span className="sr-only">Tìm công cụ hình ảnh</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên hoặc việc cần làm, ví dụ: ảnh thành 3D, FLUX, tách nền…"
              className="min-h-11 w-full rounded-full bg-[var(--surface)] px-4 py-2.5 text-sm shadow-sm ring-1 ring-[var(--border)] outline-none placeholder:text-[var(--dim)] focus:ring-2 focus:ring-[#ec4899]"
            />
          </label>
          <label className="flex items-center gap-2 rounded-full bg-[var(--surface)] px-4 py-1 shadow-sm ring-1 ring-[var(--border)]">
            <span className="text-sm font-bold">Sắp xếp</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "stars" | "name")}
              className="min-h-9 bg-transparent text-sm font-semibold outline-none"
              aria-label="Sắp xếp công cụ"
            >
              <option value="stars">Sao cao nhất</option>
              <option value="name">Tên A–Z</option>
            </select>
          </label>
        </div>

        <div
          className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-[var(--surface)] p-1 shadow-sm ring-1 ring-[var(--border)]"
          role="group"
          aria-label="Chọn bộ sưu tập công cụ"
        >
          <button
            type="button"
            aria-pressed={collection === "all"}
            onClick={() => setCollection("all")}
            className={`min-h-11 rounded-full px-3 py-2.5 text-sm font-extrabold transition active:scale-[0.98] ${
              collection === "all" ? "bg-[#26324d] text-white" : "text-[var(--dim)]"
            }`}
          >
            Tất cả {IMAGE_TOOLS.length} công cụ
          </button>
          <button
            type="button"
            aria-pressed={collection === "ai-3d-best"}
            onClick={() => {
              setCollection("ai-3d-best");
              if (category !== "all" && !AI_3D_CATEGORIES.includes(category)) setCategory("all");
            }}
            className={`min-h-11 rounded-full px-3 py-2.5 text-sm font-extrabold transition active:scale-[0.98] ${
              collection === "ai-3d-best" ? "bg-[#ec4899] text-white" : "text-[#be185d]"
            }`}
          >
            AI &amp; 3D tốt nhất · {featuredTools.length}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Lọc công cụ theo nhóm việc">
          <button
            type="button"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
            className={`rounded-full px-4 py-2 text-sm font-bold shadow-sm ring-1 transition active:scale-95 ${
              category === "all"
                ? "bg-[#26324d] text-white ring-[#26324d]"
                : "bg-[var(--surface)] ring-[var(--border)]"
            }`}
          >
            Tất cả
          </button>
          {IMAGE_TOOL_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={category === c.id}
              onClick={() => {
                setCategory(c.id);
                if (collection === "ai-3d-best" && !AI_3D_CATEGORIES.includes(c.id)) {
                  setCollection("all");
                }
              }}
              className="rounded-full px-4 py-2 text-sm font-bold shadow-sm ring-1 transition active:scale-95"
              style={
                category === c.id
                  ? { backgroundColor: IMAGE_GROUP.color, color: "#fff", borderColor: IMAGE_GROUP.color }
                  : { backgroundColor: "var(--surface)", color: "var(--text)", borderColor: "var(--border)" }
              }
            >
              {c.label} ·{" "}
              {
                IMAGE_TOOLS.filter(
                  (t) =>
                    t.category === c.id &&
                    (collection === "all" || t.featuredAi3d),
                ).length
              }
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-4 rounded-[var(--radius)] bg-[var(--surface)] p-6 text-center shadow-sm ring-1 ring-[var(--border)]">
            <p className="font-display text-lg font-bold">Không thấy công cụ nào khớp cả</p>
            <p className="mt-1 text-sm text-[var(--dim)]">Bối Bối thử xóa chữ tìm kiếm hoặc chọn nhóm việc khác nhé.</p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCollection("all");
                setCategory("all");
              }}
              className="mt-3 min-h-11 rounded-full bg-[#26324d] px-5 py-2.5 text-sm font-bold text-white transition active:scale-95"
            >
              Xem lại cả kho
            </button>
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
            {filtered.map((tool) => {
              const status = statusOf(tool);
              const savedNote = states.notes[tool.slug] ?? "";
              const noteValue = noteDrafts[tool.slug] ?? savedNote;
              return (
                <li
                  key={tool.slug}
                  className="flex min-w-0 flex-col rounded-[var(--radius)] bg-[var(--surface)] p-4 shadow-sm ring-1 ring-[var(--border)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-display text-base font-extrabold leading-tight">{tool.name}</h4>
                      <p className="mt-0.5 break-all text-xs text-[var(--dim)]">{tool.repo}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#fdf0cd] px-2.5 py-1 text-xs font-extrabold text-[#8a6100]">
                      ★ {formatStars(tool.stars)} sao
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-[#fce7f3] px-2.5 py-0.5 text-xs font-bold text-[#be185d]">
                      {categoryLabel(tool.category)}
                    </span>
                    <span className="rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-bold text-[var(--dim)] ring-1 ring-[var(--border)]">
                      {tool.license}
                    </span>
                    {tool.featuredAi3d && (
                      <span className="rounded-full bg-[#26324d] px-2.5 py-0.5 text-xs font-bold text-[#ffe9a8]">
                        AI &amp; 3D tốt nhất
                      </span>
                    )}
                    {tool.installedHere && (
                      <span className="rounded-full bg-[#dcf5e8] px-2.5 py-0.5 text-xs font-bold text-[#1d8a4f]">
                        {tool.installedLabel ?? "Đã cài thật"}
                      </span>
                    )}
                  </div>
                  {tool.capability && (
                    <p className="mt-2.5 text-sm leading-relaxed">
                      <span className="font-bold">Khả năng:</span> {tool.capability}
                    </p>
                  )}
                  <p className="mt-1.5 text-sm leading-relaxed">{tool.useFor}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">
                    <span className="font-bold text-[var(--text)]">Máy cần:</span> {tool.machine}
                  </p>
                  <p className="mt-2.5 break-all rounded-xl bg-[#26324d] px-3 py-2 font-mono text-xs text-[#ffe9a8]">
                    {tool.install}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <a
                      href={tool.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-11 items-center justify-center rounded-2xl bg-[#ec4899] px-3 py-2.5 text-sm font-bold text-white shadow-sm transition active:scale-[0.98]"
                    >
                      Mở trên GitHub
                    </a>
                    <button
                      type="button"
                      onClick={() => copyText(tool.install, tool.slug)}
                      className="min-h-11 rounded-2xl bg-[var(--surface-2)] px-3 py-2.5 text-sm font-bold ring-1 ring-[var(--border)] transition active:scale-[0.98]"
                    >
                      {copied === tool.slug ? "Đã chép lệnh cài" : "Chép lệnh cài"}
                    </button>
                  </div>
                  <div
                    className="mt-3 grid grid-cols-3 gap-1.5"
                    role="group"
                    aria-label={`Trạng thái cài đặt của ${tool.name}`}
                  >
                    {(Object.keys(IMAGE_TOOL_STATUS_LABEL) as ImageToolStatus[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={status === s}
                        disabled={update.isPending}
                        onClick={() => update.mutate({ slug: tool.slug, status: s })}
                        className={`min-h-10 rounded-xl px-1 py-2 text-xs font-bold ring-1 transition active:scale-[0.98] ${
                          status === s
                            ? s === "dang-dung"
                              ? "bg-[#2fbf71] text-white ring-[#2fbf71]"
                              : s === "da-cai"
                                ? "bg-[#ffc93c] text-[#5c4300] ring-[#ffc93c]"
                                : "bg-[#26324d] text-white ring-[#26324d]"
                            : "bg-[var(--surface-2)] text-[var(--dim)] ring-[var(--border)]"
                        }`}
                      >
                        {IMAGE_TOOL_STATUS_LABEL[s]}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2.5 flex gap-2">
                    <label className="min-w-0 flex-1">
                      <span className="sr-only">Ghi chú cho {tool.name}</span>
                      <input
                        {...FIELDS.updateImageTool.note}
                        value={noteValue}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [tool.slug]: e.target.value }))
                        }
                        placeholder="Ghi chú: cài trên máy nào, dùng cho kênh nào…"
                        className="min-h-10 w-full rounded-xl bg-[var(--surface-2)] px-3 py-2 text-xs ring-1 ring-[var(--border)] outline-none placeholder:text-[var(--dim)] focus:ring-2 focus:ring-[#ec4899]"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={update.isPending || noteValue === savedNote}
                      onClick={() =>
                        update.mutate(
                          { slug: tool.slug, note: noteValue },
                          {
                            onSuccess: () =>
                              setNoteDrafts((prev) => {
                                const next = { ...prev };
                                delete next[tool.slug];
                                return next;
                              }),
                          },
                        )
                      }
                      className="min-h-10 shrink-0 rounded-xl bg-[#26324d] px-3 py-2 text-xs font-bold text-white transition active:scale-[0.98] disabled:opacity-40"
                    >
                      Lưu
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
