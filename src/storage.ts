// localStorage 저장·불러오기와 기본값
import type { Body, Bottom, Garment, Top } from "./types";

const KEYS = { bodies: "fitfolio-bodies", closet: "fitfolio-closet", current: "fitfolio-current" };

export const newId = () => Math.random().toString(36).slice(2, 10);

export function defaultBody(gender: Body["gender"] = "female"): Body {
  if (gender === "male") {
    return { id: newId(), name: "기본 남성", gender, height: 174, weight: 68, shoulder: 45, bust: 94, waist: 80, hip: 94, legRatio: 46, bustVolume: "small", bodyType: "straight" };
  }
  return { id: newId(), name: "기본 여성", gender, height: 162, weight: 53, shoulder: 37, bust: 84, waist: 66, hip: 91, legRatio: 46, bustVolume: "medium", bodyType: "wave" };
}

export function defaultTop(): Top {
  return { kind: "top", id: newId(), name: "", neckline: "round", sleeve: "short", length: "waist", fit: "regular", rib: false, thickness: "medium", color: "#f4f1ea" };
}

export function defaultBottom(): Bottom {
  return { kind: "bottom", id: newId(), name: "", type: "pants", rise: "high", pantsLength: "long", skirtLength: "knee", pantsFit: "straight", skirtFit: "a", waist: 0, thickness: "medium", color: "#3f5a7a" };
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

export const loadBodies = () => read<Body[]>(KEYS.bodies, []);
export const saveBodies = (b: Body[]) => write(KEYS.bodies, b);
export const loadCloset = () => read<Garment[]>(KEYS.closet, []);
export const saveCloset = (c: Garment[]) => write(KEYS.closet, c);
export const loadCurrent = () => read<string>(KEYS.current, "");
export const saveCurrent = (id: string) => write(KEYS.current, id);
