const STEP = 16;

function ridge(heights: number[], base: number) {
  let d = `M0 ${base}`;
  heights.forEach((h, i) => {
    d += ` V${base - h * STEP} H${(i + 1) * STEP * 3}`;
  });
  return d + ` V${base} Z`;
}

const BACK = [3, 4, 4, 5, 6, 6, 5, 4, 4, 3, 3, 4, 5, 7, 8, 8, 7, 6, 5, 5, 4, 4, 5, 6, 6, 5, 4, 3, 3, 4, 5, 5];
const FRONT = [2, 2, 3, 3, 2, 2, 1, 1, 2, 3, 4, 4, 3, 2, 2, 1, 1, 2, 2, 3, 3, 2, 2, 3, 4, 3, 2, 2, 1, 2, 2, 3];

function caps(heights: number[], base: number) {
  return heights.map((h, i) => (
    <rect key={i} x={i * STEP * 3} y={base - h * STEP} width={STEP * 3} height={6} />
  ));
}

export default function Skyline() {
  const base = 160;
  const width = BACK.length * STEP * 3;
  return (
    <svg aria-hidden viewBox={`0 0 ${width} ${base}`} preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-x-0 bottom-0 h-[150px] w-full" shapeRendering="crispEdges">
      <path d={ridge(BACK, base)} fill="#0b1a10" />
      <g fill="#c7d6cb" opacity="0.18">{caps(BACK, base)}</g>
      <path d={ridge(FRONT, base)} fill="#08120b" />
      <g fill="#eef8ec" opacity="0.55">{caps(FRONT, base)}</g>
    </svg>
  );
}
