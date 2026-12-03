// 체형과 옷 속성 조합으로 장점·주의점 코멘트를 만드는 규칙
import type { Body, Bottom, Dress, Outer, Outfit, Top } from "./types";
import { measure } from "./body";
import { bodyCircAt, outerSizes, topSizes, waistbandY } from "./garments";

export interface Tip {
  type: "good" | "warn" | "info";
  text: string;
}

// 체형 특징 판단
export function bodyTraits(b: Body) {
  const r = b.shoulder / b.hip; // 어깨너비 ÷ 골반둘레
  const male = b.gender === "male";
  const bmi = b.weight / (b.height / 100) ** 2;
  return {
    narrowShoulder: r < (male ? 0.44 : 0.385),
    broadShoulder: r > (male ? 0.5 : 0.44),
    definedWaist: b.waist / b.hip < 0.72,
    wideHip: b.hip - b.waist >= 28 || b.hip / b.bust > 1.1,
    shortLegs: b.legRatio < 45,
    longLegs: b.legRatio >= 48,
    petite: b.height < 158,
    tall: b.height >= 168,
    bigBust: b.gender === "female" && b.bustVolume === "large",
    smallBust: b.gender === "female" && b.bustVolume === "small",
    thickArms: bmi >= 24,
    type: b.bodyType,
  };
}

export function traitLabels(b: Body): string[] {
  const t = bodyTraits(b);
  const out: string[] = [];
  if (t.narrowShoulder) out.push("어깨가 좁은 편");
  if (t.broadShoulder) out.push("어깨가 넓은 편");
  if (t.definedWaist) out.push("허리가 잘록한 편");
  if (t.wideHip) out.push("골반이 넓은 편");
  if (t.shortLegs) out.push("상체가 긴 편");
  if (t.longLegs) out.push("다리가 긴 편");
  if (t.petite) out.push("아담한 키");
  if (t.tall) out.push("큰 키");
  if (t.bigBust) out.push("가슴 볼륨이 큰 편");
  if (t.smallBust) out.push("가슴 볼륨이 작은 편");
  out.push({ straight: "스트레이트 체형", wave: "웨이브 체형", natural: "내추럴 체형" }[b.bodyType]);
  return out;
}

