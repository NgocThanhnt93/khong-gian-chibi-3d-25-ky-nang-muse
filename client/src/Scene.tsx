import { useEffect, useRef, useState } from "react";
import { GROUPS, IMAGE_GROUP, SKILLS, TASK_GROUP, groupOf, type Skill, type SkillStatus } from "./data";

// A hand-rolled 3D diorama on a 2D canvas: an island office with five
// department clusters, each holding five chibi characters (one per skill),
// plus a sixth task-coordination room with a kanban board.
// Desks, rugs and the island are real projected 3D boxes/polygons sorted by
// depth; characters are billboards so their faces always greet the viewer.

interface Vec {
  x: number;
  y: number;
  z: number;
}

interface Projected {
  x: number;
  y: number;
  depth: number;
}

// Seven rooms on the island in three rows: the five skill departments,
// the task coordination room (group 6) in the middle, and the Facebook
// image workshop (group 7) front and centre.
const CLUSTER_CENTERS: Record<number, { x: number; z: number }> = {
  1: { x: -6.3, z: -5.0 },
  2: { x: 0, z: -5.3 },
  3: { x: 6.3, z: -5.0 },
  4: { x: -6.3, z: 0 },
  5: { x: 6.3, z: 0 },
  6: { x: 0, z: 0.2 },
  7: { x: 0, z: 5.1 },
};

export const TASK_ROOM_HIT = "__task_room__";
export const IMAGE_ROOM_HIT = "__image_room__";

const SEAT_OFFSETS = [
  { x: -1.65, z: -1.05 },
  { x: 0, z: -1.3 },
  { x: 1.65, z: -1.05 },
  { x: -0.9, z: 1.05 },
  { x: 0.9, z: 1.05 },
];

const HAIR = ["#5b3a29", "#2e2a4f", "#b5651d", "#e88ca0", "#3a7ca5", "#6d4c9f", "#274156", "#c94f6d"];
const SKIN = ["#ffe3c2", "#ffd9b3", "#f7c79b", "#ffe9d2"];

function seatOf(skill: Skill): { x: number; z: number } {
  const center = CLUSTER_CENTERS[skill.group] ?? { x: 0, z: 0 };
  const idx = SKILLS.filter((s) => s.group === skill.group).findIndex((s) => s.slug === skill.slug);
  const off = SEAT_OFFSETS[idx] ?? { x: 0, z: 0 };
  return { x: center.x + off.x, z: center.z + off.z };
}

