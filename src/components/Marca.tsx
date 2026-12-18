import { LAMINAS } from "@/lib/laminas";

/** A marca. Com `acesa`, só aquela lâmina fica dourada: é o ícone de cada categoria. */
export function Marca({ className, acesa = 4 }: { className?: string; acesa?: number }) {
  return (
    <svg viewBox="4 11 111 81" className={className} aria-hidden="true">
      {LAMINAS.map(([a, b], i) => (
        <g key={i}>
          <path d={a} fill={i === acesa ? "#f5b638" : "currentColor"} />
          <path d={b} fill={i === acesa ? "#d18c12" : "currentColor"} opacity={i === acesa ? 1 : 0.55} />
        </g>
      ))}
    </svg>
  );
}

/** A asa dentro do quadrado, como no ícone do app. */
export function Icone({ className, claro }: { className?: string; claro?: boolean }) {
  return <span className={"grid flex-none place-items-center " + (claro ? "bg-white text-[#0a2c6b] " : "bg-[linear-gradient(#0c469c,#050f2e)] text-[#ffffff] ") + (className ?? "")}><Marca className="w-[74%]" /></span>;
}
/** O nome: uma palavra só, com a segunda parte em dourado. */
export const Nome = ({ className, parte }: { className?: string; parte?: string }) => <span className={className} aria-label="Retrô Base">Retrô<span className={parte}>Base</span></span>;
