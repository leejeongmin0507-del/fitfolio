// 상의·아우터·원피스·하의를 상세 사이즈(cm) 기준으로 그리는 파일
import type { Bottom, BottomSizes, Dress, Fit, Neckline, Outer, SleeveFit, SleeveLength, Top, TopSizes, View } from "./types";
import type { M } from "./body";
import { armPts, bustShade } from "./body";
import { clamp, ellipse, interp, lerp, line, mirror, px, py, range, smooth, tint } from "./draw";
import type { Pt, Shape } from "./draw";

// ───────── 자동(평균) 사이즈 계산 ─────────
const FIT_EASE: Record<Fit, number> = { slim: 2, regular: 6, over: 14 };

export function hemYFor(m: M, len: string): number {
  switch (len) {
    case "crop": return lerp(m.underY, m.waistY, 0.55);
    case "waist": return m.waistY + 2.5;
    case "hip": return m.hipY + 1.5;
    case "long": return m.crotchY + m.h * 0.06;
    case "thigh": return lerp(m.crotchY, m.kneeY, 0.5);
    case "knee": return m.kneeY + 3;
    case "outerLong": return lerp(m.kneeY, m.ankleY, 0.55);
    default: return m.hipY;
  }
}

function sleeveEndY(m: M, s: SleeveLength): number {
  switch (s) {
    case "capShort": return lerp(m.armTopY, m.elbowY, 0.22);
    case "short": return lerp(m.armTopY, m.elbowY, 0.45);
    case "longShort": return lerp(m.armTopY, m.elbowY, 0.78);
    case "three": return lerp(m.elbowY, m.wristY, 0.45);
    case "long": return m.wristY - 0.3;
    default: return m.armTopY;
  }
}

export function autoTopSizes(m: M, o: { fit: Fit; length: string; sleeve: SleeveLength; sleeveFit: SleeveFit; rib: boolean; outer?: boolean; puffy?: boolean }): TopSizes {
  const extra = (o.outer ? 5 : 0) + (o.puffy ? 7 : 0);
  const chest = Math.round(m.b.bust / 2 + FIT_EASE[o.fit] + extra);
  const shoulder = Math.round(m.b.shoulder + { slim: -0.5, regular: 1, over: 9 }[o.fit] + (o.outer ? 2 : 0) + (o.puffy ? 2 : 0));
  // 암홀단면: 보이는 소매 윗부분 반폭 ≈ 암홀단면 × 0.27
  const armhole = Math.round((m.armHalf(m.armTopY) + { slim: 0.6, regular: 1.5, over: 2.5 }[o.fit] + extra * 0.25) / 0.27);
  const hemY = hemYFor(m, o.length);
  const length = Math.round(hemY - m.neckY + 3);
  const drop = Math.max(0, shoulder / 2 - (m.shHalf - 0.8));
  const end = sleeveEndY(m, o.sleeve) + (o.sleeve === "long" && o.sleeveFit === "over" ? 2.5 : 0);
  const sleeve = o.sleeve === "none" ? 0 : Math.round(Math.max(4, end - m.shY - drop * 0.9 + 1));
  // 소매단면: 보이는 소매 끝 반폭 ≈ 소매단면 × 0.32
  const sw = { slim: 0.4, regular: 1.3, over: 2.8, puff: 0.9 }[o.sleeveFit] + extra * 0.2;
  const sleeveWidth = o.sleeve === "none" ? 0 : Math.round((m.armHalf(end) + sw) / 0.32);
  const bodyAtHem = bodyCircAt(m, hemY) / 2;
  const hem = Math.round(o.rib ? bodyAtHem + 2 : o.fit === "slim" ? Math.max(bodyAtHem + 2, chest - 4) : Math.max(chest - 1, bodyAtHem + 3));
  return { shoulder, armhole, chest, length, sleeve, sleeveWidth, hem };
}

// 높이 y에서 몸 둘레 추정
export function bodyCircAt(m: M, y: number): number {
  const b = m.b;
  const pts: [number, number][] = [
    [m.armpitY, b.bust * 0.97],
    [m.bustY, b.bust],
    [m.underY, lerp(b.bust, b.waist, 0.45)],
    [m.waistY, b.waist],
    [m.hipY, b.hip],
    [m.crotchY, b.hip * 0.97],
    [m.crotchY + 15, b.hip * 0.9],
  ];
  return interp(pts, y);
}

const RISE_V = 0.85; // 밑위(cm) → 세로 높이 환산

export function autoBottomSizes(m: M, x: Bottom): BottomSizes {
  const riseV = { high: m.crotchY - m.waistY + 1, mid: (m.crotchY - m.waistY) * 0.82, low: (m.crotchY - m.waistY) * 0.64 }[x.rise];
  const rise = Math.round(riseV / RISE_V);
  const wbY = m.crotchY + 1 - riseV;
  const waist = Math.round(bodyCircAt(m, wbY) / 2 + (x.stretch === "good" ? -1 : 0.5));
  const skirt = x.type === "skirt";
  const hipEase = skirt ? { h: 2, a: 5, flare: 8, pleats: 7 }[x.skirtFit] : { skinny: 1, straight: 4, wide: 8, bootcut: 3, jogger: 6 }[x.pantsFit];
  const hip = Math.round(m.b.hip / 2 + hipEase);
  const legFlat = (y: number) => m.legHalf(y) * 2 * 1.55;
  const thighEase = { skinny: 0.5, straight: 3.5, wide: 9, bootcut: 2.5, jogger: 5.5 }[x.pantsFit];
  const thigh = Math.round(legFlat(m.crotchY + 3) + thighEase);
  const hemY = skirt
    ? { mini: lerp(m.crotchY, m.kneeY, 0.35), knee: m.kneeY + 2, midi: lerp(m.kneeY, m.ankleY, 0.55), long: m.ankleY - 1.5 }[x.skirtLength]
    : { short: lerp(m.crotchY, m.kneeY, 0.35), half: m.kneeY + 1, cropped: lerp(m.kneeY, m.ankleY, 0.72), long: x.pantsFit === "wide" || x.pantsFit === "bootcut" ? m.h - 1.2 : m.ankleY + 1.5 }[x.pantsLength];
  const length = Math.round((hemY - wbY) / 0.97);
  let hem: number;
  if (skirt) hem = hip + { h: -2, a: 12, flare: 26, pleats: 18 }[x.skirtFit];
  else {
    const atHem = legFlat(Math.min(hemY, m.ankleY));
    hem = { skinny: atHem + 1.5, straight: thigh * 0.78, wide: thigh * 0.97, bootcut: thigh * 0.9, jogger: atHem + 2 }[x.pantsFit];
    if (x.pantsLength === "short") hem = Math.max(hem, thigh * 0.95);
  }
  return { waist, hip, rise, thigh, length, hem: Math.round(hem) };
}

