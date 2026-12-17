import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Janela({ titulo, sub, fechar, presa, children }: { titulo: string; sub?: string; fechar: () => void; presa?: boolean; children: ReactNode }) {
  const r = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return (
    <dialog ref={r} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); if (!presa) fechar(); }}>
      <div className="flex items-start gap-3 p-6 pb-0">
        <div className="min-w-0 flex-1"><h2 id={id} className="!text-[24px] !leading-tight !tracking-[-.03em] [overflow-wrap:anywhere]">{titulo}</h2>{sub && <p className="mt-1 text-[var(--mute)]">{sub}</p>}</div>
        <button type="button" aria-label="Fechar" disabled={presa} onClick={fechar} className="-mr-2 -mt-1 grid h-11 w-11 flex-none place-items-center rounded-full text-[var(--mute)] hover:bg-[var(--panel2)]"><X className="h-5 w-5" /></button>
      </div>
      {children}
    </dialog>
  );
}
