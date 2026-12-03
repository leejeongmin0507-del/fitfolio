// localStorage 저장·불러오기와 기본값
import type { Acc, AccKind, Body, Bottom, Dress, Garment, Outer, OuterKind, ShoeKind, Shoes, Socks, Top } from "./types";
import { OUTER_DEFAULTS } from "./garments";

const KEYS = { bodies: "fitfolio-bodies", closet: "fitfolio-closet", current: "fitfolio-current", outfit: "fitfolio-outfit-v2" };

export const newId = () => Math.random().toString(36).slice(2, 10);

export function defaultBody(gender: Body["gender"] = "female"): Body {
  if (gender === "male") {
    return { id: newId(), name: "기본 남성", gender, height: 174, weight: 68, shoulder: 45, bust: 94, waist: 80, hip: 94, legRatio: 46, bustVolume: "small", bodyType: "straight", neck: "normal", arm: "normal", head: "normal", hair: "manShort", hairColor: "#2b211c", skin: "#efc9a8" };
  }
  return { id: newId(), name: "기본 여성", gender, height: 162, weight: 53, shoulder: 37, bust: 84, waist: 66, hip: 91, legRatio: 46, bustVolume: "medium", bodyType: "wave", neck: "normal", arm: "normal", head: "normal", hair: "long", hairColor: "#3a2a22", skin: "#f3d2b8" };
}

const common = () => ({ name: "", material: "cotton" as const, thickness: "medium" as const, pattern: "none" as const, patternColor: "#ffffff", logos: [], logoColor: "#ffffff" });

export function defaultTop(): Top {
  return { kind: "top", id: newId(), ...common(), color: "#f4f1ea", topKind: "tshirt", neckline: "round", sleeve: "short", sleeveFit: "regular", length: "hip", fit: "regular", rib: false, tuck: false, sizes: null };
}

// 상의 종류를 고르면 그 종류에 맞는 기본 모양으로 바꿔 준다
export function topPreset(t: Top, kind: Top["topKind"]): Top {
  const p: Partial<Top> = { topKind: kind };
  if (kind === "tshirt") Object.assign(p, { neckline: "round", sleeve: "short", sleeveFit: "regular", rib: false, material: "cotton", fit: "regular" });
  if (kind === "shirt") Object.assign(p, { neckline: "collar", sleeve: "long", sleeveFit: "regular", rib: false, material: "cotton", thickness: "thin" });
  if (kind === "blouse") Object.assign(p, { neckline: "round", sleeve: "long", sleeveFit: "puff", rib: false, material: "chiffon", thickness: "thin" });
  if (kind === "hoodie") Object.assign(p, { neckline: "hood", sleeve: "long", rib: true, fit: "over", sleeveFit: "over", material: "cotton", thickness: "thick", length: "hip" });
  if (kind === "sweatshirt") Object.assign(p, { neckline: "round", sleeve: "long", sleeveFit: "regular", rib: true, fit: "regular", material: "cotton", thickness: "thick" });
  if (kind === "knit") Object.assign(p, { neckline: "round", sleeve: "long", sleeveFit: "regular", rib: true, material: "knit", thickness: "medium" });
  if (kind === "sleeveless") Object.assign(p, { neckline: "round", sleeve: "none", rib: false, fit: "slim", thickness: "thin" });
  return { ...t, ...p, sizes: null };
}

export const OUTER_COLORS: Record<OuterKind, string> = {
  padding: "#2f3437", longPadding: "#1f2326", hoodZip: "#9aa0a6", windbreaker: "#3a5f8a", jersey: "#1f2a44", singleCoat: "#b59a7a", doubleCoat: "#3b3b3f",
  trench: "#c8b08a", halfCoat: "#6b4f3a", leather: "#1c1c1e", stadium: "#1f2a44", blazer: "#2e3440", cardigan: "#d9cbb5", denimJacket: "#5b7fa8", fleece: "#ece6da",
};

export function defaultOuter(kind: OuterKind = "singleCoat"): Outer {
  const d = OUTER_DEFAULTS[kind];
  return { kind: "outer", id: newId(), ...common(), color: OUTER_COLORS[kind], outerKind: kind, length: d.length, fit: "regular", open: true, material: d.material, thickness: d.puffy ? "thick" : "medium", patternColor: "#f2efe8", sizes: null };
}

export function outerPreset(o: Outer, kind: OuterKind): Outer {
  const d = OUTER_DEFAULTS[kind];
  return { ...o, outerKind: kind, length: d.length, material: d.material, thickness: d.puffy ? "thick" : "medium", color: OUTER_COLORS[kind], pattern: "none", sizes: null };
}

export function defaultBottom(): Bottom {
  return { kind: "bottom", id: newId(), ...common(), color: "#3f5a7a", material: "denim", type: "pants", rise: "high", pantsLength: "long", skirtLength: "knee", pantsFit: "straight", skirtFit: "a", lining: false, stretch: "some", sheer: "none", sizes: null };
}

