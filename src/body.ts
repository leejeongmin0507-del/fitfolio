// 체형 숫자(cm)로 마네킹 몸·머리카락 모양을 계산하는 파일
import type { Body, View } from "./types";
import { ellipse, FLOOR, interp, K, lerp, line, mirror, range, smooth, tint } from "./draw";
import type { Frame, Pt, Shape } from "./draw";

type YV = [number, number];

export function measure(b: Body) {
  const h = b.height;
  const male = b.gender === "male";
  const bmi = b.weight / (h / 100) ** 2;
  const f = Math.min(1.35, Math.max(0.82, bmi / 20.5)); // 살집 정도

  const headH = h * { small: 0.118, normal: 0.13, large: 0.143 }[b.head];
  const chinY = headH;
  const neckY = chinY + h * { short: 0.014, normal: 0.024, long: 0.036 }[b.neck];
  const shY = neckY + h * (b.bodyType === "natural" ? 0.022 : 0.027);
  const crotchY = h * (1 - b.legRatio / 100);
  const waistY = shY + (crotchY - shY) * (b.bodyType === "wave" ? 0.56 : 0.53);
  const armpitY = shY + (waistY - shY) * 0.3;
  const vol = male ? 0.4 : { small: 1.6, medium: 3.4, large: 6 }[b.bustVolume];
  const bustY = shY + (waistY - shY) * (b.bodyType === "straight" ? 0.4 : 0.44) + vol * 0.3;
  const bustR = 3.2 + vol * 0.75; // 가슴 반지름(앞모습 음영용)
  const underY = Math.min(bustY + 2.5 + vol * 0.6, lerp(bustY, waistY, 0.7));
  const hipY = crotchY - h * (b.bodyType === "wave" ? 0.035 : 0.045);
  const kneeY = crotchY + (h - crotchY) * 0.47;
  const ankleY = h * 0.958;

  const headRx = headH * 0.375;
  const neckHalf = (male ? 6.2 : 5.1) * Math.sqrt(f);
  const shHalf = b.shoulder / 2 + 0.8;
  const bustHalf = (b.bust * 0.355) / 2 + (male ? 0 : vol * 0.15);
  const waistHalf = (b.waist * 0.365) / 2;
  const hipHalf = (b.hip * 0.37) / 2;
  const underHalf = lerp(bustHalf, waistHalf, male ? 0.3 : 0.5);

  // 앞에서 본 몸통 반폭 (어깨 아래부터)
  const torso: YV[] = [
    [shY, shHalf * 0.94],
    [shY + 3, shHalf * 0.9],
    [armpitY, Math.max(bustHalf, shHalf * 0.82)],
    [bustY, bustHalf],
    [underY, underHalf],
    [waistY, waistHalf],
    [lerp(waistY, hipY, 0.55), lerp(waistHalf, hipHalf, 0.85)],
    [hipY, hipHalf],
    [crotchY, hipHalf * 0.95],
  ];
  const torsoHalf = (y: number) => interp(torso, y);

  // 다리
  const legC0 = hipHalf * 0.49;
  const legC1 = Math.max(3.4, legC0 * 0.52);
  const legCenter = (y: number) => lerp(legC0, legC1, Math.min(1, Math.max(0, (y - hipY) / (ankleY - hipY))));
  const leg: YV[] = [
    [hipY, hipHalf * 0.52],
    [crotchY, hipHalf * 0.5],
    [lerp(crotchY, kneeY, 0.5), hipHalf * 0.4],
    [kneeY - 2, 4.6 * f],
    [kneeY + 2, 4.4 * f],
    [lerp(kneeY, ankleY, 0.3), 5.2 * f],
    [lerp(kneeY, ankleY, 0.75), 3.3 * f],
    [ankleY, 2.7],
  ];
  const legHalf = (y: number) => interp(leg, y);

  // 팔
  const armW = (male ? 9.4 : 8) * f;
  const armTopY = shY + armW * 0.3;
  const wristY = shY + h * { short: 0.3, normal: 0.318, long: 0.336 }[b.arm];
  const elbowY = lerp(armTopY, wristY, 0.47);
  const arm: YV[] = [
    [armTopY, armW * 0.5],
    [lerp(armTopY, elbowY, 0.5), armW * 0.46],
    [elbowY, armW * 0.36],
    [lerp(elbowY, wristY, 0.35), armW * 0.37],
    [wristY, armW * 0.24],
  ];
  const armHalf = (y: number) => interp(arm, y);
  const armX0 = shHalf - armW * 0.45;
  const hipClear = hipHalf + 1 + armW * 0.28;
  const slope = Math.max(0.04, (hipClear - armX0) / (hipY - armTopY));
  const armCenter = (y: number) => armX0 + Math.max(0, y - armTopY) * slope;

  // 옆에서 본 몸 (앞쪽 +, 뒤쪽 -)
  const chestD = b.bust * 0.255 - (male ? 0 : vol * 0.3);
  const waistD = b.waist * 0.28;
  const hipD = b.hip * 0.265;
  const waveBack = b.bodyType === "wave" ? 1.3 : 0;
  const belly = (f - 1) * 5;
  const front: YV[] = [
    [chinY - 1.5, 3.8],
    [neckY, 4.6],
    [shY, 6.8],
    [armpitY, chestD * 0.42],
    [bustY, chestD * 0.43],
    [underY + 1, chestD * 0.4],
    [waistY, waistD * 0.5],
    [lerp(waistY, hipY, 0.5), waistD * 0.52 + belly],
    [hipY, hipD * 0.4],
    [crotchY, hipD * 0.34],
    [lerp(crotchY, kneeY, 0.5), hipD * 0.27],
    [kneeY, 4.9 * f],
    [lerp(kneeY, ankleY, 0.35), 4.3 * f],
    [ankleY, 2.9],
  ];
  const back: YV[] = [
    [chinY - 2, 4.4],
    [neckY, 5.2],
    [shY + h * 0.03, chestD * 0.58],
    [bustY, chestD * 0.55],
    [waistY - 1, waistD * 0.49],
    [lerp(waistY, hipY, 0.55), hipD * 0.52 + waveBack * 0.6],
    [hipY + 1.5, hipD * 0.55 + waveBack],
    [crotchY + 1, hipD * 0.48 + waveBack * 0.4],
    [crotchY + h * 0.07, hipD * 0.33],
    [lerp(crotchY, kneeY, 0.6), hipD * 0.28],
    [kneeY, 4.6 * f],
    [lerp(kneeY, ankleY, 0.3), 6.4 * f],
    [lerp(kneeY, ankleY, 0.8), 3.2],
    [ankleY, 2.7],
  ];
  // 가슴: 위쪽은 완만한 경사, 아래쪽은 둥글게 (옆모습)
  const bustPeak = male ? 0.4 : vol * 1.15;
  const bustTop = bustY - bustR * 1.9;
  const bustLow = Math.max(2.5, (underY + 1.5 - bustY));
  const bustAdd = (y: number) => {
    if (bustPeak <= 0.5) return 0;
    if (y <= bustTop || y >= bustY + bustLow) return 0;
    if (y < bustY) {
      const t = (y - bustTop) / (bustY - bustTop);
      return bustPeak * Math.sin((t * Math.PI) / 2) ** 1.6;
    }
    const t = (y - bustY) / bustLow;
    return bustPeak * Math.sqrt(Math.max(0, 1 - t * t));
  };
  const sideFront = (y: number) => interp(front, y) + bustAdd(y);
  const sideBack = (y: number) => interp(back, y);
  const sideArmCenter = (y: number) => -0.8 + Math.max(0, y - elbowY) * 0.13;

  const frame: Frame = { top: FLOOR / K - h };

  return {
    b, h, male, f, frame, vol, bustPeak,
    headH, headRx, chinY, neckY, shY, armpitY, bustY, bustR, underY, waistY, hipY, crotchY, kneeY, ankleY,
    neckHalf, shHalf, bustHalf, underHalf, waistHalf, hipHalf,
    torsoHalf, legCenter, legHalf, armW, armTopY, wristY, elbowY, armHalf, armCenter,
    chestD, waistD, hipD, sideFront, sideBack, sideArmCenter,
  };
}

