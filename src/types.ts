// 핏폴리오에서 쓰는 데이터 모양 정의

export type View = "front" | "back" | "side";

// ───────── 체형 ─────────
export type Gender = "female" | "male";
export type BodyType = "straight" | "wave" | "natural";
export type BustVolume = "small" | "medium" | "large";
export type Size3 = "short" | "normal" | "long";
export type HeadSize = "small" | "normal" | "large";
export type HairStyle = "short" | "bob" | "long" | "ponytail" | "bun" | "manShort" | "twoBlock" | "perm";

export interface Body {
  id: string;
  name: string;
  gender: Gender;
  height: number;
  weight: number;
  shoulder: number; // 어깨너비
  bust: number; // 가슴둘레
  waist: number; // 허리둘레
  hip: number; // 골반(엉덩이)둘레
  legRatio: number; // 가랑이 높이 ÷ 키 × 100
  bustVolume: BustVolume;
  bodyType: BodyType;
  neck: Size3; // 목 길이
  arm: Size3; // 팔 길이
  head: HeadSize; // 머리 크기
  hair: HairStyle;
  hairColor: string;
  skin: string;
}

// ───────── 옷 공통 ─────────
export type Thickness = "thin" | "medium" | "thick";
export type Material =
  | "cotton" | "denim" | "linen" | "knit" | "wool" | "leather" | "padding"
  | "nylon" | "chiffon" | "fleece" | "satin" | "corduroy" | "jersey";
export type Pattern = "none" | "stripe" | "vstripe" | "check" | "dot";
export type LogoPos = "front" | "chest" | "back" | "sleeve";

interface Common {
  id: string;
  name: string;
  color: string;
  material: Material;
  thickness: Thickness;
  pattern: Pattern;
  patternColor: string;
  logos: LogoPos[];
  logoColor: string;
}

// ───────── 상의 ─────────
export type TopKind = "tshirt" | "shirt" | "blouse" | "hoodie" | "sweatshirt" | "knit" | "sleeveless";
export type Neckline = "round" | "v" | "u" | "square" | "boat" | "offshoulder" | "turtle" | "collar" | "hood";
export type SleeveLength = "none" | "capShort" | "short" | "longShort" | "three" | "long";
export type SleeveFit = "slim" | "regular" | "over" | "puff";
export type TopLength = "crop" | "waist" | "hip" | "long";
export type Fit = "slim" | "regular" | "over";

// 상세 사이즈 (cm, 단면 = 옷을 펼쳐 놓고 잰 가로 길이)
export interface TopSizes {
  shoulder: number; // 어깨단면
  armhole: number; // 암홀단면
  chest: number; // 가슴단면
  length: number; // 총장
  sleeve: number; // 소매길이
  sleeveWidth: number; // 소매단면(소매 끝)
  hem: number; // 밑단단면
}

export interface Top extends Common {
  kind: "top";
  topKind: TopKind;
  neckline: Neckline;
  sleeve: SleeveLength;
  sleeveFit: SleeveFit;
  length: TopLength;
  fit: Fit;
  rib: boolean; // 시보리
  tuck: boolean; // 하의에 넣어 입기
  sizes: TopSizes | null; // null 이면 버튼 설정으로 자동 계산
}

// ───────── 아우터 ─────────
export type OuterKind =
  | "padding" | "longPadding" | "hoodZip" | "windbreaker" | "jersey" | "singleCoat" | "doubleCoat"
  | "trench" | "halfCoat" | "leather" | "stadium" | "blazer" | "cardigan" | "denimJacket" | "fleece";

export interface Outer extends Common {
  kind: "outer";
  outerKind: OuterKind;
  length: "crop" | "waist" | "hip" | "thigh" | "knee" | "long";
  fit: Fit;
  open: boolean; // 앞을 열고 입기
  sizes: TopSizes | null;
}

// ───────── 하의 ─────────
export type BottomType = "pants" | "skirt";
export type Rise = "low" | "mid" | "high";
export type PantsLength = "short" | "half" | "cropped" | "long";
export type SkirtLength = "mini" | "knee" | "midi" | "long";
export type PantsFit = "skinny" | "straight" | "wide" | "bootcut" | "jogger";
export type SkirtFit = "h" | "a" | "flare" | "pleats";
export type Stretch = "none" | "some" | "good";
export type Sheer = "none" | "some" | "yes";

export interface BottomSizes {
  waist: number; // 허리단면
  hip: number; // 힙단면
  rise: number; // 밑위길이
  thigh: number; // 허벅지단면
  length: number; // 총장
  hem: number; // 밑단단면
}

export interface Bottom extends Common {
  kind: "bottom";
  type: BottomType;
  rise: Rise;
  pantsLength: PantsLength;
  skirtLength: SkirtLength;
  pantsFit: PantsFit;
  skirtFit: SkirtFit;
  lining: boolean; // 안감
  stretch: Stretch; // 신축성
  sheer: Sheer; // 비침
  sizes: BottomSizes | null;
}

// ───────── 원피스 ─────────
export interface Dress extends Common {
  kind: "dress";
  neckline: Neckline;
  sleeve: SleeveLength;
  sleeveFit: SleeveFit;
  fit: Fit;
  skirtFit: SkirtFit;
  skirtLength: SkirtLength;
  waistline: "high" | "natural" | "none";
}

// ───────── 양말·신발 ─────────
export interface Socks {
  kind: "socks";
  id: string;
  name: string;
  type: "socks" | "stockings";
  length: "ankle" | "crew" | "knee" | "thigh" | "full";
  color: string;
}

export type ShoeKind = "sneakers" | "highTop" | "dress" | "heels" | "walker" | "longBoots" | "rain" | "sandals" | "slippers" | "crocs";

export interface Shoes {
  kind: "shoes";
  id: string;
  name: string;
  shoeKind: ShoeKind;
  color: string;
}

// ───────── 소품 ─────────
export type AccKind = "cap" | "beanie" | "bucket" | "headphones" | "watch" | "glasses" | "sunglasses" | "scarf" | "gloves" | "belt" | "crossbag" | "backpack" | "necklace";
export type GlassShape = "round" | "square" | "oval" | "boston";
export type FrameColor = "gold" | "silver" | "white" | "brown" | "blue" | "black" | "red";

export interface Acc {
  kind: "acc";
  id: string;
  name: string;
  accKind: AccKind;
  color: string;
  glassShape: GlassShape;
  frameColor: FrameColor;
}

export type Garment = Top | Outer | Bottom | Dress | Socks | Shoes | Acc;
export type GarmentKind = Garment["kind"];

// 지금 입고 있는 옷 (레이어드)
export interface Outfit {
  inner: Top | null; // 안에 받쳐 입는 상의
  top: Top | null;
  outer: Outer | null;
  bottom: Bottom | null;
  dress: Dress | null;
  socks: Socks | null;
  shoes: Shoes | null;
  accs: Acc[];
}