// ───────── 공통 스타일 ─────────
const thickStroke = { thin: 0.7, medium: 1, thick: 1.5 };

function fabric(g: { color: string; material: string; pattern: string; patternColor: string; thickness: "thin" | "medium" | "thick" }, sheer = false) {
  const s: Shape = {
    d: "",
    fill: g.color,
    stroke: tint(g.color, -0.35),
    sw: thickStroke[g.thickness],
    shade: true,
    overlay: g.pattern !== "none" ? `pat:${g.pattern}:${g.patternColor}` : undefined,
    overlay2: `mat:${g.material}`,
  };
  if (g.material === "chiffon" || sheer) s.opacity = 0.78;
  return s;
}

const fold = (c: string) => ({ fill: "none", stroke: tint(c, -0.28), sw: 0.8, opacity: 0.6 });

// ───────── 윗옷(상의·아우터·원피스 윗부분) 공통 그리기 ─────────
export interface UpperSpec {
  sizes: TopSizes;
  neckline: Neckline;
  sleeve: SleeveLength;
  sleeveFit: SleeveFit;
  fit: Fit;
  rib: boolean;
  style: Shape;
  color: string;
  logos: string[];
  logoColor: string;
  // 원피스 등: 이 높이 아래부터는 따로 정한 반폭을 쓴다
  lower?: { fromY: number; half: (y: number) => number; sideExtra: (y: number) => number; hemY: number; wavy?: boolean };
  outer?: { kind: Outer["outerKind"]; open: boolean; patternColor: string };
  kind?: Top["topKind"];
}

export interface UpperOut {
  body: Shape[];
  sleeves: Shape[];
  hoodBack: Shape[]; // 앞모습에서 머리 뒤에 오는 후드
  top: Shape[]; // 맨 위에 올릴 디테일 (후드 끈, 로고 등)
  sleeveTop: number | null; // 소매가 시작되는 높이 (이 위로는 맨살 팔을 숨김)
}