export function defaultDress(): Dress {
  return { kind: "dress", id: newId(), ...common(), color: "#c96f7f", thickness: "thin", neckline: "square", sleeve: "short", sleeveFit: "puff", fit: "slim", skirtFit: "a", skirtLength: "midi", waistline: "natural" };
}

export function defaultSocks(): Socks {
  return { kind: "socks", id: newId(), name: "", type: "socks", length: "crew", color: "#ffffff" };
}

export function defaultShoes(kind: ShoeKind = "sneakers"): Shoes {
  return { kind: "shoes", id: newId(), name: "", shoeKind: kind, color: kind === "sneakers" ? "#f4f4f2" : "#2b2523" };
}

const ACC_COLORS: Partial<Record<AccKind, string>> = { cap: "#1f2a44", beanie: "#c96f7f", bucket: "#d9cbb5", headphones: "#2b2b2e", watch: "#5a4636", scarf: "#a8323e", gloves: "#3b3b3f", belt: "#4a3426", crossbag: "#7a4a2a", backpack: "#2f3437", necklace: "#c9a227" };

export function defaultAcc(kind: AccKind): Acc {
  return { kind: "acc", id: newId(), name: "", accKind: kind, color: ACC_COLORS[kind] ?? "#333333", glassShape: "round", frameColor: kind === "sunglasses" ? "black" : "gold" };
}


function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 없거나 막혀 있으면 무시 (화면은 그대로 동작)
  }
}

// 예전 버전에서 저장한 체형·옷에 새 항목 기본값을 채워 넣는다
function fixBody(b: Partial<Body>): Body {
  return { ...defaultBody(b.gender ?? "female"), ...b } as Body;
}

export function fixGarment(g: Partial<Garment>): Garment | null {
  switch (g.kind) {
    case "top": return { ...defaultTop(), ...g, sizes: (g as Top).sizes ?? null } as Top;
    case "bottom": {
      const b = { ...defaultBottom(), ...g } as Bottom & { waist?: number };
      delete b.waist;
      return { ...b, sizes: b.sizes ?? null };
    }
    case "outer": return { ...defaultOuter(), ...g } as Outer;
    case "dress": return { ...defaultDress(), ...g } as Dress;
    case "socks": return { ...defaultSocks(), ...g } as Socks;
    case "shoes": return { ...defaultShoes(), ...g } as Shoes;
    case "acc": return { ...defaultAcc("cap"), ...g } as Acc;
    default: return null;
  }
}

export const loadBodies = () => read<Partial<Body>[]>(KEYS.bodies, []).map(fixBody);
export const saveBodies = (b: Body[]) => write(KEYS.bodies, b);
export const loadCloset = () => read<Partial<Garment>[]>(KEYS.closet, []).map(fixGarment).filter((g): g is Garment => !!g);
export const saveCloset = (c: Garment[]) => write(KEYS.closet, c);
export const loadCurrent = () => read<string>(KEYS.current, "");
export const saveCurrent = (id: string) => write(KEYS.current, id);
// 입혀보기 화면 상태: 칸(슬롯)마다 편집 중인 옷 + 입었는지 여부
export type Slot = "top" | "inner" | "outer" | "bottom" | "dress" | "socks" | "shoes" | "accs";
export interface FitState {
  drafts: { top: Top; inner: Top; outer: Outer; bottom: Bottom; dress: Dress; socks: Socks; shoes: Shoes };
  worn: Record<Exclude<Slot, "accs">, boolean>;
  accs: Acc[];
}

export function startFit(): FitState {
  return {
    drafts: {
      top: defaultTop(),
      inner: { ...topPreset(defaultTop(), "knit"), neckline: "turtle", color: "#1c1c1e", fit: "slim" },
      outer: defaultOuter(),
      bottom: defaultBottom(),
      dress: defaultDress(),
      socks: defaultSocks(),
      shoes: defaultShoes(),
    },
    worn: { top: true, inner: false, outer: false, bottom: true, dress: false, socks: true, shoes: true },
    accs: [],
  };
}

export function loadFit(): FitState {
  const base = startFit();
  const o = read<Partial<FitState> | null>(KEYS.outfit, null);
  if (!o || !o.drafts) return base;
  const dr = o.drafts as Partial<FitState["drafts"]>;
  const fx = <T extends Garment>(g: T | undefined, fb: T) => (g ? ((fixGarment(g) as T) ?? fb) : fb);
  return {
    drafts: {
      top: fx(dr.top, base.drafts.top), inner: fx(dr.inner, base.drafts.inner), outer: fx(dr.outer, base.drafts.outer), bottom: fx(dr.bottom, base.drafts.bottom),
      dress: fx(dr.dress, base.drafts.dress), socks: fx(dr.socks, base.drafts.socks), shoes: fx(dr.shoes, base.drafts.shoes),
    },
    worn: { ...base.worn, ...(o.worn ?? {}) },
    accs: (o.accs ?? []).map((a) => fixGarment(a) as Acc),
  };
}
export const saveFit = (f: FitState) => write(KEYS.outfit, f);
