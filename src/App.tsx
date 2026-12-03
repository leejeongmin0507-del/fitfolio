import { useEffect, useState } from "react";
import "./App.css";
import Figure from "./Figure";
import Weather from "./Weather";
import { bottomTips, comboTips, topTips, traitLabels } from "./advice";
import type { Tip } from "./advice";
import { defaultBody, defaultBottom, defaultTop, loadBodies, loadCloset, loadCurrent, saveBodies, saveCloset, saveCurrent } from "./storage";
import type { Body, Bottom, Garment, Top, View } from "./types";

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

function Tips({ tips }: { tips: Tip[] }) {
  if (tips.length === 0) return <p className="empty">상의나 하의를 입혀 보면 체형에 맞는 코멘트가 나와요.</p>;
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

// ───────── 앱 ─────────
export default function App() {
  const [tab, setTab] = useState<Tab>("body");
  const [bodies, setBodies] = useState<Body[]>(() => {
    const saved = loadBodies();
    return saved.length > 0 ? saved : [defaultBody("female")];
  });
  const [currentId, setCurrentId] = useState<string>(() => loadCurrent());
  const [closet, setCloset] = useState<Garment[]>(() => loadCloset());
  const [top, setTop] = useState<Top>(defaultTop);
  const [bottom, setBottom] = useState<Bottom>(defaultBottom);
  const [wearTop, setWearTop] = useState(true);
  const [wearBottom, setWearBottom] = useState(true);
  const [view, setView] = useState<View | "all">("all");
  const [notice, setNotice] = useState("");

  const body = bodies.find((b) => b.id === currentId) ?? bodies[0];

  useEffect(() => saveBodies(bodies), [bodies]);
  useEffect(() => saveCloset(closet), [closet]);
  useEffect(() => saveCurrent(body.id), [body.id]);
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

  const saveGarment = (g: Garment) => {
    const count = closet.filter((c) => c.kind === g.kind).length + 1;
    const name = g.name.trim() || (g.kind === "top" ? `상의 ${count}` : `하의 ${count}`);
    const exists = closet.some((c) => c.id === g.id);
    const item = { ...g, name };
    setCloset((list) => (exists ? list.map((c) => (c.id === g.id ? item : c)) : [...list, item]));
    if (item.kind === "top") setTop(item);
    else setBottom(item);
    setNotice(exists ? `"${name}" 수정 완료!` : `"${name}"을(를) 옷장에 저장했어요.`);
  };
  const wear = (g: Garment) => {
    if (g.kind === "top") {
      setTop(g);
      setWearTop(true);
    } else {
      setBottom(g);
      setWearBottom(true);
    }
  };

  const shownTop = wearTop ? top : null;
  const shownBottom = wearBottom ? bottom : null;
  const allTips: Tip[] = [
    ...(shownTop ? topTips(body, shownTop) : []),
    ...(shownBottom ? bottomTips(body, shownBottom) : []),
    ...(shownTop && shownBottom ? comboTips(body, shownTop, shownBottom) : []),
  ];
  // 장점·주의가 하나라도 있으면 '무난해요' 안내는 한 번만, 없으면 하나만 보여 준다
  const real = allTips.filter((t) => t.type !== "info");
  const tips = real.length > 0 ? real : allTips.slice(0, 1);

  const views: [View, string][] = [["front", "앞"], ["back", "뒤"], ["side", "옆"]];
  const tabs: [Tab, string][] = [["body", "① 내 체형"], ["fit", "② 입혀보기"], ["closet", "③ 내 옷장"]];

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
              <p className="hint">입력한 값은 이 브라우저에만 자동 저장돼요. 서버로 보내지 않아요.</p>
              <div className="row">
                <button className="ghost" onClick={removeBody}>이 프리셋 삭제</button>
                <button className="primary" onClick={() => setTab("fit")}>옷 입혀보기 →</button>
              </div>
            </>
          )}

          {tab === "fit" && (
            <>
              <h2>
                <label className="wear"><input type="checkbox" checked={wearTop} onChange={(e) => setWearTop(e.target.checked)} /> 상의</label>
              </h2>
              {wearTop && (
                <div className="group">
                  <Pick label="넥라인" value={top.neckline} options={[["round", "라운드"], ["u", "유넥"], ["v", "브이넥"], ["square", "스퀘어넥"], ["offshoulder", "오프숄더"]]} onChange={(v) => setTop({ ...top, neckline: v })} />
                  <Pick label="소매" value={top.sleeve} options={[["none", "민소매"], ["short", "반팔"], ["three", "7부"], ["long", "긴팔"]]} onChange={(v) => setTop({ ...top, sleeve: v })} />
                  <Pick label="기장" value={top.length} options={[["crop", "크롭"], ["waist", "허리"], ["hip", "골반"], ["long", "엉덩이 덮음"]]} onChange={(v) => setTop({ ...top, length: v })} />
                  <Pick label="핏" value={top.fit} options={[["slim", "슬림"], ["regular", "레귤러"], ["over", "오버"]]} onChange={(v) => setTop({ ...top, fit: v })} />
                  <Pick label="두께" value={top.thickness} options={[["thin", "얇음"], ["medium", "보통"], ["thick", "두꺼움"]]} onChange={(v) => setTop({ ...top, thickness: v })} />
                  <Pick label="시보리 (밑단·소매 고무단)" value={top.rib ? "y" : "n"} options={[["n", "없음"], ["y", "있음"]]} onChange={(v) => setTop({ ...top, rib: v === "y" })} />
                  <label className="field color"><span>색상</span><input type="color" value={top.color} onChange={(e) => setTop({ ...top, color: e.target.value })} /></label>
                  <div className="row">
                    <input className="text" placeholder="옷 이름 (예: 아이보리 니트)" value={top.name} onChange={(e) => setTop({ ...top, name: e.target.value })} />
                    <button className="primary" onClick={() => saveGarment(top)}>옷장에 저장</button>
                  </div>
                  <button className="link" onClick={() => setTop(defaultTop())}>+ 새 상의로 시작</button>
                </div>
              )}

              <h2>
                <label className="wear"><input type="checkbox" checked={wearBottom} onChange={(e) => setWearBottom(e.target.checked)} /> 하의</label>
              </h2>
              {wearBottom && (
                <div className="group">
                  <Pick label="종류" value={bottom.type} options={[["pants", "바지"], ["skirt", "스커트"]]} onChange={(v) => setBottom({ ...bottom, type: v })} />
                  <Pick label="밑위 (허리선 위치)" value={bottom.rise} options={[["high", "하이"], ["mid", "미드"], ["low", "로우"]]} onChange={(v) => setBottom({ ...bottom, rise: v })} />
                  {bottom.type === "pants" ? (
                    <>
                      <Pick label="기장" value={bottom.pantsLength} options={[["short", "반바지"], ["cropped", "7부"], ["long", "긴바지"]]} onChange={(v) => setBottom({ ...bottom, pantsLength: v })} />
                      <Pick label="통" value={bottom.pantsFit} options={[["skinny", "스키니"], ["straight", "일자"], ["wide", "와이드"]]} onChange={(v) => setBottom({ ...bottom, pantsFit: v })} />
                    </>
                  ) : (
                    <>
                      <Pick label="기장" value={bottom.skirtLength} options={[["mini", "미니"], ["knee", "무릎"], ["midi", "미디"], ["long", "롱"]]} onChange={(v) => setBottom({ ...bottom, skirtLength: v })} />
                      <Pick label="실루엣" value={bottom.skirtFit} options={[["h", "H라인"], ["a", "A라인"], ["flare", "플레어"]]} onChange={(v) => setBottom({ ...bottom, skirtFit: v })} />
                    </>
                  )}
                  <Num label="옷 허리둘레 (모르면 0)" unit="cm" value={bottom.waist} min={0} max={120} onChange={(v) => setBottom({ ...bottom, waist: v })} />
                  <Pick label="두께" value={bottom.thickness} options={[["thin", "얇음"], ["medium", "보통"], ["thick", "두꺼움"]]} onChange={(v) => setBottom({ ...bottom, thickness: v })} />
                  <label className="field color"><span>색상</span><input type="color" value={bottom.color} onChange={(e) => setBottom({ ...bottom, color: e.target.value })} /></label>
                  <div className="row">
                    <input className="text" placeholder="옷 이름 (예: 연청 와이드 데님)" value={bottom.name} onChange={(e) => setBottom({ ...bottom, name: e.target.value })} />
                    <button className="primary" onClick={() => saveGarment(bottom)}>옷장에 저장</button>
                  </div>
                  <button className="link" onClick={() => setBottom(defaultBottom())}>+ 새 하의로 시작</button>
                </div>
              )}
            </>
          )}

          {tab === "closet" && (
            <>
              <h2>내 옷장</h2>
              <Weather closet={closet} onWear={(items) => items.forEach(wear)} />
              {closet.length === 0 && <p className="empty">아직 저장한 옷이 없어요. ② 입혀보기에서 옷을 만들고 [옷장에 저장]을 눌러 보세요.</p>}
              {(["top", "bottom"] as const).map((kind) => {
                const items = closet.filter((c) => c.kind === kind);
                if (items.length === 0) return null;
                const worn = kind === "top" ? (wearTop ? top.id : "") : wearBottom ? bottom.id : "";
                return (
                  <div key={kind}>
                    <h3>{kind === "top" ? "상의" : "하의"} <small>{items.length}벌</small></h3>
                    <ul className="closet">
                      {items.map((g) => (
                        <li key={g.id} className={g.id === worn ? "on" : ""}>
                          <i style={{ background: g.color }} />
                          <span>{g.name}</span>
                          <button onClick={() => wear(g)}>{g.id === worn ? "입는 중" : "입기"}</button>
                          <button className="edit" onClick={() => { wear(g); setTab("fit"); }}>수정</button>
                          <button className="del" onClick={() => setCloset((l) => l.filter((c) => c.id !== g.id))} aria-label="삭제">×</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              <p className="hint">상의와 하의를 하나씩 [입기] 하면 마네킹에 코디가 표시돼요.</p>
            </>
          )}
        </section>

        <section className="panel stage">
          <div className="stage-head">
            <strong>{body.name}</strong>
            <div className="views">
              {views.map(([v, t]) => (
                <button key={v} className={view === v ? "on" : ""} onClick={() => setView(v)}>{t}</button>
              ))}
              <button className={view === "all" ? "on" : ""} onClick={() => setView("all")}>모두</button>
            </div>
          </div>
          <div className={view === "all" ? "figures all" : "figures"}>
            {(view === "all" ? views : views.filter(([v]) => v === view)).map(([v, t]) => (
              <Figure key={v} body={body} view={v} top={tab === "body" ? null : shownTop} bottom={tab === "body" ? null : shownBottom} label={view === "all" ? t : undefined} />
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
