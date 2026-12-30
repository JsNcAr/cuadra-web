/** How many homes cost what; bars above the budget are faded. SVG, as styles are not allowed. */
export function Histogram({ bins, until }: { bins: number[]; until: number }) {
  const most = Math.max(1, ...bins);
  return (
    <svg
      className="histogram"
      viewBox={`0 0 ${bins.length} 1`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {bins.map((n, i) => (
        <rect
          // The bars are positions; they never move.
          key={i}
          className={i / bins.length < until ? undefined : 'over'}
          x={i + 0.05}
          y={1 - n / most}
          width="0.9"
          height={n / most}
        />
      ))}
    </svg>
  );
}
