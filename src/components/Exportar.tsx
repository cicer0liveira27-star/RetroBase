import { useEffect, useState } from "react";
import { Download, FileSpreadsheet, FileText, Share } from "lucide-react";
import { BotaoProgresso, useProgresso } from "@/components/ui/botao-progresso";
import { Janela } from "@/components/ui/janela";
import type { Atleta, Dados } from "@/lib/tipos";
import { cn, plural } from "@/lib/utils";

export interface Recorte { id: string; nome: string; atletas: Atleta[] }
const FORMATOS = [{ id: "pdf", nome: "PDF", faz: "Pronto para imprimir ou enviar", I: FileText }, { id: "xlsx", nome: "Excel (XLSX)", faz: "Planilha com filtros para editar", I: FileSpreadsheet }] as const;

/** Botão e janela de exportação. O arquivo é montado no próprio aparelho. */
export function Exportar({ onde, recortes, dados, quem, className }: { onde: string; recortes: Recorte[]; dados: Dados | null; quem: string; className?: string }) {
  const [ab, setAb] = useState(false);
  return <><button type="button" className={cn("bt linha", className)} disabled={!dados} onClick={() => setAb(true)}><Download strokeWidth={1.9} />Exportar</button>{ab && dados && <Form onde={onde} recortes={recortes} dados={dados} quem={quem} fechar={() => setAb(false)} />}</>;
}

function Form({ onde, recortes, dados, quem, fechar }: { onde: string; recortes: Recorte[]; dados: Dados; quem: string; fechar: () => void }) {
  const [f, setF] = useState<"pdf" | "xlsx">("pdf"), [qual, setQual] = useState(recortes[0].id), [notas, setNotas] = useState(true), [pronto, setPronto] = useState<{ arq: File; url: string }>();
  const p = useProgresso(), r = recortes.find((x) => x.id === qual)!, preso = p.fase !== "parado";
  useEffect(() => () => { if (pronto) URL.revokeObjectURL(pronto.url); }, [pronto]);
  const baixar = (x: { arq: File; url: string }) => { const a = document.createElement("a"); a.href = x.url; a.download = x.arq.name; document.body.append(a); a.click(); a.remove(); };
  const gerar = () => {
    if (!r.atletas.length) return p.setErro("Não há atletas nesta lista.");
    let x: { arq: File; url: string };
    void p.rodar(async () => { const m = await import("@/lib/exportar"); const arq = await (f === "pdf" ? m.gerarPdf : m.gerarXlsx)({ onde, recorte: r.nome, atletas: r.atletas, dados, notas, quem }); x = { arq, url: URL.createObjectURL(arq) }; },
      () => { setPronto(x); if (matchMedia("(pointer:fine)").matches) baixar(x); });
  };
  const divide = pronto && navigator.canShare?.({ files: [pronto.arq] });
  if (pronto) return (
    <Janela titulo="Arquivo pronto" sub={pronto.arq.name} fechar={fechar}>
      <div className="grid gap-2.5 p-6">
        {divide && <button type="button" className="bt !min-h-[50px]" onClick={() => navigator.share({ files: [pronto.arq] }).catch(() => { /* a pessoa desistiu */ })}><Share strokeWidth={1.9} />Enviar ou salvar</button>}
        <button type="button" className={cn("bt !min-h-[50px]", divide && "linha")} onClick={() => baixar(pronto)}><Download strokeWidth={1.9} />Baixar</button>
        <p className="mt-2 text-[14px] text-[var(--mute)]">O arquivo tem dados de menores de idade. Envie só para quem precisa.</p>
      </div>
    </Janela>
  );
  return (
    <Janela titulo="Exportar atletas" sub={onde} fechar={fechar} presa={preso}>
      <fieldset disabled={preso} className="grid gap-5 p-6">
        <fieldset><legend className="rot">Formato</legend><div className="grid grid-cols-2 gap-2">{FORMATOS.map(({ id, nome, faz, I }) => <button key={id} type="button" aria-pressed={f === id} onClick={() => setF(id)} className={cn("rounded-2xl p-4 text-left transition-colors", f === id ? "bg-[var(--fg)] text-[var(--bg)]" : "bg-[var(--panel2)] shadow-[inset_0_0_0_1.5px_var(--line2)]")}><I className="h-6 w-6" strokeWidth={1.7} /><b className="mt-3 block font-bold leading-tight">{nome}</b><span className={cn("mt-1 block text-[13px] leading-snug", f !== id && "text-[var(--mute)]")}>{faz}</span></button>)}</div></fieldset>
        {recortes.length > 1 && <fieldset><legend className="rot">Quais atletas</legend><div className="flex flex-wrap gap-2">{recortes.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={qual === x.id} onClick={() => { setQual(x.id); p.setErro(""); }}>{x.nome} ({x.atletas.length})</button>)}</div></fieldset>}
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold"><input type="checkbox" checked={notas} onChange={(e) => setNotas(e.target.checked)} className="h-5 w-5 accent-[var(--ouro)]" />Incluir anotações</label>
      </fieldset>
      <div className="border-t border-[var(--line)] px-6 pb-[max(14px,env(safe-area-inset-bottom))] pt-3.5">{p.erro && <p role="alert" className="erro mb-2 !mt-0">{p.erro}</p>}<BotaoProgresso p={p} type="button" onClick={gerar}>Gerar {f === "pdf" ? "PDF" : "Excel"} com {plural(r.atletas.length, "atleta", "atletas")}</BotaoProgresso></div>
    </Janela>
  );
}
