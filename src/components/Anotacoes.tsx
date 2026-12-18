import { Plus, X } from "lucide-react";
import type { Acesso, Anotacao } from "@/lib/tipos";
import { gere } from "@/lib/tipos";

const quando = (s: string) => new Date(s).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(",", " às");
export interface Rascunho { novas: string[]; tiradas: string[]; texto: string }
export const VAZIO: Rascunho = { novas: [], tiradas: [], texto: "" };
/** O que está escrito na caixa também conta, mesmo sem apertar "Incluir". */
export const comTexto = (r: Rascunho): Rascunho => (r.texto.trim() ? { ...r, novas: [...r.novas, r.texto.trim()], texto: "" } : r);

export function Anotacoes({ ja, r, trocar, eu }: { ja: Anotacao[]; r: Rascunho; trocar: (r: Rascunho) => void; eu: Acesso }) {
  const vivas = ja.filter((n) => !r.tiradas.includes(n.id)), n = vivas.length + r.novas.length;
  const item = (k: string, texto: string, pe: string, tira?: () => void) => (
    <li key={k} className="flex items-start gap-1 rounded-2xl bg-[var(--soft)] py-2.5 pl-4 pr-1"><div className="min-w-0 flex-1 py-1"><p className="whitespace-pre-wrap leading-snug [overflow-wrap:anywhere]">{texto}</p><p className="mt-1 text-[13px] text-[var(--mute)]">{pe}</p></div>
      {tira && <button type="button" aria-label="Tirar anotação" onClick={tira} className="grid h-11 w-11 flex-none place-items-center rounded-full text-[var(--mute)] hover:text-[var(--bad)]"><X className="h-[18px] w-[18px]" /></button>}</li>
  );
  return (
    <fieldset><legend className="rot">Anotações{n > 0 && ` (${n})`}</legend>
      {n > 0 && <ul className="mb-2.5 grid gap-2">
        {vivas.map((x) => item(x.id, x.texto, `${x.por ? x.por + ", " : ""}${quando(x.criado)}`, gere(eu) || x.autor === eu.email ? () => trocar({ ...r, tiradas: [...r.tiradas, x.id] }) : undefined))}
        {r.novas.map((x, i) => item("n" + i, x, "Entra quando você salvar", () => trocar({ ...r, novas: r.novas.filter((_, j) => j !== i) })))}
      </ul>}
      <textarea aria-label="Nova anotação" className="campo !min-h-[88px]" maxLength={2000} placeholder="Escreva uma anotação" value={r.texto} onChange={(e) => trocar({ ...r, texto: e.target.value })} />
      <button type="button" className="bt linha sm mt-2" disabled={!r.texto.trim()} onClick={() => trocar(comTexto(r))}><Plus strokeWidth={2} />Incluir anotação</button>
    </fieldset>
  );
}
export const DataNota = quando;
