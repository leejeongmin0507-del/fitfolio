// 마네킹 + 옷을 SVG로 그리는 컴포넌트
import { useId } from "react";
import type { Body, Outfit, View } from "./types";
import { renderFigure } from "./render";
import { FLOOR, K, VIEW_H, VIEW_W } from "./draw";

interface Props {
  body: Body;
  view: View;
  outfit: Outfit;
  label?: string;
}

const TOP_Y = FLOOR - 200 * K - 6; // 200cm 높이까지 같은 배율로 보여 줘서 키 차이가 보이게
const MATS = ["rib", "denim", "linen", "knit", "corduroy", "fleece", "wool"];
const GLOSS = ["leather", "satin", "nylon", "padding"];

export default function Figure({ body, view, outfit, label }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { shapes } = renderFigure(body, view, outfit);

  // 필요한 무늬(프린트) 패턴만 모으기
  const prints = new Map<string, { kind: string; color: string }>();
  for (const s of shapes) {
    if (s.overlay?.startsWith("pat:")) {
      const [, kind, color] = s.overlay.split(":");
      prints.set(s.overlay, { kind, color });
    }
  }
  const pid = (key: string) => `f${uid}-${key.replace(/[^a-z0-9]/gi, "")}`;
  const clips = new Map<string, string>();
  shapes.forEach((s) => {
    if (s.clip && !clips.has(s.clip)) clips.set(s.clip, `f${uid}-clip${clips.size}`);
  });

  const headTop = FLOOR - body.height * K;
  const ticks: number[] = [];
  for (let cm = 0; cm <= 200; cm += 10) ticks.push(cm);

  return (
    <svg className="figure" viewBox={`0 ${TOP_Y} ${VIEW_W} ${VIEW_H - TOP_Y}`} role="img" aria-label={label ?? "마네킹"}>
      <defs>
        <linearGradient id={pid("shade")} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.2" />
          <stop offset="0.18" stopColor="#000" stopOpacity="0.04" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.62" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.24" />
        </linearGradient>
        <linearGradient id={pid("gloss")} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0.2" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.7" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="0.78" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <filter id={pid("soft")} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
        <filter id={pid("soft2")} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <pattern id={pid("matrib")} width="3" height="3" patternUnits="userSpaceOnUse">
          <line x1="1" y1="0" x2="1" y2="3" stroke="#000" strokeOpacity="0.22" strokeWidth="0.9" />
        </pattern>
        <pattern id={pid("matdenim")} width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <line x1="0" y1="0" x2="0" y2="3" stroke="#fff" strokeOpacity="0.16" strokeWidth="1" />
          <line x1="1.6" y1="0" x2="1.6" y2="3" stroke="#000" strokeOpacity="0.1" strokeWidth="0.6" />
        </pattern>
        <pattern id={pid("matlinen")} width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 1.2H5M0 3.6H5" stroke="#fff" strokeOpacity="0.18" strokeWidth="0.7" />
          <path d="M1.4 0V5M3.9 0V5" stroke="#000" strokeOpacity="0.07" strokeWidth="0.6" />
        </pattern>
        <pattern id={pid("matknit")} width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 0L2 3L4 0" fill="none" stroke="#000" strokeOpacity="0.14" strokeWidth="0.7" />
        </pattern>
        <pattern id={pid("matcorduroy")} width="3.2" height="3" patternUnits="userSpaceOnUse">
          <rect width="1.4" height="3" fill="#000" fillOpacity="0.1" />
        </pattern>
        <pattern id={pid("matfleece")} width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.6" fill="#fff" fillOpacity="0.3" />
          <circle cx="3" cy="3" r="0.6" fill="#000" fillOpacity="0.08" />
        </pattern>
        <pattern id={pid("matwool")} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M0.5 1.5l1 0.6M3.5 4l1 -0.5M2 5l0.8 0.5M4.5 1l0.6 0.8" stroke="#000" strokeOpacity="0.09" strokeWidth="0.6" />
        </pattern>
        {[...prints.entries()].map(([key, p]) => (
          <pattern key={key} id={pid(key)} width="8" height="8" patternUnits="userSpaceOnUse">
            {p.kind === "stripe" && <rect y="0" width="8" height="3.2" fill={p.color} />}
            {p.kind === "vstripe" && <rect x="0" width="3.2" height="8" fill={p.color} />}
            {p.kind === "check" && (
              <>
                <rect width="8" height="3" fill={p.color} fillOpacity="0.45" />
                <rect width="3" height="8" fill={p.color} fillOpacity="0.45" />
              </>
            )}
            {p.kind === "dot" && <circle cx="4" cy="4" r="1.4" fill={p.color} />}
          </pattern>
        ))}
        {[...clips.entries()].map(([d, id]) => (
          <clipPath key={id} id={id}>
            <path d={d} />
          </clipPath>
        ))}
      </defs>

      {/* 바닥과 키 눈금 */}
      <ellipse cx={VIEW_W / 2} cy={FLOOR + 2} rx="74" ry="7" fill="rgba(142,59,82,0.08)" />
      <g className="ruler">
        <line x1="20" y1={FLOOR - 200 * K} x2="20" y2={FLOOR} stroke="#eadde1" />
        {ticks.map((cm) => (
          <g key={cm}>
            <line x1={cm % 50 === 0 ? 13 : 16} y1={FLOOR - cm * K} x2="20" y2={FLOOR - cm * K} stroke="#d9c3c9" />
            {cm >= 100 && cm % 50 === 0 && (
              <text x="11" y={FLOOR - cm * K + 3} fontSize="8" textAnchor="end" fill="#c3a9b1">{cm}</text>
            )}
          </g>
        ))}
        <line x1="20" y1={headTop} x2={VIEW_W / 2 - 28} y2={headTop} stroke="#c97b92" strokeDasharray="2 3" />
        <text x="24" y={headTop - 4} fontSize="11" fontWeight="700" fill="#8e3b52">{body.height}cm</text>
      </g>

      {shapes.map((s, i) => {
        const clip = s.clip ? `url(#${clips.get(s.clip)})` : undefined;
        const mat = s.overlay2?.replace("mat:", "");
        return (
          <g key={i} clipPath={clip} opacity={s.opacity} filter={s.blur ? `url(#${pid(s.blur > 1 ? "soft2" : "soft")})` : undefined}>
            <path d={s.d} fill={s.fill} stroke={s.fill === "none" ? s.stroke : "none"} strokeWidth={s.sw ?? 1} strokeLinejoin="round" strokeLinecap="round" />
            {s.overlay?.startsWith("pat:") && <path d={s.d} fill={`url(#${pid(s.overlay)})`} />}
            {s.overlay === "mat:rib" && <path d={s.d} fill={`url(#${pid("matrib")})`} />}
            {mat && MATS.includes(mat) && <path d={s.d} fill={`url(#${pid("mat" + mat)})`} />}
            {mat && GLOSS.includes(mat) && <path d={s.d} fill={`url(#${pid("gloss")})`} />}
            {s.shade && <path d={s.d} fill={`url(#${pid("shade")})`} />}
            {s.fill !== "none" && s.stroke && s.stroke !== "none" && <path d={s.outline ?? s.d} fill="none" stroke={s.stroke} strokeWidth={s.sw ?? 1} strokeLinejoin="round" strokeLinecap="round" />}
          </g>
        );
      })}
      {label && (
        <text x={VIEW_W / 2} y={VIEW_H - 1} fontSize="13" textAnchor="middle" fill="#8e3b52" fontWeight="700">
          {label}
        </text>
      )}
    </svg>
  );
}
