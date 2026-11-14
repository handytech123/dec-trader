export function LiquiditySparkline({ points }: { points: number[] }) {
  if (points.length < 3) return <span className="text-muted-foreground">—</span>;

  const max = 100;
  const min = 0;
  const width = 120;
  const height = 30;

  const path = points.map((p, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = height - ((Math.min(Math.max(p, min), max) - min) / (max - min)) * height;
    return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");

  const latestValue = points[points.length - 1];
  const strokeColor = latestValue >= 70 ? "#22c55e" : latestValue >= 30 ? "#eab308" : "#ef4444";

  return (
    <svg width={width} height={height} className="inline-block">
      <path d={path} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