export type M = ReturnType<typeof measure>;

// ───────── 몸 모양 ─────────
export function armPts(m: M, view: View, side: number, y0: number, y1: number, widen: (y: number) => number, cap: number): Pt[] {
  const ys = range(y0, y1, 2.5);
  const cx = (y: number) => (view === "side" ? m.sideArmCenter(y) : side * m.armCenter(y));
  const w = (y: number) => m.armHalf(y) + widen(y);
  const outer = ys.map((y) => [cx(y) + w(y), y] as Pt);
  const inner = [...ys].reverse().map((y) => [cx(y) - w(y), y] as Pt);
  const pts = [...outer, ...inner];
  if (cap > 0) {
    // 위쪽을 둥근 어깨(삼각근) 모양으로
    const A = inner[inner.length - 1];
    const B = outer[0];
    const mx = (A[0] + B[0]) / 2;
    for (let i = 1; i < 6; i++) {
      const a = (Math.PI * i) / 6;
      pts.push([mx + (A[0] - mx) * Math.cos(a), lerp(A[1], B[1], 0.5) - cap * Math.sin(a)]);
    }
  }
  return pts;
}

export function torsoPts(m: M, y0: number, y1: number, widen: (y: number) => number): Pt[] {
  const ys = range(y0, y1, 2.5);
  return mirror(ys.map((y) => [m.torsoHalf(y) + widen(y), y] as Pt));
}

