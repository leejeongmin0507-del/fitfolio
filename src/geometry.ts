// 체형 숫자(cm)로 마네킹과 옷의 SVG 도형 좌표를 계산하는 파일
import type { Body, Bottom, Top, View } from "./types";

export const VIEW_W = 320;
export const VIEW_H = 620;
const CX = VIEW_W / 2; // 몸의 가운데 x
const FLOOR = 600; // 바닥 y
const K = 540 / 190; // 1cm = 몇 px (190cm까지 화면에 들어가도록)

export interface Shape {
  d: string; // SVG path
  fill: string;
  stroke?: string;
  sw?: number;
  rib?: boolean; // 시보리 줄무늬 표시
}

type Pt = [number, number];

// 점 목록 사이를 부드럽게 이어 주는 보간 (y에 따른 값)
function interp(pts: Pt[], y: number): number {
  if (y <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [y0, v0] = pts[i - 1];
    const [y1, v1] = pts[i];
    if (y <= y1) {
      const t = y1 === y0 ? 1 : (y - y0) / (y1 - y0);
      const s = (1 - Math.cos(Math.PI * t)) / 2;
      return v0 + (v1 - v0) * s;
    }
  }
  return pts[pts.length - 1][1];
}

function range(a: number, b: number, step = 0.8): number[] {
  const out: number[] = [];
  if (b <= a) return [a];
  for (let y = a; y < b; y += step) out.push(y);
  out.push(b);
  return out;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// 체형에서 주요 기준선(위에서부터 cm)과 폭을 계산
export function measure(b: Body) {
  const h = b.height;
  const male = b.gender === "male";
  const bmi = b.weight / (h / 100) ** 2;
  const f = Math.min(1.35, Math.max(0.8, bmi / 20.5)); // 살집 정도

  const chinY = h * 0.125;
  const neckY = h * 0.155;
  const shY = h * (b.bodyType === "natural" ? 0.178 : 0.183);
  const crotchY = h * (1 - b.legRatio / 100);
  const waistY = shY + (crotchY - shY) * (b.bodyType === "wave" ? 0.56 : 0.53);
  const armpitY = shY + (waistY - shY) * 0.3;
  const bustY = shY + (waistY - shY) * (b.bodyType === "straight" ? 0.42 : 0.46);
  const underY = shY + (waistY - shY) * 0.66;
  const hipY = crotchY - h * (b.bodyType === "wave" ? 0.035 : 0.045);
  const kneeY = crotchY + (h - crotchY) * 0.47;
  const ankleY = h * 0.965;

  const neckHalf = male ? 6.5 : 5.5;
  const shHalf = b.shoulder / 2;
  const bustHalf = (b.bust * 0.36) / 2;
  const waistHalf = (b.waist * 0.37) / 2;
  const hipHalf = (b.hip * 0.37) / 2;
  const underHalf = lerp(bustHalf, waistHalf, male ? 0.3 : 0.45);

  // 앞에서 본 몸통 반폭
  const torso: Pt[] = [
    [shY, shHalf],
    [shY + h * 0.02, shHalf * 0.97],
    [armpitY, Math.max(bustHalf, shHalf * 0.84)],
    [bustY, bustHalf],
    [underY, underHalf],
    [waistY, waistHalf],
    [hipY, hipHalf],
    [crotchY, hipHalf * 0.96],
  ];

  // 다리
  const legC0 = hipHalf * 0.48;
  const legC1 = Math.max(3.5, legC0 * 0.55);
  const legCenter = (y: number) => lerp(legC0, legC1, Math.min(1, Math.max(0, (y - hipY) / (ankleY - hipY))));
  const leg: Pt[] = [
    [hipY, hipHalf * 0.52],
    [crotchY, hipHalf * 0.5],
    [lerp(crotchY, kneeY, 0.5), hipHalf * 0.42],
    [kneeY, 4.8 * f],
    [lerp(kneeY, ankleY, 0.3), 5.3 * f],
    [ankleY, 2.9],
  ];

  // 팔
  const armW = (male ? 9.5 : 8.2) * f;
  const armTopY = shY + armW * 0.35;
  const wristY = shY + h * 0.32;
  const elbowY = lerp(armTopY, wristY, 0.48);
  const arm: Pt[] = [
    [armTopY - armW * 0.4, armW * 0.5],
    [armTopY, armW * 0.5],
    [elbowY, armW * 0.37],
    [wristY, armW * 0.25],
  ];
  const armX0 = shHalf - armW * 0.42;
  const hipClear = hipHalf + 1.2 + armW * 0.3;
  const slope = Math.max(0.05, (hipClear - armX0) / (hipY - armTopY));
  const armCenter = (y: number) => armX0 + Math.max(0, y - armTopY) * slope;

  // 옆에서 본 몸 (앞쪽 +, 뒤쪽 -)
  const chestD = b.bust * 0.26;
  const waistD = b.waist * 0.28;
  const hipD = b.hip * 0.26;
  const vol = male ? 0.4 : { small: 1, medium: 3, large: 5.5 }[b.bustVolume];
  const waveBack = b.bodyType === "wave" ? 1.2 : 0;
  const front: Pt[] = [
    [neckY, 4.5],
    [shY, 6.5],
    [armpitY, chestD * 0.42],
    [bustY, chestD * 0.42 + vol],
    [underY, chestD * 0.42],
    [waistY, waistD * 0.5],
    [lerp(waistY, hipY, 0.45), waistD * 0.53 + (f - 1) * 4],
    [hipY, hipD * 0.4],
    [crotchY, hipD * 0.33],
    [lerp(crotchY, kneeY, 0.5), hipD * 0.27],
    [kneeY, 5 * f],
    [lerp(kneeY, ankleY, 0.35), 4.6 * f],
    [ankleY, 3],
  ];
  const back: Pt[] = [
    [neckY, 4.5],
    [shY + h * 0.03, chestD * 0.58],
    [bustY, chestD * 0.55],
    [waistY, waistD * 0.5],
    [hipY, hipD * 0.58 + waveBack],
    [crotchY + h * 0.015, hipD * 0.45],
    [lerp(crotchY, kneeY, 0.5), hipD * 0.3],
    [kneeY, 4.5 * f],
    [lerp(kneeY, ankleY, 0.3), 6.2 * f],
    [ankleY, 2.6],
  ];

  return {
    h, top: FLOOR / K - h, chinY, neckY, shY, armpitY, bustY, underY, waistY, hipY, crotchY, kneeY, ankleY,
    neckHalf, shHalf, bustHalf, waistHalf, hipHalf,
    torso, leg, legCenter, arm, armW, armTopY, wristY, elbowY, armCenter,
    front, back, f,
  };
}

type M = ReturnType<typeof measure>;

// cm 좌표 → 화면 px
const px = (x: number) => CX + x * K;
const py = (m: M, y: number) => (m.top + y) * K;

function poly(m: M, pts: Pt[]): string {
  return "M" + pts.map(([x, y]) => `${px(x).toFixed(1)},${py(m, y).toFixed(1)}`).join(" L") + " Z";
}

// 팔·소매 윗부분을 둥글게: 마지막 점(A)에서 첫 점(B)까지 위로 볼록한 호
function capped(pts: Pt[], lift: number): Pt[] {
  const A = pts[pts.length - 1];
  const B = pts[0];
  const M: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  const arc: Pt[] = [];
  for (let i = 1; i < 12; i++) {
    const a = (Math.PI * i) / 12;
    arc.push([M[0] + (A[0] - M[0]) * Math.cos(a), M[1] + (A[1] - M[1]) * Math.cos(a) - lift * Math.sin(a)]);
  }
  return [...pts, ...arc];
}

function ellipse(m: M, x: number, y: number, rx: number, ry: number): string {
  const X = px(x), Y = py(m, y), RX = rx * K, RY = ry * K;
  return `M${X - RX},${Y} a${RX},${RY} 0 1,0 ${RX * 2},0 a${RX},${RY} 0 1,0 ${-RX * 2},0 Z`;
}

const SKIN = "#f2dcd0";
const SKIN_LINE = "#d6b3a3";
const shade = "rgba(60,30,40,0.35)";

// ───────── 마네킹 ─────────
function bodyShapes(m: M, view: View): { base: Shape[]; arms: Shape[]; hands: Shape[] } {
  const base: Shape[] = [];
  const arms: Shape[] = [];
  const hands: Shape[] = [];
  const headRy = m.chinY / 2;
  const sk = { fill: SKIN, stroke: SKIN_LINE, sw: 1 };

  if (view === "side") {
    // 머리, 목
    base.push({ d: ellipse(m, 1, headRy, headRy * 0.9, headRy), ...sk });
    base.push({ d: poly(m, [[-4, m.chinY - 3], [4.5, m.chinY - 3], [4.5, m.neckY + 2], [-4.5, m.neckY + 2]]), ...sk });
    // 몸통+다리 옆선
    const ys = range(m.neckY, m.ankleY);
    const pts: Pt[] = [
      ...ys.map((y) => [interp(m.front, y), y] as Pt),
      [9, m.h - 0.5], [9, m.h], [-4, m.h],
      ...[...ys].reverse().map((y) => [-interp(m.back, y), y] as Pt),
    ];
    base.push({ d: poly(m, pts), ...sk });
    // 팔 (옆모습은 가운데에 하나)
    const ay = range(m.armTopY, m.wristY);
    const cx = (y: number) => -0.5 + Math.max(0, y - m.elbowY) * 0.12;
    arms.push({ d: poly(m, capped([...ay.map((y) => [cx(y) + interp(m.arm, y), y] as Pt), ...[...ay].reverse().map((y) => [cx(y) - interp(m.arm, y), y] as Pt)], m.armW * 0.55)), ...sk });
    hands.push({ d: ellipse(m, cx(m.wristY) + 0.5, m.wristY + 4.5, 2.2, 5), ...sk });
    return { base, arms, hands };
  }

  // 앞·뒤: 머리, 목
  base.push({ d: ellipse(m, 0, headRy, headRy * 0.76, headRy), ...sk });
  if (view === "back") base.push({ d: ellipse(m, 0, headRy * 0.9, headRy * 0.8, headRy * 0.95), fill: "#5b4048" });
  base.push({ d: poly(m, [[-m.neckHalf, m.chinY - 3], [m.neckHalf, m.chinY - 3], [m.neckHalf, m.neckY + 2], [-m.neckHalf, m.neckY + 2]]), ...sk });

  // 몸통: 목 → 어깨 경사 → 옆선
  const ys = range(m.shY, m.crotchY);
  const half = (y: number) => interp(m.torso, y);
  const torso: Pt[] = [
    [m.neckHalf, m.neckY],
    [lerp(m.neckHalf, m.shHalf, 0.6), lerp(m.neckY, m.shY, 0.55)],
    ...ys.map((y) => [half(y), y] as Pt),
    [0, m.crotchY + 1.5],
    ...[...ys].reverse().map((y) => [-half(y), y] as Pt),
    [-lerp(m.neckHalf, m.shHalf, 0.6), lerp(m.neckY, m.shY, 0.55)],
    [-m.neckHalf, m.neckY],
  ];
  // 다리
  for (const side of [1, -1]) {
    const ly = range(m.hipY, m.ankleY);
    const leg: Pt[] = [
      ...ly.map((y) => [side * (m.legCenter(y) + interp(m.leg, y)), y] as Pt),
      ...[...ly].reverse().map((y) => [side * Math.max(0, m.legCenter(y) - interp(m.leg, y)), y] as Pt),
    ];
    base.push({ d: poly(m, leg), ...sk });
    base.push({ d: ellipse(m, side * (m.legCenter(m.ankleY) + 1.2), m.h - 1.5, 4, 2), ...sk });
  }
  base.push({ d: poly(m, torso), ...sk });

  // 팔
  for (const side of [1, -1]) {
    const ay = range(m.armTopY, m.wristY);
    const pts: Pt[] = [
      ...ay.map((y) => [side * (m.armCenter(y) + interp(m.arm, y)), y] as Pt),
      ...[...ay].reverse().map((y) => [side * (m.armCenter(y) - interp(m.arm, y)), y] as Pt),
    ];
    arms.push({ d: poly(m, capped(pts, m.armW * 0.55)), ...sk });
    hands.push({ d: ellipse(m, side * m.armCenter(m.wristY + 4), m.wristY + 4.5, 2.4, 5), ...sk });
  }
  return { base, arms, hands };
}

// ───────── 옷 공통 ─────────
const thickEase = { thin: 0, medium: 0.4, thick: 1.0 };
const thickStroke = { thin: 0.8, medium: 1.3, thick: 2.2 };

// 팔 모양을 따라가는 소매
function sleeveShape(m: M, view: View, y0: number, y1: number, ease: number, cuff: boolean, cap = true): Pt[][] {
  const lift = cap ? (m.armW * 0.5 + ease) * 1.1 : 0;
  if (cap) y0 += lift * 0.6;
  const ys = range(y0, y1);
  const w = (y: number) => {
    const base = interp(m.arm, y) + ease;
    if (cuff && y > y1 - 3) return interp(m.arm, y) + 0.4;
    return base;
  };
  if (view === "side") {
    const cx = (y: number) => -0.5 + Math.max(0, y - m.elbowY) * 0.12;
    return [capped([...ys.map((y) => [cx(y) + w(y), y] as Pt), ...[...ys].reverse().map((y) => [cx(y) - w(y), y] as Pt)], lift)];
  }
  return [1, -1].map((s) =>
    capped([
      ...ys.map((y) => [s * (m.armCenter(y) + w(y)), y] as Pt),
      ...[...ys].reverse().map((y) => [s * (m.armCenter(y) - w(y)), y] as Pt),
    ], lift),
  );
}

// ───────── 상의 ─────────
function topShapes(m: M, t: Top, view: View): { body: Shape[]; sleeves: Shape[] } {
  const ease = { slim: 0.4, regular: 1.5, over: 4.5 }[t.fit] + thickEase[t.thickness];
  const style = { fill: t.color, stroke: shade, sw: thickStroke[t.thickness] };
  const hemY = {
    crop: lerp(m.underY, m.waistY, 0.55),
    waist: m.waistY + m.h * 0.012,
    hip: m.hipY + 1,
    long: m.crotchY + m.h * 0.06,
  }[t.length];
  const off = t.neckline === "offshoulder";
  const startY = off ? m.shY + m.h * 0.028 : m.neckY;
  const ribH = t.rib ? 3 : 0;

  const body: Shape[] = [];
  const sleeves: Shape[] = [];

  // 몸판 반폭
  const bodyHalf = (y: number, edge: (y: number) => number, bustRef: number, shRef: number) => {
    let v = edge(y);
    if (t.fit === "regular" && y > m.bustY) v = Math.max(v, bustRef * 0.97);
    if (t.fit === "over") v = Math.max(v, Math.max(shRef * 0.95, bustRef));
    v += ease;
    if (t.rib && y > hemY - ribH) v = Math.min(v, edge(y) + 0.6 + thickEase[t.thickness]);
    return v;
  };

  if (view === "side") {
    const fr = (y: number) => interp(m.front, y);
    const bk = (y: number) => interp(m.back, y);
    const fb = fr(m.bustY);
    const bb = bk(m.bustY);
    const fF = (y: number) => bodyHalf(y, fr, fb, fb);
    const bF = (y: number) => bodyHalf(y, bk, bb, bb);
    const depth = { round: 3, u: 11, v: 13, square: 9, offshoulder: 0 }[t.neckline];
    const yTopFront = off ? startY : m.neckY + depth;
    const ys = range(Math.min(startY, yTopFront), hemY);
    const pts: Pt[] = [
      [fF(yTopFront), yTopFront],
      ...ys.filter((y) => y > yTopFront).map((y) => [fF(y), y] as Pt),
      ...[...ys].reverse().map((y) => [-bF(y), y] as Pt),
    ];
    body.push({ d: poly(m, pts), ...style });
    if (t.rib) body.push({ d: poly(m, [[fF(hemY - ribH), hemY - ribH], [fF(hemY), hemY], [-bF(hemY), hemY], [-bF(hemY - ribH), hemY - ribH]]), ...style, rib: true });
  } else {
    const half = (y: number) => interp(m.torso, y);
    const hb = (y: number) => bodyHalf(y, half, m.bustHalf, m.shHalf);
    const neck = view === "back"
      ? { nw: m.neckHalf + 1.5, d: 2 }
      : {
          round: { nw: m.neckHalf + 1.5, d: 3 },
          u: { nw: m.neckHalf + 3.5, d: 12 },
          v: { nw: m.neckHalf + 2, d: 14 },
          square: { nw: m.neckHalf + 5, d: 10 },
          offshoulder: { nw: 0, d: 0 },
        }[t.neckline];
    const ys = range(m.shY + 0.5, hemY);
    let pts: Pt[];
    if (off) {
      const ys2 = range(startY, hemY);
      const w0 = hb(startY) + m.armW * 0.9;
      pts = [[-w0, startY], [w0, startY], ...ys2.map((y) => [hb(y), y] as Pt), ...[...ys2].reverse().map((y) => [-hb(y), y] as Pt)];
    } else {
      const sleeveless = t.sleeve === "none";
      const shX = sleeveless ? m.shHalf * 0.8 : m.shHalf + (t.fit === "over" ? 3.5 : 0.5);
      const shYp = m.shY - 0.3 + (t.fit === "over" && !sleeveless ? 1.5 : 0);
      const slopeY = (x: number) => lerp(m.neckY, m.shY, Math.min(1, Math.max(0, (x - m.neckHalf) / (m.shHalf - m.neckHalf))));
      const nwY = slopeY(neck.nw) - 0.3;
      const side = sleeveless ? ys.filter((y) => y > m.armpitY + 1) : ys;
      // 오른쪽 어깨 → 옆선 → 밑단 → 왼쪽 → 목선
      const neckCurve: Pt[] = [];
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const x = lerp(-neck.nw, neck.nw, i / steps);
        const r = Math.abs(x) / neck.nw;
        let dy: number;
        if (t.neckline === "v" && view === "front") dy = neck.d * (1 - r);
        else if (t.neckline === "square" && view === "front") dy = r > 0.86 ? neck.d * (1 - r) / 0.14 : neck.d;
        else dy = neck.d * Math.sqrt(Math.max(0, 1 - r * r));
        neckCurve.push([x, nwY + dy]);
      }
      pts = [
        [neck.nw, nwY],
        [shX, shYp],
        ...(sleeveless ? [[hb(m.armpitY + 1) , m.armpitY - 2] as Pt] : []),
        ...side.map((y) => [hb(y), y] as Pt),
        ...[...side].reverse().map((y) => [-hb(y), y] as Pt),
        ...(sleeveless ? [[-hb(m.armpitY + 1), m.armpitY - 2] as Pt] : []),
        [-shX, shYp],
        ...neckCurve,
      ];
    }
    body.push({ d: poly(m, pts), ...style });
    if (t.rib) body.push({ d: poly(m, [[hb(hemY - ribH), hemY - ribH], [hb(hemY), hemY], [-hb(hemY), hemY], [-hb(hemY - ribH), hemY - ribH]]), ...style, rib: true });
    if (view === "back") body.push({ d: `M${px(0)},${py(m, m.neckY + 3)} L${px(0)},${py(m, hemY - 2)}`, fill: "none", stroke: "rgba(0,0,0,0.08)", sw: 1 });
  }

  // 소매
  if (t.sleeve !== "none") {
    const y0 = off ? startY : m.armTopY + (t.fit === "over" ? 1.5 : 0);
    const y1 = {
      short: lerp(m.armTopY, m.elbowY, 0.45),
      three: lerp(m.elbowY, m.wristY, 0.45),
      long: m.wristY - 0.5,
      none: 0,
    }[t.sleeve];
    const sEase = (t.fit === "over" ? 2 : t.fit === "regular" ? 0.9 : 0.3) + thickEase[t.thickness];
    const cuff = t.rib && t.sleeve === "long";
    for (const p of sleeveShape(m, view, y0, y1, sEase, cuff, !off)) sleeves.push({ d: poly(m, p), ...style });
    if (cuff) for (const p of sleeveShape(m, view, y1 - 3, y1, 0.4 + thickEase[t.thickness], false, false)) sleeves.push({ d: poly(m, p), ...style, rib: true });
  }
  if (off && view !== "side") {
    // 오프숄더 밴드
    const w0 = interp(m.torso, startY) + ease + m.armW * 0.9;
    sleeves.push({ d: poly(m, [[-w0, startY], [w0, startY], [w0, startY + 2.5], [-w0, startY + 2.5]]), ...style, rib: true });
  }
  return { body, sleeves };
}

