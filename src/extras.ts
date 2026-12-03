// 양말·신발·소품 그리기
import type { Acc, FrameColor, Shoes, Socks, View } from "./types";
import type { M } from "./body";
import { armPts, legPts } from "./body";
import { ellipse, lerp, line, mirror, range, smooth, tint } from "./draw";
import type { Pt, Shape } from "./draw";

const solid = (c: string, sw = 0.9): Omit<Shape, "d"> => ({ fill: c, stroke: tint(c, -0.35), sw, shade: true });

// ───────── 양말 ─────────
export function drawSocks(m: M, view: View, s: Socks): Shape[] {
  const F = m.frame;
  const topY = {
    ankle: m.ankleY - 1.5,
    crew: lerp(m.kneeY, m.ankleY, 0.62),
    knee: m.kneeY - 2,
    thigh: lerp(m.crotchY, m.kneeY, 0.4),
    full: m.crotchY - 6,
  }[s.length];
  const st: Shape = { d: "", fill: s.color, stroke: tint(s.color, -0.25), sw: 0.7, shade: true };
  if (s.type === "stockings") st.opacity = 0.55;
  const out: Shape[] = [];
  if (view === "side") {
    const ys = range(topY, m.ankleY, 2.5);
    const toeX = 9 + m.h * 0.035;
    const pts: Pt[] = [
      ...ys.map((y) => [m.sideFront(y) + 0.25, y] as Pt),
      [m.sideFront(m.ankleY) + 1.6, m.h - 4], [toeX + 0.2, m.h - 1.5], [toeX - 0.3, m.h + 0.1, 1], [-4.6, m.h + 0.1, 1], [-4.4, m.h - 3.5],
      ...[...ys].reverse().map((y) => [-(m.sideBack(y) + 0.25), y] as Pt),
    ];
    out.push({ ...st, d: smooth(F, pts) });
  } else {
    for (const sd of [1, -1]) {
      if (s.length === "full") {
        out.push({ ...st, d: smooth(F, legPts(m, sd, topY, m.ankleY + 0.5, () => 0.2)) });
      } else {
        out.push({ ...st, d: smooth(F, legPts(m, sd, topY, m.ankleY + 0.5, () => 0.25)) });
      }
      const fx = sd * (m.legCenter(m.ankleY) + 0.6);
      out.push({ ...st, d: smooth(F, [[fx - 2.8, m.ankleY - 0.5], [fx + 2.8, m.ankleY - 0.5], [fx + 3.8, m.h - 1.5], [fx + 3.4, m.h + 0.1, 1], [fx - 3.4, m.h + 0.1, 1], [fx - 3.8, m.h - 1.5]]) });
      if (s.type === "socks") out.push({ d: line(F, [[sd * (m.legCenter(topY) - m.legHalf(topY)), topY + 1.2], [sd * (m.legCenter(topY) + m.legHalf(topY)), topY + 1.2]]), fill: "none", stroke: tint(s.color, -0.2), sw: 0.8 });
    }
    if (s.length === "full") out.push({ ...st, d: smooth(F, mirror([[m.torsoHalf(topY), topY], [m.torsoHalf(m.crotchY - 1), m.crotchY - 1], [0.5, m.crotchY + 1.5, 1]])) });
  }
  return out;
}

