import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, ChevronDown, ClipboardPlus, Pencil, RotateCcw, Trash2, UserMinus, UserPlus } from "lucide-react";
import type { TelaP } from "@/App";
import { Anotacoes, DataNota, VAZIO, comTexto } from "@/components/Anotacoes";
import { Exportar, type Recorte } from "@/components/Exportar";
import { Abas, Desliza } from "@/components/ui/abas-deslizantes";
import { Avatar } from "@/components/ui/avatar";
import { BotaoProgresso, useProgresso } from "@/components/ui/botao-progresso";
import { BuscaLupa } from "@/components/ui/busca-lupa";
import { Janela } from "@/components/ui/janela";
import { api } from "@/lib/api";
import { prepararFoto } from "@/lib/foto";
import { CATS, POSICOES, cat, catsDe, edita, gere, type Acesso, type Anotacao, type Atleta, type CatId, type Dispensa } from "@/lib/tipos";
import { cn, dataBr, hoje, plural, semAcento } from "@/lib/utils";
import { Conta2 } from "./Inicio";

type G = "total" | "aloj" | "nao" | "aval" | "disp" | "pend" | "ok";
const GR: Record<G, { nome: string; um: string; v: string; cor?: string; f: (a: Atleta) => boolean; vazio: string }> = {
  total: { nome: "Total de atletas", um: "atleta no elenco", v: "atletas no elenco", f: (a) => a.status === "elenco", vazio: "O elenco desta categoria está vazio. Use “Adicionar atleta” para começar." },
  aloj: { nome: "Alojados", um: "alojado", v: "alojados", cor: "var(--azul)", f: (a) => a.status === "elenco" && a.alojado === true, vazio: "Nenhum atleta alojado." },
  nao: { nome: "Não alojados", um: "não alojado", v: "não alojados", cor: "var(--amar)", f: (a) => a.status === "elenco" && a.alojado !== true, vazio: "Nenhum atleta fora do alojamento." },
  aval: { nome: "Avaliações", um: "atleta em avaliação", v: "atletas em avaliação", f: (a) => a.status === "avaliacao", vazio: "Quando chegar um atleta para teste, use “Cadastrar avaliação”." },
  disp: { nome: "Dispensas", um: "dispensado", v: "dispensados", f: (a) => a.status === "dispensado", vazio: "Quem for dispensado aparece aqui com o motivo." },
  pend: { nome: "Pendência BID", um: "atleta com pendência no BID", v: "atletas com pendência no BID", cor: "var(--verm)", f: (a) => a.status === "elenco" && a.bid !== "ok", vazio: "Nenhuma pendência no BID." },
  ok: { nome: "BID OK", um: "atleta com BID OK", v: "atletas com BID OK", cor: "var(--verde)", f: (a) => a.status === "elenco" && a.bid === "ok", vazio: "Nenhum atleta com BID OK ainda." },
};
type Jan = { tipo: "novo" | "avaliar" } | { tipo: "editar" | "aprovar" | "dispensar" | "excluir" | "reavaliar"; a: Atleta };