export function legPts(m: M, side: number, y0: number, y1: number, widen: (y: number) => number): Pt[] {
  const ys = range(y0, y1, 2.5);
  return [
    ...ys.map((y) => [side * (m.legCenter(y) + m.legHalf(y) + widen(y)), y] as Pt),
    ...[...ys].reverse().map((y) => [side * Math.max(0.15, m.legCenter(y) - m.legHalf(y) - widen(y) * 0.6), y] as Pt),
  ];
}

export function sidePts(m: M, y0: number, y1: number, widenF: (y: number) => number, widenB: (y: number) => number): Pt[] {
  const ys = range(y0, y1, 2.5);
  return [
    ...ys.map((y) => [m.sideFront(y) + widenF(y), y] as Pt),
    ...[...ys].reverse().map((y) => [-(m.sideBack(y) + widenB(y)), y] as Pt),
  ];
}

export interface BodyLayers {
  behind: Shape[]; // 몸 뒤 (긴 머리 뒷부분 등)
  base: Shape[]; // 다리, 몸통, 목
  head: Shape[];
  arms: Shape[];
  hands: Shape[];
  hair: Shape[]; // 머리 위에 덮는 머리카락
  lines: Shape[]; // 가슴 음영 등 (옷이 없을 때만)
}

export function bodyLayers(m: M, view: View): BodyLayers {
  const F = m.frame;
  const skin = m.b.skin;
  const sk = { fill: skin, stroke: tint(skin, -0.22), sw: 0.9, shade: true };
  const L: BodyLayers = { behind: [], base: [], head: [], arms: [], hands: [], hair: [], lines: [] };
  const H = m.headH;

  if (view === "side") {
    const ys = range(m.chinY - 1.5, m.ankleY, 1.6);
    const toeX = 9 + m.h * 0.035;
    const pts: Pt[] = [
      ...ys.map((y) => [m.sideFront(y), y] as Pt),
      [m.sideFront(m.ankleY) + 1.5, m.h - 4],
      [toeX, m.h - 1.6],
      [toeX - 0.5, m.h, 1],
      [-4.5, m.h, 1],
      [-4.2, m.h - 3.5],
      ...range(m.chinY - 2, m.ankleY, 1.6).reverse().map((y) => [-m.sideBack(y), y] as Pt),
    ];
    L.base.push({ d: smooth(F, pts), ...sk });
    // 머리 옆모습
    const r = H * 0.47;
    const hx = 0.8;
    const headPts: Pt[] = [
      [hx, 0],
      [hx + r * 0.72, H * 0.12],
      [hx + r * 0.9, H * 0.3],
      [hx + r * 0.95, H * 0.45],
      [hx + r * 1.1, H * 0.6],
      [hx + r * 0.95, H * 0.66],
      [hx + r * 0.97, H * 0.78],
      [hx + r * 0.86, H * 0.93],
      [hx + r * 0.55, H * 1.0],
      [3.6, m.chinY - 0.5],
      [-4.2, m.chinY - 2.5],
      [hx - r * 0.78, H * 0.78],
      [hx - r * 1.0, H * 0.5],
      [hx - r * 0.8, H * 0.15],
    ];
    L.head.push({ d: smooth(F, headPts), ...sk });
    L.head.push({ d: ellipse(F, hx - r * 0.15, H * 0.55, r * 0.17, H * 0.09), fill: skin, stroke: tint(skin, -0.25), sw: 0.8 });
    // 팔
    L.arms.push({ d: smooth(F, armPts(m, "side", 0, m.armTopY, m.wristY, () => 0, m.armW * 0.42)), ...sk });
    L.hands.push(hand(m, m.sideArmCenter(m.wristY) + 0.3, 0, sk));
  } else {
    // 다리 + 발
    for (const s of [1, -1]) {
      L.base.push({ d: smooth(F, legPts(m, s, m.hipY, m.ankleY + 0.5, () => 0)), ...sk });
      const fx = s * (m.legCenter(m.ankleY) + 0.6);
      const foot: Pt[] = view === "front"
        ? [[fx - 2.6, m.ankleY], [fx + 2.6, m.ankleY], [fx + s * 0 + 3.6, m.h - 1.5], [fx + 3.2, m.h, 1], [fx - 3.2, m.h, 1], [fx - 3.6, m.h - 1.5]]
        : [[fx - 2.6, m.ankleY], [fx + 2.6, m.ankleY], [fx + 3, m.h - 1.2], [fx + 2.6, m.h, 1], [fx - 2.6, m.h, 1], [fx - 3, m.h - 1.2]];
      L.base.push({ d: smooth(F, foot), ...sk });
    }
    // 몸통: 목 → 승모근 → 어깨 → 옆선
    const ys = range(m.shY + 2, m.hipY + 1, 2.5);
    const right: Pt[] = [
      [m.neckHalf, m.chinY - 3],
      [m.neckHalf * 1.02, m.neckY - 0.5],
      [lerp(m.neckHalf, m.shHalf, 0.45), lerp(m.neckY, m.shY, 0.45)],
      [m.shHalf * 0.86, m.shY - 0.6],
      ...ys.map((y, i) => (i === ys.length - 1 ? ([m.torsoHalf(y) - 0.3, y, 1] as Pt) : ([m.torsoHalf(y), y] as Pt))),
      // 사타구니 주름선: 골반 옆에서 가운데로 비스듬히
      [m.torsoHalf(m.hipY + 1) * 0.8, lerp(m.hipY, m.crotchY, 0.45)],
      [m.legCenter(m.crotchY) * 0.25, m.crotchY + 1],
    ];
    // 테두리는 양옆만 (사타구니 선은 아주 옅게)
    const sideLine = right.slice(0, -2);
    L.base.push({ d: smooth(F, mirror(right)), ...sk, outline: line(F, sideLine) + " " + line(F, sideLine.map((p) => [-p[0], p[1]] as Pt)) });
    for (const s2 of [1, -1]) L.lines.push({ d: line(F, [[s2 * m.torsoHalf(m.hipY) * 0.82, m.hipY - 1], [s2 * m.torsoHalf(m.hipY) * 0.55, lerp(m.hipY, m.crotchY, 0.6)], [s2 * 1, m.crotchY + 0.5]]), fill: "none", stroke: tint(skin, -0.12), sw: 0.8 });
    // 머리 (앞·뒤)
    const R = m.headRx;
    const head: Pt[] = mirror([
      [0, 0],
      [R * 0.72, H * 0.07],
      [R, H * 0.3],
      [R * 0.98, H * 0.55],
      [R * 0.82, H * 0.8],
      [R * 0.42, H * 0.97],
      [0, H],
    ]);
    for (const s of [1, -1]) L.head.push({ d: ellipse(F, s * R * 0.98, H * 0.53, R * 0.16, H * 0.1), fill: skin, stroke: tint(skin, -0.25), sw: 0.8 });
    L.head.push({ d: smooth(F, head), ...sk });
    // 팔·손
    for (const s of [1, -1]) {
      L.arms.push({ d: smooth(F, armPts(m, view, s, m.armTopY, m.wristY, () => 0, m.armW * 0.42)), ...sk });
      L.hands.push(hand(m, s * m.armCenter(m.wristY + 2), s, sk));
    }
    // 가슴 볼륨 음영 (앞모습)
    if (view === "front") L.lines.push(...bustShade(m, skin));
    if (view === "back") {
      L.lines.push({ d: smooth(F, [[0, m.neckY + 3], [0, m.waistY + 4]], false), fill: "none", stroke: tint(skin, -0.12), sw: 1 });
      for (const s of [1, -1]) L.lines.push({ d: smooth(F, [[s * 2.5, m.shY + 6], [s * m.shHalf * 0.55, m.shY + 9], [s * 3, m.bustY + 2]], false), fill: "none", stroke: tint(skin, -0.1), sw: 0.9 });
    }
  }
  hairLayers(m, view, L);
  return L;
}