// ───────── 신발 ─────────
export function drawShoes(m: M, view: View, s: Shoes): Shape[] {
  const F = m.frame;
  const c = s.color;
  const out: Shape[] = [];
  const k = s.shoeKind;
  const sole = k === "walker" || k === "rain" ? 1.6 : k === "sneakers" || k === "highTop" ? 1.3 : k === "crocs" ? 1.5 : 0.6;
  const heel = k === "heels" ? 6 : k === "longBoots" ? 2.5 : k === "dress" ? 1.5 : 0;
  const shaftY = {
    sneakers: m.ankleY + 0.5, highTop: m.ankleY - 4, dress: m.ankleY + 1.2, heels: m.ankleY + 1.8, walker: m.ankleY - 7,
    longBoots: m.kneeY - 1, rain: lerp(m.kneeY, m.ankleY, 0.35), sandals: m.ankleY + 1, slippers: m.h - 3, crocs: m.ankleY + 0.8,
  }[k];
  const soleC = k === "sneakers" || k === "highTop" ? "#f5f3ef" : k === "crocs" ? c : tint(c, -0.45);
  const yb = m.h + sole; // 바닥 (신발 밑창 두께만큼 발이 올라간 것처럼 아래로)

  if (view === "side") {
    const toeX = 9 + m.h * 0.035 + (k === "walker" || k === "rain" || k === "crocs" ? 1.6 : 0.8) + (k === "dress" || k === "heels" ? 1.2 : 0);
    const shaftHalfF = (y: number) => m.sideFront(Math.min(y, m.ankleY)) + (k === "rain" ? 2 : 0.8);
    const shaftHalfB = (y: number) => m.sideBack(Math.min(y, m.ankleY)) + (k === "rain" ? 2 : 0.8);
    const ys = range(shaftY, m.ankleY, 2.5);
    let upper: Pt[];
    if (k === "slippers" || k === "sandals") {
      upper = [[m.sideFront(m.ankleY) + 2.2, m.h - 3.5], [toeX, m.h - 1.4], [toeX, yb - sole, 1], [-4.8, yb - sole, 1], [-4.6, m.h - 1.2, 1], [k === "sandals" ? -3.2 : 1, m.h - 2.6]];
    } else {
      upper = [
        ...ys.map((y) => [shaftHalfF(y), y] as Pt),
        [m.sideFront(m.ankleY) + 2.4, m.h - 4.2], [toeX - 1, m.h - 2.8], [toeX, m.h - 1.2],
        [toeX, yb - sole - (heel ? heel * 0.15 : 0), 1], [heel ? -1 : -4.8, yb - sole - heel * 0.2, 1], [-4.8, yb - sole - heel, 1],
        ...[...ys].reverse().map((y) => [-shaftHalfB(y), y] as Pt),
      ];
    }
    if (k === "heels") upper = [[m.sideFront(m.ankleY) + 1.2, m.ankleY + 1.5], [toeX - 0.5, m.h - 2], [toeX, m.h - 0.5], [toeX, yb, 1], [2, yb - 0.6], [-3.5, m.h - heel * 0.8], [-4.5, m.h - heel, 1], [-4.5, m.h - heel - 2.5], [-3.5, m.ankleY + 2]];
    out.push({ d: smooth(F, upper), ...solid(c) });
    // 밑창
    if (k === "heels") {
      out.push({ d: smooth(F, [[-4.6, m.h - heel, 1], [-2.8, m.h - heel, 1], [-3.3, yb, 1], [-4.3, yb, 1]]), fill: tint(c, -0.4) });
    } else {
      out.push({ d: smooth(F, [[toeX + 0.3, yb - sole - (heel ? heel * 0.15 : 0), 1], [toeX + 0.2, yb - (heel ? heel * 0.1 : 0), 1], [heel ? 0 : -5, yb, 1], [-5, yb, 1], [-5, yb - sole - heel, 1]]), fill: soleC, stroke: tint(soleC, -0.25), sw: 0.7 });
    }
    if (k === "sneakers" || k === "highTop") out.push({ d: line(F, [[toeX - 6, m.h - 4.5], [toeX - 3.5, m.h - 3]]), fill: "none", stroke: tint(c, -0.3), sw: 1 }, { d: line(F, [[-3, m.h - 2], [toeX - 4, m.h - 1.5]]), fill: "none", stroke: tint(c, -0.25), sw: 1.2 });
    if (k === "walker") for (let i = 0; i < 4; i++) out.push({ d: ellipse(F, 3.2 + i * 1.6, m.ankleY - 4 + i * 2.2, 0.45, 0.45), fill: "#c9a14a" });
    if (k === "crocs") for (let i = 0; i < 3; i++) out.push({ d: ellipse(F, toeX - 3 - i * 2.5, m.h - 2.8 + i * 0.3, 0.6, 0.6), fill: tint(c, -0.3) });
    return out;
  }

  for (const sd of [1, -1]) {
    const fx = sd * (m.legCenter(m.ankleY) + 0.6);
    const lc = (y: number) => sd * m.legCenter(Math.min(y, m.ankleY));
    const lw = (y: number) => m.legHalf(Math.min(y, m.ankleY)) + (k === "rain" ? 1.6 : k === "longBoots" ? 0.7 : 0.6);
    const frontV = view === "front";
    const halfW = k === "crocs" || k === "walker" || k === "rain" ? 4.3 : k === "heels" || k === "dress" ? 3.3 : 3.8;
    let pts: Pt[];
    if (k === "slippers" || k === "sandals") {
      pts = [[fx - halfW, m.h - 2.6], [fx + halfW, m.h - 2.6], [fx + halfW + 0.2, yb - sole, 1], [fx - halfW - 0.2, yb - sole, 1]];
    } else if (shaftY < m.ankleY) {
      const ys = range(shaftY, m.ankleY, 2.5);
      pts = [
        ...ys.map((y) => [lc(y) + lw(y), y] as Pt),
        [fx + halfW, m.h - 2], [fx + halfW, yb - sole, 1], [fx - halfW, yb - sole, 1], [fx - halfW, m.h - 2],
        ...[...ys].reverse().map((y) => [lc(y) - lw(y), y] as Pt),
      ];
    } else {
      pts = [[fx - 2.7, shaftY], [fx + 2.7, shaftY], [fx + halfW, m.h - 1.8], [fx + halfW, yb - sole - (k === "heels" ? 0.3 : 0), 1], [fx - halfW, yb - sole - (k === "heels" ? 0.3 : 0), 1], [fx - halfW, m.h - 1.8]];
    }
    out.push({ d: smooth(F, pts), ...solid(c) });
    if (k === "heels") {
      if (frontV) out.push({ d: smooth(F, [[fx - 1.2, m.h - 1, 1], [fx + 1.2, m.h - 1, 1], [fx + 0.4, yb, 1], [fx - 0.4, yb, 1]]), fill: tint(c, -0.4) });
      else out.push({ d: smooth(F, [[fx - 1.4, m.h - 2.5, 1], [fx + 1.4, m.h - 2.5, 1], [fx + 0.6, yb + 0.3, 1], [fx - 0.6, yb + 0.3, 1]]), fill: tint(c, -0.4) });
    } else {
      out.push({ d: smooth(F, [[fx - halfW - 0.2, yb - sole, 1], [fx + halfW + 0.2, yb - sole, 1], [fx + halfW + 0.2, yb, 1], [fx - halfW - 0.2, yb, 1]]), fill: soleC, stroke: tint(soleC, -0.25), sw: 0.6 });
    }
    if (frontV && (k === "sneakers" || k === "highTop" || k === "walker")) for (let i = 0; i < 3; i++) out.push({ d: line(F, [[fx - 1.4, m.ankleY + 1.2 + i * 1.2 - (k !== "sneakers" ? 4 : 0)], [fx + 1.4, m.ankleY + 1.2 + i * 1.2 - (k !== "sneakers" ? 4 : 0)]]), fill: "none", stroke: tint(c, k === "walker" ? 0.5 : -0.3), sw: 0.8 });
    if (frontV && k === "sandals") for (const y of [m.h - 2.6, m.ankleY + 0.8]) out.push({ d: line(F, [[fx - 2.6, y], [fx + 2.6, y]]), fill: "none", stroke: tint(c, -0.2), sw: 2 });
    if (frontV && k === "crocs") for (let i = -1; i <= 1; i++) out.push({ d: ellipse(F, fx + i * 1.6, m.h - 2.6, 0.5, 0.5), fill: tint(c, -0.3) });
    if (k === "dress" && frontV) out.push({ d: line(F, [[fx - 1.2, m.h - 2.6], [fx + 1.2, m.h - 2.6]]), fill: "none", stroke: tint(c, 0.4), sw: 0.6 });
  }
  return out;
}

