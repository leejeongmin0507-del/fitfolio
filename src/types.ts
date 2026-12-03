// 핏폴리오에서 쓰는 데이터 모양 정의

export type Gender = "female" | "male";
export type BodyType = "straight" | "wave" | "natural";
export type BustVolume = "small" | "medium" | "large";

// 체형 프리셋 (단위: cm, kg, %)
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
  legRatio: number; // 다리 길이 비율: 가랑이 높이 ÷ 키 × 100
  bustVolume: BustVolume;
  bodyType: BodyType;
}

export type Neckline = "round" | "u" | "v" | "square" | "offshoulder";
export type SleeveLength = "none" | "short" | "three" | "long";
export type TopLength = "crop" | "waist" | "hip" | "long";
export type TopFit = "slim" | "regular" | "over";
export type Thickness = "thin" | "medium" | "thick";

export interface Top {
  kind: "top";
  id: string;
  name: string;
  neckline: Neckline;
  sleeve: SleeveLength;
  length: TopLength;
  fit: TopFit;
  rib: boolean; // 시보리(밑단·소매 끝 고무단)
  thickness: Thickness;
  color: string;
}

export type BottomType = "pants" | "skirt";
export type Rise = "low" | "mid" | "high";
export type PantsLength = "short" | "cropped" | "long";
export type SkirtLength = "mini" | "knee" | "midi" | "long";
export type PantsFit = "skinny" | "straight" | "wide";
export type SkirtFit = "h" | "a" | "flare";

export interface Bottom {
  kind: "bottom";
  id: string;
  name: string;
  type: BottomType;
  rise: Rise;
  pantsLength: PantsLength;
  skirtLength: SkirtLength;
  pantsFit: PantsFit;
  skirtFit: SkirtFit;
  waist: number; // 옷의 허리둘레(cm), 0이면 입력 안 함
  thickness: Thickness;
  color: string;
}

export type Garment = Top | Bottom;
export type View = "front" | "back" | "side";
