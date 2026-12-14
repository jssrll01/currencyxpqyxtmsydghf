import { useId, useMemo } from 'react';

export default function Sparkline({ values, width = 120, height = 36, strokeWidth = 2, className = '' }) {
  const id = useId().replace(/:/g, '');
  const paths = useMemo(() => {
    const v = (values || []).filter(Number.isFinite);
    if (v.length < 2) return null;
    const min = Math.min(...v);
    const max = Math.max(...v);
    const span = max - min || 1;
    const pad = strokeWidth + 1;
    const pts = v.map((y, i) => [(i / (v.length - 1)) * width, pad + (1 - (y - min) / span) * (height - pad * 2)]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return { line: d, area: `${d} L${width} ${height} L0 ${height} Z` };
  }, [values, width, height, strokeWidth]);
  if (!paths) return null;
  return (
    <svg className={`spark ${className}`} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" width="100%" height={height} role="img" aria-label="Rate trend">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity=".22" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={paths.area} fill={`url(#${id})`} stroke="none" />
      <path className="spark-line" d={paths.line} pathLength="1" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