export function Categoria({ id, eu, dados, avisar, recarregar }: TelaP & { id: CatId }) {
  const c = cat(id)!, cats = catsDe(eu), ed = edita(eu);
  const [g, setG] = useState<G>("total"), [q, setQ] = useState(""), [pos, setPos] = useState(""), [jan, setJan] = useState<Jan | null>(null);
  const ant = useRef(id), sentido = useRef(0);
  if (ant.current !== id) { sentido.current = Math.sign(CATS.findIndex((x) => x.id === id) - CATS.findIndex((x) => x.id === ant.current)); ant.current = id; }
  useEffect(() => { const s = sessionStorage.getItem("garra.grupo"); sessionStorage.removeItem("garra.grupo"); setG(s === "aval" ? "aval" : "total"); setQ(""); setPos(""); }, [id]);

  const daCat = useMemo(() => (dados?.atletas ?? []).filter((a) => a.categoria === id), [dados, id]);
  const grupos = (Object.keys(GR) as G[]).filter((k) => (c.aloja || (k !== "aloj" && k !== "nao")) && (ed || (k !== "aval" && k !== "disp")));
  const gv = grupos.includes(g) ? g : "total";
  const doGrupo = daCat.filter(GR[gv].f), b = semAcento(q);
  const lista = doGrupo.filter((a) => (!b || semAcento(a.nome).includes(b)) && (!pos || a.posicoes.includes(pos))).sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR"));
  const extras = [...new Set(daCat.flatMap((a) => a.posicoes))].filter((p) => !POSICOES.includes(p)).sort();
  const motivos = useMemo(() => { const m = new Map<string, Dispensa>(); for (const d of dados?.dispensas ?? []) if (!m.has(d.atleta)) m.set(d.atleta, d); return m; }, [dados]);
  const notas = useMemo(() => { const m = new Map<string, Anotacao[]>(); for (const n of dados?.anotacoes ?? []) m.set(n.atleta, [...(m.get(n.atleta) ?? []), n]); return m; }, [dados]);
  const recortes: Recorte[] = [...(b || pos ? [{ id: "tela", nome: `${GR[gv].nome}, com o filtro da tela`, atletas: lista }] : []), { id: "grupo", nome: gv === "total" ? "Elenco" : GR[gv].nome, atletas: doGrupo }, ...(gv === "total" ? [] : [{ id: "elenco", nome: "Elenco", atletas: daCat.filter(GR.total.f) }]), { id: "tudo", nome: "Todos, com avaliações e dispensas", atletas: daCat }];
  const feito = async (t: string, vai?: G) => { if (vai) { setG(vai); setQ(""); setPos(""); } setJan(null); avisar(t); };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div><h1>{id === "iniciacao" ? <i>Iniciação</i> : <>Sub <i>{c.nome.slice(4)}</i></>}</h1><p className="mt-2 text-[var(--mute)]">{ed ? `Atletas, avaliações${c.aloja ? ", alojamento" : ""} e dispensas.` : "Atletas do elenco."}</p></div>
        {ed && <div className="flex gap-2 max-sm:w-full [&>*]:max-sm:flex-1"><button type="button" className="bt linha max-sm:!px-2.5 max-[370px]:text-[13.5px] max-[370px]:!px-1.5" onClick={() => setJan({ tipo: "avaliar" })}><ClipboardPlus strokeWidth={1.9} className="max-sm:hidden" />Cadastrar avaliação</button><button type="button" className="bt max-sm:!px-2.5 max-[370px]:text-[13.5px] max-[370px]:!px-1.5" onClick={() => setJan({ tipo: "novo" })}><UserPlus strokeWidth={1.9} className="max-sm:hidden" />Adicionar atleta</button></div>}
      </div>
      {cats.length > 1 && <Abas rotulo="Categorias" className="mb-5" ops={cats.map((x) => ({ id: x.id, nome: x.nome }))} valor={id} trocar={(v) => { location.hash = v; }} />}
      <Desliza chave={id} sentido={sentido.current}>
        <div role="group" aria-label="Contagens, toque para filtrar a lista" className="grid grid-cols-6 gap-2.5 xl:flex">
          {grupos.map((k, i) => {
            const G = GR[k], n = daCat.filter(G.f).length, on = k === gv;
            return (
              <button key={k} type="button" aria-pressed={on} onClick={() => setG(k)}
                className={cn("relative flex flex-col overflow-hidden rounded-[18px] p-3.5 text-left transition-shadow sm:p-4 xl:min-h-[146px] xl:flex-1", i === 0 ? "hero col-span-6 max-xl:flex-row-reverse max-xl:items-end max-xl:justify-end max-xl:gap-4 xl:flex-[1.5]" : cn("bg-[var(--panel)] pt-6 shadow-[var(--sombra)] sm:pt-6", grupos.length === 7 || grupos.length === 4 ? "col-span-2" : "col-span-3"), on && i > 0 && "ring-[2.5px] ring-inset ring-[var(--ouro)]")}>
                {G.cor && <span className="absolute left-4 top-0 h-3 w-7 rounded-b-[5px]" style={{ background: G.cor }} />}
                <span className={cn("font-semibold leading-tight", i === 0 ? "max-xl:pb-1.5 max-xl:text-[17px]" : "text-[13.5px] sm:text-[14.5px]")}>{G.nome}</span>
                {dados ? <b className={cn("num mt-auto", i === 0 ? "text-[84px]" : "pt-2 text-[50px] sm:text-[58px]")}><Conta2 n={n} /></b> : <span className={cn("osso mt-auto !rounded-xl", i === 0 ? "h-[84px] w-28" : "h-[50px] w-14")} />}
              </button>
            );
          })}
        </div>
        <div className="my-5 flex items-center gap-2.5 max-sm:flex-col max-sm:items-stretch">
          <h2 className="mr-auto" aria-live="polite">{dados ? (b || pos ? `${lista.length} de ${plural(doGrupo.length, GR[gv].um, GR[gv].v)}` : plural(lista.length, GR[gv].um, GR[gv].v)) : "Carregando"}</h2>
          <div className="flex items-center gap-2.5"><select aria-label="Filtrar por posição" value={pos} onChange={(e) => setPos(e.target.value)} className="campo !min-h-[54px] !w-[200px] min-w-[124px] max-sm:!w-auto max-sm:flex-1 !rounded-full !bg-[var(--panel)] !shadow-[var(--sombra)]"><option value="">Posição</option>{[...POSICOES, ...extras].map((p) => <option key={p}>{p}</option>)}</select>
          <BuscaLupa valor={q} trocar={setQ} rotulo="Buscar por nome" /></div>
          {ed && <Exportar onde={c.nome} recortes={recortes} dados={dados} quem={eu.nome} className="!min-h-[54px] !bg-[var(--panel)] max-sm:order-last" />}
        </div>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] items-start gap-3 sm:gap-4">
          {!dados ? Array.from({ length: 8 }, (_, i) => <li key={"o" + i} aria-hidden="true" className="painel !pt-0"><div className="flex gap-2"><span className="osso h-8 w-16 !rounded-b-lg !rounded-t-none" /><span className="osso h-8 w-20 !rounded-b-lg !rounded-t-none" /></div><div className="mt-4 flex gap-3.5"><span className="osso h-[68px] w-[68px] !rounded-2xl" /><div className="flex-1 pt-2"><span className="osso block h-4 w-4/5" /><span className="osso mt-3 block h-3 w-1/2" /></div></div><span className="osso mt-5 block h-4 w-full" /></li>)
            : <AnimatePresence mode="popLayout" initial>{lista.map((a, i) => <Cartao key={a.id} a={a} i={i} d={motivos.get(a.id)} notas={notas.get(a.id)} ed={ed} apaga={gere(eu)} abre={setJan} />)}</AnimatePresence>}
        </ul>
        {dados && !lista.length && <p className="rounded-[20px] border-2 border-dashed border-[var(--line2)] px-6 py-10 text-center text-[var(--mute)]">{doGrupo.length ? "Nenhum atleta com essa busca. Confira o nome ou troque a posição." : ed || gv !== "total" ? GR[gv].vazio : "O elenco desta categoria está vazio."}</p>}
      </Desliza>
      {jan && (jan.tipo === "excluir" || jan.tipo === "reavaliar" ? <Confirma jan={jan} fechar={() => setJan(null)} feito={feito} recarregar={recarregar} /> : <Ficha jan={jan} eu={eu} ja={"a" in jan ? notas.get(jan.a.id) ?? [] : []} cat0={id} cats={cats} fechar={() => setJan(null)} feito={feito} recarregar={recarregar} />)}
    </>
  );
}

