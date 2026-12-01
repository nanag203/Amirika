// Draws the route as a clean line, no map tiles, so it costs zero data.
export default function RouteMap({ points = [], height = 220 }) {
  if (!points || points.length < 2) {
    return <div className="route-empty">No route recorded</div>;
  }

  const width = 360;
  const pad = 18;
  const midLat = points.reduce((s, p) => s + p.lat, 0) / points.length;
  const kx = Math.cos((midLat * Math.PI) / 180);

  const xs = points.map((p) => p.lng * kx);
  const ys = points.map((p) => p.lat);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const spanX = maxX - minX || 1e-6;
  const spanY = maxY - minY || 1e-6;
  const scale = Math.min((width - pad * 2) / spanX, (height - pad * 2) / spanY);
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;

  const proj = (i) => [offX + (xs[i] - minX) * scale, height - (offY + (ys[i] - minY) * scale)];
  const d = points.map((_, i) => proj(i).map((n) => n.toFixed(1)).join(",")).join(" ");
  const [sx, sy] = proj(0);
  const [ex, ey] = proj(points.length - 1);

  return (
    <svg className="route" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet">
      <polyline points={d} fill="none" stroke="var(--green)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={sx} cy={sy} r="7" fill="var(--gold)" stroke="#000" strokeWidth="2" />
      <circle cx={ex} cy={ey} r="7" fill="var(--red)" stroke="#000" strokeWidth="2" />
    </svg>
  );
}
