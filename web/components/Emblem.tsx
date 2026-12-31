export default function Emblem({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {Array.from({ length: 24 }, (_, n) => (
        <path key={n} d="M46.5 14 50 1l3.5 13z" style={{ fill: "var(--gold)" }} transform={`rotate(${n * 15} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="37" style={{ fill: "var(--gold)" }} />
      <circle cx="50" cy="50" r="33" style={{ fill: "var(--ink)" }} />
      <text x="50" y="57" textAnchor="middle" fontSize="20" fill="#fff" fontFamily="'Rozha One', serif">रविदास</text>
    </svg>
  );
}