function mix(hex: string, target: string, t: number): string {
  const parse = (h: string) => [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
  const a = parse(hex);
  const b = parse(target);
  const c = a.map((v, i) => Math.round(v + ((b[i] ?? v) - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

export interface SceneFocus {
  group: number;
  nonce: number;
}

interface SceneProps {
  selectedSlug: string;
  statuses: Record<string, SkillStatus>;
  focus: SceneFocus | null;
  onSelect: (skill: Skill) => void;
  onOpenTaskRoom: () => void;
  onOpenImageRoom: () => void;
}

export function Scene({ selectedSlug, statuses, focus, onSelect, onOpenTaskRoom, onOpenImageRoom }: SceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [spin, setSpin] = useState(true);
  const cam = useRef({ yaw: -0.18, pitch: 0.92, zoom: 1, targetYaw: null as number | null, targetZoom: null as number | null });
  const propsRef = useRef({ selectedSlug, statuses, focusGroup: null as number | null });
  propsRef.current = { selectedSlug, statuses, focusGroup: focus?.group ?? null };
  const hitRef = useRef<{ slug: string; x: number; y: number; r: number }[]>([]);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<{ moved: number; lastX: number; lastY: number; pinch: number; downAt: number }>({
    moved: 0,
    lastX: 0,
    lastY: 0,
    pinch: 0,
    downAt: 0,
  });
  const spinRef = useRef(spin);
  spinRef.current = spin;
  const lastTouchRef = useRef(0);

  // Fly the camera so the focused department faces the viewer.
  useEffect(() => {
    if (!focus) return;
    const center = CLUSTER_CENTERS[focus.group];
    if (!center) return;
    const desired = Math.atan2(center.x, center.z);
    const current = cam.current.yaw;
    let delta = desired - current;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    cam.current.targetYaw = current + delta;
    cam.current.targetZoom = 1.18;
    lastTouchRef.current = performance.now();
  }, [focus]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let w = 300;
    let h = 300;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(280, rect.width);
      h = Math.max(280, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const project = (p: Vec): Projected => {
      const { yaw, pitch, zoom } = cam.current;
      const scale = Math.min(w / 23.5, h / 17.8) * zoom;
      const x1 = p.x * Math.cos(yaw) - p.z * Math.sin(yaw);
      const z1 = p.x * Math.sin(yaw) + p.z * Math.cos(yaw);
      const y2 = p.y * Math.cos(pitch) - z1 * Math.sin(pitch);
      return { x: w / 2 + x1 * scale, y: h * 0.52 - y2 * scale, depth: z1 };
    };
    const scaleNow = () => Math.min(w / 23.5, h / 17.8) * cam.current.zoom;

    const poly = (pts: Projected[], fill: string, alpha = 1) => {
      if (pts.length < 3) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(pts[0]!.x, pts[0]!.y);
      for (const p of pts.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.restore();
    };

    const roundedRectPts = (cx: number, cz: number, hw: number, hd: number, r: number, y: number): Vec[] => {
      const pts: Vec[] = [];
      const corners = [
        { x: cx + hw - r, z: cz - hd + r, a0: -Math.PI / 2 },
        { x: cx + hw - r, z: cz + hd - r, a0: 0 },
        { x: cx - hw + r, z: cz + hd - r, a0: Math.PI / 2 },
        { x: cx - hw + r, z: cz - hd + r, a0: Math.PI },
      ];
      for (const c of corners) {
        for (let i = 0; i <= 4; i++) {
          const a = c.a0 + (i / 4) * (Math.PI / 2);
          pts.push({ x: c.x + Math.cos(a) * r, y, z: c.z + Math.sin(a) * r });
        }
      }
      return pts;
    };

    interface Drawable {
      depth: number;
      draw: () => void;
    }

    const drawBox = (
      list: Drawable[],
      cx: number,
      cz: number,
      hw: number,
      hd: number,
      height: number,
      baseY: number,
      top: string,
      side: string,
      alpha: number,
    ) => {
      const c = [
        { x: cx - hw, z: cz - hd },
        { x: cx + hw, z: cz - hd },
        { x: cx + hw, z: cz + hd },
        { x: cx - hw, z: cz + hd },
      ];
      const topPts = c.map((p) => project({ ...p, y: baseY + height }));
      const botPts = c.map((p) => project({ ...p, y: baseY }));
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        const face = [botPts[i]!, botPts[j]!, topPts[j]!, topPts[i]!];
        const depth = face.reduce((s, p) => s + p.depth, 0) / 4;
        const shade = i % 2 === 0 ? side : mix(side.startsWith("#") ? side : "#888888", "#000000", 0.14);
        list.push({ depth, draw: () => poly(face, shade, alpha) });
      }
      const topDepth = topPts.reduce((s, p) => s + p.depth, 0) / 4;
      list.push({ depth: topDepth + 0.001, draw: () => poly(topPts, top, alpha) });
    };

    const rr = (x: number, y: number, rw: number, rh: number, r: number) => {
      ctx.beginPath();
      ctx.roundRect(x, y, rw, rh, r);
    };

    const drawChibi = (skill: Skill, t: number) => {
      const group = groupOf(skill);
      const seat = seatOf(skill);
      const { selectedSlug: sel, statuses: st, focusGroup } = propsRef.current;
      const selected = skill.slug === sel;
      const dimmed = focusGroup !== null && skill.group !== focusGroup;
      const alpha = dimmed ? 0.4 : 1;
      const s = scaleNow();
      const bobAmp = reduced ? 0.01 : selected ? 0.16 : 0.05;
      const bob = Math.abs(Math.sin(t * (selected ? 5.2 : 2.1) + skill.n * 1.37)) * bobAmp;
      const base = project({ x: seat.x, y: 0.55 + bob, z: seat.z - 0.32 });
      const u = s * (selected ? 1.14 : 1); // unit
      ctx.save();
      ctx.globalAlpha = alpha;

      // soft shadow
      const shadow = project({ x: seat.x, y: 0.56, z: seat.z - 0.1 });
      ctx.beginPath();
      ctx.ellipse(shadow.x, shadow.y, u * 0.52, u * 0.16, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(38,50,77,0.16)";
      ctx.fill();

      // selection ring
      if (selected) {
        const ring = project({ x: seat.x, y: 0.57, z: seat.z });
        const pulse = 1 + Math.sin(t * 4) * 0.07;
        ctx.beginPath();
        ctx.ellipse(ring.x, ring.y, u * 0.95 * pulse, u * 0.3 * pulse, 0, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffc93c";
        ctx.lineWidth = Math.max(2.5, u * 0.09);
        ctx.stroke();
      }

      const cx = base.x;
      const headR = u * 0.46;
      const headY = base.y - u * 0.98;
      const hair = HAIR[skill.n % HAIR.length]!;
      const skin = SKIN[skill.n % SKIN.length]!;
      const style = skill.n % 4;

      // body (little outfit in department colour)
      ctx.beginPath();
      ctx.ellipse(cx, base.y - u * 0.28, u * 0.4, u * 0.42, 0, 0, Math.PI * 2);
      ctx.fillStyle = group.color;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx, base.y - u * 0.52, u * 0.17, u * 0.13, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#fffdf7";
      ctx.fill();
      // waving arm for the selected friend
      const wave = selected && !reduced ? Math.sin(t * 9) * 0.5 : 0.25;
      ctx.strokeStyle = group.deep;
      ctx.lineWidth = u * 0.15;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + u * 0.34, base.y - u * 0.42);
      ctx.lineTo(cx + u * (0.62 + wave * 0.18), base.y - u * (0.78 + Math.abs(wave) * 0.22));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + u * (0.62 + wave * 0.18), base.y - u * (0.78 + Math.abs(wave) * 0.22), u * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = skin;
      ctx.fill();
      ctx.strokeStyle = group.deep;
      ctx.beginPath();
      ctx.moveTo(cx - u * 0.34, base.y - u * 0.42);
      ctx.lineTo(cx - u * 0.52, base.y - u * 0.12);
      ctx.stroke();

      // head
      ctx.beginPath();
      ctx.arc(cx, headY, headR, 0, Math.PI * 2);
      ctx.fillStyle = skin;
      ctx.fill();
      // ears
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + dir * headR * 0.96, headY + headR * 0.08, headR * 0.2, 0, Math.PI * 2);
        ctx.fillStyle = skin;
        ctx.fill();
      }
      // hair by style
      ctx.fillStyle = hair;
      if (style === 0) {
        // cap fringe
        ctx.beginPath();
        ctx.arc(cx, headY - headR * 0.12, headR * 1.02, Math.PI * 1.02, Math.PI * 1.98);
        ctx.quadraticCurveTo(cx, headY - headR * 0.62, cx - headR * 1.02, headY - headR * 0.12);
        ctx.fill();
      } else if (style === 1) {
        // bun
        ctx.beginPath();
        ctx.arc(cx, headY - headR * 1.02, headR * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, headY - headR * 0.1, headR * 1.02, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(cx, headY - headR * 0.55, cx - headR * 1.02, headY - headR * 0.1);
        ctx.fill();
      } else if (style === 2) {
        // spiky tufts
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.ellipse(cx + i * headR * 0.38, headY - headR * (0.92 - Math.abs(i) * 0.1), headR * 0.26, headR * 0.42, i * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(cx, headY - headR * 0.18, headR * 1.0, Math.PI * 1.05, Math.PI * 1.95);
        ctx.quadraticCurveTo(cx, headY - headR * 0.7, cx - headR, headY - headR * 0.18);
        ctx.fill();
      } else {
        // bob sides
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(cx + dir * headR * 0.92, headY + headR * 0.18, headR * 0.3, headR * 0.72, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(cx, headY - headR * 0.12, headR * 1.03, Math.PI, Math.PI * 2);
        ctx.quadraticCurveTo(cx, headY - headR * 0.6, cx - headR * 1.03, headY - headR * 0.12);
        ctx.fill();
      }
      // bow for some
      if (skill.n % 4 === 1) {
        ctx.fillStyle = group.color;
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(cx + headR * 0.62 + dir * headR * 0.2, headY - headR * 0.92, headR * 0.24, headR * 0.15, dir * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(cx + headR * 0.62, headY - headR * 0.92, headR * 0.12, 0, Math.PI * 2);
        ctx.fillStyle = "#fffdf7";
        ctx.fill();
      }
      // face
      const blink = !reduced && Math.sin(t * 0.9 + skill.n * 2.3) > 0.985;
      ctx.fillStyle = "#26324d";
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + dir * headR * 0.36, headY + headR * 0.12, headR * 0.1, blink ? headR * 0.02 : headR * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!blink) {
          ctx.beginPath();
          ctx.arc(cx + dir * headR * 0.36 + headR * 0.035, headY + headR * 0.06, headR * 0.04, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.fillStyle = "#26324d";
        }
      }
      // blush + mouth
      ctx.fillStyle = "rgba(255,130,150,0.55)";
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(cx + dir * headR * 0.62, headY + headR * 0.38, headR * 0.17, headR * 0.1, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "#b5546a";
      ctx.lineWidth = Math.max(1.4, u * 0.045);
      ctx.beginPath();
      ctx.arc(cx, headY + headR * 0.34, headR * 0.16, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      // glasses for some
      if (skill.n % 5 === 0) {
        ctx.strokeStyle = "#26324d";
        ctx.lineWidth = Math.max(1.4, u * 0.05);
        for (const dir of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(cx + dir * headR * 0.36, headY + headR * 0.12, headR * 0.24, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(cx - headR * 0.12, headY + headR * 0.1);
        ctx.lineTo(cx + headR * 0.12, headY + headR * 0.1);
        ctx.stroke();
      }

      // status badge
      const status = st[skill.slug] ?? "chua";
      if (status !== "chua") {
        const bx = cx + headR * 0.95;
        const by = headY - headR * 0.85;
        ctx.beginPath();
        ctx.arc(bx, by, u * 0.21, 0, Math.PI * 2);
        ctx.fillStyle = status === "dang-dung" ? "#2fbf71" : "#ffc93c";
        ctx.fill();
        ctx.strokeStyle = "#fffdf7";
        ctx.lineWidth = Math.max(1.6, u * 0.05);
        ctx.stroke();
        ctx.strokeStyle = "#26324d";
        ctx.lineWidth = Math.max(1.8, u * 0.06);
        ctx.beginPath();
        ctx.moveTo(bx - u * 0.09, by);
        ctx.lineTo(bx - u * 0.02, by + u * 0.08);
        ctx.lineTo(bx + u * 0.11, by - u * 0.09);
        ctx.stroke();
      }

      // name pill for the selected friend
      if (selected) {
        const label = `${skill.n}. ${skill.name}`;
        ctx.font = `700 ${Math.max(11, u * 0.34)}px "Baloo 2", sans-serif`;
        const tw = ctx.measureText(label).width;
        const px = Math.min(Math.max(6, cx - tw / 2 - 10), Math.max(6, w - tw - 26));
        const py = headY - headR - u * 0.62;
        rr(px, py, tw + 20, u * 0.52, u * 0.26);
        ctx.fillStyle = "#26324d";
        ctx.fill();
        ctx.fillStyle = "#fffdf7";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, px + tw / 2 + 10, py + u * 0.27);
      }
      ctx.restore();

      hitRef.current.push({ slug: skill.slug, x: cx, y: headY + u * 0.2, r: Math.max(22, u * 0.85) });
    };

    const drawDesk = (skill: Skill, list: Drawable[]) => {
      const group = groupOf(skill);
      const seat = seatOf(skill);
      const { focusGroup } = propsRef.current;
      const alpha = focusGroup !== null && skill.group !== focusGroup ? 0.4 : 1;
      drawBox(list, seat.x, seat.z + 0.28, 0.62, 0.34, 0.42, 0.55, "#fffdf7", mix(group.color, "#ffffff", 0.55), alpha);
      // monitor as a billboard standing on the desk
      const anchor = project({ x: seat.x, y: 0.97, z: seat.z + 0.3 });
      list.push({
        depth: anchor.depth + 0.02,
        draw: () => {
          const s = scaleNow();
          ctx.save();
          ctx.globalAlpha = alpha;
          const mw = s * 0.78;
          const mh = s * 0.56;
          ctx.fillStyle = "#26324d";
          ctx.fillRect(anchor.x - s * 0.05, anchor.y - s * 0.12, s * 0.1, s * 0.14);
          rr(anchor.x - mw / 2, anchor.y - mh - s * 0.1, mw, mh, s * 0.09);
          ctx.fillStyle = "#26324d";
          ctx.fill();
          rr(anchor.x - mw / 2 + s * 0.05, anchor.y - mh - s * 0.05, mw - s * 0.1, mh - s * 0.1, s * 0.06);
          ctx.fillStyle = group.soft;
          ctx.fill();
          ctx.fillStyle = group.deep;
          ctx.font = `800 ${Math.max(10, s * 0.3)}px "Baloo 2", sans-serif`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(skill.n), anchor.x, anchor.y - mh / 2 - s * 0.08);
          ctx.restore();
        },
      });
    };

    const drawTree = (x: number, z: number, size: number, list: Drawable[]) => {
      const base = project({ x, y: 0.55, z });
      list.push({
        depth: base.depth,
        draw: () => {
          const s = scaleNow() * size;
          ctx.fillStyle = "#a9744f";
          ctx.fillRect(base.x - s * 0.07, base.y - s * 0.5, s * 0.14, s * 0.5);
          for (const [dx, dy, r, col] of [
            [0, -0.95, 0.52, "#57c785"],
            [-0.34, -0.7, 0.38, "#7ad79e"],
            [0.34, -0.7, 0.38, "#43b572"],
          ] as const) {
            ctx.beginPath();
            ctx.arc(base.x + dx * s, base.y + dy * s, r * s, 0, Math.PI * 2);
            ctx.fillStyle = col;
            ctx.fill();
          }
          ctx.fillStyle = "#ff8fab";
          for (const [dx, dy] of [[-0.2, -1.05], [0.25, -0.85], [0, -0.65]] as const) {
            ctx.beginPath();
            ctx.arc(base.x + dx * s, base.y + dy * s, s * 0.07, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      });
    };

    const frame = (now: number) => {
      const t = now / 1000;
      // camera easing / auto-spin
      const c = cam.current;
      if (c.targetYaw !== null) {
        c.yaw += (c.targetYaw - c.yaw) * 0.07;
        if (Math.abs(c.targetYaw - c.yaw) < 0.002) c.targetYaw = null;
      } else if (spinRef.current && !reduced && now - lastTouchRef.current > 3500) {
        c.yaw += 0.0016;
      }
      if (c.targetZoom !== null) {
        c.zoom += (c.targetZoom - c.zoom) * 0.08;
        if (Math.abs(c.targetZoom - c.zoom) < 0.004) c.targetZoom = null;
      }

      ctx.clearRect(0, 0, w, h);
      hitRef.current = [];
      const { focusGroup } = propsRef.current;

      // drifting clouds behind the island
      ctx.save();
      for (let i = 0; i < 5; i++) {
        const cxp = ((i * 0.23 + t * 0.006 * (i % 2 ? 1 : -1)) % 1.2) * w;
        const cyp = h * (0.06 + (i % 3) * 0.07);
        const r = 16 + (i % 3) * 7;
        ctx.fillStyle = "rgba(255,255,255,0.75)";
        for (const [dx, dy, rr2] of [[0, 0, r], [r * 0.9, r * 0.15, r * 0.75], [-r * 0.9, r * 0.18, r * 0.7]] as const) {
          ctx.beginPath();
          ctx.arc(cxp + dx, cyp + dy, rr2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // island: side skirt + grassy top
      const skirtTop = roundedRectPts(0, 0, 9.6, 8.0, 2.6, 0.55).map(project);
      const skirtBot = roundedRectPts(0, 0, 8.7, 7.1, 2.4, -1.5).map(project);
      poly([...skirtTop, ...[...skirtBot].reverse()], "#e8b07d");
      poly(skirtTop, "#a8e6b0");
      const inner = roundedRectPts(0, 0, 9.15, 7.55, 2.4, 0.56).map(project);
      poly(inner, "#bdf0c2");

      const list: Drawable[] = [];

      // department rugs + signs
      for (const group of [...GROUPS, TASK_GROUP, IMAGE_GROUP]) {
        const center = CLUSTER_CENTERS[group.id]!;
        const alpha = focusGroup !== null && focusGroup !== group.id ? 0.35 : 1;
        const rug = roundedRectPts(center.x, center.z, 2.55, 2.15, 0.9, 0.58).map(project);
        const depth = rug.reduce((s2, p) => s2 + p.depth, 0) / rug.length;
        list.push({
          depth: depth - 0.5,
          draw: () => {
            poly(rug, group.soft, alpha);
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.moveTo(rug[0]!.x, rug[0]!.y);
            for (const p of rug.slice(1)) ctx.lineTo(p.x, p.y);
            ctx.closePath();
            ctx.strokeStyle = group.color;
            ctx.lineWidth = 2.5;
            ctx.setLineDash([7, 6]);
            ctx.stroke();
            ctx.restore();
          },
        });
        // sign post at the back of the rug
        const signBase = project({ x: center.x - 2.15, y: 0.58, z: center.z - 1.85 });
        list.push({
          depth: signBase.depth,
          draw: () => {
            const s = scaleNow();
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = "#a9744f";
            ctx.lineWidth = Math.max(2.5, s * 0.09);
            ctx.beginPath();
            ctx.moveTo(signBase.x, signBase.y);
            ctx.lineTo(signBase.x, signBase.y - s * 1.5);
            ctx.stroke();
            ctx.font = `800 ${Math.max(10.5, s * 0.36)}px "Baloo 2", sans-serif`;
            const label = group.short;
            const tw = ctx.measureText(label).width;
            rr(signBase.x - tw / 2 - 11, signBase.y - s * 2.12, tw + 22, s * 0.62, s * 0.31);
            ctx.fillStyle = group.color;
            ctx.fill();
            ctx.strokeStyle = "#fffdf7";
            ctx.lineWidth = 2.5;
            ctx.stroke();
            ctx.fillStyle = "#ffffff";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(label, signBase.x, signBase.y - s * 1.8);
            ctx.restore();
          },
        });
      }

      drawTree(-9.0, -2.6, 0.95, list);
      drawTree(9.0, -2.6, 0.85, list);
      drawTree(-9.0, 2.9, 0.8, list);
      drawTree(9.0, 2.9, 0.95, list);
      drawTree(-6.6, 6.6, 0.9, list);
      drawTree(6.6, 6.6, 0.9, list);

      // Task coordination room: a wide desk, a kanban board with the four
      // columns, and two coordinator chibis. Tapping it opens the board.
      {
        const center = CLUSTER_CENTERS[TASK_GROUP.id]!;
        const alpha = focusGroup !== null && focusGroup !== TASK_GROUP.id ? 0.4 : 1;
        drawBox(list, center.x, center.z + 0.55, 1.95, 0.72, 0.5, 0.55, "#fffdf7", mix(TASK_GROUP.color, "#ffffff", 0.55), alpha);
        const boardAnchor = project({ x: center.x, y: 0.58, z: center.z - 1.55 });
        list.push({
          depth: boardAnchor.depth,
          draw: () => {
            const s = scaleNow();
            ctx.save();
            ctx.globalAlpha = alpha;
            // posts
            ctx.strokeStyle = "#a9744f";
            ctx.lineWidth = Math.max(3, s * 0.11);
            for (const dir of [-1, 1]) {
              ctx.beginPath();
              ctx.moveTo(boardAnchor.x + dir * s * 1.55, boardAnchor.y);
              ctx.lineTo(boardAnchor.x + dir * s * 1.55, boardAnchor.y - s * 2.5);
              ctx.stroke();
            }
            // board panel
            const bw = s * 3.7;
            const bh = s * 2.05;
            const bx = boardAnchor.x - bw / 2;
            const by = boardAnchor.y - s * 2.75;
            rr(bx, by, bw, bh, s * 0.18);
            ctx.fillStyle = "#26324d";
            ctx.fill();
            rr(bx + s * 0.09, by + s * 0.09, bw - s * 0.18, bh - s * 0.18, s * 0.13);
            ctx.fillStyle = "#fffdf7";
            ctx.fill();
            // four kanban columns with sticky-note dots
            const colColors = ["#3b82f6", "#f59e0b", "#8b5cf6", "#2fbf71"];
            const colW = (bw - s * 0.5) / 4;
            colColors.forEach((col, i) => {
              const cx0 = bx + s * 0.25 + i * colW;
              rr(cx0, by + s * 0.24, colW - s * 0.14, s * 0.3, s * 0.12);
              ctx.fillStyle = col;
              ctx.fill();
              for (let r2 = 0; r2 < 3 - (i % 2); r2++) {
                rr(cx0, by + s * (0.68 + r2 * 0.42), colW - s * 0.14, s * 0.32, s * 0.09);
                ctx.fillStyle = mix(col, "#ffffff", 0.72);
                ctx.fill();
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.arc(cx0 + s * 0.16, by + s * (0.84 + r2 * 0.42), s * 0.06, 0, Math.PI * 2);
                ctx.fill();
              }
            });
            ctx.restore();
            hitRef.current.push({
              slug: TASK_ROOM_HIT,
              x: boardAnchor.x,
              y: by + bh / 2,
              r: Math.max(34, s * 1.9),
            });
          },
        });
        // coordinator chibis flanking the desk, one holding a clipboard
        const drawCoordinator = (x: number, z: number, hairColor: string, clipboard: boolean) => {
          const anchor = project({ x, y: 0.55, z });
          list.push({
            depth: anchor.depth + 0.01,
            draw: () => {
              const s = scaleNow();
              const bob = reduced ? 0 : Math.abs(Math.sin(t * 2.4 + x)) * 0.05;
              const base = project({ x, y: 0.55 + bob, z });
              ctx.save();
              ctx.globalAlpha = alpha;
              ctx.beginPath();
              ctx.ellipse(anchor.x, anchor.y, s * 0.5, s * 0.15, 0, 0, Math.PI * 2);
              ctx.fillStyle = "rgba(38,50,77,0.16)";
              ctx.fill();
              const cx = base.x;
              const headR = s * 0.46;
              const headY = base.y - s * 0.98;
              ctx.beginPath();
              ctx.ellipse(cx, base.y - s * 0.28, s * 0.4, s * 0.42, 0, 0, Math.PI * 2);
              ctx.fillStyle = TASK_GROUP.color;
              ctx.fill();
              ctx.beginPath();
              ctx.ellipse(cx, base.y - s * 0.52, s * 0.17, s * 0.13, 0, 0, Math.PI * 2);
              ctx.fillStyle = "#fffdf7";
              ctx.fill();
              // arms
              ctx.strokeStyle = TASK_GROUP.deep;
              ctx.lineWidth = s * 0.15;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(cx - s * 0.34, base.y - s * 0.42);
              ctx.lineTo(cx - s * 0.55, base.y - s * 0.75);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(cx + s * 0.34, base.y - s * 0.42);
              ctx.lineTo(cx + s * 0.52, base.y - s * 0.18);
              ctx.stroke();
              if (clipboard) {
                rr(cx - s * 0.85, base.y - s * 1.05, s * 0.52, s * 0.66, s * 0.08);
                ctx.fillStyle = "#fffdf7";
                ctx.fill();
                ctx.strokeStyle = TASK_GROUP.deep;
                ctx.lineWidth = Math.max(1.6, s * 0.05);
                ctx.stroke();
                ctx.strokeStyle = "#3b82f6";
                for (let i = 0; i < 3; i++) {
                  ctx.beginPath();
                  ctx.moveTo(cx - s * 0.74, base.y - s * (0.88 - i * 0.18));
                  ctx.lineTo(cx - s * 0.45, base.y - s * (0.88 - i * 0.18));
                  ctx.stroke();
                }
              }
              // head + bun + face
              ctx.beginPath();
              ctx.arc(cx, headY, headR, 0, Math.PI * 2);
              ctx.fillStyle = "#ffe3c2";
              ctx.fill();
              ctx.fillStyle = hairColor;
              ctx.beginPath();
              ctx.arc(cx, headY - headR * 1.02, headR * 0.42, 0, Math.PI * 2);
              ctx.fill();
              ctx.beginPath();
              ctx.arc(cx, headY - headR * 0.1, headR * 1.02, Math.PI, Math.PI * 2);
              ctx.quadraticCurveTo(cx, headY - headR * 0.55, cx - headR * 1.02, headY - headR * 0.1);
              ctx.fill();
              ctx.fillStyle = "#26324d";
              for (const dir of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(cx + dir * headR * 0.36, headY + headR * 0.12, headR * 0.1, headR * 0.15, 0, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = "rgba(255,130,150,0.55)";
              for (const dir of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(cx + dir * headR * 0.62, headY + headR * 0.38, headR * 0.17, headR * 0.1, 0, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.strokeStyle = "#b5546a";
              ctx.lineWidth = Math.max(1.4, s * 0.045);
              ctx.beginPath();
              ctx.arc(cx, headY + headR * 0.34, headR * 0.16, Math.PI * 0.15, Math.PI * 0.85);
              ctx.stroke();
              ctx.restore();
              hitRef.current.push({ slug: TASK_ROOM_HIT, x: cx, y: headY + s * 0.2, r: Math.max(24, s * 0.9) });
            },
          });
        };
        drawCoordinator(center.x - 1.55, center.z + 0.35, "#2e2a4f", true);
        drawCoordinator(center.x + 1.55, center.z + 0.35, "#b5651d", false);
      }

      // Facebook image workshop: a photo-studio set with a poster backdrop,
      // two softbox lights, a camera on a tripod and two photographer
      // chibis. Tapping it opens the workshop room.
      {
        const center = CLUSTER_CENTERS[IMAGE_GROUP.id]!;
        const alpha = focusGroup !== null && focusGroup !== IMAGE_GROUP.id ? 0.4 : 1;
        const backdropAnchor = project({ x: center.x, y: 0.58, z: center.z - 1.5 });
        list.push({
          depth: backdropAnchor.depth,
          draw: () => {
            const s = scaleNow();
            ctx.save();
            ctx.globalAlpha = alpha;
            // backdrop posts + poster panel
            ctx.strokeStyle = "#a9744f";
            ctx.lineWidth = Math.max(3, s * 0.11);
            for (const dir of [-1, 1]) {
              ctx.beginPath();
              ctx.moveTo(backdropAnchor.x + dir * s * 1.5, backdropAnchor.y);
              ctx.lineTo(backdropAnchor.x + dir * s * 1.5, backdropAnchor.y - s * 2.6);
              ctx.stroke();
            }
            const bw = s * 3.4;
            const bh = s * 2.3;
            const bx = backdropAnchor.x - bw / 2;
            const by = backdropAnchor.y - s * 2.85;
            rr(bx, by, bw, bh, s * 0.16);
            ctx.fillStyle = "#26324d";
            ctx.fill();
            rr(bx + s * 0.09, by + s * 0.09, bw - s * 0.18, bh - s * 0.18, s * 0.12);
            ctx.fillStyle = "#fdf2f8";
            ctx.fill();
            // poster art: sun, hills, headline bars
            ctx.save();
            rr(bx + s * 0.09, by + s * 0.09, bw - s * 0.18, bh - s * 0.18, s * 0.12);
            ctx.clip();
            ctx.beginPath();
            ctx.arc(bx + bw * 0.76, by + bh * 0.3, s * 0.34, 0, Math.PI * 2);
            ctx.fillStyle = "#ffc93c";
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(bx, by + bh * 0.78);
            ctx.quadraticCurveTo(bx + bw * 0.3, by + bh * 0.42, bx + bw * 0.58, by + bh * 0.72);
            ctx.quadraticCurveTo(bx + bw * 0.82, by + bh * 0.5, bx + bw, by + bh * 0.7);
            ctx.lineTo(bx + bw, by + bh);
            ctx.lineTo(bx, by + bh);
            ctx.closePath();
            ctx.fillStyle = "#57c785";
            ctx.fill();
            ctx.fillStyle = "#be185d";
            rr(bx + s * 0.32, by + s * 0.34, bw * 0.44, s * 0.3, s * 0.12);
            ctx.fill();
            ctx.fillStyle = "#ec4899";
            rr(bx + s * 0.32, by + s * 0.78, bw * 0.3, s * 0.2, s * 0.09);
            ctx.fill();
            ctx.restore();
            // softbox lights on stands
            for (const dir of [-1, 1]) {
              const lx = backdropAnchor.x + dir * s * 2.15;
              ctx.strokeStyle = "#26324d";
              ctx.lineWidth = Math.max(2.5, s * 0.08);
              ctx.beginPath();
              ctx.moveTo(lx, backdropAnchor.y + s * 0.55);
              ctx.lineTo(lx, backdropAnchor.y - s * 1.35);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(lx, backdropAnchor.y + s * 0.55);
              ctx.lineTo(lx - s * 0.3, backdropAnchor.y + s * 0.95);
              ctx.moveTo(lx, backdropAnchor.y + s * 0.55);
              ctx.lineTo(lx + s * 0.3, backdropAnchor.y + s * 0.95);
              ctx.stroke();
              rr(lx - s * 0.34, backdropAnchor.y - s * 1.95, s * 0.68, s * 0.62, s * 0.1);
              ctx.fillStyle = "#26324d";
              ctx.fill();
              rr(lx - s * 0.26, backdropAnchor.y - s * 1.87, s * 0.52, s * 0.46, s * 0.07);
              ctx.fillStyle = "#fff7cc";
              ctx.fill();
            }
            ctx.restore();
            hitRef.current.push({
              slug: IMAGE_ROOM_HIT,
              x: backdropAnchor.x,
              y: by + bh / 2,
              r: Math.max(36, s * 1.9),
            });
          },
        });
        // camera on a tripod in front of the backdrop
        const camAnchor = project({ x: center.x, y: 0.55, z: center.z + 0.9 });
        list.push({
          depth: camAnchor.depth + 0.02,
          draw: () => {
            const s = scaleNow();
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.strokeStyle = "#26324d";
            ctx.lineWidth = Math.max(2.5, s * 0.08);
            ctx.lineCap = "round";
            for (const dir of [-1, 0, 1]) {
              ctx.beginPath();
              ctx.moveTo(camAnchor.x, camAnchor.y - s * 0.85);
              ctx.lineTo(camAnchor.x + dir * s * 0.42, camAnchor.y);
              ctx.stroke();
            }
            rr(camAnchor.x - s * 0.42, camAnchor.y - s * 1.45, s * 0.84, s * 0.62, s * 0.12);
            ctx.fillStyle = "#26324d";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(camAnchor.x, camAnchor.y - s * 1.14, s * 0.22, 0, Math.PI * 2);
            ctx.fillStyle = "#ec4899";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(camAnchor.x, camAnchor.y - s * 1.14, s * 0.12, 0, Math.PI * 2);
            ctx.fillStyle = "#bfe6ff";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(camAnchor.x + s * 0.3, camAnchor.y - s * 1.34, s * 0.06, 0, Math.PI * 2);
            ctx.fillStyle = "#ffc93c";
            ctx.fill();
            ctx.restore();
            hitRef.current.push({
              slug: IMAGE_ROOM_HIT,
              x: camAnchor.x,
              y: camAnchor.y - s * 1.1,
              r: Math.max(26, s * 0.85),
            });
          },
        });
        // photographer chibis flanking the camera
        const drawPhotographer = (x: number, z: number, hairColor: string, holdingCamera: boolean) => {
          const anchor = project({ x, y: 0.55, z });
          list.push({
            depth: anchor.depth + 0.01,
            draw: () => {
              const s = scaleNow();
              const bob = reduced ? 0 : Math.abs(Math.sin(t * 2.6 + x * 2)) * 0.05;
              const base = project({ x, y: 0.55 + bob, z });
              ctx.save();
              ctx.globalAlpha = alpha;
              ctx.beginPath();
              ctx.ellipse(anchor.x, anchor.y, s * 0.5, s * 0.15, 0, 0, Math.PI * 2);
              ctx.fillStyle = "rgba(38,50,77,0.16)";
              ctx.fill();
              const cx = base.x;
              const headR = s * 0.46;
              const headY = base.y - s * 0.98;
              ctx.beginPath();
              ctx.ellipse(cx, base.y - s * 0.28, s * 0.4, s * 0.42, 0, 0, Math.PI * 2);
              ctx.fillStyle = IMAGE_GROUP.color;
              ctx.fill();
              ctx.beginPath();
              ctx.ellipse(cx, base.y - s * 0.52, s * 0.17, s * 0.13, 0, 0, Math.PI * 2);
              ctx.fillStyle = "#fffdf7";
              ctx.fill();
              ctx.strokeStyle = IMAGE_GROUP.deep;
              ctx.lineWidth = s * 0.15;
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(cx - s * 0.34, base.y - s * 0.42);
              ctx.lineTo(cx - s * 0.55, base.y - s * 0.8);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(cx + s * 0.34, base.y - s * 0.42);
              ctx.lineTo(cx + s * 0.55, base.y - s * 0.8);
              ctx.stroke();
              if (holdingCamera) {
                rr(cx - s * 0.34, base.y - s * 1.12, s * 0.68, s * 0.46, s * 0.1);
                ctx.fillStyle = "#26324d";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(cx, base.y - s * 0.89, s * 0.15, 0, Math.PI * 2);
                ctx.fillStyle = "#bfe6ff";
                ctx.fill();
              }
              ctx.beginPath();
              ctx.arc(cx, headY, headR, 0, Math.PI * 2);
              ctx.fillStyle = "#ffe3c2";
              ctx.fill();
              ctx.fillStyle = hairColor;
              ctx.beginPath();
              ctx.arc(cx, headY - headR * 0.1, headR * 1.02, Math.PI, Math.PI * 2);
              ctx.quadraticCurveTo(cx, headY - headR * 0.55, cx - headR * 1.02, headY - headR * 0.1);
              ctx.fill();
              // pink cap brim
              ctx.beginPath();
              ctx.ellipse(cx, headY - headR * 0.62, headR * 1.05, headR * 0.3, 0, Math.PI, Math.PI * 2);
              ctx.fillStyle = IMAGE_GROUP.color;
              ctx.fill();
              ctx.fillStyle = "#26324d";
              for (const dir of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(cx + dir * headR * 0.36, headY + headR * 0.12, headR * 0.1, headR * 0.15, 0, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = "rgba(255,130,150,0.55)";
              for (const dir of [-1, 1]) {
                ctx.beginPath();
                ctx.ellipse(cx + dir * headR * 0.62, headY + headR * 0.38, headR * 0.17, headR * 0.1, 0, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.strokeStyle = "#b5546a";
              ctx.lineWidth = Math.max(1.4, s * 0.045);
              ctx.beginPath();
              ctx.arc(cx, headY + headR * 0.34, headR * 0.16, Math.PI * 0.15, Math.PI * 0.85);
              ctx.stroke();
              ctx.restore();
              hitRef.current.push({ slug: IMAGE_ROOM_HIT, x: cx, y: headY + s * 0.2, r: Math.max(24, s * 0.9) });
            },
          });
        };
        drawPhotographer(center.x - 1.6, center.z + 0.55, "#5b3a29", true);
        drawPhotographer(center.x + 1.6, center.z + 0.55, "#e88ca0", false);
      }

      for (const skill of SKILLS) {
        drawDesk(skill, list);
        const seat = seatOf(skill);
        const anchor = project({ x: seat.x, y: 0.55, z: seat.z - 0.32 });
        list.push({ depth: anchor.depth + 0.01, draw: () => drawChibi(skill, t) });
      }

      list.sort((a, b) => a.depth - b.depth);
      for (const item of list) item.draw();

      // floating sparkles
      if (!reduced) {
        ctx.save();
        for (let i = 0; i < 14; i++) {
          const sx = ((i * 137.5) % 100) / 100 * w;
          const sy = ((i * 89.3 + t * 14 * (1 + (i % 3) * 0.4)) % (h * 0.85));
          const r = 2 + (i % 3);
          ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 2 + i);
          ctx.fillStyle = "#ffc93c";
          ctx.beginPath();
          ctx.moveTo(sx, sy - r * 2);
          ctx.quadraticCurveTo(sx, sy, sx + r * 2, sy);
          ctx.quadraticCurveTo(sx, sy, sx, sy + r * 2);
          ctx.quadraticCurveTo(sx, sy, sx - r * 2, sy);
          ctx.quadraticCurveTo(sx, sy, sx, sy - r * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragRef.current = { moved: 0, lastX: e.clientX, lastY: e.clientY, pinch: 0, downAt: performance.now() };
    cam.current.targetYaw = null;
    cam.current.targetZoom = null;
    lastTouchRef.current = performance.now();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastTouchRef.current = performance.now();
    const d = dragRef.current;
    if (pointers.current.size === 2) {
      const pts = [...pointers.current.values()];
      const dist = Math.hypot(pts[0]!.x - pts[1]!.x, pts[0]!.y - pts[1]!.y);
      if (d.pinch > 0) {
        cam.current.zoom = Math.min(2.1, Math.max(0.62, cam.current.zoom * (dist / d.pinch)));
      }
      d.pinch = dist;
      d.moved += 10;
      return;
    }
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    d.moved += Math.abs(dx) + Math.abs(dy);
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    cam.current.yaw += dx * 0.008;
    cam.current.pitch = Math.min(1.18, Math.max(0.5, cam.current.pitch + dy * 0.004));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointers.current.delete(e.pointerId);
    lastTouchRef.current = performance.now();
    const d = dragRef.current;
    if (d.moved < 7 && performance.now() - d.downAt < 450) {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      let best: { slug: string; dist: number } | null = null;
      for (const hit of hitRef.current) {
        const dist = Math.hypot(hit.x - x, hit.y - y);
        if (dist < hit.r && (!best || dist < best.dist)) best = { slug: hit.slug, dist };
      }
      if (best) {
        if (best.slug === TASK_ROOM_HIT) {
          onOpenTaskRoom();
          return;
        }
        if (best.slug === IMAGE_ROOM_HIT) {
          onOpenImageRoom();
          return;
        }
        const skill = SKILLS.find((s) => s.slug === best!.slug);
        if (skill) onSelect(skill);
      }
    }
  };

  const nudge = (dyaw: number) => {
    cam.current.targetYaw = cam.current.yaw + dyaw;
    lastTouchRef.current = performance.now();
  };
  const zoomBy = (f: number) => {
    cam.current.targetZoom = Math.min(2.1, Math.max(0.62, cam.current.zoom * f));
    lastTouchRef.current = performance.now();
  };
  const reset = () => {
    cam.current.targetYaw = -0.18;
    cam.current.targetZoom = 1;
    cam.current.pitch = 0.92;
    lastTouchRef.current = performance.now();
  };

  const btn =
    "flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#26324d] shadow-md ring-1 ring-black/5 backdrop-blur transition active:scale-95";

  return (
    <div ref={wrapRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Không gian làm việc chibi 3D: 25 nhân vật kỹ năng ở 5 phòng ban, phòng Quản lý giao việc ở giữa và Xưởng hình Facebook phía trước. Kéo để xoay, chạm vào nhân vật để xem kỹ năng, chạm bảng kanban để mở phòng giao việc, chạm studio hồng để mở xưởng hình, hoặc chọn từ danh sách bên dưới."
        className="block touch-none select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => pointers.current.clear()}
        onWheel={(e) => zoomBy(e.deltaY < 0 ? 1.1 : 0.9)}
      />
      <p className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/80 px-3 py-1 text-xs font-semibold text-[#26324d] shadow-sm backdrop-blur">
        Kéo để xoay · chạm nhân vật
      </p>
      <button
        type="button"
        aria-label={spin ? "Tắt tự xoay" : "Bật tự xoay"}
        aria-pressed={spin}
        onClick={() => setSpin((v) => !v)}
        className="absolute right-3 top-3 flex h-9 items-center gap-1.5 rounded-full bg-white/90 px-3 text-xs font-bold text-[#26324d] shadow-md ring-1 ring-black/5 backdrop-blur transition active:scale-95"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path d="M21 12a9 9 0 1 1-2.64-6.36" />
          <path d="M21 3v6h-6" />
        </svg>
        Tự xoay {spin ? "bật" : "tắt"}
      </button>
      <div className="absolute bottom-3 left-3 flex gap-2">
        <button type="button" aria-label="Xoay sang trái" className={btn} onClick={() => nudge(-0.55)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <button type="button" aria-label="Xoay sang phải" className={btn} onClick={() => nudge(0.55)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
      <div className="absolute bottom-3 right-3 flex gap-2">
        <button type="button" aria-label="Thu nhỏ" className={btn} onClick={() => zoomBy(0.82)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
        </button>
        <button type="button" aria-label="Phóng to" className={btn} onClick={() => zoomBy(1.22)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        </button>
        <button type="button" aria-label="Đặt lại góc nhìn" className={btn} onClick={reset}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /></svg>
        </button>
      </div>
    </div>
  );
}
