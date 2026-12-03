// 그리기 공통 도구: 좌표 변환, 부드러운 곡선, 보간
export const VIEW_W = 320;
export const VIEW_H = 620;
export const CX = VIEW_W / 2; // 몸의 가운데 x
export const FLOOR = 604; // 바닥 y
export const K = 560 / 200; // 1cm = 2.8px (200cm까지 같은 배율로 그려서 키 차이가 보이게)

// x, y (cm) + 꺾이는 점 표시(1이면 그 점에서 각지게)
export type Pt = [number, number] | [number, number, 1];

export interface Shape {
  d: string;
  fill: string;
  stroke?: string;
  sw?: number;
  opacity?: number;
  overlay?: string; // 질감·무늬 패턴 id (fill 위에 한 번 더 그림)
  overlay2?: string;
  shade?: boolean; // 원통형 음영(입체감) 덧칠
  clip?: string; // 이 경로 안쪽만 보이게 (열린 아우터 안쪽 등)
  outline?: string; // 테두리를 이 경로로만 그림 (윗변을 숨길 때)
  blur?: number; // 흐림 정도(음영용)
}

// 높이 기준: 머리 꼭대기 y(cm) → 화면 y
export interface Frame {
  top: number; // 머리 꼭대기의 바닥 기준 위치를 cm 로 환산한 값
}

export const px = (x: number) => CX + x * K;
export const py = (f: Frame, y: number) => (f.top + y) * K;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// (y, 값) 목록 사이를 부드럽게 보간
export function interp(pts: [number, number][], y: number): number {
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

export function range(a: number, b: number, step = 2): number[] {
  if (b <= a) return [a];
  const n = Math.max(1, Math.ceil((b - a) / step));
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(a + ((b - a) * i) / n);
  return out;
}

// 너무 가까운 점을 줄여서 곡선이 울퉁불퉁하지 않게
function thin(pts: Pt[], minDist: number): Pt[] {
  const out: Pt[] = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (!last || p[2] || last[2] || Math.hypot(p[0] - last[0], p[1] - last[1]) >= minDist) out.push(p);
  }
  return out;
}

// 점들을 지나는 부드러운 닫힌 곡선(Catmull-Rom → 베지어). 꺾이는 점은 각지게 유지
export function smooth(f: Frame, input: Pt[], closed = true, tension = 1): string {
  const pts = thin(input, 1.2);
  // 닫힌 도형에서 마지막 점이 첫 점과 겹치면 뾰족한 돌기가 생기므로 뺀다
  while (closed && pts.length > 2) {
    const a = pts[0], z = pts[pts.length - 1];
    if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 0.6) pts.pop();
    else break;
  }
  const n = pts.length;
  if (n < 2) return "";
  const P = pts.map((p) => [px(p[0]), py(f, p[1])] as [number, number]);
  const corner = pts.map((p) => p[2] === 1);
  const get = (i: number) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
  const tangent = (i: number): [number, number] => {
    const ii = closed ? (i + n) % n : i;
    if (corner[ii] || (!closed && (i === 0 || i === n - 1))) return [0, 0];
    const a = get(i - 1), b = get(i + 1);
    return [((b[0] - a[0]) / 2) * tension, ((b[1] - a[1]) / 2) * tension];
  };
  let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i), p1 = get(i + 1);
    const t0 = tangent(i), t1 = tangent(i + 1);
    const c1 = [p0[0] + t0[0] / 3, p0[1] + t0[1] / 3];
    const c2 = [p1[0] - t1[0] / 3, p1[1] - t1[1] / 3];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p1[0].toFixed(1)},${p1[1].toFixed(1)}`;
  }
  return closed ? d + " Z" : d;
}

// 열린 곡선(주름·선)
export function line(f: Frame, pts: Pt[]): string {
  return smooth(f, pts, false);
}

export function ellipse(f: Frame, x: number, y: number, rx: number, ry: number): string {
  const X = px(x), Y = py(f, y), RX = rx * K, RY = ry * K;
  return `M${(X - RX).toFixed(1)},${Y.toFixed(1)} a${RX.toFixed(1)},${RY.toFixed(1)} 0 1,0 ${(RX * 2).toFixed(1)},0 a${RX.toFixed(1)},${RY.toFixed(1)} 0 1,0 ${(-RX * 2).toFixed(1)},0 Z`;
}

// 좌우 대칭 모양: 오른쪽 가장자리 점(위→아래)을 주면 왼쪽을 거울처럼 붙인다
export function mirror(right: Pt[]): Pt[] {
  const left = [...right].reverse().map((p) => (p[2] ? ([-p[0], p[1], 1] as Pt) : ([-p[0], p[1]] as Pt)));
  return [...right, ...left];
}

// 색을 밝게(+)/어둡게(-)
export function tint(hex: string, amt: number): string {
  const m = hex.replace("#", "");
  const n = parseInt(m.length === 3 ? m.split("").map((c) => c + c).join("") : m, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return `rgb(${r},${g},${b})`;
}