// 손: 손목에서 이어지게 위쪽 테두리는 그리지 않는다
export function hand(m: M, cx: number, side: number, style: Omit<Shape, "d">): Shape {
  const y = m.wristY;
  const hw = m.armHalf(y);
  const len = m.h * 0.105;
  const thumb = side === 0 ? 0 : -side; // 엄지는 몸 쪽
  const body: Pt[] = [
    [cx + hw * 1.05, y + len * 0.2],
    [cx + hw * 1.15 + (thumb > 0 ? 0.5 : 0), y + len * 0.45],
    [cx + hw * 0.95, y + len * 0.8],
    [cx + hw * 0.35, y + len],
    [cx - hw * 0.35, y + len * 0.97],
    [cx - hw * 0.95, y + len * 0.78],
    [cx - hw * 1.15 - (thumb < 0 ? 0.5 : 0), y + len * 0.45],
    [cx - hw * 1.05, y + len * 0.2],
  ];
  const top: Pt[] = [[cx - hw * 0.98, y - 1.5], [cx + hw * 0.98, y - 1.5]];
  const out: Shape = { ...style, d: smooth(m.frame, [top[1], ...body, top[0]]), outline: smooth(m.frame, [[cx + hw * 0.98, y - 1.2], ...body, [cx - hw * 0.98, y - 1.2]], false) };
  return out;
}

