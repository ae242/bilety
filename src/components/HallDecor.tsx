/** Rysunek sali pod miejscami: obrys sali, estrada (kształt albo prostokąt), podpisy części widowni. */
export type HallLevel = {
  id: string; name: string; stage: [number, number, number, number]; stageLabel?: string;
  outline?: string; stagePath?: string; view?: [number, number, number, number];
  labels?: { x: number; y: number; t: string; s?: number }[];
};

export function hallView(level: HallLevel, pts: { x: number; y: number }[]): string {
  if (level.view) return level.view.join(" ");
  const [sx, sy, sw, sh] = level.stage;
  if (!pts.length) return `${sx - 40} ${sy - 40} ${sw + 80} ${sh + 400}`;
  const xs = pts.map((s) => s.x).concat([sx, sx + sw]), ys = pts.map((s) => s.y).concat([sy, sy + sh]);
  const x0 = Math.min(...xs) - 40, x1 = Math.max(...xs) + 40, y0 = Math.min(...ys) - 30, y1 = Math.max(...ys) + 30;
  return `${x0} ${y0} ${x1 - x0} ${y1 - y0}`;
}

export default function HallDecor({ level }: { level: HallLevel }) {
  const [sx, sy, sw, sh] = level.stage;
  return (
    <g aria-hidden="true" style={{ pointerEvents: "none" }}>
      {level.outline && <path d={level.outline} className="hall-outline" />}
      {level.stagePath
        ? <path d={level.stagePath} className="hall-stage" />
        : <rect x={sx} y={sy} width={sw} height={sh} rx={18} fill="none" style={{ stroke: "var(--stage)" }} strokeWidth={2} />}
      <text x={sx + sw / 2} y={sy + sh / 2 + (level.stagePath ? 26 : 6)} textAnchor="middle" style={{ fill: "var(--stage-ink)" }} fontSize={18} letterSpacing={2}>{(level.stageLabel ?? "Scena").toUpperCase()}</text>
      {level.labels?.map((l) => <text key={l.t} x={l.x} y={l.y} textAnchor="middle" className="hall-label" fontSize={l.s ?? 15}>{l.t}</text>)}
    </g>
  );
}