// ───────── 소품 ─────────
export const FRAME_COLORS: Record<FrameColor, string> = {
  gold: "#c9a227", silver: "#b8bcc2", white: "#f4f4f2", brown: "#7a4a2a", blue: "#2f5fb3", black: "#1d1d1f", red: "#c0303a",
};

export interface AccLayers {
  underTop: Shape[]; // 벨트 (상의 넣어 입었을 때 보이게: 하의 위)
  body: Shape[]; // 가방, 목걸이 (아우터 위)
  hands: Shape[]; // 시계, 장갑 (손 위)
  neck: Shape[]; // 목도리
  head: Shape[]; // 모자, 안경, 헤드셋 (머리카락 위)
}

export function drawAccs(m: M, view: View, accs: Acc[], beltY: number | null): AccLayers {
  const F = m.frame;
  const L: AccLayers = { underTop: [], body: [], hands: [], neck: [], head: [] };
  const H = m.headH;
  const R = m.headRx;
  const side = view === "side";
  const hx = 0.8;
  const r = H * 0.47;
  for (const a of accs) {
    const c = a.color;
    switch (a.accKind) {
      case "cap": {
        if (side) {
          L.head.push({ d: smooth(F, [[hx - r * 1.05, H * 0.42, 1], [hx - r * 0.95, H * 0.05], [hx + r * 0.1, -1.6], [hx + r * 0.85, H * 0.12], [hx + r * 0.95, H * 0.36, 1]]), ...solid(c) });
          L.head.push({ d: smooth(F, [[hx + r * 0.6, H * 0.34, 1], [hx + r * 1.85, H * 0.4], [hx + r * 1.8, H * 0.45, 1], [hx + r * 0.6, H * 0.41, 1]]), ...solid(tint(c, -0.1)) });
        } else {
          L.head.push({ d: smooth(F, mirror([[0, -1.6], [R * 0.8, H * 0.02], [R * 1.1, H * 0.25], [R * 1.12, H * 0.38, 1], [0, H * 0.36, 1]])), ...solid(c) });
          if (view === "front") L.head.push({ d: smooth(F, mirror([[R * 1.05, H * 0.35, 1], [R * 0.7, H * 0.46], [0, H * 0.5, 1]])), ...solid(tint(c, -0.12)) });
          else L.head.push({ d: smooth(F, mirror([[R * 0.45, H * 0.3, 1], [R * 0.4, H * 0.38, 1], [0, H * 0.37, 1]])), fill: "none", stroke: tint(c, -0.4), sw: 1 });
        }
        break;
      }
      case "beanie": {
        if (side) L.head.push({ d: smooth(F, [[hx - r * 1.1, H * 0.5, 1], [hx - r * 1.05, H * 0.1], [hx, -2.4], [hx + r * 0.85, H * 0.1], [hx + r * 0.9, H * 0.38, 1]]), ...solid(c), overlay2: "mat:knit" });
        else L.head.push({ d: smooth(F, mirror([[0, -2.4], [R * 0.85, -0.5], [R * 1.12, H * 0.25], [R * 1.14, H * 0.44, 1], [0, H * 0.42, 1]])), ...solid(c), overlay2: "mat:knit" });
        if (!side) L.head.push({ d: smooth(F, mirror([[R * 1.14, H * 0.32, 1], [R * 1.15, H * 0.44, 1], [0, H * 0.42, 1], [0, H * 0.3, 1]])), ...solid(tint(c, -0.08)), overlay: "mat:rib" });
        break;
      }
      case "bucket": {
        if (side) L.head.push({ d: smooth(F, [[hx - r * 1.5, H * 0.38, 1], [hx - r * 1.0, H * 0.3, 1], [hx - r * 0.85, H * 0.02], [hx, -1.4], [hx + r * 0.8, H * 0.02], [hx + r * 0.9, H * 0.3, 1], [hx + r * 1.5, H * 0.38, 1], [hx + r * 1.4, H * 0.42, 1], [hx - r * 1.45, H * 0.43, 1]]), ...solid(c) });
        else L.head.push({ d: smooth(F, mirror([[0, -1.4], [R * 0.9, H * 0.02], [R * 1.02, H * 0.28, 1], [R * 1.6, H * 0.4, 1], [R * 1.55, H * 0.45, 1], [0, H * 0.43, 1]])), ...solid(c) });
        break;
      }
      case "headphones": {
        const band = tint(c, -0.15);
        if (side) {
          L.head.push({ d: line(F, [[hx - r * 0.2, H * 0.53], [hx - r * 0.05, H * 0.1], [hx + r * 0.1, -1.5]]), fill: "none", stroke: band, sw: 3.2 });
          L.head.push({ d: ellipse(F, hx - r * 0.15, H * 0.55, r * 0.33, H * 0.14), ...solid(c) });
        } else {
          L.head.push({ d: line(F, [[-R * 1.1, H * 0.5], [-R * 1.05, H * 0.15], [0, -1.6], [R * 1.05, H * 0.15], [R * 1.1, H * 0.5]]), fill: "none", stroke: band, sw: 3.2 });
          for (const sd of [1, -1]) L.head.push({ d: ellipse(F, sd * R * 1.12, H * 0.55, R * 0.24, H * 0.14), ...solid(c) });
        }
        break;
      }
      case "glasses":
      case "sunglasses": {
        if (view === "back") {
          if (a.accKind === "glasses" || a.accKind === "sunglasses") for (const sd of [1, -1]) L.head.push({ d: line(F, [[sd * R * 0.98, H * 0.48], [sd * R * 0.9, H * 0.56]]), fill: "none", stroke: FRAME_COLORS[a.frameColor], sw: 1 });
          break;
        }
        const fc = FRAME_COLORS[a.frameColor];
        const lens = a.accKind === "sunglasses" ? { fill: "#2a2a2e", opacity: 0.88 } : { fill: "rgba(200,225,240,0.25)" };
        const ey = H * 0.5;
        const sw = a.frameColor === "gold" || a.frameColor === "silver" ? 0.9 : 1.5;
        const lensPts = (cx: number, w: number, h: number): string => {
          switch (a.glassShape) {
            case "round": return ellipse(F, cx, ey, w * 0.9, w * 0.9);
            case "oval": return ellipse(F, cx, ey, w, h * 0.85);
            case "square": return smooth(F, [[cx - w, ey - h, 1], [cx + w, ey - h, 1], [cx + w, ey + h, 1], [cx - w, ey + h, 1]]);
            default: return smooth(F, [[cx - w, ey - h * 1.05], [cx + w, ey - h * 1.05], [cx + w * 0.95, ey + h * 0.5], [cx + w * 0.4, ey + h * 1.05], [cx - w * 0.5, ey + h * 1.05], [cx - w * 0.98, ey + h * 0.4]]);
          }
        };
        if (side) {
          L.head.push({ d: line(F, [[hx + r * 0.85, ey - 0.4], [hx - r * 0.2, ey - 0.6]]), fill: "none", stroke: fc, sw });
          L.head.push({ d: lensPts(hx + r * 0.95, 0.5, R * 0.24), ...lens, stroke: fc, sw });
        } else {
          const w = R * 0.3;
          const h2 = R * 0.24;
          for (const sd of [1, -1]) {
            L.head.push({ d: lensPts(sd * R * 0.4, w, h2), ...lens, stroke: fc, sw });
            L.head.push({ d: line(F, [[sd * (R * 0.4 + w), ey - h2 * 0.5], [sd * R * 1.0, ey - h2 * 0.6]]), fill: "none", stroke: fc, sw });
          }
          L.head.push({ d: line(F, [[-R * 0.4 + w, ey - h2 * 0.3], [0, ey - h2 * 0.55], [R * 0.4 - w, ey - h2 * 0.3]]), fill: "none", stroke: fc, sw });
        }
        break;
      }
      case "scarf": {
        const st = { ...solid(c), overlay2: "mat:knit" };
        if (side) {
          L.neck.push({ d: smooth(F, [[m.sideFront(m.neckY) + 2.2, m.chinY - 1], [m.sideFront(m.neckY) + 3, m.neckY + 2.5], [m.sideFront(m.shY) + 1.5, m.shY + 1.5], [-m.sideBack(m.shY) - 0.5, m.shY], [-m.sideBack(m.neckY) - 2.5, m.neckY], [-m.sideBack(m.neckY) - 2, m.chinY - 1.5]]), ...st });
          L.neck.push({ d: smooth(F, [[m.sideFront(m.shY) + 0.5, m.shY], [m.sideFront(m.shY) + 3, m.shY + 2], [m.sideFront(m.bustY) + 2.5, m.bustY + 4, 1], [m.sideFront(m.bustY) - 1.5, m.bustY + 4, 1]]), ...st });
        } else {
          L.neck.push({ d: smooth(F, mirror([[m.neckHalf + 1.5, m.chinY - 1.5], [m.neckHalf + 3.4, m.neckY], [m.neckHalf + 3, m.shY + 1], [0, m.shY + 2.5]])), ...st });
          if (view === "front") L.neck.push({ d: smooth(F, [[-m.neckHalf * 0.2, m.shY], [m.neckHalf * 0.9, m.shY], [m.neckHalf * 1.1, m.bustY + 6, 1], [m.neckHalf * 0.1, m.bustY + 6.5, 1]]), ...st });
          if (view === "front") for (let i = 0; i < 4; i++) L.neck.push({ d: line(F, [[m.neckHalf * (0.1 + i * 0.27), m.bustY + 6.3], [m.neckHalf * (0.1 + i * 0.27), m.bustY + 8]]), fill: "none", stroke: tint(c, -0.2), sw: 1 });
        }
        break;
      }
      case "gloves": {
        if (side) L.hands.push({ d: smooth(F, armPts(m, "side", 0, m.wristY - 2, m.wristY + 9.5, (y) => (y > m.wristY ? 1.2 : 0.5), 0)), ...solid(c) });
        else for (const sd of [1, -1]) {
          const cx = sd * m.armCenter(m.wristY + 3);
          const hw = Math.max(2.4, m.armW * 0.28) + 0.4;
          L.hands.push({ d: smooth(F, [[cx - hw * 0.9, m.wristY - 2.5, 1], [cx + hw * 0.9, m.wristY - 2.5, 1], [cx + hw * 1.08, m.wristY + 4], [cx + hw * 0.72, m.wristY + 8.7], [cx, m.wristY + 9.8], [cx - hw * 0.72, m.wristY + 8.7], [cx - hw * 1.08, m.wristY + 4]]), ...solid(c) });
        }
        break;
      }
      case "watch": {
        const y = m.wristY - 1.6;
        if (side) {
          const cx = m.sideArmCenter(y);
          L.hands.push({ d: smooth(F, [[cx - m.armHalf(y) - 0.3, y - 0.9, 1], [cx + m.armHalf(y) + 0.3, y - 0.9, 1], [cx + m.armHalf(y) + 0.3, y + 0.9, 1], [cx - m.armHalf(y) - 0.3, y + 0.9, 1]]), ...solid(c) });
          L.hands.push({ d: ellipse(F, cx + m.armHalf(y) * 0.2, y, 1.4, 1.4), fill: "#f6f3ea", stroke: "#888", sw: 0.8 });
        } else {
          const cx = -m.armCenter(y); // 왼손
          const w = m.armHalf(y) + 0.35;
          L.hands.push({ d: smooth(F, [[cx - w, y - 1, 1], [cx + w, y - 1, 1], [cx + w, y + 1, 1], [cx - w, y + 1, 1]]), ...solid(c) });
          if (view === "front") L.hands.push({ d: ellipse(F, cx, y, 1.5, 1.5), fill: "#f6f3ea", stroke: "#888", sw: 0.8 });
        }
        break;
      }
      case "belt": {
        if (beltY === null) break;
        const y = beltY;
        if (side) {
          L.underTop.push({ d: smooth(F, [[m.sideFront(y) + 0.9, y - 0.2, 1], [m.sideFront(y + 3) + 0.9, y + 2.8, 1], [-(m.sideBack(y + 3) + 0.9), y + 2.8, 1], [-(m.sideBack(y) + 0.9), y - 0.2, 1]]), ...solid(c) });
        } else {
          const w = (yy: number) => m.torsoHalf(yy) + 0.9;
          L.underTop.push({ d: smooth(F, mirror([[w(y), y - 0.2, 1], [w(y + 3), y + 2.8, 1]])), ...solid(c) });
          if (view === "front") L.underTop.push({ d: smooth(F, [[-1.8, y - 0.6, 1], [1.8, y - 0.6, 1], [1.8, y + 3.2, 1], [-1.8, y + 3.2, 1]]), fill: "none", stroke: "#c9a227", sw: 1.4 });
        }
        break;
      }
      case "crossbag": {
        const bx = view === "back" ? -1 : 1;
        if (side) {
          L.body.push({ d: line(F, [[m.sideFront(m.shY) - 1, m.shY], [m.sideFront(m.waistY) + 0.5, m.hipY - 4]]), fill: "none", stroke: tint(c, -0.2), sw: 1.6 });
          L.body.push({ d: smooth(F, [[m.sideFront(m.hipY) - 2, m.hipY - 5, 1], [m.sideFront(m.hipY) + 3, m.hipY - 5, 1], [m.sideFront(m.hipY) + 3, m.hipY + 4, 1], [m.sideFront(m.hipY) - 2, m.hipY + 4, 1]]), ...solid(c) });
        } else {
          L.body.push({ d: line(F, [[bx * -m.shHalf * 0.6, m.shY + 0.5], [bx * m.torsoHalf(m.hipY) * 0.95, m.hipY - 3]]), fill: "none", stroke: tint(c, -0.2), sw: 1.6 });
          const cx = bx * (m.torsoHalf(m.hipY) + 0.5);
          L.body.push({ d: smooth(F, [[cx - 6, m.hipY - 4, 1], [cx + 6, m.hipY - 4, 1], [cx + 6.3, m.hipY + 5, 1], [cx - 6.3, m.hipY + 5, 1]]), ...solid(c) });
          if (view === "front") L.body.push({ d: smooth(F, [[cx - 6, m.hipY - 4, 1], [cx + 6, m.hipY - 4, 1], [cx + 5.8, m.hipY + 0.5, 1], [cx - 5.8, m.hipY + 0.5, 1]]), ...solid(tint(c, -0.08)) });
        }
        break;
      }
      case "backpack": {
        if (view === "back") {
          L.body.push({ d: smooth(F, [[-m.shHalf * 0.72, m.shY + 3], [m.shHalf * 0.72, m.shY + 3], [m.shHalf * 0.82, m.waistY], [m.shHalf * 0.75, m.waistY + 4, 1], [-m.shHalf * 0.75, m.waistY + 4, 1], [-m.shHalf * 0.82, m.waistY]]), ...solid(c) });
          L.body.push({ d: smooth(F, [[-m.shHalf * 0.55, m.bustY + 4, 1], [m.shHalf * 0.55, m.bustY + 4, 1], [m.shHalf * 0.6, m.waistY + 2, 1], [-m.shHalf * 0.6, m.waistY + 2, 1]]), ...solid(tint(c, -0.08)) });
        } else if (view === "front") {
          for (const sd of [1, -1]) L.body.push({ d: line(F, [[sd * m.shHalf * 0.55, m.shY - 0.3], [sd * m.bustHalf * 0.72, m.bustY], [sd * m.torsoHalf(m.waistY) * 0.9, m.waistY - 2]]), fill: "none", stroke: tint(c, -0.15), sw: 2.6 });
        } else {
          const b0 = m.sideBack(m.bustY) + 0.5;
          L.body.push({ d: smooth(F, [[-b0, m.shY + 3, 1], [-b0 - 11, m.shY + 4], [-b0 - 12, m.waistY], [-b0 - 9, m.waistY + 4, 1], [-m.sideBack(m.waistY) - 0.5, m.waistY + 3, 1]]), ...solid(c) });
          L.body.push({ d: line(F, [[-b0 + 1, m.shY + 1], [m.sideFront(m.shY) - 2, m.shY + 1.5], [m.sideFront(m.bustY) * 0.4, m.bustY + 2], [-b0 + 1, m.waistY]]), fill: "none", stroke: tint(c, -0.15), sw: 2.2 });
        }
        break;
      }
      case "necklace": {
        if (view === "front") {
          const y = m.neckY + 6;
          L.body.push({ d: line(F, [[-m.neckHalf - 0.5, m.neckY - 0.5], [-m.neckHalf * 0.6, y - 1.5], [0, y], [m.neckHalf * 0.6, y - 1.5], [m.neckHalf + 0.5, m.neckY - 0.5]]), fill: "none", stroke: c, sw: 0.8 });
          L.body.push({ d: ellipse(F, 0, y + 0.9, 0.8, 1), fill: c });
        } else if (side) {
          L.body.push({ d: line(F, [[-m.sideBack(m.neckY) + 1, m.neckY - 1], [m.sideFront(m.neckY) + 1.2, m.neckY + 5]]), fill: "none", stroke: c, sw: 0.8 });
        }
        break;
      }
    }
  }
  return L;
}

