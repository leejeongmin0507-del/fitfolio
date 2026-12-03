// 몸 + 입은 옷 전체를 그리는 순서대로 모아 주는 파일
import type { Body, Outfit, View } from "./types";
import { bodyLayers, measure } from "./body";
import type { M } from "./body";
import { drawBottom, drawDress, drawOuter, drawTop, waistbandY } from "./garments";
import type { UpperOut } from "./garments";
import { drawAccs, drawShoes, drawSocks } from "./extras";
import { lerp, smooth } from "./draw";
import type { Shape } from "./draw";

export const EMPTY_OUTFIT: Outfit = { inner: null, top: null, outer: null, bottom: null, dress: null, socks: null, shoes: null, accs: [] };

const NECK_DEPTH = { round: 2, v: 11, u: 10, square: 8.4, boat: 0.6, offshoulder: 4, turtle: -3, collar: 5.9, hood: 6.4 };

export function renderFigure(body: Body, view: View, o: Outfit): { m: M; shapes: Shape[] } {
  const m = measure(body);
  const L = bodyLayers(m, view);
  const S: Shape[] = [];
  const add = (xs: Shape[] | undefined) => xs && S.push(...xs);

  const bottomWb = o.bottom ? waistbandY(m, o.bottom) : null;
  const topTuck = !!(o.top && o.top.tuck && bottomWb !== null && !o.dress);
  const innerTuck = !!(o.inner && (o.inner.tuck || topTuck) && bottomWb !== null && !o.dress);
  const inner = o.inner ? drawTop(m, view, o.inner, innerTuck ? bottomWb : null) : null;
  const top = o.top ? drawTop(m, view, o.top, topTuck ? bottomWb : null) : null;
  const dress = o.dress ? drawDress(m, view, o.dress) : null;
  const outer = o.outer ? drawOuter(m, view, o.outer) : null;
  const dressWaist = o.dress && o.dress.waistline !== "none" ? (o.dress.waistline === "high" ? lerp(m.underY, m.waistY, 0.4) : m.waistY) - 1.5 : null;
  const acc = drawAccs(m, view, o.accs, bottomWb ?? dressWaist);
  const wearsUpper = !!(inner || top || dress || outer);

  add(L.behind);
  if (view === "front") { add(top?.hoodBack); add(outer?.hoodBack); }
  add(L.base);
  if (!wearsUpper) add(L.lines);
  if (o.socks) add(drawSocks(m, view, o.socks));
  if (o.shoes) add(drawShoes(m, view, o.shoes));

  const upperBody = (u: UpperOut | null) => u && add(u.body);
  // 넣어 입은 상의 → 하의 → 벨트 → 빼 입은 상의 순서
  if (innerTuck) upperBody(inner);
  if (topTuck) { upperBody(top); add(top?.top); }
  if (o.bottom) add(drawBottom(m, view, o.bottom));
  if (bottomWb !== null && !dress) add(acc.underTop);
  if (!innerTuck) upperBody(inner);
  if (dress) { add(dress.body); add(dress.top); add(acc.underTop); }
  if (!topTuck) { upperBody(top); add(top?.top); }
  // 안에 받쳐 입은 옷의 카라·목 부분은 겉 상의 목선 위로만 보이게
  if (inner) {
    const cover = o.top ?? null;
    if (cover && view !== "side") {
      const lim = m.neckY - 0.6 + NECK_DEPTH[cover.neckline];
      const clip = smooth(m.frame, [[-80, -20, 1], [80, -20, 1], [80, lim, 1], [-80, lim, 1]]);
      add(inner.top.map((s) => ({ ...s, clip })));
    } else add(inner.top);
  }

  // 아우터 (열고 입으면 안쪽 옷이 가운데로 보이게)
  if (outer) {
    add(outer.body);
    const gap = outer.top.find((s) => s.fill === "__inner__");
    if (gap) {
      const under: Shape[] = [...L.base.filter((_, i) => i === L.base.length - 1)];
      if (o.bottom) under.push(...drawBottom(m, view, o.bottom));
      if (inner) under.push(...inner.body, ...inner.top);
      if (dress) under.push(...dress.body, ...dress.top);
      if (top) under.push(...top.body, ...top.top);
      add(under.map((s) => ({ ...s, clip: gap.d })));
    }
    add(outer.top.filter((s) => s.fill !== "__inner__"));
  }
  add(acc.body);

  // 팔과 소매
  // 소매가 있는 옷을 입었으면 소매 시작점 위의 맨살 팔(어깨 둥근 부분)은 숨긴다
  const sleeveTops = [inner, top, dress, outer].map((u) => u?.sleeveTop).filter((v): v is number => typeof v === "number");
  if (sleeveTops.length) {
    const y = Math.min(...sleeveTops) + 0.5;
    const clip = smooth(m.frame, [[-90, y, 1], [90, y, 1], [90, m.h + 5, 1], [-90, m.h + 5, 1]]);
    add(L.arms.map((s) => ({ ...s, clip })));
  } else add(L.arms);
  if (!o.accs.some((a) => a.accKind === "gloves")) add(L.hands);
  add(inner?.sleeves);
  add(dress?.sleeves);
  add(top?.sleeves);
  add(outer?.sleeves);
  add(acc.hands);
  add(acc.neck);
  if (view !== "front") { add(top?.hoodBack); add(outer?.hoodBack); }

  add(L.head);
  add(L.hair);
  add(acc.head);
  return { m, shapes: S };
}