// ───────── 하의 ─────────
export function riseFraction(r: Bottom["rise"]): number {
  return { high: 0, mid: 0.4, low: 0.75 }[r];
}

function bottomShapes(m: M, b: Bottom, view: View): Shape[] {
  const out: Shape[] = [];
  const style = { fill: b.color, stroke: shade, sw: thickStroke[b.thickness] };
  const riseY = lerp(m.waistY, m.hipY, riseFraction(b.rise));
  const tk = thickEase[b.thickness];

  // 옷 허리둘레가 몸보다 크면 허리가 뜬다
  const bodyCirc = (y: number) => {
    const t = Math.min(1, Math.max(0, (y - m.waistY) / (m.hipY - m.waistY)));
    return lerp((m.waistHalf * 2) / 0.37, (m.hipHalf * 2) / 0.37, t);
  };
  const gap = b.waist > 0 ? Math.max(0, (b.waist - bodyCirc(riseY)) * 0.37 / 2) : 0;

  if (b.type === "skirt") {
    const hemY = {
      mini: lerp(m.crotchY, m.kneeY, 0.35),
      knee: m.kneeY + 1,
      midi: lerp(m.kneeY, m.ankleY, 0.55),
      long: m.ankleY - 1,
    }[b.skirtLength];
    const ease = 0.5 + tk;
    const spread = { h: -0.03, a: 0.2, flare: 0.36 }[b.skirtFit];
    const ys = range(riseY, hemY);
    if (view === "side") {
      const fr = (y: number) => interp(m.front, Math.min(y, m.hipY));
      const bk = (y: number) => interp(m.back, Math.min(y, m.hipY));
      const fF = (y: number) => fr(y) + ease + (y > m.hipY ? (y - m.hipY) * spread * 0.8 : 0);
      const bF = (y: number) => bk(y) + ease + (y > m.hipY ? (y - m.hipY) * spread * 0.8 : 0);
      out.push({ d: poly(m, [...ys.map((y) => [fF(y), y] as Pt), ...[...ys].reverse().map((y) => [-bF(y), y] as Pt)]), ...style });
      return out;
    }
    const w = (y: number) =>
      y <= m.hipY ? interp(m.torso, y) + ease + gap : m.hipHalf + ease + (y - m.hipY) * spread;
    const pts: Pt[] = [...ys.map((y) => [w(y), y] as Pt)];
    if (b.skirtFit === "flare") {
      // 물결 밑단
      const W = w(hemY);
      for (let i = 0; i <= 16; i++) {
        const x = lerp(W, -W, i / 16);
        pts.push([x, hemY + (i % 2 === 0 ? 0 : 1.6)]);
      }
    }
    pts.push(...[...ys].reverse().map((y) => [-w(y), y] as Pt));
    out.push({ d: poly(m, pts), ...style });
    out.push({ d: poly(m, [[w(riseY), riseY], [w(riseY + 3), riseY + 3], [-w(riseY + 3), riseY + 3], [-w(riseY), riseY]]), ...style });
    return out;
  }

  // 바지
  const hemY = {
    short: lerp(m.crotchY, m.kneeY, 0.4),
    cropped: lerp(m.kneeY, m.ankleY, 0.5),
    long: b.pantsFit === "wide" ? m.h - 0.8 : m.ankleY + 1,
  }[b.pantsLength];
  const ease = { skinny: 0.3, straight: 1.2, wide: 2 }[b.pantsFit] + tk;
  const thighHalf = interp(m.leg, m.crotchY);
  const legHalf = (y: number) => {
    const body = interp(m.leg, Math.min(y, m.ankleY));
    if (b.pantsFit === "skinny") return body + ease;
    if (b.pantsFit === "straight") return Math.max(body, lerp(thighHalf, interp(m.leg, m.kneeY), 0.55)) + ease;
    const t = Math.max(0, (y - m.crotchY) / (m.ankleY - m.crotchY));
    return Math.max(body, thighHalf * lerp(1, 1.25, t)) + ease;
  };

  if (view === "side") {
    const fr = (y: number) => interp(m.front, Math.min(y, m.ankleY));
    const bk = (y: number) => interp(m.back, Math.min(y, m.ankleY));
    const wide = b.pantsFit === "wide" ? 0.12 : b.pantsFit === "straight" ? 0.05 : 0;
    const extra = (y: number) => (y > m.crotchY ? (y - m.crotchY) * wide : 0);
    const ys = range(riseY, hemY);
    const fF = (y: number) => Math.max(fr(y) + ease * 0.7, y > m.kneeY && wide ? fr(m.kneeY) + ease : 0) + extra(y);
    const bF = (y: number) => Math.max(bk(y) + ease * 0.7, y > m.kneeY && wide ? bk(m.kneeY) + ease : 0) + extra(y);
    out.push({ d: poly(m, [...ys.map((y) => [fF(y), y] as Pt), ...[...ys].reverse().map((y) => [-bF(y), y] as Pt)]), ...style });
    return out;
  }

  const torsoW = (y: number) => interp(m.torso, y) + 0.4 + tk + (y < m.hipY ? gap * (1 - (y - riseY) / (m.hipY - riseY)) : 0);
  const ty = range(riseY, m.crotchY);
  const ly = range(m.crotchY, hemY);
  const outer = (y: number) => Math.max(m.legCenter(y) + legHalf(y), y < m.crotchY + 4 ? torsoW(Math.min(y, m.crotchY)) : 0);
  const inner = (y: number) => Math.max(0.2, m.legCenter(y) - legHalf(y));
  const pts: Pt[] = [
    ...ty.map((y) => [torsoW(y), y] as Pt),
    ...ly.map((y) => [outer(y), y] as Pt),
    ...[...ly].reverse().map((y) => [inner(y), y] as Pt),
    [0, m.crotchY + 1.5],
    ...ly.map((y) => [-inner(y), y] as Pt),
    ...[...ly].reverse().map((y) => [-outer(y), y] as Pt),
    ...[...ty].reverse().map((y) => [-torsoW(y), y] as Pt),
  ];
  out.push({ d: poly(m, pts), ...style });
  // 허리 밴드와 디테일
  out.push({ d: poly(m, [[torsoW(riseY), riseY], [torsoW(riseY + 3), riseY + 3], [-torsoW(riseY + 3), riseY + 3], [-torsoW(riseY), riseY]]), ...style });
  const line = "rgba(0,0,0,0.18)";
  if (view === "front") {
    out.push({ d: `M${px(0)},${py(m, riseY + 3)} L${px(0)},${py(m, m.crotchY - 1)}`, fill: "none", stroke: line, sw: 1 });
  } else {
    for (const s of [1, -1]) {
      const x = s * m.hipHalf * 0.45;
      out.push({ d: poly(m, [[x - 3.5, m.hipY - 4], [x + 3.5, m.hipY - 4], [x + 3, m.hipY + 2.5], [x, m.hipY + 4], [x - 3, m.hipY + 2.5]]), fill: "none", stroke: line, sw: 1 });
    }
  }
  return out;
}

