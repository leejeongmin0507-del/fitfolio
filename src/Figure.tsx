// 마네킹 + 옷을 SVG로 그리는 컴포넌트
import type { Body, Bottom, Top, View } from "./types";
import { buildFigure, heightMarks, VIEW_H, VIEW_W } from "./geometry";

interface Props {
  body: Body;
  view: View;
  top?: Top | null;
  bottom?: Bottom | null;
  label?: string;
}

export default function Figure({ body, view, top, bottom, label }: Props) {
  const shapes = buildFigure(body, view, top, bottom);
  const hm = heightMarks(body);
  return (
    <svg className="figure" viewBox={`0 ${Math.max(0, hm.topY - 20)} ${VIEW_W} ${VIEW_H - Math.max(0, hm.topY - 20)}`} role="img" aria-label={label ?? "마네킹"}>
      <defs>
        <pattern id="rib" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="transparent" />
          <line x1="1" y1="0" x2="1" y2="4" stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
        </pattern>
      </defs>
      {/* 바닥과 키 표시 */}
      <ellipse cx={hm.cx} cy={hm.floorY + 2} rx="70" ry="7" fill="rgba(142,59,82,0.08)" />
      <line x1="18" y1={hm.topY} x2="18" y2={hm.floorY} stroke="#d9c3c9" strokeDasharray="3 3" />
      <line x1="12" y1={hm.topY} x2="24" y2={hm.topY} stroke="#d9c3c9" />
      <text x="28" y={hm.topY + 4} fontSize="11" fill="#a58b93">{body.height}cm</text>
      {shapes.map((s, i) => (
        <g key={i}>
          <path d={s.d} fill={s.fill} stroke={s.stroke ?? "none"} strokeWidth={s.sw ?? 1} strokeLinejoin="round" />
          {s.rib && <path d={s.d} fill="url(#rib)" />}
        </g>
      ))}
      {label && (
        <text x={VIEW_W / 2} y={VIEW_H - 2} fontSize="13" textAnchor="middle" fill="#8e3b52" fontWeight="700">
          {label}
        </text>
      )}
    </svg>
  );
}