function Cartao({ a, i, d, notas, ed, apaga, abre }: { a: Atleta; i: number; d?: Dispensa; notas?: Anotacao[]; ed: boolean; apaga: boolean; abre: (j: Jan) => void }) {
  const ac = "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-[var(--mute)] hover:bg-[var(--panel2)] hover:text-[var(--fg)]";
  const el = a.status === "elenco";
  return (
    <motion.li layout="position" initial={{ opacity: 0, filter: "blur(8px)", y: 8 }} animate={{ opacity: 1, filter: "blur(0px)", y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.38, delay: Math.min(i, 10) * 0.03 }} className={cn("painel !pb-3", el && "!pt-0")}>
      {el && <div className="flex flex-wrap gap-1.5"><span className={cn("tag", a.bid === "ok" ? "t-ok" : "t-pend")}>{a.bid === "ok" ? "BID OK" : "Pendência BID"}</span>{cat(a.categoria)!.aloja && <span className={cn("tag", a.alojado ? "t-aloj" : "t-nao")}>{a.alojado ? "Alojado" : "Não alojado"}</span>}</div>}
      <div className={cn("flex items-center gap-3.5", el && "mt-4")}>
        <Avatar nome={a.nome} foto={a.fotoUrl} className="h-[72px] w-[72px] rounded-[18px] text-xl" />
        <div className="min-w-0"><h3 className="text-[19px] font-bold leading-tight tracking-[-.02em] [overflow-wrap:anywhere]">{a.nome}</h3><p className="mt-1 text-[var(--mute)] [overflow-wrap:anywhere]">{a.posicoes.join(" / ")}</p>{a.status === "avaliacao" && <p className="text-[13px] text-[var(--mute)]">Desde {dataBr(a.entrada)}</p>}</div>
      </div>
      {d && !el && <blockquote className="mt-4 whitespace-pre-wrap rounded-2xl bg-[var(--soft)] px-4 py-3 text-[14.5px] leading-snug [overflow-wrap:anywhere]"><b className="mb-1 block text-[13px] font-bold">{a.status === "avaliacao" ? "Dispensa anterior, " : "Dispensado em "}{dataBr(d.data)}</b>{d.motivo}</blockquote>}
      {!!notas?.length && <details className="group mt-3"><summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">{plural(notas.length, "anotação", "anotações")}<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /></summary><ul className="grid gap-2 pb-1">{[...notas].reverse().map((n) => <li key={n.id} className="border-l-[3px] border-[var(--ouro)] pl-3 text-[14.5px] leading-snug"><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{n.texto}</p><p className="mt-0.5 text-[13px] text-[var(--mute)]">{n.por && n.por + ", "}{DataNota(n.criado)}</p></li>)}</ul></details>}
      {ed && a.status === "avaliacao" && <div className="mt-4 grid grid-cols-2 gap-2"><button type="button" aria-label={"Aprovar " + a.nome} className="bt verde" onClick={() => abre({ tipo: "aprovar", a })}>Aprovar</button><button type="button" aria-label={"Dispensar " + a.nome} className="bt linha !text-[var(--bad)] !shadow-[inset_0_0_0_1.5px_var(--bad)]" onClick={() => abre({ tipo: "dispensar", a })}>Dispensar</button></div>}
      {ed && <div className="-mx-3 mt-2 flex">
        <button type="button" className={ac} aria-label={"Editar " + a.nome} onClick={() => abre({ tipo: "editar", a })}><Pencil className="h-4 w-4" />Editar</button>
        {el && <button type="button" className={ac} aria-label={"Dispensar " + a.nome} onClick={() => abre({ tipo: "dispensar", a })}><UserMinus className="h-4 w-4" />Dispensar</button>}
        {a.status === "dispensado" && <button type="button" className={ac} aria-label={"Reavaliar " + a.nome} onClick={() => abre({ tipo: "reavaliar", a })}><RotateCcw className="h-4 w-4" />Reavaliar</button>}
        {apaga && <button type="button" className={cn(ac, "ml-auto !px-3.5")} aria-label={"Excluir " + a.nome} title="Excluir" onClick={() => abre({ tipo: "excluir", a })}><Trash2 className="h-[18px] w-[18px]" /></button>}
      </div>}
    </motion.li>
  );
}

type PF = { fechar: () => void; feito: (t: string, g?: G) => void; recarregar: () => Promise<void> };
function Confirma({ jan, fechar, feito, recarregar }: PF & { jan: Extract<Jan, { a: Atleta }> }) {
  const p = useProgresso(), x = jan.tipo === "excluir";
  const vai = () => p.rodar(async () => { if (x) await api.excluirAtleta(jan.a.id); else await api.salvarAtleta({ ...jan.a, status: "avaliacao", bid: null, alojado: null }); await recarregar(); }, () => feito(x ? `${jan.a.nome} foi excluído` : `${jan.a.nome} voltou para avaliação`, x ? undefined : "aval"));
  return (
    <Janela titulo={x ? `Excluir ${jan.a.nome}?` : `Reavaliar ${jan.a.nome}?`} sub={x ? "Apaga o cadastro, a foto, as anotações e os motivos de dispensa. Não dá para desfazer." : "Ele volta para Avaliações, e o motivo da dispensa continua visível."} fechar={fechar} presa={p.fase !== "parado"}>
      <div className="p-6">{p.erro && <p role="alert" className="erro mb-3">{p.erro}</p>}<div className="flex items-center gap-2"><button type="button" className="bt linha !min-h-[50px]" disabled={p.fase !== "parado"} onClick={fechar}>Cancelar</button><BotaoProgresso p={p} type="button" onClick={vai} className="flex-1">{x ? "Excluir" : "Reavaliar"}</BotaoProgresso></div></div>
    </Janela>
  );
}

export function Escolha({ nome, rotulo, ops, valor, trocar, erro }: { nome: string; rotulo: string; ops: [string, string, string][]; valor: string; trocar: (v: string) => void; erro?: string }) {
  return (
    <fieldset><legend className="rot">{rotulo}</legend><div className="grid grid-cols-2 gap-2">
      {ops.map(([v, t, cl]) => <label key={v} className="relative"><input type="radio" name={nome} value={v} checked={valor === v} onChange={() => trocar(v)} className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0" /><span className={cn("flex min-h-[52px] items-center justify-center rounded-2xl px-2 text-center font-bold outline-offset-2 transition-colors peer-focus-visible:outline-2", valor === v ? cl : "bg-[var(--panel2)] shadow-[inset_0_0_0_1.5px_var(--line2)]")}>{t}</span></label>)}
    </div>{erro && <p className="erro">{erro}</p>}</fieldset>
  );
}

function Ficha({ jan, eu, ja, cat0, cats, fechar, feito, recarregar }: PF & { jan: Exclude<Jan, { tipo: "excluir" | "reavaliar" }> | Jan; eu: Acesso; ja: Anotacao[]; cat0: CatId; cats: typeof CATS }) {
  const a = "a" in jan ? jan.a : undefined, t = jan.tipo;
  const [nome, setNome] = useState(a?.nome ?? ""), [pos, setPos] = useState<string[]>(a?.posicoes ?? []), [outra, setOutra] = useState("");
  const [categoria, setCategoria] = useState<CatId>(a?.categoria ?? cat0), [bid, setBid] = useState<string>(a?.bid ?? ""), [aloj, setAloj] = useState(a?.alojado === true ? "sim" : a?.alojado === false ? "nao" : "");
  const [motivo, setMotivo] = useState(""), [foto, setFoto] = useState<Blob | null | undefined>(), [previa, setPrevia] = useState(a?.fotoUrl);
  const [nts, setNts] = useState(VAZIO), salvo = useRef({ id: a?.id ?? "", notas: false });
  const [e, setE] = useState<Record<string, string>>({});
  useEffect(() => setE((x) => { const y = { ...x }; if (nome.trim()) delete y.nome; if (pos.length) delete y.pos; if (bid) delete y.bid; if (aloj) delete y.aloj; if (motivo.trim()) delete y.motivo; return y; }), [nome, pos, bid, aloj, motivo]);
  const p = useProgresso(), arq = useRef<HTMLInputElement>(null), form = useRef<HTMLFormElement>(null);
  const cadastro = t === "novo" || t === "avaliar" || t === "editar", elenco = t === "novo" || t === "aprovar" || (t === "editar" && a?.status === "elenco");
  const c = cat(categoria)!, na = `${c.id === "iniciacao" ? "na" : "no"} ${c.nome}`;
  useEffect(() => () => { if (previa?.startsWith("blob:")) URL.revokeObjectURL(previa); }, [previa]);
  const comOutra = () => { const x = outra.trim().replace(/\s+/g, " "); if (!x) return pos; const v = [...POSICOES, ...pos].find((y) => semAcento(y) === semAcento(x)) ?? x; return pos.includes(v) ? pos : [...pos, v]; };
  const inclui = () => { setPos(comOutra()); setOutra(""); };
  const escolheu = async (f?: File) => { if (!f) return; try { const b = await prepararFoto(f); setFoto(b); setPrevia(URL.createObjectURL(b)); setE((x) => ({ ...x, foto: "" })); } catch { setE((x) => ({ ...x, foto: "Não deu para abrir esta imagem. Use uma foto JPG ou PNG." })); } };
  const enviar = (ev: React.FormEvent) => {
    ev.preventDefault();
    const n = nome.trim().replace(/\s+/g, " "), ps = comOutra(), er: Record<string, string> = {};
    if (cadastro && !n) er.nome = "Escreva o nome do atleta.";
    if (cadastro && !ps.length) er.pos = "Marque pelo menos uma posição.";
    if (elenco && !bid) er.bid = "Escolha a situação do BID.";
    if (elenco && c.aloja && !aloj) er.aloj = "Escolha se é alojado ou não.";
    if (t === "dispensar" && !motivo.trim()) er.motivo = "Escreva o motivo da dispensa.";
    const anota = comTexto(nts);
    setNts(anota); setE(er); setPos(ps); setOutra("");
    if (Object.keys(er).length) { setTimeout(() => form.current?.querySelector(".erro")?.scrollIntoView({ block: "center" }), 0); return; }
    const status = t === "novo" || t === "aprovar" ? "elenco" : t === "avaliar" ? "avaliacao" : a!.status;
    void p.rodar(async () => {
      /* Se uma parte falhar e a pessoa tentar de novo, o que já foi salvo não se repete. */
      const s = salvo.current, anotar = async () => { if (!s.notas) { await api.anotar(s.id, anota.novas, anota.tiradas); s.notas = true; } };
      if (t === "dispensar") { await anotar(); await api.dispensar(a!.id, motivo.trim()); }
      else s.id = await api.salvarAtleta({ id: s.id, nome: n, categoria, posicoes: ps, status, bid: elenco ? (bid as "ok" | "pend") : a?.bid ?? null, alojado: !c.aloja ? null : elenco ? aloj === "sim" : a?.alojado ?? null, foto: a?.foto ?? null, entrada: a?.entrada ?? hoje() }, foto);
      await anotar();
      await recarregar();
    }, () => feito(t === "novo" ? `${n} entrou no elenco` : t === "avaliar" ? `${n} está em avaliação` : t === "aprovar" ? `${n} foi aprovado` : t === "dispensar" ? `${n} foi dispensado` : "Alterações salvas", t === "novo" ? "total" : t === "avaliar" ? "aval" : undefined));
  };
  const T = { novo: ["Adicionar atleta", `Entra direto no elenco, ${na}.`, "Adicionar atleta"], avaliar: ["Cadastrar avaliação", `Atleta em teste ${na}.`, "Cadastrar avaliação"], editar: ["Editar atleta", "", "Salvar alterações"], aprovar: [`Aprovar ${a?.nome}`, `Ele entra no elenco, ${na}.`, "Aprovar"], dispensar: [`Dispensar ${a?.nome}`, "O motivo fica no cartão dele, em Dispensas.", "Dispensar"] }[t as "novo"];
  return (
    <Janela titulo={T[0]} sub={T[1]} fechar={fechar} presa={p.fase !== "parado"}>
      <form ref={form} noValidate onSubmit={enviar}>
        <fieldset disabled={p.fase !== "parado"} className="grid gap-5 p-6">
          {cadastro && <>
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => arq.current?.click()} aria-label={previa ? "Trocar a foto" : "Adicionar foto"} className="relative flex-none rounded-[22px]">{previa ? <img src={previa} alt="Foto do atleta" className="h-24 w-24 rounded-[22px] object-cover" /> : <span className="grid h-24 w-24 place-items-center rounded-[22px] border-2 border-dashed border-[var(--line2)] bg-[var(--panel2)] text-[var(--mute)]"><Camera className="h-7 w-7" strokeWidth={1.7} /></span>}</button>
              <div className="flex flex-wrap gap-2"><button type="button" className="bt linha sm" onClick={() => arq.current?.click()}>{previa ? "Trocar foto" : "Adicionar foto"}</button>{previa && <button type="button" className="bt linha sm" onClick={() => { setFoto(a?.foto ? null : undefined); setPrevia(undefined); }}>Remover</button>}{e.foto && <p className="erro w-full">{e.foto}</p>}</div>
              <input ref={arq} type="file" accept="image/*" className="hidden" aria-label="Arquivo da foto" onChange={(x) => { void escolheu(x.target.files?.[0]); x.target.value = ""; }} />
            </div>
            <div><label className="rot" htmlFor="f-nome">Nome do atleta</label><input id="f-nome" className="campo" maxLength={80} autoComplete="off" autoCapitalize="words" value={nome} aria-invalid={!!e.nome} onChange={(x) => setNome(x.target.value)} />{e.nome && <p className="erro">{e.nome}</p>}</div>
            <fieldset><legend className="rot">Posições</legend><div className="flex flex-wrap gap-2">{[...POSICOES, ...pos.filter((x) => !POSICOES.includes(x))].map((x) => <button key={x} type="button" className="chip" aria-pressed={pos.includes(x)} onClick={() => setPos(pos.includes(x) ? pos.filter((y) => y !== x) : [...pos, x])}>{x}</button>)}</div>
              <div className="mt-2.5 flex gap-2"><input className="campo" maxLength={40} placeholder="Outra posição" aria-label="Outra posição" value={outra} onChange={(x) => setOutra(x.target.value)} onKeyDown={(x) => { if (x.key === "Enter" && outra.trim()) { x.preventDefault(); inclui(); } }} /><button type="button" className="bt linha !min-h-[50px]" onClick={inclui}>Incluir</button></div>{e.pos && <p className="erro">{e.pos}</p>}</fieldset>
          </>}
          {t === "editar" && <div><label className="rot" htmlFor="f-cat">Categoria</label><select id="f-cat" className="campo" value={categoria} onChange={(x) => setCategoria(x.target.value as CatId)}>{cats.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>}
          {elenco && <Escolha nome="bid" rotulo="Situação do BID" ops={[["ok", "BID OK", "t-ok text-white"], ["pend", "Pendência BID", "t-pend text-white"]]} valor={bid} trocar={setBid} erro={e.bid} />}
          {elenco && c.aloja && <Escolha nome="aloj" rotulo="Alojamento" ops={[["sim", "Alojado", "t-aloj text-white"], ["nao", "Não alojado", "t-nao"]]} valor={aloj} trocar={setAloj} erro={e.aloj} />}
          {t === "dispensar" && <div><label className="rot" htmlFor="f-mot">Motivo da dispensa</label><textarea id="f-mot" className="campo" maxLength={1200} placeholder="Dificuldade ou problema observado" value={motivo} aria-invalid={!!e.motivo} onChange={(x) => setMotivo(x.target.value)} />{e.motivo && <p className="erro">{e.motivo}</p>}</div>}
          <Anotacoes ja={ja} r={nts} trocar={(x) => { salvo.current.notas = false; setNts(x); }} eu={eu} />
        </fieldset>
        <div className="sticky bottom-0 border-t border-[var(--line)] bg-[var(--panel)] px-6 pb-[max(14px,env(safe-area-inset-bottom))] pt-3.5">{p.erro && <p role="alert" className="erro mb-2 !mt-0">{p.erro}</p>}<div className="flex items-center gap-2"><button type="button" className="bt linha !min-h-[50px]" disabled={p.fase !== "parado"} onClick={fechar}>Cancelar</button><BotaoProgresso p={p} className="flex-1">{T[2]}</BotaoProgresso></div></div>
      </form>
    </Janela>
  );
}