// 가슴 볼륨 음영 (앞모습): 아래쪽 그림자 + 위쪽 하이라이트, 흐리게
export function bustShade(m: M, base: string, widen = 0): Shape[] {
  if (m.male || m.bustPeak < 1) return [];
  const out: Shape[] = [];
  const r = m.bustR + widen * 0.3;
  for (const s of [1, -1]) {
    const cx = s * (m.bustHalf * 0.5 + widen * 0.25);
    out.push({
      d: smooth(m.frame, [[cx - r * 1.05, m.bustY - r * 0.1], [cx - r * 0.6, m.bustY + r * 0.75], [cx, m.bustY + r * 0.98], [cx + r * 0.6, m.bustY + r * 0.75], [cx + r * 1.05, m.bustY - r * 0.1], [cx + r * 0.55, m.bustY + r * 0.68], [cx - r * 0.55, m.bustY + r * 0.68]]),
      fill: tint(base, -0.35), opacity: 0.2 + Math.min(0.18, m.bustPeak * 0.03), blur: 1,
    });
    out.push({ d: ellipse(m.frame, cx - s * r * 0.1, m.bustY - r * 0.25, r * 0.55, r * 0.4), fill: "#fff", opacity: 0.08, blur: 2 });
  }
  return out;
}

// ───────── 머리카락 ─────────
function hairLayers(m: M, view: View, L: BodyLayers) {
  const F = m.frame;
  const H = m.headH;
  const R = m.headRx;
  const st = m.b.hair;
  const c = m.b.hairColor;
  const hs = { fill: c, stroke: tint(c, -0.3), sw: 0.8, shade: true };
  const longY = m.shY + m.h * 0.13;
  const male = st === "manShort" || st === "twoBlock";

  if (view === "front") {
    // 뒤쪽 머리 덩어리
    if (st === "long") L.behind.push({ d: smooth(F, mirror([[0, -0.8], [R * 1.1, H * 0.25], [R * 1.18, H * 0.7], [m.neckHalf + 4.5, m.chinY + 4], [m.shHalf * 0.72, longY - 4], [m.shHalf * 0.62, longY, 1], [0, longY - 1, 1]])), ...hs });
    if (st === "perm") L.behind.push({ d: smooth(F, mirror([[0, -1.2], [R * 1.25, H * 0.25], [R * 1.45, H * 0.65], [R * 1.6, m.chinY + 2], [R * 1.4, m.chinY + 6], [R * 1.65, m.shY + 3], [R * 1.35, m.shY + m.h * 0.07], [0, m.shY + m.h * 0.06]])), ...hs });
    if (st === "bob") L.behind.push({ d: smooth(F, mirror([[0, -0.8], [R * 1.12, H * 0.3], [R * 1.22, H * 0.8], [R * 1.25, m.chinY + 2.5], [R * 1.05, m.chinY + 3.5, 1], [0, m.chinY + 3, 1]])), ...hs });
    if (st === "bun") L.behind.push({ d: ellipse(F, 0, -H * 0.05, H * 0.17, H * 0.15), ...hs });
    // 정수리 + 앞머리
    const top: Pt[] = [[0, -0.9], [R * 0.75, H * 0.03], [R * 1.07, H * 0.28]];
    let side: Pt[];
    let hairline: Pt[];
    if (male) {
      side = [[R * 1.04, H * 0.45], [R * 0.97, H * 0.52]];
      hairline = [[R * 0.86, H * 0.36], [R * 0.6, H * 0.2], [0, H * 0.17]];
      if (st === "twoBlock") top.splice(1, 0, [R * 0.55, -H * 0.04]);
    } else if (st === "ponytail" || st === "bun") {
      side = [[R * 1.02, H * 0.45], [R * 0.95, H * 0.5]];
      hairline = [[R * 0.82, H * 0.34], [R * 0.45, H * 0.17], [0.4, H * 0.14], [0, H * 0.18]];
    } else {
      const sideY = st === "short" ? H * 0.62 : st === "bob" ? m.chinY + 2.5 : m.chinY + 1;
      side = [[R * (st === "perm" ? 1.3 : 1.12), H * 0.55], [R * (st === "short" ? 1.0 : 1.1), sideY], [R * 0.86, sideY - 0.5, 1]];
      hairline = [[R * 0.8, H * 0.55], [R * 0.85, H * 0.38], [R * 0.45, H * 0.33], [0, H * 0.35]];
    }
    // 오른쪽(정수리→옆→이마선)을 그린 뒤 왼쪽은 거꾸로 되돌아와 하나의 머리 모양으로
    const full: Pt[] = [...top, ...side, ...hairline, ...[...hairline].reverse().map((p) => [-p[0], p[1]] as Pt).slice(1), ...[...side].reverse().map((p) => (p[2] ? ([-p[0], p[1], 1] as Pt) : ([-p[0], p[1]] as Pt))), ...[...top].reverse().map((p) => [-p[0], p[1]] as Pt).slice(0, -1)];
    L.hair.push({ d: smooth(F, full), ...hs });
    if (st === "twoBlock") for (const s of [1, -1]) L.hair.push({ d: smooth(F, [[s * R * 0.98, H * 0.3], [s * R * 1.02, H * 0.5], [s * R * 0.9, H * 0.52]]), fill: tint(c, 0.18), stroke: "none" });
    return;
  }

  if (view === "back") {
    let pts: Pt[];
    if (st === "long") pts = mirror([[0, -0.8], [R * 0.84, H * 0.04], [R * 1.08, H * 0.28], [R * 1.12, H * 0.8], [R * 1.05, m.neckY], [m.shHalf * 0.72, longY - 3], [m.shHalf * 0.66, longY, 1], [0, longY + 0.5, 1]]);
    else if (st === "perm") pts = mirror([[0, -1.2], [R * 0.9, H * 0.03], [R * 1.25, H * 0.25], [R * 1.45, H * 0.65], [R * 1.6, m.chinY + 2], [R * 1.4, m.chinY + 6], [R * 1.6, m.shY + 3], [R * 1.35, m.shY + m.h * 0.07], [0, m.shY + m.h * 0.075]]);
    else if (st === "bob") pts = mirror([[0, -0.8], [R * 0.84, H * 0.04], [R * 1.12, H * 0.3], [R * 1.22, H * 0.8], [R * 1.25, m.chinY + 2.5], [R * 1.05, m.chinY + 3.5, 1], [0, m.chinY + 3.8, 1]]);
    else if (st === "short") pts = mirror([[0, -0.8], [R * 0.84, H * 0.04], [R * 1.07, H * 0.3], [R * 1.05, H * 0.75], [R * 0.8, H * 0.97], [0, H * 1.0]]);
    else pts = mirror([[0, -0.8], [R * 0.84, H * 0.04], [R * 1.05, H * 0.3], [R * 1.02, H * 0.7], [R * 0.75, H * 0.88], [0, H * 0.9]]);
    L.hair.push({ d: smooth(F, pts), ...hs });
    if (st === "twoBlock") L.hair.push({ d: smooth(F, mirror([[0, H * 0.7], [R * 0.98, H * 0.62], [R * 0.74, H * 0.87], [0, H * 0.89]])), fill: tint(c, 0.18), stroke: "none", opacity: 0.8 });
    if (st === "ponytail") {
      L.hair.push({ d: smooth(F, [[-1.8, H * 0.5], [1.8, H * 0.5], [2.2, H * 0.9], [1.2, m.shY + m.h * 0.06], [0, m.shY + m.h * 0.08], [-1.2, m.shY + m.h * 0.06], [-2.2, H * 0.9]]), ...hs });
      L.hair.push({ d: ellipse(F, 0, H * 0.55, 1.9, 0.9), fill: "#333" });
    }
    if (st === "bun") L.hair.push({ d: ellipse(F, 0, H * 0.2, H * 0.17, H * 0.15), ...hs });
    return;
  }

  // 옆모습
  const r = H * 0.47;
  const hx = 0.8;
  const capTop: Pt[] = [[hx + r * 0.78, H * 0.3], [hx + r * 0.8, H * 0.12], [hx + r * 0.1, -0.9], [hx - r * 0.85, H * 0.15], [hx - r * 1.08, H * 0.5]];
  let rest: Pt[];
  if (st === "long") rest = [[hx - r * 1.05, H * 0.85], [-m.sideBack(m.shY) - 0.5, m.shY + 2], [-m.sideBack(longY) - 1, longY, 1], [-m.sideBack(longY) + 4.5, longY - 1, 1], [-m.sideBack(m.shY) + 4, m.shY], [hx - r * 0.35, H * 0.75], [hx + r * 0.1, H * 0.42]];
  else if (st === "perm") rest = [[hx - r * 1.3, H * 0.85], [-m.sideBack(m.shY) - 3, m.shY + 4], [-m.sideBack(m.shY) + 3, m.shY + m.h * 0.06], [hx - r * 0.2, H * 0.8], [hx + r * 0.15, H * 0.45]];
  else if (st === "bob") rest = [[hx - r * 1.12, m.chinY + 1], [hx - r * 0.95, m.chinY + 3.2, 1], [hx - r * 0.1, m.chinY + 2.5, 1], [hx + r * 0.1, H * 0.5]];
  else if (st === "short") rest = [[hx - r * 0.95, H * 0.85], [hx - r * 0.55, H * 0.95], [hx - r * 0.2, H * 0.6], [hx + r * 0.25, H * 0.42]];
  else rest = [[hx - r * 0.95, H * 0.78], [hx - r * 0.6, H * 0.88], [hx - r * 0.3, H * 0.55], [hx + r * 0.4, H * 0.38]];
  L.hair.push({ d: smooth(F, [...capTop, ...rest]), ...hs });
  if (st === "twoBlock") L.hair.push({ d: smooth(F, [[hx - r * 0.98, H * 0.55], [hx - r * 0.9, H * 0.78], [hx - r * 0.3, H * 0.55]]), fill: tint(c, 0.35), stroke: "none" });
  if (st === "ponytail") L.hair.push({ d: smooth(F, [[hx - r * 0.9, H * 0.4], [hx - r * 1.35, H * 0.55], [hx - r * 1.45, m.chinY + 4], [hx - r * 1.2, m.shY + m.h * 0.05], [hx - r * 1.1, m.chinY + 2], [hx - r * 0.95, H * 0.62]]), ...hs });
  if (st === "bun") L.hair.push({ d: ellipse(F, hx - r * 0.85, H * 0.22, H * 0.16, H * 0.14), ...hs });
}