export function upper(m: M, view: View, s: UpperSpec): UpperOut {
  const F = m.frame;
  const out: UpperOut = { body: [], sleeves: [], hoodBack: [], top: [], sleeveTop: null };
  const z = s.sizes;
  const st = s.style;
  const c = s.color;
  const hemY = s.lower ? s.lower.hemY : m.neckY - 3 + z.length;
  const off = s.neckline === "offshoulder";
  const bodyHalf0 = (y: number) => m.torsoHalf(y);

  // 몸판 반폭: 옷 단면과 몸 단면 차이만큼 바깥으로
  const flatAt = (y: number) => {
    const t = clamp((y - m.bustY) / Math.max(1, hemY - m.bustY), 0, 1);
    return y <= m.bustY ? z.chest : lerp(z.chest, z.hem, t);
  };
  const half = (y: number): number => {
    if (s.lower && y >= s.lower.fromY) return s.lower.half(y);
    if (s.lower && y > m.bustY) {
      // 가슴 아래 ~ 허리선(치마 시작) 사이는 자연스럽게 이어지게
      const t = clamp((y - m.bustY) / Math.max(1, s.lower.fromY - m.bustY), 0, 1);
      const a = half(m.bustY);
      const b = s.lower.half(s.lower.fromY);
      const body = bodyHalf0(y) + 0.35;
      return Math.max(body, lerp(a, b, t * t * (3 - 2 * t)));
    }
    const bodyFlat = bodyCircAt(m, y) / 2;
    const ease = flatAt(y) - bodyFlat;
    let v = bodyHalf0(y) + Math.max(0.35, ease * 0.42);
    // 레귤러·오버핏은 가슴에서 아래로 떨어지듯
    if (s.fit !== "slim" && y > m.bustY) v = Math.max(v, half(m.bustY) * (s.fit === "over" ? 1 : 0.97));
    return v;
  };
  const drop = Math.max(0, z.shoulder / 2 - (m.shHalf - 0.8));
  const seamX = Math.max(m.shHalf * 0.9, z.shoulder / 2 + 0.6);
  const seamY = m.shY - 0.2 + drop * 0.75;
  const sleeveless = s.sleeve === "none";

  // ── 앞·뒤 ──
  if (view !== "side") {
    const back = view === "back";
    const nk = neckShape(m, back ? (s.neckline === "offshoulder" || s.neckline === "turtle" ? s.neckline : "round") : s.neckline);
    const ys = range(m.armpitY + 1, hemY, 2.5);
    let right: Pt[];
    if (off) {
      const y0 = m.shY + 3.5;
      const w0 = half(y0) + m.armW * 0.95;
      right = [[0, y0 + 0.4], [w0, y0, 1], ...ys.filter((y) => y > y0 + 3).map((y) => [half(y), y] as Pt)];
    } else {
      const slopeY = (x: number) => lerp(m.neckY, m.shY, clamp((x - m.neckHalf) / (m.shHalf - m.neckHalf), 0, 1)) - 0.4;
      right = [...nk.right];
      if (sleeveless) {
        const strapX = Math.max(nk.edgeX + 2.5, m.shHalf * 0.72);
        right.push([strapX, slopeY(strapX), 1], [half(m.armpitY + 1) - 0.6, m.armpitY - 1.5]);
      } else {
        if (drop > 1) right.push([m.shHalf * 0.85, m.shY - 0.7], [seamX, seamY]);
        else right.push([lerp(nk.edgeX, seamX, 0.55), lerp(slopeY(nk.edgeX), seamY, 0.6)], [seamX, seamY]);
        right.push([half(m.armpitY) + drop * 0.4, m.armpitY + drop * 0.5]);
      }
      right.push(...ys.map((y) => [half(y), y] as Pt));
    }
    // 밑단: 가운데가 살짝 내려오게
    const hemPts: Pt[] = s.lower?.wavy
      ? range(0, 1, 1 / 10).map((t, i) => [half(hemY) * (1 - t), hemY + (i % 2 ? 1.4 : 0)] as Pt)
      : [[half(hemY) * 0.5, hemY + 0.5]];
    const pts = mirrorUpper([...right, ...hemPts.slice(0)], off ? [] : nk.center);
    out.body.push({ ...st, d: smooth(F, pts) });

    // 시보리
    if (s.rib) {
      const ribPts = mirror([[half(hemY - 3.5), hemY - 3.5], [half(hemY), hemY, 1]]);
      out.body.push({ ...st, overlay: "mat:rib", d: smooth(F, ribPts) });
    }
    // 목폴라: 목을 감싸는 관
    if (s.neckline === "turtle") out.body.push({ ...st, overlay: "mat:rib", d: smooth(F, mirror([[m.neckHalf + 0.9, m.chinY - 2.2], [m.neckHalf + 1.3, m.neckY + 1], [m.neckHalf + 2, m.neckY + 2.6, 1]])) });
    // 셔츠 카라 + 단추
    if (s.neckline === "collar" && !back) {
      for (const sd of [1, -1]) out.top.push({ ...st, shade: false, d: smooth(F, [[sd * 0.3, nk.depthY], [sd * (m.neckHalf + 0.5), m.neckY - 2.5], [sd * (m.neckHalf + 4.2), m.neckY + 1.2], [sd * (m.neckHalf + 2.4), m.neckY + 6.5, 1], [sd * 0.6, nk.depthY + 0.5, 1]]) });
      out.top.push({ d: line(F, [[0, nk.depthY], [0, hemY - 1]]), ...fold(c) });
      for (let y = nk.depthY + 5; y < hemY - 3; y += 8) out.top.push({ d: ellipse(F, 0.9, y, 0.45, 0.45), fill: tint(c, -0.15) });
    }
    if (s.neckline === "collar" && back) out.top.push({ ...st, shade: false, d: smooth(F, mirror([[0, m.chinY - 1], [m.neckHalf + 1, m.chinY - 0.6], [m.neckHalf + 3.5, m.neckY + 1.5, 1], [0, m.neckY + 3]])) });
    // 후드
    if (s.neckline === "hood") {
      if (back) {
        out.top.push({ ...st, d: smooth(F, mirror([[0, m.chinY - 4], [m.headRx * 1.05, m.chinY - 3], [m.neckHalf + 6, m.neckY + 3], [m.neckHalf + 4, m.shY + 9], [0, m.shY + 15, 1]])) });
        out.top.push({ d: line(F, [[0, m.chinY - 3], [0, m.shY + 14]]), ...fold(c) });
      } else {
        out.hoodBack.push({ ...st, d: smooth(F, mirror([[0, m.chinY + 0.5], [m.neckHalf + 1.5, m.chinY - 0.8], [m.neckHalf + 5, m.neckY - 0.5], [m.neckHalf + 7.5, m.shY + 1.5], [m.neckHalf + 4, m.shY + 3], [m.neckHalf + 1, m.neckY + 2.5]])) });
        for (const sd of [1, -1]) out.top.push({ d: line(F, [[sd * 2.2, nk.depthY - 1], [sd * 2.6, nk.depthY + 12]]), fill: "none", stroke: tint(c, -0.45), sw: 1.4 });
      }
    }
    // 아우터 디테일 (앞 여밈, 깃 등)
    if (s.outer && !back) outerDetails(m, s, out, half, hemY, nk);
    if (s.outer && back && s.outer.kind === "trench") out.top.push({ ...st, shade: false, d: smooth(F, mirror([[0, m.shY + 1], [m.shHalf * 0.95, m.shY + 2], [m.shHalf * 0.9, m.armpitY + 5, 1], [0, m.armpitY + 8, 1]])) });
    // 주름: 가슴 아래, 허리
    if (!back && !s.outer && view === "front") out.top.push(...bustShade(m, c, Math.max(0, half(m.bustY) - m.torsoHalf(m.bustY))));
    if (s.fit === "over") for (const sd of [1, -1]) out.top.push({ d: line(F, [[sd * half(m.armpitY + 3) * 0.75, m.armpitY + 3], [sd * half(m.waistY) * 0.55, m.waistY + 2]]), ...fold(c) });
    // 로고
    for (const lp of s.logos) {
      if (lp === "front" && !back) out.top.push(...logo(m, 0, lerp(m.armpitY, m.waistY, 0.35), 5.5, s.logoColor));
      if (lp === "chest" && !back) out.top.push(...logo(m, -m.bustHalf * 0.48, m.armpitY + 2.5, 1.8, s.logoColor));
      if (lp === "back" && back) out.top.push(...logo(m, 0, lerp(m.shY, m.waistY, 0.33), 6.5, s.logoColor));
    }
  } else {
    // ── 옆 ──
    const easeAt = (y: number) => Math.max(0.35, (flatAt(y) - bodyCircAt(m, y) / 2) * 0.35);
    const fb = m.sideFront(m.bustY);
    const fF = (y: number) => {
      if (s.lower && y >= s.lower.fromY) return m.sideFront(Math.min(y, m.hipY)) + s.lower.sideExtra(y);
      let v = m.sideFront(y) + easeAt(y);
      if (s.fit !== "slim" && y > m.bustY) v = Math.max(v, fb + easeAt(m.bustY) * 0.6);
      return v;
    };
    const bb = m.sideBack(m.bustY);
    const bF = (y: number) => {
      if (s.lower && y >= s.lower.fromY) return Math.max(m.sideBack(Math.min(y, m.hipY)), s.fit === "slim" ? 0 : bb * 0.97) + s.lower.sideExtra(y);
      let v = m.sideBack(y) + easeAt(y) * 1.1;
      // 레귤러·오버핏은 등에서 아래로 떨어지듯
      if (s.fit !== "slim" && y > m.bustY) {
        // 등(견갑골)에서 엉덩이 가장 나온 곳까지 천이 곧게 이어지게
        const pk = m.hipY + 1.5;
        const t = clamp((y - m.bustY) / Math.max(1, pk - m.bustY), 0, 1);
        v = Math.max(v, lerp(bb + easeAt(m.bustY), m.sideBack(pk) + easeAt(pk), t), bb * 0.97);
      }
      return v;
    };
    const depth = { round: 2.5, v: 11, u: 10, square: 8, boat: 1, offshoulder: 0, turtle: -5, collar: 5, hood: 4 }[s.neckline];
    const topF = off ? m.shY + 3.5 : m.neckY + depth;
    const topB = off ? m.shY + 3.5 : s.neckline === "turtle" ? m.chinY - 2.2 : m.neckY - 0.5;
    const ys = range(Math.min(topF, topB) + 0.5, hemY, 2.5);
    const pts: Pt[] = [
      [s.neckline === "turtle" ? m.sideFront(m.chinY - 1.5) + 1.2 : fF(topF), topF, 1],
      ...ys.filter((y) => y > topF).map((y) => [fF(y), y] as Pt),
      [fF(hemY), hemY, 1],
      [-bF(hemY), hemY + 0.3, 1],
      ...[...ys].reverse().filter((y) => y > topB).map((y) => [-bF(y), y] as Pt),
      [-(s.neckline === "turtle" ? m.sideBack(m.chinY - 2) + 1.2 : bF(topB)), topB, 1],
    ];
    out.body.push({ ...st, d: smooth(F, pts) });
    if (s.rib) out.body.push({ ...st, overlay: "mat:rib", d: smooth(F, [[fF(hemY - 3.5), hemY - 3.5], [fF(hemY), hemY, 1], [-bF(hemY), hemY, 1], [-bF(hemY - 3.5), hemY - 3.5]]) });
    if (s.neckline === "hood") out.top.push({ ...st, d: smooth(F, [[-m.sideBack(m.neckY) + 1.5, m.neckY - 1.5], [-m.sideBack(m.neckY) - 3, m.chinY - 0.5], [-m.sideBack(m.shY) - 5, m.shY + 1], [-m.sideBack(m.shY + 6) - 3.5, m.shY + 7], [-m.sideBack(m.shY + 8) - 0.5, m.shY + 9], [-m.sideBack(m.shY) + 2, m.shY + 3]]) });
    if (s.neckline === "collar") out.top.push({ ...st, shade: false, d: smooth(F, [[-m.sideBack(m.neckY) - 0.5, m.chinY - 1], [m.sideFront(m.neckY) - 1, m.neckY - 1.5], [m.sideFront(m.neckY) + 2, m.neckY + 4, 1], [-m.sideBack(m.neckY) + 1, m.neckY + 2]]) });
    if (s.outer && !s.outer.open) out.top.push({ d: line(F, [[fF(topF + 2) - 0.3, topF + 2], ...range(topF + 4, hemY - 1, 4).map((y) => [fF(y) - 0.3, y] as Pt)]), ...fold(c) });
    if (s.logos.includes("sleeve")) out.top.push(...logo(m, m.sideArmCenter(m.armTopY + 6), m.armTopY + 6, 1.6, s.logoColor));
  }

  // ── 소매 ──
  if (!sleeveless) {
    const capH = off ? 0 : m.armW * 0.42 + 0.6 * Math.max(0.4, z.armhole * 0.27 - m.armHalf(m.armTopY)) + (s.sleeveFit === "puff" ? 1.5 : 0);
    const y0 = off ? m.shY + 3.5 : m.armTopY + drop * 0.75;
    out.sleeveTop = y0;
    const yEnd = Math.min(m.wristY + 4, seamY + z.sleeve);
    const topW = Math.max(0.4, z.armhole * 0.27 - m.armHalf(m.armTopY));
    const endW = Math.max(0.3, z.sleeveWidth * 0.32 - m.armHalf(yEnd));
    const puff = s.sleeveFit === "puff";
    const widen = (y: number) => {
      const t = clamp((y - y0) / Math.max(1, yEnd - y0), 0, 1);
      let w = lerp(topW, endW, t);
      if (puff) w += Math.sin(Math.PI * Math.min(1, t * 1.3)) * 2.4;
      if (s.rib && s.sleeve === "long" && y > yEnd - 4) w = 0.5;
      return w;
    };
    const sides = view === "side" ? [0] : [1, -1];
    for (const sd of sides) {
      const pts = armPts(m, view, sd, y0, yEnd, widen, capH);
      const sh: Shape = { ...st, d: smooth(m.frame, pts) };
      if (s.outer?.kind === "stadium") { sh.fill = s.outer.patternColor; sh.stroke = tint(s.outer.patternColor, -0.35); sh.overlay = undefined; sh.overlay2 = "mat:leather"; }
      out.sleeves.push(sh);
      if (s.rib && s.sleeve === "long") out.sleeves.push({ ...st, overlay: "mat:rib", d: smooth(m.frame, armPts(m, view, sd, yEnd - 4, yEnd, () => 0.5, 0)) });
      if (s.neckline === "collar" && s.sleeve === "long") out.sleeves.push({ ...st, shade: false, d: smooth(m.frame, armPts(m, view, sd, yEnd - 5, yEnd, () => endW + 0.2, 0)) });
      // 트랙 저지: 소매 옆 두 줄
      if (s.outer?.kind === "jersey" && view !== "side") {
        const cx = (y: number) => sd * (m.armCenter(y) + m.armHalf(y) + widen(y) * 0.55);
        out.sleeves.push({ d: line(m.frame, range(y0 + 2, yEnd - 1, 4).map((y) => [cx(y), y] as Pt)), fill: "none", stroke: s.outer.patternColor, sw: 2.2 });
      }
      // 팔꿈치 주름
      if (yEnd > m.elbowY + 2) {
        const cx = view === "side" ? m.sideArmCenter(m.elbowY) : sd * m.armCenter(m.elbowY);
        out.sleeves.push({ d: line(m.frame, [[cx - m.armHalf(m.elbowY) * 0.6, m.elbowY - 1], [cx, m.elbowY + 0.3], [cx + m.armHalf(m.elbowY) * 0.5, m.elbowY - 0.6]]), ...fold(c) });
      }
    }
    if (s.logos.includes("sleeve") && view === "front") out.sleeves.push(...logo(m, -(m.armCenter(m.armTopY + 7)), m.armTopY + 7, 1.5, s.logoColor));
  }
  return out;
}