// ───────── 전체 그리기 순서 ─────────
export function buildFigure(body: Body, view: View, top?: Top | null, bottom?: Bottom | null): Shape[] {
  const m = measure(body);
  const { base, arms, hands } = bodyShapes(m, view);
  const shapes: Shape[] = [...base];
  if (bottom) shapes.push(...bottomShapes(m, bottom, view));
  const t = top ? topShapes(m, top, view) : null;
  if (t) shapes.push(...t.body);
  shapes.push(...arms);
  if (t) shapes.push(...t.sleeves);
  shapes.push(...hands);
  if (view === "front") {
    // 마네킹 표시선 (가슴, 배꼽)
    if (body.gender === "female" && !top) {
      for (const s of [1, -1]) {
        const x = s * m.bustHalf * 0.45;
        shapes.push({ d: `M${px(x - 4)},${py(m, m.bustY + 1)} Q${px(x)},${py(m, m.bustY + 4)} ${px(x + 4)},${py(m, m.bustY + 1)}`, fill: "none", stroke: SKIN_LINE, sw: 1 });
      }
    }
  }
  return shapes;
}

// 키 눈금 표시용
export function heightMarks(body: Body) {
  const m = measure(body);
  return { topY: py(m, 0), floorY: FLOOR, cx: CX };
}