export function topTips(b: Body, t: Top): Tip[] {
  const s = bodyTraits(b);
  const tips: Tip[] = [];
  const good = (text: string) => tips.push({ type: "good", text });
  const warn = (text: string) => tips.push({ type: "warn", text });

  // 넥라인
  if (t.neckline === "offshoulder") {
    if (s.narrowShoulder) good("오프숄더의 가로선이 좁은 어깨를 넓어 보이게 해서 상·하체 균형이 맞아요.");
    if (s.broadShoulder) warn("오프숄더는 어깨 가로선을 강조해서 넓은 어깨가 더 넓어 보일 수 있어요.");
    if (s.wideHip && !s.broadShoulder) good("시선이 어깨로 올라가서 넓은 골반이 덜 눈에 띄어요.");
  }
  if (t.neckline === "v" || t.neckline === "u") {
    if (s.bigBust) good("깊게 파인 목선이 가슴 부분의 면적을 나눠서 상체가 덜 답답해 보여요.");
    if (s.type === "straight") good("세로로 파인 목선이 스트레이트 체형의 두께감을 덜어 줘요.");
    if (s.petite) good("세로선이 생겨서 목과 상체가 길어 보여요.");
  }
  if (t.neckline === "square") {
    good("스퀘어넥은 쇄골 라인을 드러내서 상체가 깔끔해 보여요.");
    if (s.broadShoulder) warn("스퀘어넥의 직선이 넓은 어깨를 조금 더 각져 보이게 할 수 있어요.");
  }
  if (t.neckline === "round") {
    if (s.bigBust) warn("목까지 올라오는 라운드넥은 가슴 부분이 한 덩어리로 보여서 상체가 커 보일 수 있어요.");
    if (s.smallBust || s.narrowShoulder) good("라운드넥이 상체에 볼륨감을 더해 줘요.");
  }

  // 기장
  if (t.length === "crop") {
    if (s.shortLegs) good("크롭 기장이 허리선을 올려서 다리가 길어 보여요.");
    if (s.type === "wave") good("웨이브 체형은 허리선이 높아 보이는 크롭 기장이 잘 어울려요.");
    if (s.type === "straight" && s.bigBust) warn("상체 볼륨이 있는데 기장이 짧으면 상체가 두꺼워 보일 수 있어요.");
  }
  if (t.length === "long") {
    if (s.wideHip) good("엉덩이를 덮는 기장이 골반 라인을 자연스럽게 가려 줘요.");
    if (s.shortLegs || s.petite) warn("긴 기장은 다리가 시작되는 위치를 가려서 다리가 짧아 보일 수 있어요. 하의에 앞부분만 넣어 입어 보세요.");
  }

  // 핏
  if (t.fit === "over") {
    if (s.petite) warn("오버핏은 아담한 키에서 옷에 묻혀 보일 수 있어요.");
    if (s.definedWaist) warn("오버핏이 잘록한 허리 라인을 가려요. 벨트나 넣어 입기를 추천해요.");
    if (s.type === "natural") good("내추럴 체형의 골격감과 오버핏이 잘 어울려요.");
    if (s.broadShoulder) good("드롭 숄더가 어깨선을 흐려서 넓은 어깨가 덜 강조돼요.");
  }
  if (t.fit === "slim") {
    if (s.definedWaist || s.type === "wave") good("몸에 붙는 핏이 잘록한 허리 라인을 살려 줘요.");
    if (s.type === "straight" && s.bigBust) warn("딱 붙는 핏은 상체 볼륨이 그대로 드러나요. 레귤러핏이 더 편할 수 있어요.");
  }

  // 소재·디테일
  if (t.thickness === "thick" && (s.type === "straight" || s.bigBust)) warn("두꺼운 소재는 상체 부피를 키워요. 얇거나 보통 두께가 더 날씬해 보여요.");
  if (t.thickness === "thin" && s.type === "wave") good("얇은 소재가 웨이브 체형의 부드러운 곡선을 살려 줘요.");
  if (t.rib && s.definedWaist && t.length !== "long") good("밑단 시보리가 허리를 잡아 줘서 잘록한 허리가 드러나요.");
  if (t.rib && s.wideHip && t.length === "hip") warn("골반 위치에서 조이는 시보리는 골반을 강조할 수 있어요.");

  // 소매
  if (t.sleeve === "short" && s.thickArms) warn("반팔 끝이 팔에서 가장 굵은 부분에 와요. 조금 더 길거나 짧은 소매가 팔을 가늘어 보이게 해요.");
  if (t.sleeve === "three") good("7부 소매는 손목을 드러내서 팔이 가늘어 보여요.");
  if (t.sleeve === "none" && s.broadShoulder) warn("민소매는 어깨 라인이 그대로 드러나요.");

  // 새 넥라인
  if (t.neckline === "turtle") {
    if (b.neck === "short") warn("목이 짧은 편이라 목폴라가 목을 덮어 답답해 보일 수 있어요. 목이 접히는 반폴라나 브이넥을 추천해요.");
    if (b.neck === "long") good("긴 목에 목폴라가 잘 어울려서 우아해 보여요.");
  }
  if (t.neckline === "boat" && s.narrowShoulder) good("보트넥의 가로선이 좁은 어깨를 넓어 보이게 해요.");
  if (t.neckline === "hood" && b.head === "small") warn("후드가 커 보여서 상대적으로 얼굴이 더 작아 보일 수 있어요.");
  if (t.neckline === "collar" && s.type === "straight") good("셔츠 카라가 스트레이트 체형의 단정한 느낌을 살려 줘요.");
  if (t.sleeveFit === "puff" && s.broadShoulder) warn("퍼프 소매는 어깨를 더 넓어 보이게 할 수 있어요.");
  if (t.sleeveFit === "puff" && s.narrowShoulder) good("퍼프 소매가 좁은 어깨에 볼륨을 더해 줘요.");
  if (t.tuck && s.shortLegs) good("상의를 넣어 입어서 허리선이 드러나고 다리가 길어 보여요.");
  if (t.pattern === "stripe" && (s.bigBust || s.type === "straight")) warn("가로 줄무늬는 상체를 넓어 보이게 해요. 세로 줄무늬가 더 날씬해 보여요.");
  if (t.pattern === "vstripe") good("세로 줄무늬가 상체를 길고 날씬해 보이게 해요.");
  // 상세 사이즈 비교
  if (t.sizes) {
    const m = measure(b);
    const auto = topSizes(m, { ...t, sizes: null });
    if (t.sizes.chest * 2 < b.bust + 2) warn(`가슴단면 둘레(${t.sizes.chest * 2}cm)가 내 가슴둘레(${b.bust}cm)보다 거의 여유가 없어서 끼어요.`);
    if (t.sizes.shoulder > b.shoulder + 6) good(`어깨단면이 내 어깨보다 ${Math.round(t.sizes.shoulder - b.shoulder)}cm 넓은 드롭 숄더예요.`);
    if (t.sizes.shoulder < b.shoulder - 2) warn("어깨단면이 내 어깨보다 좁아서 어깨가 낄 수 있어요.");
    if (t.sizes.length > auto.length + 8) warn("총장이 길어서 엉덩이를 덮어요. 다리가 짧아 보일 수 있어요.");
  }

  if (tips.length === 0) tips.push({ type: "info", text: "이 조합은 체형과 무난하게 어울려요." });
  return tips;
}