// 목선 모양: 오른쪽 절반 점(가운데 → 바깥), 가운데 깊이
function neckShape(m: M, n: Neckline) {
  const nh = m.neckHalf;
  const ny = m.neckY - 0.6;
  const d = { round: 2.6, v: 12, u: 11, square: 9, boat: 1.2, offshoulder: 0, turtle: 0, collar: 6.5, hood: 7 }[n];
  const w = { round: nh + 1.4, v: nh + 1.6, u: nh + 3.6, square: nh + 4.6, boat: nh + 7, offshoulder: nh, turtle: nh + 1.2, collar: nh + 0.6, hood: nh + 1.5 }[n];
  const depthY = ny + d;
  let center: Pt[];
  if (n === "v" || n === "collar" || n === "hood") center = [[w * 0.55, ny + d * 0.45], [0, depthY, 1]];
  else if (n === "square") center = [[w, depthY, 1], [0, depthY]];
  else if (n === "turtle") center = [[0, m.neckY + 2.6]];
  else center = [[w * 0.8, ny + d * 0.6], [w * 0.4, depthY - 0.2], [0, depthY]];
  return { right: [[w, ny - (n === "turtle" ? 0 : 0.2), n === "square" ? 1 : undefined] as unknown as Pt].map((p) => (p[2] ? p : ([p[0], p[1]] as Pt))), center, edgeX: w, depthY };
}

