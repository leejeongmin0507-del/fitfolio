import { useEffect, useMemo, useState } from "react";
import "./App.css";
import Figure from "./Figure";
import Weather from "./Weather";
import { outfitTips, traitLabels } from "./advice";
import type { Tip } from "./advice";
import { measure } from "./body";
import { autoBottomSizes, outerSizes, topSizes } from "./garments";
import { FRAME_COLORS } from "./extras";
import {
  defaultAcc, defaultBody, defaultBottom, defaultDress, defaultOuter, defaultShoes, defaultSocks, defaultTop,
  loadBodies, loadCloset, loadCurrent, loadFit, outerPreset, saveBodies, saveCloset, saveCurrent, saveFit, topPreset,
} from "./storage";
import type { FitState, Slot } from "./storage";
import type {
  Acc, AccKind, Body, Bottom, BottomSizes, Dress, Garment, LogoPos, Material, Outer, OuterKind, Outfit, Pattern, ShoeKind, Shoes, Socks, Top, TopSizes, View,
} from "./types";

type Tab = "body" | "fit" | "closet";

// ───────── 작은 입력 부품 ─────────
function Num({ label, unit, value, min, max, step = 1, onChange }: { label: string; unit: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="num">
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <input type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} />
        <em>{unit}</em>
      </div>
    </label>
  );
}

