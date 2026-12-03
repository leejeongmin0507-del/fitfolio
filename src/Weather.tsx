// 오늘 날씨(Open-Meteo 공개 API)를 불러와 옷장에서 코디를 추천하는 카드
import { useEffect, useState } from "react";
import type { Bottom, Garment, Outer, Top } from "./types";

// 도시 이름과 좌표 (배열로 관리)
const CITIES = [
  { name: "서울", lat: 37.57, lon: 126.98 },
  { name: "대전", lat: 36.35, lon: 127.38 },
  { name: "대구", lat: 35.87, lon: 128.6 },
  { name: "광주", lat: 35.16, lon: 126.85 },
  { name: "부산", lat: 35.18, lon: 129.08 },
  { name: "제주", lat: 33.5, lon: 126.53 },
];

interface WeatherData {
  temp: number; // 현재 기온
  max: number;
  min: number;
  rain: number; // 강수 확률(%)
  code: number; // 날씨 코드
}

// 기온 가공: 소수점 첫째 자리 + 영상/영하
function formatTemp(t: number): string {
  const v = Math.round(Math.abs(t) * 10) / 10;
  return t < 0 ? `영하 ${v}도` : `영상 ${v}도`;
}

function weatherLabel(code: number): string {
  if (code === 0) return "☀️ 맑음";
  if (code <= 3) return "⛅ 구름";
  if (code <= 48) return "🌫️ 안개";
  if (code <= 67 || (code >= 80 && code <= 82)) return "🌧️ 비";
  if (code <= 77 || code === 85 || code === 86) return "❄️ 눈";
  return "⛈️ 뇌우";
}

// 체감 기준 기온(낮 최고와 아침 최저의 중간)으로 옷 두께·소매를 정한다
function guide(t: number) {
  if (t >= 23) return { text: "얇은 반소매나 민소매가 좋아요", thickness: "thin", sleeves: ["none", "short", "capShort", "longShort"], warmBottom: false };
  if (t >= 17) return { text: "얇은 긴팔이나 7부 소매가 좋아요", thickness: "thin", sleeves: ["three", "long", "longShort", "short"], warmBottom: false };
  if (t >= 10) return { text: "보통 두께의 긴팔이 좋아요", thickness: "medium", sleeves: ["long", "three"], warmBottom: true };
  return { text: "두꺼운 긴팔과 긴 하의가 필요해요", thickness: "thick", sleeves: ["long"], warmBottom: true };
}

const thickRank = { thin: 0, medium: 1, thick: 2 };

function pickTop(tops: Top[], g: ReturnType<typeof guide>): Top | undefined {
  const score = (t: Top) => {
    let s = 0;
    const i = g.sleeves.indexOf(t.sleeve);
    s += i === -1 ? -3 : 3 - i;
    s -= Math.abs(thickRank[t.thickness] - thickRank[g.thickness as Top["thickness"]]) * 2;
    if (g.warmBottom && t.length === "crop") s -= 1;
    return s;
  };
  return [...tops].sort((a, b) => score(b) - score(a))[0];
}

function pickBottom(bottoms: Bottom[], g: ReturnType<typeof guide>, rain: number): Bottom | undefined {
  const score = (b: Bottom) => {
    let s = 0;
    const short = b.type === "pants" ? b.pantsLength === "short" : b.skirtLength === "mini";
    const long = b.type === "pants" ? b.pantsLength === "long" : b.skirtLength === "long";
    if (g.warmBottom) s += long ? 2 : short ? -3 : 0;
    else s += short ? 1 : 0;
    s -= Math.abs(thickRank[b.thickness] - thickRank[g.thickness as Bottom["thickness"]]);
    if (rain >= 60 && b.type === "pants" && b.pantsLength === "long" && b.pantsFit === "wide") s -= 2; // 비 오는 날 끌리는 와이드 바지
    return s;
  };
  return [...bottoms].sort((a, b) => score(b) - score(a))[0];
}