export function bottomTips(b: Body, x: Bottom): Tip[] {
  const s = bodyTraits(b);
  const tips: Tip[] = [];
  const good = (text: string) => tips.push({ type: "good", text });
  const warn = (text: string) => tips.push({ type: "warn", text });

  if (x.rise === "high") {
    if (s.shortLegs || s.petite) good("하이웨이스트가 다리 시작점을 올려서 다리가 길어 보여요.");
    if (s.definedWaist) good("잘록한 허리 위치에 허리선이 와서 라인이 살아요.");
  }
  if (x.rise === "low") {
    if (s.shortLegs) warn("로우라이즈는 다리 시작점이 내려가 보여서 다리가 짧아 보일 수 있어요.");
    if (s.wideHip) warn("허리선이 골반에 걸려서 골반이 더 넓어 보일 수 있어요.");
  }

  if (x.type === "pants") {
    if (x.pantsFit === "wide") {
      if (s.wideHip) good("와이드 핏이 골반에서 떨어지듯 내려와 하체 라인을 커버해 줘요.");
      if (s.petite && x.rise !== "high") warn("와이드 팬츠는 하이웨이스트로 입어야 키가 작아 보이지 않아요.");
    }
    if (x.pantsFit === "skinny") {
      if (s.wideHip || s.type === "wave") warn("스키니는 골반과 허벅지 라인이 그대로 드러나요.");
      if (s.longLegs) good("스키니가 긴 다리를 그대로 보여 줘요.");
    }
    if (x.pantsFit === "straight") good("일자 핏은 다리를 곧게 보이게 해서 대부분의 체형에 무난해요.");
    if (x.pantsLength === "cropped" && s.petite) warn("발목 위에서 끊기는 7부 기장은 다리를 짧아 보이게 할 수 있어요.");
  } else {
    if (x.skirtFit === "a" && (s.wideHip || s.type === "wave")) good("A라인이 골반 아래부터 퍼져서 하체를 자연스럽게 가려 줘요.");
    if (x.skirtFit === "h" && s.type === "straight") good("H라인 스커트가 스트레이트 체형의 직선적인 실루엣과 잘 맞아요.");
    if (x.skirtFit === "h" && s.wideHip) warn("H라인은 골반 라인을 그대로 드러내요.");
    if (x.skirtFit === "flare" && s.type === "natural") good("플레어의 넉넉한 실루엣이 내추럴 체형과 잘 어울려요.");
    if (x.skirtLength === "mini" && s.longLegs) good("미니 기장이 긴 다리를 돋보이게 해요.");
    if (x.skirtLength === "midi" && s.petite) warn("종아리 중간에서 끊기는 미디 기장은 아담한 키를 더 작아 보이게 할 수 있어요.");
  }

  // 상세 사이즈를 넣었으면 내 몸 치수와 비교
  if (x.sizes) {
    const m = measure(b);
    const wb = waistbandY(m, x);
    const bodyAt = bodyCircAt(m, wb);
    const diff = x.sizes.waist * 2 - bodyAt;
    if (diff < -1.5) warn(`옷 허리(둘레 약 ${x.sizes.waist * 2}cm)가 그 위치 내 몸(약 ${Math.round(bodyAt)}cm)보다 ${Math.round(-diff)}cm 작아서 끼거나 안 잠길 수 있어요.`);
    else if (diff > 6) warn(`옷 허리가 내 몸보다 ${Math.round(diff)}cm 커서 허리가 뜰 수 있어요. 벨트가 필요해요.`);
    else good("옷 허리단면이 내 허리와 잘 맞아요.");
    const hipDiff = x.sizes.hip * 2 - b.hip;
    if (hipDiff < 0 && x.stretch === "none") warn(`힙단면 기준 둘레(${x.sizes.hip * 2}cm)가 내 엉덩이(${b.hip}cm)보다 작고 신축성이 없어서 입기 어려워요.`);
  }
  if (x.sheer === "yes" && !x.lining) warn("비침이 있는데 안감이 없어요. 속바지나 이너를 같이 입는 걸 추천해요.");
  if (x.material === "linen" && x.type === "pants" && x.pantsFit === "wide") good("린넨 와이드 팬츠는 바람이 잘 통해서 여름에 시원해요.");

  if (tips.length === 0) tips.push({ type: "info", text: "이 조합은 체형과 무난하게 어울려요." });
  return tips;
}