// 오른쪽 절반(목→어깨→옆→밑단) + 목선 가운데 점들로 전체 닫힌 모양 만들기
function mirrorUpper(right: Pt[], center: Pt[]): Pt[] {
  const left = [...right].reverse().map((p) => (p[2] ? ([-p[0], p[1], 1] as Pt) : ([-p[0], p[1]] as Pt)));
  // 목선: 왼쪽 목 끝 → 가운데 → 오른쪽 목 끝
  const neckLeft = center.map((p) => (p[2] ? ([-p[0], p[1], 1] as Pt) : ([-p[0], p[1]] as Pt)));
  const neckRight = center.filter((p) => p[0] !== 0);
  const mid = center.filter((p) => p[0] === 0);
  return [...right, ...left, ...neckLeft.filter((p) => p[0] !== 0), ...mid, ...[...neckRight].reverse()];
}

// 아우터 앞 여밈·깃 디테일
function outerDetails(m: M, s: UpperSpec, out: UpperOut, half: (y: number) => number, hemY: number, nk: ReturnType<typeof neckShape>) {
  const F = m.frame;
  const o = s.outer!;
  const c = s.color;
  const st = s.style;
  const k = o.kind;
  const lapel = k === "singleCoat" || k === "doubleCoat" || k === "trench" || k === "halfCoat" || k === "blazer" || k === "leather";
  const stand = k === "padding" || k === "longPadding" || k === "windbreaker" || k === "jersey" || k === "fleece";
  const topY = nk.depthY;
  if (o.open) {
    // 열린 앞판: 안쪽이 보이게 가운데를 비운다 (안감 색으로 앞판 가장자리)
    const gap = (y: number) => lerp(m.neckHalf * 0.9, Math.min(half(y) * 0.55, m.waistHalf * 0.55), clamp((y - topY) / (hemY - topY), 0, 1));
    const ys = range(topY, hemY, 3);
    out.top.push({ d: smooth(F, [...ys.map((y) => [gap(y), y] as Pt), [-gap(hemY), hemY + 0.5, 1], ...[...ys].reverse().map((y) => [-gap(y), y] as Pt)]), fill: "__inner__", stroke: "none" });
    for (const sd of [1, -1]) out.top.push({ d: line(F, ys.map((y) => [sd * gap(y), y] as Pt)), fill: "none", stroke: tint(c, -0.4), sw: 1.3 });
  } else {
    const off = k === "doubleCoat" ? 3.5 : k === "leather" ? 2.5 : 0;
    out.top.push({ d: line(F, range(topY, hemY - 0.5, 4).map((y) => [off, y] as Pt)), fill: "none", stroke: tint(c, -0.4), sw: 1.2 });
    if (k === "doubleCoat") for (let y = topY + 6; y < Math.min(hemY - 4, m.hipY); y += 9) for (const x of [-3.5, 6]) out.top.push({ d: ellipse(F, x, y, 0.7, 0.7), fill: tint(c, -0.3) });
    if (k === "singleCoat" || k === "halfCoat" || k === "blazer" || k === "cardigan" || k === "trench" || k === "stadium" || k === "denimJacket") for (let y = topY + 5; y < Math.min(hemY - 3, m.hipY + 2); y += k === "cardigan" ? 6 : 9) out.top.push({ d: ellipse(F, 1.4, y, 0.6, 0.6), fill: tint(c, -0.3) });
  }
  if (lapel) for (const sd of [1, -1]) out.top.push({ ...st, shade: false, d: smooth(F, [[sd * (m.neckHalf + 0.3), m.neckY - 2], [sd * (m.neckHalf + 4.5), m.neckY + 2], [sd * (m.neckHalf + 3.2), m.neckY + 4, 1], [sd * (m.neckHalf + 5), m.neckY + 6, 1], [sd * 1.2, topY + 1, 1], [sd * (m.neckHalf * 0.6), m.neckY + 1]]) });
  if (stand) out.top.push({ ...st, d: smooth(F, mirror([[m.neckHalf + 1.2, m.chinY - 2.5], [m.neckHalf + 2, m.neckY + 1.5, 1], [0, m.neckY + 2.5, 1]])) });
  if (k === "stadium" || k === "cardigan") out.top.push({ ...st, overlay: "mat:rib", d: smooth(F, mirror([[half(hemY - 4), hemY - 4], [half(hemY), hemY, 1]])) });
  if (k === "stadium") out.top.push({ ...st, overlay: "mat:rib", d: smooth(F, [[-(m.neckHalf + 1.5), m.neckY - 1.5], [m.neckHalf + 1.5, m.neckY - 1.5], [m.neckHalf + 3, m.neckY + 3, 1], [1, topY + 2, 1], [-1, topY + 2, 1], [-(m.neckHalf + 3), m.neckY + 3, 1]]) });
  if (k === "hoodZip") out.hoodBack.push({ ...st, d: smooth(F, mirror([[0, m.chinY + 0.5], [m.neckHalf + 1.5, m.chinY - 0.8], [m.neckHalf + 5, m.neckY - 0.5], [m.neckHalf + 7.5, m.shY + 1.5], [m.neckHalf + 4, m.shY + 3], [m.neckHalf + 1, m.neckY + 2.5]])) });
  if (k === "padding" || k === "longPadding") for (let y = m.shY + 6; y < hemY - 2; y += 7) out.top.push({ d: line(F, [[-half(y) + 0.5, y], [-half(y) * 0.5, y + 0.6], [0, y + 0.8], [half(y) * 0.5, y + 0.6], [half(y) - 0.5, y]]), fill: "none", stroke: tint(c, -0.3), sw: 1.1 });
  if (k === "denimJacket" || k === "trench") for (const sd of [1, -1]) out.top.push({ d: smooth(F, [[sd * m.bustHalf * 0.3, m.armpitY + 3], [sd * m.bustHalf * 0.75, m.armpitY + 3], [sd * m.bustHalf * 0.75, m.armpitY + 8, 1], [sd * m.bustHalf * 0.3, m.armpitY + 8, 1]]), fill: "none", stroke: tint(c, -0.35), sw: 1 });
  if (k === "trench" || k === "singleCoat" || k === "doubleCoat") out.top.push({ d: line(F, [[-half(m.waistY), m.waistY], [0, m.waistY + 0.4], [half(m.waistY), m.waistY]]), fill: "none", stroke: tint(c, -0.35), sw: k === "trench" ? 2.6 : 0 });
}