// 추울수록 두꺼운 아우터를 고른다
function pickOuter(outers: Outer[], t: number): Outer | undefined {
  if (t >= 20) return undefined;
  const warmth: Record<Outer["outerKind"], number> = { padding: 5, longPadding: 6, hoodZip: 1, windbreaker: 1, jersey: 1, singleCoat: 4, doubleCoat: 4, trench: 2, halfCoat: 3, leather: 2, stadium: 3, blazer: 1, cardigan: 1, denimJacket: 1, fleece: 3 };
  const need = t < 0 ? 6 : t < 5 ? 5 : t < 10 ? 4 : t < 14 ? 2.5 : 1;
  return [...outers].sort((a, b) => Math.abs(warmth[a.outerKind] - need) - Math.abs(warmth[b.outerKind] - need))[0];
}

export default function Weather({ closet, onWear }: { closet: Garment[]; onWear: (items: Garment[]) => void }) {
  const [city, setCity] = useState(() => {
    try {
      return localStorage.getItem("fitfolio-city") ?? "서울";
    } catch {
      return "서울";
    }
  });
  const [data, setData] = useState<WeatherData | null>(null);
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");

  useEffect(() => {
    try {
      localStorage.setItem("fitfolio-city", city);
    } catch {
      // 저장이 막혀 있어도 날씨는 그대로 보여준다
    }
    const c = CITIES.find((x) => x.name === city) ?? CITIES[0];
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}` +
      `&current_weather=true&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=Asia%2FSeoul&forecast_days=1`;
    let cancelled = false;
    setStatus("loading");
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        if (cancelled) return;
        setData({
          temp: json.current_weather.temperature,
          code: json.current_weather.weathercode,
          max: json.daily.temperature_2m_max[0],
          min: json.daily.temperature_2m_min[0],
          rain: json.daily.precipitation_probability_max?.[0] ?? 0,
        });
        setStatus("done");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [city]);

  const tops = closet.filter((g): g is Top => g.kind === "top");
  const bottoms = closet.filter((g): g is Bottom => g.kind === "bottom");
  const g = data ? guide((data.max + data.min) / 2) : null;
  const top = g ? pickTop(tops, g) : undefined;
  const bottom = g && data ? pickBottom(bottoms, g, data.rain) : undefined;
  const outer = data ? pickOuter(closet.filter((x): x is Outer => x.kind === "outer"), (data.max + data.min) / 2) : undefined;

  return (
    <div className="weather">
      <div className="weather-head">
        <strong>오늘의 날씨 코디</strong>
        <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="도시 선택">
          {CITIES.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
      </div>
      {status === "loading" && <p className="muted">날씨를 불러오는 중...</p>}
      {status === "error" && <p className="error">날씨를 불러올 수 없습니다. 잠시 뒤 다시 시도해 주세요.</p>}
      {status === "done" && data && g && (
        <>
          <p className="temp">
            {weatherLabel(data.code)} · 지금 <b>{formatTemp(data.temp)}</b>
            <small>
              {" "}
              (최저 {formatTemp(data.min)} / 최고 {formatTemp(data.max)}, 비 올 확률 {data.rain}%)
            </small>
          </p>
          <p className="guide">👉 오늘은 {g.text}.{data.rain >= 60 ? " 비 소식이 있으니 긴 와이드 바지는 피하세요." : ""}</p>
          {top || bottom || outer ? (
            <div className="pick">
              <span>추천: {[top?.name, bottom?.name, outer?.name].filter(Boolean).join(" + ")}</span>
              <button className="primary" onClick={() => onWear([top, bottom, outer].filter((x): x is Top | Bottom | Outer => !!x))}>
                이 코디 입혀보기
              </button>
            </div>
          ) : (
            <p className="muted">옷장에 옷을 저장하면 오늘 날씨에 맞는 코디를 골라 드려요.</p>
          )}
        </>
      )}
    </div>
  );
}