export function comboTips(b: Body, t: Top, x: Bottom): Tip[] {
  const s = bodyTraits(b);
  const tips: Tip[] = [];
  if (t.length === "crop" && x.rise === "high") tips.push({ type: "good", text: "크롭 상의 + 하이웨이스트는 허리선이 높아 보여서 비율이 가장 좋아 보이는 조합이에요." });
  if (t.length === "long" && x.rise === "low") tips.push({ type: "warn", text: "긴 상의와 로우라이즈를 함께 입으면 상체가 길어 보여요." });
  if (t.fit === "over" && x.type === "pants" && x.pantsFit === "wide" && !s.tall) tips.push({ type: "warn", text: "위아래 모두 넉넉하면 전체가 커 보여요. 한쪽은 핏되는 옷을 골라 보세요." });
  if (t.fit === "slim" && ((x.type === "pants" && x.pantsFit === "wide") || (x.type === "skirt" && x.skirtFit !== "h"))) tips.push({ type: "good", text: "위는 붙고 아래는 넓은 조합이라 허리가 강조돼요." });
  return tips;
}

export function outerTips(b: Body, o: Outer): Tip[] {
  const s = bodyTraits(b);
  const tips: Tip[] = [];
  const good = (text: string) => tips.push({ type: "good", text });
  const warn = (text: string) => tips.push({ type: "warn", text });
  const long = o.length === "knee" || o.length === "long";
  if (long && s.petite) warn("무릎 아래로 내려오는 긴 아우터는 아담한 키를 덮어 버려요. 엉덩이 기장이나 하프 코트를 추천해요.");
  if (long && s.tall) good("큰 키에 롱 기장 아우터가 잘 어울려요.");
  if (long && o.open) good("앞을 열어 입으면 세로선이 생겨서 날씬하고 길어 보여요.");
  if (o.outerKind === "padding" || o.outerKind === "longPadding") {
    if (s.petite || s.type === "straight") warn("부피가 큰 패딩은 상체가 커 보여요. 허리 끈이 있거나 숏 기장이 좋아요.");
  }
  if (o.outerKind === "trench" && s.type === "wave") good("허리 벨트가 있는 트렌치코트가 웨이브 체형의 잘록한 허리를 살려 줘요.");
  if (o.outerKind === "leather" && o.length === "waist" && s.shortLegs) good("짧은 가죽자켓이 허리선을 올려서 다리가 길어 보여요.");
  if (o.outerKind === "stadium" && s.narrowShoulder) good("야구점퍼의 볼륨이 좁은 어깨를 채워 줘요.");
  if (o.outerKind === "blazer" && s.broadShoulder) warn("어깨 패드가 있는 블레이저는 넓은 어깨를 더 강조할 수 있어요.");
  if (o.outerKind === "doubleCoat" && s.bigBust) warn("더블 버튼 코트는 가슴 부분에 단추가 몰려서 상체가 넓어 보여요.");
  if (o.fit === "over" && s.petite) warn("오버핏 아우터는 아담한 키에서 옷에 묻혀 보일 수 있어요.");
  if (o.sizes) {
    const m = measure(b);
    const need = outerSizes(m, { ...o, sizes: null });
    if (o.sizes.chest < need.chest - 6) warn("가슴단면이 작아서 안에 두꺼운 옷을 입기 어려워요.");
  }
  return tips;
}