// 가상 로고: 원 + 별 모양
export function logo(m: M, x: number, y: number, r: number, color: string): Shape[] {
  const F = m.frame;
  const star: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4 - Math.PI / 2;
    const rr = i % 2 === 0 ? r * 0.72 : r * 0.24;
    star.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr, 1]);
  }
  return [
    { d: ellipse(F, x, y, r, r), fill: "none", stroke: color, sw: Math.max(0.8, r * 0.35) },
    { d: smooth(F, star), fill: color },
  ];
}

// ───────── 상의 ─────────
export function topSizes(m: M, t: Top): TopSizes {
  return t.sizes ?? autoTopSizes(m, { fit: t.fit, length: t.length, sleeve: t.sleeve, sleeveFit: t.sleeveFit, rib: t.rib });
}

export function drawTop(m: M, view: View, t: Top, tuckedInto: number | null): UpperOut {
  const sizes = topSizes(m, t);
  const spec: UpperSpec = {
    sizes, neckline: t.neckline, sleeve: t.sleeve, sleeveFit: t.sleeveFit, fit: t.fit, rib: t.rib,
    style: fabric(t), color: t.color, logos: t.logos, logoColor: t.logoColor, kind: t.topKind,
  };
  // 넣어 입으면 하의 허리선 아래 몇 cm 까지만
  if (tuckedInto !== null) spec.sizes = { ...sizes, length: Math.min(sizes.length, tuckedInto - m.neckY + 3 + 4) };
  const o = upper(m, view, spec);
  if (tuckedInto !== null && view !== "side") {
    // 넣어 입은 블라우징(허리 위 살짝 부푼 주름)
    for (const sd of [1, -1]) o.top.push({ d: line(m.frame, [[sd * m.torsoHalf(tuckedInto - 3) * 0.6, tuckedInto - 4], [sd * m.torsoHalf(tuckedInto) * 0.4, tuckedInto - 0.5]]), ...fold(t.color) });
  }
  return o;
}

// ───────── 아우터 ─────────
export const OUTER_DEFAULTS: Record<Outer["outerKind"], { length: Outer["length"]; material: Outer["material"]; neckline: Neckline; rib: boolean; puffy?: boolean }> = {
  padding: { length: "hip", material: "padding", neckline: "turtle", rib: false, puffy: true },
  longPadding: { length: "long", material: "padding", neckline: "turtle", rib: false, puffy: true },
  hoodZip: { length: "hip", material: "cotton", neckline: "hood", rib: true },
  windbreaker: { length: "hip", material: "nylon", neckline: "turtle", rib: false },
  jersey: { length: "hip", material: "jersey", neckline: "turtle", rib: true },
  singleCoat: { length: "knee", material: "wool", neckline: "v", rib: false },
  doubleCoat: { length: "knee", material: "wool", neckline: "v", rib: false },
  trench: { length: "knee", material: "cotton", neckline: "v", rib: false },
  halfCoat: { length: "thigh", material: "wool", neckline: "v", rib: false },
  leather: { length: "waist", material: "leather", neckline: "v", rib: false },
  stadium: { length: "hip", material: "wool", neckline: "v", rib: true },
  blazer: { length: "hip", material: "wool", neckline: "v", rib: false },
  cardigan: { length: "hip", material: "knit", neckline: "v", rib: false },
  denimJacket: { length: "waist", material: "denim", neckline: "collar", rib: false },
  fleece: { length: "hip", material: "fleece", neckline: "turtle", rib: true },
};

export function outerSizes(m: M, o: Outer): TopSizes {
  const d = OUTER_DEFAULTS[o.outerKind];
  const len = o.length === "long" ? "outerLong" : o.length;
  return o.sizes ?? autoTopSizes(m, { fit: o.fit, length: len, sleeve: "long", sleeveFit: o.fit === "over" ? "over" : "regular", rib: d.rib && !d.puffy, outer: true, puffy: d.puffy || o.thickness === "thick" });
}

export function drawOuter(m: M, view: View, o: Outer): UpperOut {
  const d = OUTER_DEFAULTS[o.outerKind];
  const sizes = outerSizes(m, o);
  const hemY = m.neckY - 3 + sizes.length;
  // 엉덩이 아래로 내려가는 긴 아우터는 아래로 갈수록 살짝 퍼지게
  const below = hemY > m.hipY + 4;
  const spec: UpperSpec = {
    sizes, neckline: d.neckline === "turtle" ? "turtle" : d.neckline, sleeve: "long", sleeveFit: o.fit === "over" ? "over" : "regular", fit: o.fit,
    rib: d.rib, style: fabric(o), color: o.color, logos: o.logos, logoColor: o.logoColor,
    outer: { kind: o.outerKind, open: o.open, patternColor: o.patternColor },
  };
  if (below) {
    const hipHalf = m.torsoHalf(m.hipY) + Math.max(1, (sizes.chest - m.b.hip / 2) * 0.4);
    spec.lower = {
      fromY: m.hipY,
      half: (y) => hipHalf + (y - m.hipY) * 0.07,
      sideExtra: (y) => 1.5 + (y - m.hipY) * 0.05,
      hemY,
    };
  }
  if (o.outerKind === "jersey") spec.style = { ...spec.style };
  return upper(m, view, spec);
}

