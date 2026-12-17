import { useState } from "react";
import { cn, iniciais } from "@/lib/utils";

export function Avatar({ nome, foto, className }: { nome: string; foto?: string; className?: string }) {
  const [ruim, setRuim] = useState("");
  return foto && ruim !== foto
    ? <img src={foto} alt="" loading="lazy" onError={() => setRuim(foto)} className={cn("flex-none object-cover", className)} />
    : <span aria-hidden="true" className={cn("grid flex-none place-items-center bg-[var(--panel2)] font-bold text-[var(--mute)] shadow-[inset_0_0_0_1.5px_var(--line)]", className)}>{iniciais(nome)}</span>;
}
