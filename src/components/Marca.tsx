import { LAMINAS } from "@/lib/laminas";

/** A marca. Com `acesa`, só aquela lâmina fica dourada: é o ícone de cada categoria. */
export function Marca({ className, acesa = 4 }: { className?: string; acesa?: number }) {
  return (
    <svg viewBox="4 11 111 81" className={className} aria-hidden="true">
      {LAMINAS.map(([a, b], i) => (
        <g key={i}>
          <path d={a} fill={i === acesa ? "#f6bd45" : "currentColor"} />
          <path d={b} fill={i === acesa ? "#d08a17" : "currentColor"} opacity={i === acesa ? 1 : 0.55} />
        </g>
      ))}
    </svg>
  );
}