// ───────── 원피스 ─────────
export function drawDress(m: M, view: View, x: Dress): UpperOut {
  const skirtHemY = { mini: lerp(m.crotchY, m.kneeY, 0.35), knee: m.kneeY + 2, midi: lerp(m.kneeY, m.ankleY, 0.55), long: m.ankleY - 1.5 }[x.skirtLength];
  const wl = x.waistline === "high" ? lerp(m.underY, m.waistY, 0.4) : x.waistline === "natural" ? m.waistY : m.hipY;
  const sizes = autoTopSizes(m, { fit: x.fit, length: "waist", sleeve: x.sleeve, sleeveFit: x.sleeveFit, rib: false });
  const spread = { h: 0.02, a: 0.2, flare: 0.36, pleats: 0.28 }[x.skirtFit];
  const easeTop = Math.max(0.35, (sizes.chest - m.b.bust / 2) * 0.42);
  const startHalf = x.waistline === "none" ? m.torsoHalf(wl) + easeTop : m.torsoHalf(wl) + 0.5;
  const halfAt = (y: number) => {
    if (y <= m.hipY) return Math.max(startHalf + (y - wl) * spread * 0.6, m.torsoHalf(y) + 0.6);
    const hipH = Math.max(startHalf + (m.hipY - wl) * spread * 0.6, m.torsoHalf(m.hipY) + 0.6);
    return hipH + (y - m.hipY) * spread;
  };
  const spec: UpperSpec = {
    sizes, neckline: x.neckline, sleeve: x.sleeve, sleeveFit: x.sleeveFit, fit: x.fit, rib: false,
    style: fabric(x), color: x.color, logos: x.logos, logoColor: x.logoColor,
    lower: { fromY: wl, half: halfAt, sideExtra: (y) => 0.6 + Math.max(0, y - m.hipY) * spread * 0.8, hemY: skirtHemY, wavy: x.skirtFit === "flare" },
  };
  const o = upper(m, view, spec);
  if (x.waistline !== "none" && view !== "side") o.top.push({ d: line(m.frame, [[-startHalf, wl], [0, wl + 0.5], [startHalf, wl]]), ...fold(x.color) });
  if (x.skirtFit === "pleats" && view !== "side") for (let i = -3; i <= 3; i++) o.top.push({ d: line(m.frame, [[i * startHalf * 0.28, Math.max(wl, m.hipY - 6)], [i * halfAt(skirtHemY) * 0.28, skirtHemY]]), ...fold(x.color) });
  return o;
}

// ───────── 하의 ─────────
export function bottomSizes(m: M, x: Bottom): BottomSizes {
  return x.sizes ?? autoBottomSizes(m, x);
}

export function waistbandY(m: M, x: Bottom): number {
  return m.crotchY + 1 - bottomSizes(m, x).rise * RISE_V;
}

