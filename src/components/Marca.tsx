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

/** A asa dentro do quadrado, como no ícone do app. */
export function Icone({ className, claro }: { className?: string; claro?: boolean }) {
  return <span className={"grid flex-none place-items-center " + (claro ? "bg-white text-[#1d2733] " : "bg-[linear-gradient(#263140,#0d1218)] text-[#f1f4f6] ") + (className ?? "")}><Marca className="w-[74%]" /></span>;
}
/** O nome: uma palavra só, com a segunda parte em dourado. */
export const Nome = ({ className, parte }: { className?: string; parte?: string }) => <span className={className} aria-label="Retrô Base">Retrô<span className={parte}>Base</span></span>;