function Pick<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="chips">
        {options.map(([v, text]) => (
          <button type="button" key={v} className={v === value ? "chip on" : "chip"} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Multi<T extends string>({ label, value, options, onChange }: { label: string; value: T[]; options: [T, string][]; onChange: (v: T[]) => void }) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="chips">
        {options.map(([v, text]) => {
          const on = value.includes(v);
          return (
            <button type="button" key={v} className={on ? "chip on" : "chip"} onClick={() => onChange(on ? value.filter((x) => x !== v) : [...value, v])}>
              {on ? "✓ " : ""}{text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const SWATCHES = ["#ffffff", "#f4f1ea", "#d9cbb5", "#b59a7a", "#6b4f3a", "#1c1c1e", "#5b6470", "#9aa0a6", "#3f5a7a", "#1f2a44", "#8fb3d9", "#3f6b4f", "#a8b98a", "#c96f7f", "#f2c6cf", "#a8323e", "#e8b04a", "#7b5aa6"];

function Color({ label, value, onChange, swatches = SWATCHES }: { label: string; value: string; onChange: (v: string) => void; swatches?: string[] }) {
  return (
    <div className="field">
      <span>{label}</span>
      <div className="swatches">
        {swatches.map((c) => (
          <button type="button" key={c} className={c === value ? "sw on" : "sw"} style={{ background: c }} onClick={() => onChange(c)} aria-label={c} />
        ))}
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={`${label} 직접 고르기`} />
      </div>
    </div>
  );
}

function Tips({ tips }: { tips: Tip[] }) {
  if (tips.length === 0) return <p className="empty">옷을 입혀 보면 체형에 맞는 코멘트가 나와요.</p>;
  return (
    <ul className="tips">
      {tips.map((t, i) => (
        <li key={i} className={t.type}>
          <b>{t.type === "good" ? "장점" : t.type === "warn" ? "주의" : "참고"}</b>
          {t.text}
        </li>
      ))}
    </ul>
  );
}

// 상세 사이즈 입력 표
function SizeBox<S extends TopSizes | BottomSizes>({ title, labels, auto, avg, value, onChange }: { title: string; labels: [keyof S, string][]; auto: S; avg: S; value: S | null; onChange: (v: S | null) => void }) {
  const shown = value ?? auto;
  return (
    <div className="sizes">
      <div className="sizes-head">
        <span>{title} <small>{value ? "직접 입력한 사이즈" : "버튼 설정으로 자동 계산"}</small></span>
      </div>
      <div className="size-grid">
        {labels.map(([k, text]) => (
          <label key={String(k)}>
            <em>{text}</em>
            {value ? (
              <input type="number" value={Number(shown[k])} onChange={(e) => onChange({ ...shown, [k]: Number(e.target.value) || 0 })} />
            ) : (
              <b>{Number(shown[k])}</b>
            )}
          </label>
        ))}
      </div>
      <div className="row wrap">
        {!value && <button type="button" className="ghost sm" onClick={() => onChange({ ...auto })}>상세 사이즈 입력</button>}
        <button type="button" className="ghost sm" onClick={() => onChange({ ...avg })}>평균 추정 (표준 M)</button>
        {value && <button type="button" className="ghost sm" onClick={() => onChange(null)}>버튼 설정대로</button>}
      </div>
      <p className="hint">단위 cm · 단면은 옷을 바닥에 펼쳐 놓고 잰 가로 길이예요. 쇼핑몰 상세 사이즈표를 그대로 넣으면 돼요.</p>
    </div>
  );
}

const TOP_SIZE_LABELS: [keyof TopSizes, string][] = [["shoulder", "어깨단면"], ["armhole", "암홀단면"], ["chest", "가슴단면"], ["length", "총장"], ["sleeve", "소매길이"], ["sleeveWidth", "소매단면"], ["hem", "밑단단면"]];
const BOTTOM_SIZE_LABELS: [keyof BottomSizes, string][] = [["waist", "허리단면"], ["hip", "힙단면"], ["rise", "밑위길이"], ["thigh", "허벅지단면"], ["length", "총장"], ["hem", "밑단단면"]];

const MATERIALS: [Material, string][] = [["cotton", "면"], ["denim", "데님"], ["linen", "린넨"], ["knit", "니트"], ["wool", "울"], ["leather", "가죽"], ["padding", "패딩"], ["nylon", "나일론"], ["chiffon", "쉬폰"], ["fleece", "플리스"], ["satin", "새틴"], ["corduroy", "코듀로이"], ["jersey", "저지"]];
const PATTERNS: [Pattern, string][] = [["none", "무지"], ["stripe", "가로 줄무늬"], ["vstripe", "세로 줄무늬"], ["check", "체크"], ["dot", "도트"]];
const LOGOS: [LogoPos, string][] = [["front", "앞 가운데 크게"], ["chest", "가슴 한쪽 작게"], ["back", "뒤 크게"], ["sleeve", "소매·옆"]];

type CommonG = Top | Outer | Bottom | Dress;
function CommonFields<G extends CommonG>({ g, set, accentLabel }: { g: G; set: (p: Partial<G>) => void; accentLabel?: string }) {
  return (
    <>
      <Color label="색상" value={g.color} onChange={(v) => set({ color: v } as Partial<G>)} />
      <Pick label="재질" value={g.material} options={MATERIALS} onChange={(v) => set({ material: v } as Partial<G>)} />
      <Pick label="두께" value={g.thickness} options={[["thin", "얇음"], ["medium", "보통"], ["thick", "두꺼움"]]} onChange={(v) => set({ thickness: v } as Partial<G>)} />
      <Pick label="무늬" value={g.pattern} options={PATTERNS} onChange={(v) => set({ pattern: v } as Partial<G>)} />
      {(g.pattern !== "none" || accentLabel) && <Color label={accentLabel && g.pattern === "none" ? accentLabel : "무늬 색"} value={g.patternColor} onChange={(v) => set({ patternColor: v } as Partial<G>)} />}
      <Multi label="가상 로고 위치 (여러 개 선택)" value={g.logos} options={LOGOS} onChange={(v) => set({ logos: v } as Partial<G>)} />
      {g.logos.length > 0 && <Color label="로고 색" value={g.logoColor} onChange={(v) => set({ logoColor: v } as Partial<G>)} />}
    </>
  );
}

const NECKLINES: [Top["neckline"], string][] = [["round", "라운드"], ["u", "유넥"], ["v", "브이넥"], ["square", "스퀘어넥"], ["boat", "보트넥"], ["offshoulder", "오프숄더"], ["turtle", "목폴라"], ["collar", "셔츠 카라"], ["hood", "후드"]];
const SLEEVES: [Top["sleeve"], string][] = [["none", "민소매"], ["capShort", "짧은 반소매"], ["short", "반소매"], ["longShort", "긴 반소매"], ["three", "7부"], ["long", "긴소매"]];
const SLEEVE_FITS: [Top["sleeveFit"], string][] = [["slim", "슬림"], ["regular", "레귤러"], ["over", "오버핏"], ["puff", "퍼프"]];

function TopEditor({ t, set, body }: { t: Top; set: (p: Partial<Top>) => void; body: Body }) {
  const m = useMemo(() => measure(body), [body]);
  const avgM = useMemo(() => measure(defaultBody(body.gender)), [body.gender]);
  return (
    <>
      <Pick label="종류" value={t.topKind} options={[["tshirt", "티셔츠"], ["shirt", "셔츠"], ["blouse", "블라우스"], ["hoodie", "후드티"], ["sweatshirt", "맨투맨"], ["knit", "스웨터·니트"], ["sleeveless", "민소매 탑"]]} onChange={(v) => set(topPreset(t, v))} />
      <Pick label="넥라인" value={t.neckline} options={NECKLINES} onChange={(v) => set({ neckline: v })} />
      <Pick label="소매 길이" value={t.sleeve} options={SLEEVES} onChange={(v) => set({ sleeve: v, sizes: null })} />
      {t.sleeve !== "none" && <Pick label="소매 핏" value={t.sleeveFit} options={SLEEVE_FITS} onChange={(v) => set({ sleeveFit: v, sizes: null })} />}
      <Pick label="기장" value={t.length} options={[["crop", "크롭"], ["waist", "허리"], ["hip", "골반"], ["long", "엉덩이 덮음"]]} onChange={(v) => set({ length: v, sizes: null })} />
      <Pick label="몸판 핏" value={t.fit} options={[["slim", "슬림"], ["regular", "레귤러"], ["over", "오버핏"]]} onChange={(v) => set({ fit: v, sizes: null })} />
      <Pick label="시보리 (밑단·소매 고무단)" value={t.rib ? "y" : "n"} options={[["n", "없음"], ["y", "있음"]]} onChange={(v) => set({ rib: v === "y" })} />
      <Pick label="입는 방법" value={t.tuck ? "in" : "out"} options={[["out", "빼서 입기"], ["in", "하의에 넣어 입기"]]} onChange={(v) => set({ tuck: v === "in" })} />
      <CommonFields g={t} set={set} />
      <SizeBox<TopSizes> title="상세 사이즈" labels={TOP_SIZE_LABELS} auto={topSizes(m, { ...t, sizes: null })} avg={topSizes(avgM, { ...t, sizes: null })} value={t.sizes} onChange={(v) => set({ sizes: v })} />
    </>
  );
}

const OUTER_KINDS: [OuterKind, string][] = [
  ["padding", "숏패딩"], ["longPadding", "롱패딩"], ["hoodZip", "후드집업"], ["windbreaker", "바람막이"], ["jersey", "트랙 저지"], ["singleCoat", "싱글 코트"], ["doubleCoat", "더블 코트"],
  ["trench", "트렌치코트"], ["halfCoat", "하프 코트"], ["leather", "가죽자켓"], ["stadium", "야구점퍼"], ["blazer", "블레이저"], ["cardigan", "가디건"], ["denimJacket", "청자켓"], ["fleece", "플리스"],
];

function OuterEditor({ o, set, body }: { o: Outer; set: (p: Partial<Outer>) => void; body: Body }) {
  const m = useMemo(() => measure(body), [body]);
  const avgM = useMemo(() => measure(defaultBody(body.gender)), [body.gender]);
  const accent = o.outerKind === "stadium" ? "소매 배색 색" : o.outerKind === "jersey" ? "소매 줄 색" : undefined;
  return (
    <>
      <Pick label="종류" value={o.outerKind} options={OUTER_KINDS} onChange={(v) => set(outerPreset(o, v))} />
      <Pick label="기장" value={o.length} options={[["crop", "크롭"], ["waist", "허리"], ["hip", "엉덩이"], ["thigh", "허벅지"], ["knee", "무릎"], ["long", "롱"]]} onChange={(v) => set({ length: v, sizes: null })} />
      <Pick label="핏" value={o.fit} options={[["slim", "슬림"], ["regular", "레귤러"], ["over", "오버핏"]]} onChange={(v) => set({ fit: v, sizes: null })} />
      <Pick label="앞 여밈" value={o.open ? "open" : "close"} options={[["open", "열어서 입기"], ["close", "잠가서 입기"]]} onChange={(v) => set({ open: v === "open" })} />
      <CommonFields g={o} set={set} accentLabel={accent} />
      <SizeBox<TopSizes> title="상세 사이즈" labels={TOP_SIZE_LABELS} auto={outerSizes(m, { ...o, sizes: null })} avg={outerSizes(avgM, { ...o, sizes: null })} value={o.sizes} onChange={(v) => set({ sizes: v })} />
    </>
  );
}

function BottomEditor({ x, set, body }: { x: Bottom; set: (p: Partial<Bottom>) => void; body: Body }) {
  const m = useMemo(() => measure(body), [body]);
  const avgM = useMemo(() => measure(defaultBody(body.gender)), [body.gender]);
  return (
    <>
      <Pick label="종류" value={x.type} options={[["pants", "바지"], ["skirt", "스커트"]]} onChange={(v) => set({ type: v, sizes: null })} />
      <Pick label="밑위 (허리선 위치)" value={x.rise} options={[["high", "하이"], ["mid", "미드"], ["low", "로우"]]} onChange={(v) => set({ rise: v, sizes: null })} />
      {x.type === "pants" ? (
        <>
          <Pick label="기장" value={x.pantsLength} options={[["short", "반바지"], ["half", "5부"], ["cropped", "9부"], ["long", "긴바지"]]} onChange={(v) => set({ pantsLength: v, sizes: null })} />
          <Pick label="통" value={x.pantsFit} options={[["skinny", "스키니"], ["straight", "일자"], ["wide", "와이드"], ["bootcut", "부츠컷"], ["jogger", "조거"]]} onChange={(v) => set({ pantsFit: v, sizes: null })} />
        </>
      ) : (
        <>
          <Pick label="기장" value={x.skirtLength} options={[["mini", "미니"], ["knee", "무릎"], ["midi", "미디"], ["long", "롱"]]} onChange={(v) => set({ skirtLength: v, sizes: null })} />
          <Pick label="실루엣" value={x.skirtFit} options={[["h", "H라인"], ["a", "A라인"], ["flare", "플레어"], ["pleats", "플리츠"]]} onChange={(v) => set({ skirtFit: v, sizes: null })} />
        </>
      )}
      <Pick label="안감" value={x.lining ? "y" : "n"} options={[["n", "없음"], ["y", "있음"]]} onChange={(v) => set({ lining: v === "y" })} />
      <Pick label="신축성" value={x.stretch} options={[["none", "없음"], ["some", "약간"], ["good", "좋음"]]} onChange={(v) => set({ stretch: v, sizes: null })} />
      <Pick label="비침" value={x.sheer} options={[["none", "없음"], ["some", "약간"], ["yes", "있음"]]} onChange={(v) => set({ sheer: v })} />
      <CommonFields g={x} set={set} />
      <SizeBox<BottomSizes> title="상세 사이즈" labels={BOTTOM_SIZE_LABELS} auto={autoBottomSizes(m, x)} avg={autoBottomSizes(avgM, x)} value={x.sizes} onChange={(v) => set({ sizes: v })} />
    </>
  );
}

function DressEditor({ d, set }: { d: Dress; set: (p: Partial<Dress>) => void }) {
  return (
    <>
      <Pick label="넥라인" value={d.neckline} options={NECKLINES.filter(([k]) => k !== "hood")} onChange={(v) => set({ neckline: v })} />
      <Pick label="소매 길이" value={d.sleeve} options={SLEEVES} onChange={(v) => set({ sleeve: v })} />
      {d.sleeve !== "none" && <Pick label="소매 핏" value={d.sleeveFit} options={SLEEVE_FITS} onChange={(v) => set({ sleeveFit: v })} />}
      <Pick label="상체 핏" value={d.fit} options={[["slim", "슬림"], ["regular", "레귤러"], ["over", "오버핏"]]} onChange={(v) => set({ fit: v })} />
      <Pick label="허리선" value={d.waistline} options={[["high", "하이 웨이스트"], ["natural", "허리"], ["none", "없음 (일자)"]]} onChange={(v) => set({ waistline: v })} />
      <Pick label="치마 실루엣" value={d.skirtFit} options={[["h", "H라인"], ["a", "A라인"], ["flare", "플레어"], ["pleats", "플리츠"]]} onChange={(v) => set({ skirtFit: v })} />
      <Pick label="기장" value={d.skirtLength} options={[["mini", "미니"], ["knee", "무릎"], ["midi", "미디"], ["long", "롱"]]} onChange={(v) => set({ skirtLength: v })} />
      <CommonFields g={d} set={set} />
    </>
  );
}

function SocksEditor({ s, set }: { s: Socks; set: (p: Partial<Socks>) => void }) {
  return (
    <>
      <Pick label="종류" value={s.type} options={[["socks", "양말"], ["stockings", "스타킹"]]} onChange={(v) => set({ type: v, length: v === "stockings" ? "full" : "crew" })} />
      <Pick label="길이" value={s.length} options={s.type === "socks" ? [["ankle", "발목"], ["crew", "중목"], ["knee", "무릎"], ["thigh", "니삭스"]] : [["knee", "무릎"], ["thigh", "허벅지"], ["full", "팬티스타킹"]]} onChange={(v) => set({ length: v })} />
      <Color label="색상" value={s.color} onChange={(v) => set({ color: v })} />
    </>
  );
}

const SHOE_KINDS: [ShoeKind, string][] = [["sneakers", "운동화"], ["highTop", "하이탑"], ["dress", "구두 (로퍼·옥스퍼드)"], ["heels", "굽 구두"], ["walker", "워커"], ["longBoots", "롱부츠"], ["rain", "장화"], ["sandals", "샌들"], ["slippers", "슬리퍼"], ["crocs", "크록스"]];

function ShoesEditor({ s, set }: { s: Shoes; set: (p: Partial<Shoes>) => void }) {
  return (
    <>
      <Pick label="종류" value={s.shoeKind} options={SHOE_KINDS} onChange={(v) => set({ shoeKind: v })} />
      <Color label="색상" value={s.color} onChange={(v) => set({ color: v })} />
    </>
  );
}

const ACC_KINDS: [AccKind, string][] = [["cap", "캡모자"], ["beanie", "비니"], ["bucket", "버킷햇"], ["headphones", "헤드셋"], ["glasses", "안경"], ["sunglasses", "선글라스"], ["scarf", "목도리"], ["necklace", "목걸이"], ["watch", "시계"], ["gloves", "장갑"], ["belt", "벨트"], ["crossbag", "크로스백"], ["backpack", "백팩"]];
const FRAME_LABELS: Record<keyof typeof FRAME_COLORS, string> = { gold: "금", silver: "은", white: "흰색", brown: "갈색", blue: "파랑", black: "검정", red: "빨강" };
const HEADWEAR: AccKind[] = ["cap", "beanie", "bucket"];
const EYEWEAR: AccKind[] = ["glasses", "sunglasses"];

function AccEditor({ accs, setAccs }: { accs: Acc[]; setAccs: (a: Acc[]) => void }) {
  const toggle = (k: AccKind) => {
    const has = accs.find((a) => a.accKind === k);
    if (has) return setAccs(accs.filter((a) => a.accKind !== k));
    // 모자끼리, 안경끼리는 하나만
    const group = HEADWEAR.includes(k) ? HEADWEAR : EYEWEAR.includes(k) ? EYEWEAR : [k];
    setAccs([...accs.filter((a) => !group.includes(a.accKind)), defaultAcc(k)]);
  };
  const upd = (id: string, p: Partial<Acc>) => setAccs(accs.map((a) => (a.id === id ? { ...a, ...p } : a)));
  return (
    <>
      <div className="field">
        <span>착용할 소품 (여러 개 선택)</span>
        <div className="chips">
          {ACC_KINDS.map(([k, t]) => {
            const on = accs.some((a) => a.accKind === k);
            return <button type="button" key={k} className={on ? "chip on" : "chip"} onClick={() => toggle(k)}>{on ? "✓ " : ""}{t}</button>;
          })}
        </div>
      </div>
      {accs.map((a) => (
        <div key={a.id} className="acc-box">
          <h4>{ACC_KINDS.find(([k]) => k === a.accKind)?.[1]}</h4>
          {EYEWEAR.includes(a.accKind) ? (
            <>
              <Pick label="테 모양" value={a.glassShape} options={[["round", "동그라미"], ["square", "네모"], ["oval", "타원"], ["boston", "보스턴"]]} onChange={(v) => upd(a.id, { glassShape: v })} />
              <div className="field">
                <span>테 색</span>
                <div className="chips">
                  {(Object.keys(FRAME_COLORS) as (keyof typeof FRAME_COLORS)[]).map((fc) => (
                    <button type="button" key={fc} className={a.frameColor === fc ? "chip on" : "chip"} onClick={() => upd(a.id, { frameColor: fc })}>
                      <i className="dot" style={{ background: FRAME_COLORS[fc] }} /> {FRAME_LABELS[fc]}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <Color label="색상" value={a.color} onChange={(v) => upd(a.id, { color: v })} />
          )}
        </div>
      ))}
      {accs.some((a) => a.accKind === "belt") && <p className="hint">벨트는 하의 허리선(원피스는 허리선)에 차요. 상의를 넣어 입으면 잘 보여요.</p>}
    </>
  );
}

// ───────── 앱 ─────────
const SLOTS: [Slot, string][] = [["top", "상의"], ["inner", "이너"], ["outer", "아우터"], ["bottom", "하의"], ["dress", "원피스"], ["socks", "양말"], ["shoes", "신발"], ["accs", "소품"]];
const KIND_LABEL: Record<Garment["kind"], string> = { top: "상의", outer: "아우터", bottom: "하의", dress: "원피스", socks: "양말", shoes: "신발", acc: "소품" };

export default function App() {
  const [tab, setTab] = useState<Tab>("body");
  const [bodies, setBodies] = useState<Body[]>(() => {
    const saved = loadBodies();
    return saved.length > 0 ? saved : [defaultBody("female")];
  });
  const [currentId, setCurrentId] = useState<string>(() => loadCurrent());
  const [closet, setCloset] = useState<Garment[]>(() => loadCloset());
  const [fit, setFit] = useState<FitState>(() => loadFit());
  const [slot, setSlot] = useState<Slot>("top");
  const [view, setView] = useState<View | "all">("all");
  const [notice, setNotice] = useState("");

  const body = bodies.find((b) => b.id === currentId) ?? bodies[0];

  useEffect(() => saveBodies(bodies), [bodies]);
  useEffect(() => saveCloset(closet), [closet]);
  useEffect(() => saveCurrent(body.id), [body.id]);
  useEffect(() => saveFit(fit), [fit]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(""), 2200);
    return () => clearTimeout(t);
  }, [notice]);

  const updateBody = (patch: Partial<Body>) => setBodies((list) => list.map((b) => (b.id === body.id ? { ...b, ...patch } : b)));
  const addBody = (gender: Body["gender"]) => {
    const nb = { ...defaultBody(gender), name: `내 체형 ${bodies.length + 1}` };
    setBodies((list) => [...list, nb]);
    setCurrentId(nb.id);
  };
  const removeBody = () => {
    if (bodies.length <= 1) return setNotice("체형은 최소 1개가 있어야 해요.");
    setBodies((list) => list.filter((b) => b.id !== body.id));
    setCurrentId("");
  };

  const d = fit.drafts;
  const setDraft = <K extends keyof FitState["drafts"]>(k: K, p: Partial<FitState["drafts"][K]>) =>
    setFit((f) => ({ ...f, drafts: { ...f.drafts, [k]: { ...f.drafts[k], ...p } } }));
  const setWorn = (k: Slot, on: boolean) =>
    setFit((f) => {
      const worn = { ...f.worn, [k]: on };
      // 원피스를 입으면 상의·하의는 벗기고, 반대로 상의·하의를 입으면 원피스를 벗긴다
      if (k === "dress" && on) Object.assign(worn, { top: false, bottom: false });
      if ((k === "top" || k === "bottom") && on) worn.dress = false;
      return { ...f, worn };
    });

  const outfit: Outfit = {
    inner: fit.worn.inner ? d.inner : null,
    top: fit.worn.top ? d.top : null,
    outer: fit.worn.outer ? d.outer : null,
    bottom: fit.worn.bottom ? d.bottom : null,
    dress: fit.worn.dress ? d.dress : null,
    socks: fit.worn.socks ? d.socks : null,
    shoes: fit.worn.shoes ? d.shoes : null,
    accs: fit.accs,
  };

  const slotOf = (g: Garment): Exclude<Slot, "accs"> | null => (g.kind === "acc" ? null : g.kind === "top" ? "top" : g.kind);
  const saveGarment = (g: Garment) => {
    const count = closet.filter((c) => c.kind === g.kind).length + 1;
    const name = g.name.trim() || `${KIND_LABEL[g.kind]} ${count}`;
    const exists = closet.some((c) => c.id === g.id);
    const item = { ...g, name } as Garment;
    setCloset((list) => (exists ? list.map((c) => (c.id === g.id ? item : c)) : [...list, item]));
    const s = slot === "inner" ? "inner" : slotOf(item);
    if (s) setFit((f) => ({ ...f, drafts: { ...f.drafts, [s]: item } }));
    setNotice(exists ? `"${name}" 수정 완료!` : `"${name}"을(를) 옷장에 저장했어요.`);
  };
  const wear = (g: Garment, as?: Slot) => {
    if (g.kind === "acc") {
      setFit((f) => ({ ...f, accs: [...f.accs.filter((a) => a.accKind !== g.accKind), g] }));
      return;
    }
    const s = as ?? slotOf(g)!;
    setFit((f) => ({ ...f, drafts: { ...f.drafts, [s]: g } }));
    setWorn(s, true);
  };

  const all = outfitTips(body, outfit);
  const real = all.filter((t) => t.type !== "info");
  const tips = real.length > 0 ? real : all.slice(0, 1);

  const views: [View, string][] = [["front", "앞"], ["back", "뒤"], ["side", "옆"]];
  const tabs: [Tab, string][] = [["body", "① 내 체형"], ["fit", "② 입혀보기"], ["closet", "③ 내 옷장"]];
  const bareOutfit: Outfit = { inner: null, top: null, outer: null, bottom: null, dress: null, socks: null, shoes: null, accs: [] };

  const editing: Garment | null = slot === "accs" ? null : d[slot];
  const isWorn = slot === "accs" ? fit.accs.length > 0 : fit.worn[slot];

  return (
    <div className="app">
      <header>
        <div className="logo">Fit<span>folio</span> <small>핏폴리오</small></div>
        <p>내 체형에 먼저 입혀보는 웹 피팅룸</p>
        <nav>
          {tabs.map(([k, t]) => (
            <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{t}</button>
          ))}
        </nav>
      </header>

      <main>
        <section className="panel controls">
          {tab === "body" && (
            <>
              <h2>내 체형 프리셋</h2>
              <div className="chips presets">
                {bodies.map((b) => (
                  <button key={b.id} className={b.id === body.id ? "chip on" : "chip"} onClick={() => setCurrentId(b.id)}>{b.name}</button>
                ))}
                <button className="chip add" onClick={() => addBody("female")}>+ 여성</button>
                <button className="chip add" onClick={() => addBody("male")}>+ 남성</button>
              </div>
              <label className="field">
                <span>프리셋 이름</span>
                <input className="text" value={body.name} onChange={(e) => updateBody({ name: e.target.value })} />
              </label>
              <Pick label="성별" value={body.gender} options={[["female", "여성"], ["male", "남성"]]} onChange={(v) => updateBody({ gender: v })} />
              <Num label="키" unit="cm" value={body.height} min={140} max={195} onChange={(v) => updateBody({ height: v })} />
              <Num label="몸무게" unit="kg" value={body.weight} min={35} max={120} onChange={(v) => updateBody({ weight: v })} />
              <Num label="어깨너비" unit="cm" value={body.shoulder} min={30} max={52} onChange={(v) => updateBody({ shoulder: v })} />
              <Num label="가슴둘레" unit="cm" value={body.bust} min={70} max={120} onChange={(v) => updateBody({ bust: v })} />
              <Num label="허리둘레" unit="cm" value={body.waist} min={52} max={110} onChange={(v) => updateBody({ waist: v })} />
              <Num label="골반(엉덩이)둘레" unit="cm" value={body.hip} min={75} max={125} onChange={(v) => updateBody({ hip: v })} />
              <Num label="다리 길이 비율 (가랑이 높이 ÷ 키)" unit="%" value={body.legRatio} min={42} max={50} step={0.5} onChange={(v) => updateBody({ legRatio: v })} />
              {body.gender === "female" && (
                <Pick label="가슴 볼륨" value={body.bustVolume} options={[["small", "작음"], ["medium", "보통"], ["large", "큼"]]} onChange={(v) => updateBody({ bustVolume: v })} />
              )}
              <Pick label="골격 체형" value={body.bodyType} options={[["straight", "스트레이트"], ["wave", "웨이브"], ["natural", "내추럴"]]} onChange={(v) => updateBody({ bodyType: v })} />
              <Pick label="목 길이" value={body.neck} options={[["short", "짧음"], ["normal", "평균"], ["long", "긺"]]} onChange={(v) => updateBody({ neck: v })} />
              <Pick label="팔 길이" value={body.arm} options={[["short", "짧음"], ["normal", "평균"], ["long", "긺"]]} onChange={(v) => updateBody({ arm: v })} />
              <Pick label="머리(얼굴) 크기" value={body.head} options={[["small", "작음"], ["normal", "보통"], ["large", "큼"]]} onChange={(v) => updateBody({ head: v })} />
              <Pick label="헤어스타일" value={body.hair} options={[["short", "숏컷"], ["bob", "단발"], ["long", "긴 생머리"], ["perm", "웨이브 펌"], ["ponytail", "묶은 머리"], ["bun", "똥머리"], ["manShort", "남자 숏"], ["twoBlock", "투블럭"]]} onChange={(v) => updateBody({ hair: v })} />
              <Color label="머리 색" value={body.hairColor} swatches={["#1b1612", "#3a2a22", "#5a3d2b", "#8a5a3b", "#b98a5a", "#d8b98a", "#9a9a9a"]} onChange={(v) => updateBody({ hairColor: v })} />
              <Color label="피부 톤" value={body.skin} swatches={["#f8dcc8", "#f3d2b8", "#efc9a8", "#e2b48f", "#c99673", "#a8775a", "#7a5340"]} onChange={(v) => updateBody({ skin: v })} />
              <p className="hint">입력한 값은 이 브라우저에만 자동 저장돼요. 서버로 보내지 않아요.</p>
              <div className="row">
                <button className="ghost" onClick={removeBody}>이 프리셋 삭제</button>
                <button className="primary" onClick={() => setTab("fit")}>옷 입혀보기 →</button>
              </div>
            </>
          )}

          {tab === "fit" && (
            <>
              <div className="slots">
                {SLOTS.map(([k, t]) => {
                  const on = k === "accs" ? fit.accs.length > 0 : fit.worn[k];
                  return (
                    <button key={k} className={(slot === k ? "on " : "") + (on ? "worn" : "")} onClick={() => setSlot(k)}>
                      {t}{on && <i />}
                    </button>
                  );
                })}
              </div>
              {slot !== "accs" && (
                <label className="wear big">
                  <input type="checkbox" checked={isWorn} onChange={(e) => setWorn(slot, e.target.checked)} />
                  {SLOTS.find(([k]) => k === slot)?.[1]} 입기
                  {slot === "inner" && <small>(상의 안에 받쳐 입는 옷: 셔츠·목폴라·티셔츠 등)</small>}
                </label>
              )}
              <div className={isWorn || slot === "accs" ? "group" : "group off"}>
                {slot === "top" && <TopEditor t={d.top} set={(p) => setDraft("top", p)} body={body} />}
                {slot === "inner" && <TopEditor t={d.inner} set={(p) => setDraft("inner", p)} body={body} />}
                {slot === "outer" && <OuterEditor o={d.outer} set={(p) => setDraft("outer", p)} body={body} />}
                {slot === "bottom" && <BottomEditor x={d.bottom} set={(p) => setDraft("bottom", p)} body={body} />}
                {slot === "dress" && <DressEditor d={d.dress} set={(p) => setDraft("dress", p)} />}
                {slot === "socks" && <SocksEditor s={d.socks} set={(p) => setDraft("socks", p)} />}
                {slot === "shoes" && <ShoesEditor s={d.shoes} set={(p) => setDraft("shoes", p)} />}
                {slot === "accs" && <AccEditor accs={fit.accs} setAccs={(a) => setFit((f) => ({ ...f, accs: a }))} />}
                {editing && (
                  <>
                    <div className="row">
                      <input className="text" placeholder="옷 이름 (예: 아이보리 니트)" value={editing.name} onChange={(e) => setDraft(slot as Exclude<Slot, "accs">, { name: e.target.value })} />
                      <button className="primary" onClick={() => saveGarment(editing)}>옷장에 저장</button>
                    </div>
                    <button className="link" onClick={() => {
                      const fresh = { top: defaultTop, inner: defaultTop, outer: () => defaultOuter(), bottom: defaultBottom, dress: defaultDress, socks: defaultSocks, shoes: () => defaultShoes() }[slot as Exclude<Slot, "accs">]();
                      setFit((f) => ({ ...f, drafts: { ...f.drafts, [slot]: slot === "inner" ? { ...fresh, neckline: "turtle", sleeve: "long", topKind: "knit" } : fresh } }));
                    }}>+ 새 {SLOTS.find(([k]) => k === slot)?.[1]}(으)로 시작</button>
                  </>
                )}
              </div>
            </>
          )}

          {tab === "closet" && (
            <>
              <h2>내 옷장</h2>
              <Weather closet={closet} onWear={(items) => items.forEach((g) => wear(g))} />
              {closet.length === 0 && <p className="empty">아직 저장한 옷이 없어요. ② 입혀보기에서 옷을 만들고 [옷장에 저장]을 눌러 보세요.</p>}
              {(["outer", "top", "dress", "bottom", "socks", "shoes"] as const).map((kind) => {
                const items = closet.filter((c) => c.kind === kind);
                if (items.length === 0) return null;
                return (
                  <div key={kind}>
                    <h3>{KIND_LABEL[kind]} <small>{items.length}벌</small></h3>
                    <ul className="closet">
                      {items.map((g) => {
                        const s = slotOf(g)!;
                        const worn = fit.worn[s] && d[s].id === g.id;
                        const asInner = g.kind === "top" && fit.worn.inner && d.inner.id === g.id;
                        return (
                          <li key={g.id} className={worn || asInner ? "on" : ""}>
                            <i style={{ background: g.color }} />
                            <span>{g.name}</span>
                            <button onClick={() => wear(g)}>{worn ? "입는 중" : "입기"}</button>
                            {g.kind === "top" && <button onClick={() => wear(g, "inner")}>{asInner ? "이너 중" : "이너로"}</button>}
                            <button className="edit" onClick={() => { wear(g); setSlot(s); setTab("fit"); }}>수정</button>
                            <button className="del" onClick={() => setCloset((l) => l.filter((c) => c.id !== g.id))} aria-label="삭제">×</button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
              <p className="hint">아우터 + 상의 + 이너 + 하의를 겹쳐 입혀 레이어드 코디를 확인할 수 있어요.</p>
            </>
          )}
        </section>

        <section className="panel stage">
          <div className="stage-head">
            <strong>{body.name} <small>{body.height}cm</small></strong>
            <div className="views">
              {views.map(([v, t]) => (
                <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{t}</button>
              ))}
              <button className={view === "all" ? "on" : ""} onClick={() => setView("all")}>모두</button>
            </div>
          </div>
          <div className={view === "all" ? "figures all" : "figures"}>
            {(view === "all" ? views : views.filter(([v]) => v === view)).map(([v, t]) => (
              <Figure key={v} body={body} view={v} outfit={tab === "body" ? bareOutfit : outfit} label={view === "all" ? t : undefined} />
            ))}
          </div>
          {tab === "body" ? (
            <div className="traits">
              {traitLabels(body).map((t) => <span key={t}>{t}</span>)}
            </div>
          ) : (
            <>
              <h3 className="tips-title">내 체형에 입으면?</h3>
              <Tips tips={tips} />
            </>
          )}
        </section>
      </main>

      {notice && <div className="toast">{notice}</div>}
      <footer>© 2026 Fitfolio · 이정민 / 20261326 · 비즈니스 프로그래밍 Term Project</footer>
    </div>
  );
}