export function dressTips(b: Body, d: Dress): Tip[] {
  const s = bodyTraits(b);
  const tips: Tip[] = [];
  const good = (text: string) => tips.push({ type: "good", text });
  const warn = (text: string) => tips.push({ type: "warn", text });
  if (d.waistline === "high" && (s.shortLegs || s.petite)) good("하이 웨이스트 원피스가 다리를 길어 보이게 해요.");
  if (d.waistline === "natural" && s.definedWaist) good("허리선이 잡힌 원피스가 잘록한 허리를 살려 줘요.");
  if (d.waistline === "none" && s.type === "wave") warn("허리선이 없는 원피스는 웨이브 체형의 허리를 가려요. 벨트를 더해 보세요.");
  if (d.waistline === "none" && s.type === "straight") good("허리선이 없는 일자 원피스가 스트레이트 체형에 깔끔하게 떨어져요.");
  if (d.skirtFit === "a" && s.wideHip) good("A라인 스커트가 골반 아래부터 자연스럽게 가려 줘요.");
  if (d.skirtLength === "midi" && s.petite) warn("미디 기장은 아담한 키를 더 작아 보이게 할 수 있어요.");
  if (d.neckline === "square" || d.neckline === "v") good("파인 목선이 얼굴과 목을 길어 보이게 해요.");
  return tips;
}

// 지금 입은 옷 전체에 대한 코멘트
export function outfitTips(b: Body, o: Outfit): Tip[] {
  const out: Tip[] = [];
  if (o.inner) out.push(...topTips(b, o.inner).filter((t) => t.type !== "info").slice(0, 2));
  if (o.top) out.push(...topTips(b, o.top));
  if (o.dress) out.push(...dressTips(b, o.dress));
  if (o.bottom) out.push(...bottomTips(b, o.bottom));
  if (o.top && o.bottom && !o.dress) out.push(...comboTips(b, o.top, o.bottom));
  if (o.outer) out.push(...outerTips(b, o.outer));
  const s = bodyTraits(b);
  if (o.shoes) {
    const k = o.shoes.shoeKind;
    if (k === "heels" && s.petite) out.push({ type: "good", text: "굽 있는 구두가 키와 다리 길이를 보완해 줘요." });
    if ((k === "longBoots" || k === "rain") && s.petite && o.bottom?.type === "skirt" && o.bottom.skirtLength === "midi") out.push({ type: "warn", text: "미디 스커트 + 롱부츠는 다리가 보이는 부분이 없어서 키가 작아 보여요." });
    if (k === "walker" && o.bottom?.type === "pants" && o.bottom.pantsFit === "skinny") out.push({ type: "good", text: "스키니에 워커를 신으면 발끝까지 라인이 이어져요." });
  }
  if (o.socks && o.socks.length === "crew" && o.bottom?.type === "pants" && o.bottom.pantsLength === "cropped" && s.petite) out.push({ type: "warn", text: "발목 위로 올라오는 양말이 9부 바지와 만나면 다리가 끊겨 보여요." });
  if (o.accs.some((a) => a.accKind === "belt") && s.definedWaist) out.push({ type: "good", text: "벨트가 잘록한 허리를 강조해 줘요." });
  if (o.accs.some((a) => a.accKind === "scarf") && b.neck === "short") out.push({ type: "warn", text: "목이 짧은 편이라 두꺼운 목도리는 얼굴이 묻혀 보일 수 있어요. 길게 늘어뜨려 보세요." });
  return out;
}