export function drawBottom(m: M, view: View, x: Bottom): Shape[] {
  const F = m.frame;
  const z = bottomSizes(m, x);
  const st = fabric(x, x.sheer !== "none");
  if (x.sheer === "yes") st.opacity = 0.6;
  const c = x.color;
  const wbY = m.crotchY + 1 - z.rise * RISE_V;
  const hemY = Math.min(m.h - 0.6, wbY + z.length * 0.97);
  const out: Shape[] = [];
  // 몸통 부분(허리~엉덩이) 반폭
  const upperHalf = (y: number) => {
    const t = clamp((y - wbY) / Math.max(1, m.hipY - wbY), 0, 1);
    const flat = lerp(z.waist, z.hip, t);
    const ease = flat - bodyCircAt(m, y) / 2;
    return m.torsoHalf(y) + Math.max(0.3, ease * 0.4);
  };

  if (x.type === "skirt") {
    const spread = { h: -0.02, a: 0.2, flare: 0.36, pleats: 0.26 }[x.skirtFit];
    const hipH = upperHalf(Math.max(m.hipY, wbY + 1));
    const hemHalf = Math.max(hipH * 0.92, z.hem * 0.35);
    const half = (y: number) => {
      if (y <= m.hipY) return upperHalf(y);
      const t = clamp((y - m.hipY) / Math.max(1, hemY - m.hipY), 0, 1);
      return lerp(hipH, hemHalf, x.skirtFit === "flare" ? Math.sqrt(t) : t);
    };
    if (view === "side") {
      const ex = (y: number) => 0.5 + Math.max(0, y - m.hipY) * Math.max(0, spread) * 0.8;
      const ys = range(wbY, hemY, 2.5);
      out.push({ ...st, d: smooth(F, [...ys.map((y) => [m.sideFront(Math.min(y, m.hipY)) + ex(y), y] as Pt), [m.sideFront(m.hipY) + ex(hemY), hemY, 1], [-(m.sideBack(m.hipY) + ex(hemY)), hemY, 1], ...[...ys].reverse().map((y) => [-(m.sideBack(Math.min(y, m.hipY)) + ex(y)), y] as Pt)]) });
      return out;
    }
    const ys = range(wbY, hemY, 2.5);
    const right: Pt[] = ys.map((y) => [half(y), y] as Pt);
    const hem: Pt[] = x.skirtFit === "flare"
      ? range(0, 1, 1 / 12).map((t, i) => [half(hemY) * (1 - 2 * t), hemY + (i % 2 ? 1.5 : 0)] as Pt)
      : [[half(hemY), hemY, 1], [0, hemY + 0.6], [-half(hemY), hemY, 1]];
    out.push({ ...st, d: smooth(F, [...right, ...hem, ...[...ys].reverse().map((y) => [-half(y), y] as Pt)]) });
    out.push({ ...st, shade: false, d: smooth(F, mirror([[upperHalf(wbY), wbY, 1], [upperHalf(wbY + 3), wbY + 3, 1]])) });
    if (x.skirtFit === "pleats" || x.skirtFit === "flare") for (let i = -3; i <= 3; i++) out.push({ d: line(F, [[i * upperHalf(m.hipY - 3) * 0.28, m.hipY - 3], [i * half(hemY) * 0.28, hemY - 0.5]]), ...fold(c) });
    return out;
  }

  // 바지
  const legFlat = (y: number) => m.legHalf(Math.min(y, m.ankleY)) * 2 * 1.55;
  const kneeFlat = x.pantsFit === "bootcut" ? z.thigh * 0.68 : x.pantsFit === "skinny" ? legFlat(m.kneeY) + 1 : lerp(z.thigh, z.hem, 0.5);
  const gFlat = (y: number) => {
    const y1 = m.crotchY + 3;
    if (y <= y1) return z.thigh;
    if (y <= m.kneeY) return lerp(z.thigh, kneeFlat, (y - y1) / Math.max(1, m.kneeY - y1));
    return lerp(kneeFlat, z.hem, clamp((y - m.kneeY) / Math.max(1, hemY - m.kneeY), 0, 1));
  };
  const legW = (y: number) => {
    let w = m.legHalf(Math.min(y, m.ankleY)) + Math.max(0.25, (gFlat(y) - legFlat(y)) * 0.42);
    if (x.pantsFit === "jogger" && y > hemY - 4) w = m.legHalf(Math.min(y, m.ankleY)) + 0.6;
    return w;
  };

  if (view === "side") {
    const ys = range(wbY, hemY, 2.5);
    const ex = (y: number) => (y < m.crotchY ? Math.max(0.3, (lerp(z.waist, z.hip, clamp((y - wbY) / Math.max(1, m.hipY - wbY), 0, 1)) - bodyCircAt(m, y) / 2) * 0.35) : legW(y) - m.legHalf(Math.min(y, m.ankleY)));
    const fF = (y: number) => {
      let v = m.sideFront(Math.min(y, m.ankleY)) + ex(y);
      if (x.pantsFit === "wide" || x.pantsFit === "straight" || x.pantsFit === "bootcut") if (y > m.kneeY) v = Math.max(v, m.sideFront(m.kneeY) + ex(y) * 0.8);
      return v;
    };
    const bF = (y: number) => {
      let v = m.sideBack(Math.min(y, m.ankleY)) + ex(y) * 0.9;
      if (x.pantsFit === "wide" || x.pantsFit === "straight" || x.pantsFit === "bootcut") if (y > m.kneeY) v = Math.max(v, m.sideBack(m.kneeY) * 0.9 + ex(y) * 0.7);
      return v;
    };
    out.push({ ...st, d: smooth(F, [...ys.map((y) => [fF(y), y] as Pt), [fF(hemY), hemY, 1], [-bF(hemY), hemY, 1], ...[...ys].reverse().map((y) => [-bF(y), y] as Pt)]) });
    out.push({ d: line(F, [[1, wbY + 3], [0.5, m.crotchY - 2], [0.8, hemY - 1]]), ...fold(c) });
    return out;
  }

  const ty = range(wbY, m.hipY, 2.5);
  const ly = range(Math.max(m.hipY, wbY) + 1, hemY, 2.5);
  const hipOut = upperHalf(Math.max(wbY, m.hipY));
  const outer = (y: number) => {
    if (y <= m.hipY) return upperHalf(y);
    const t = clamp((y - m.hipY) / Math.max(1, m.crotchY + 12 - m.hipY), 0, 1);
    const sm = t * t * (3 - 2 * t);
    return Math.max(m.legCenter(y) + legW(y) * (1 - (1 - sm) * 0.3), lerp(hipOut, m.legCenter(y) + legW(y), sm));
  };
  const inner = (y: number) => Math.max(0.25, m.legCenter(y) - legW(y) * 0.95);
  const right: Pt[] = [
    [upperHalf(wbY), wbY, 1],
    ...ty.slice(1).map((y) => [upperHalf(y), y] as Pt),
    ...ly.map((y) => [outer(y), y] as Pt),
    [outer(hemY), hemY, 1],
    [inner(hemY), hemY, 1],
    ...[...ly].reverse().filter((y) => y > m.crotchY + 1).map((y) => [inner(y), y] as Pt),
    [0, m.crotchY + 0.8, 1],
  ];
  const left = [...right].reverse().slice(1).map((p) => (p[2] ? ([-p[0], p[1], 1] as Pt) : ([-p[0], p[1]] as Pt)));
  out.push({ ...st, d: smooth(F, [...right, ...left]) });
  // 허리 밴드
  out.push({ ...st, shade: false, d: smooth(F, mirror([[upperHalf(wbY), wbY, 1], [upperHalf(wbY + 3.2), wbY + 3.2, 1]])) });
  if (x.pantsFit === "jogger") for (const sd of [1, -1]) out.push({ ...st, overlay: "mat:rib", d: smooth(F, [[sd * inner(hemY - 4), hemY - 4], [sd * outer(hemY - 4), hemY - 4], [sd * outer(hemY), hemY, 1], [sd * inner(hemY), hemY, 1]]) });
  // 디테일
  if (view === "front") {
    out.push({ d: line(F, [[0, wbY + 3.2], [0.3, m.crotchY - 3], [1.8, m.crotchY - 1]]), ...fold(c) });
    for (const sd of [1, -1]) out.push({ d: line(F, [[sd * upperHalf(wbY + 3) * 0.6, wbY + 3.2], [sd * upperHalf(wbY + 9) * 0.95, wbY + 10]]), ...fold(c) });
    // 무릎·사타구니 주름
    for (const sd of [1, -1]) {
      out.push({ d: line(F, [[sd * 0.8, m.crotchY + 1], [sd * (m.legCenter(m.crotchY + 6) - 1), m.crotchY + 6]]), ...fold(c) });
      if (hemY > m.kneeY + 3 && x.pantsFit !== "skinny") out.push({ d: line(F, [[sd * (m.legCenter(m.kneeY) - legW(m.kneeY) * 0.5), m.kneeY], [sd * m.legCenter(m.kneeY), m.kneeY + 1], [sd * (m.legCenter(m.kneeY) + legW(m.kneeY) * 0.4), m.kneeY - 0.5]]), ...fold(c) });
    }
  } else {
    for (const sd of [1, -1]) {
      const cx = sd * m.hipHalf * 0.45;
      out.push({ d: smooth(F, [[cx - 3.3, m.hipY - 4.5, 1], [cx + 3.3, m.hipY - 4.5, 1], [cx + 2.9, m.hipY + 2, 1], [cx, m.hipY + 3.5, 1], [cx - 2.9, m.hipY + 2, 1]]), ...fold(c) });
    }
    out.push({ d: line(F, [[0, wbY + 3.2], [0, m.crotchY]]), ...fold(c) });
  }
  if (x.material === "denim") for (const sd of [1, -1]) out.push({ d: line(F, range(m.crotchY + 2, hemY - 1, 5).map((y) => [sd * (m.legCenter(y) + legW(y) - 0.8), y] as Pt)), fill: "none", stroke: "#c9a14a", sw: 0.7, opacity: 0.7 });
  return out;
}

// px, py, interp 를 다른 파일에서도 쓸 수 있게 다시 내보냄
export { px, py };
