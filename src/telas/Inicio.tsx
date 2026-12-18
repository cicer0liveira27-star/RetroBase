import { useState } from "react";
import { motion, animate, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";
import type { TelaP } from "@/App";
import { Exportar } from "@/components/Exportar";
import { Avatar } from "@/components/ui/avatar";
import { cat, catsDe, edita } from "@/lib/tipos";
import { cn, dataBr, plural } from "@/lib/utils";

export function Conta2({ n }: { n: number }) {
  const r = useReducedMotion(), de = useRef(0), [v, setV] = useState(r ? n : 0);
  useEffect(() => { if (r) { setV(n); return; } const c = animate(de.current, n, { duration: 0.8, ease: [0.22, 1, 0.36, 1], onUpdate: (x) => { de.current = x; setV(x); } }); return () => c.stop(); }, [n, r]);
  return <>{Math.round(v)}</>;
}
const surge = (i: number) => ({ initial: { opacity: 0, y: 14, filter: "blur(6px)" }, animate: { opacity: 1, y: 0, filter: "blur(0px)" }, transition: { duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] as const } });

export function Inicio({ eu, dados }: TelaP) {
  const cats = catsDe(eu), ed = edita(eu), h = new Date().getHours();
  const [sel, setSel] = useState<string | null>(null);
  const t = dados?.atletas ?? [], el = t.filter((a) => a.status === "elenco"), av = t.filter((a) => a.status === "avaliacao").sort((a, b) => a.entrada.localeCompare(b.entrada));
  const ok = el.filter((a) => a.bid === "ok").length, pct = el.length ? Math.round((ok / el.length) * 100) : 0;
  const linhas = cats.map((c) => { const l = el.filter((a) => a.categoria === c.id); return { c, n: l.length, ok: l.filter((a) => a.bid === "ok").length }; });
  const max = Math.max(1, ...linhas.map((l) => l.n));
  const maior = linhas.reduce((a, b) => (b.n - b.ok > a.n - a.ok ? b : a), linhas[0]);
  const foco = linhas.find((l) => l.c.id === sel) ?? maior;
  const kpis = [{ t: "Atletas no elenco", n: el.length, d: `em ${plural(cats.length, "categoria", "categorias")}` },
    { t: "Alojados", n: el.filter((a) => a.alojado).length, d: "do Sub 15 ao Sub 20" },
    ...(ed ? [{ t: "Em avaliação", n: av.length, d: "esperando decisão" }] : []),
    { t: "Pendência BID", n: el.length - ok, d: "registros a resolver" }];
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1>{h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}, <i>{eu.nome.split(" ")[0]}</i></h1>
      <p className="mt-2 text-[var(--mute)]">Elenco, alojamento e BID das categorias de base.</p></div>
        {ed && <Exportar onde={cats.length === 5 ? "Todas as categorias" : cats.map((c) => c.nome).join(", ")} quem={eu.nome} dados={dados} recortes={[{ id: "elenco", nome: "Elenco", atletas: el }, { id: "aval", nome: "Avaliações", atletas: av }, { id: "pend", nome: "Pendência BID", atletas: el.filter((a) => a.bid !== "ok") }, { id: "tudo", nome: "Todos, com avaliações e dispensas", atletas: t }]} className="!bg-[var(--panel)] max-sm:w-full" />}</div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-12">
        {kpis.map((k, i) => (
          <section key={k.t} className={cn("painel flex min-h-[158px] flex-col", i === 0 && "hero", kpis.length === 4 ? "xl:col-span-3" : "xl:col-span-4", kpis.length === 3 && i === 2 && "max-xl:col-span-2")}>
            <h2 className="!text-[15px] sm:!text-[16.5px]">{k.t}</h2>
            {dados ? <motion.p {...surge(i)} className="num mt-auto text-[58px] sm:text-[68px]"><Conta2 n={k.n} /></motion.p> : <span className="osso mt-auto h-[58px] w-24 !rounded-2xl" />}
            <p className={cn("mt-2 text-[13px]", i ? "text-[var(--mute)]" : "text-[#4a3506]")}>{k.d}</p>
          </section>
        ))}

        <section className="painel col-span-2 flex flex-col xl:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4"><h2>Elenco por categoria</h2>
            <p className="text-[14px] text-[var(--mute)]" aria-live="polite">{dados && foco && <><b className="font-bold text-[var(--fg)]">{foco.c.nome}</b>: {foco.n} no elenco, {foco.n - foco.ok} sem BID</>}</p></div>
          <div className="mt-5 grid h-[250px] gap-2 sm:gap-4" style={{ gridTemplateColumns: `repeat(${cats.length},minmax(0,1fr))` }}>
            {linhas.map((l, i) => (
              <a key={l.c.id} href={"#" + l.c.id} onPointerEnter={() => setSel(l.c.id)} onFocus={() => setSel(l.c.id)} aria-label={`${l.c.nome}: ${l.n} no elenco, ${l.n - l.ok} com pendência no BID`} className="group flex min-w-0 flex-col justify-end gap-2 rounded-2xl text-center">
                {dados ? <>
                  <b className="num text-[22px] sm:text-[26px]">{l.n}</b>
                  <motion.span initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.9, delay: 0.1 + i * 0.07, ease: [0.16, 1, 0.3, 1] }} style={{ height: `${(l.n / max) * 68}%` }} className="flex min-h-2 origin-bottom flex-col gap-1">
                    {l.n > l.ok && <span className="hachura rounded-[14px]" style={{ flex: l.n - l.ok }} />}
                    {l.ok > 0 && <span className={cn("rounded-[14px] transition-colors", foco?.c === l.c ? "bg-[var(--ouro)]" : "bg-[var(--fg)]")} style={{ flex: l.ok }} />}
                  </motion.span></> : <span className="osso !rounded-[14px]" style={{ height: 120 + i * 14 }} />}
                <span className="truncate text-[13px] font-semibold text-[var(--mute)] group-hover:text-[var(--fg)]">{l.c.nome}</span>
              </a>
            ))}
          </div>
          <ul className="mt-4 flex gap-5 text-[13px] text-[var(--mute)]"><li className="flex items-center gap-2"><span className="h-4 w-4 rounded-full bg-[var(--fg)]" />BID OK</li><li className="flex items-center gap-2"><span className="hachura h-4 w-4 rounded-full" />Pendência BID</li></ul>
        </section>

        <section className="painel col-span-2 flex flex-col xl:col-span-5">
          <h2>Registro no BID</h2>
          <div className="relative mx-auto mt-auto w-full max-w-[330px] pt-5">
            <svg viewBox="0 0 260 146" className="w-full" aria-hidden="true">
              <defs><pattern id="hx" patternUnits="userSpaceOnUse" width="8" height="8"><path d="M-2 2l4-4M0 8l8-8M6 10l4-4" stroke="var(--hachura)" strokeWidth="2" /></pattern></defs>
              <path d="M32 120a98 98 0 0 1 196 0" fill="none" stroke="url(#hx)" strokeWidth="44" strokeLinecap="round" />
              {dados && pct > 0 && <motion.path d="M32 120a98 98 0 0 1 196 0" fill="none" stroke="var(--ouro)" strokeWidth="44" strokeLinecap="round" pathLength={100} initial={{ strokeDasharray: "0 300" }} animate={{ strokeDasharray: `${pct} 300` }} transition={{ duration: 1.2, ease: [0.65, 0, 0.35, 1] }} />}
            </svg>
            <p className="absolute inset-x-0 bottom-0 text-center"><b className="num block text-[52px]">{dados ? <Conta2 n={pct} /> : 0}%</b><span className="text-[14px] text-[var(--mute)]">{dados ? `${ok} de ${el.length} regularizados` : "Carregando"}</span></p>
          </div>
        </section>

        {ed && <section className="painel col-span-2 xl:col-span-7">
          <h2>Esperando decisão</h2>
          {!dados ? <div className="mt-4 grid gap-3">{[0, 1, 2].map((i) => <div key={i} className="flex items-center gap-3"><span className="osso h-11 w-11" /><span className="osso h-3.5 w-1/2" /></div>)}</div>
            : av.length ? <ul className="mt-3 grid grid-cols-1 gap-1">{av.slice(0, 5).map((a, i) => (
              <motion.li key={a.id} {...surge(i)}><a href={"#" + a.categoria} onClick={() => sessionStorage.setItem("garra.grupo", "aval")} className="-mx-2 flex items-center gap-3.5 rounded-2xl p-2 hover:bg-[var(--panel2)]"><Avatar nome={a.nome} foto={a.fotoUrl} className="h-11 w-11 rounded-full text-sm" /><span className="min-w-0 flex-1"><b className="block truncate font-semibold">{a.nome}</b><span className="block truncate text-[13px] text-[var(--mute)]">{cat(a.categoria)!.nome}, {a.posicoes.join(" / ")}, desde {dataBr(a.entrada)}</span></span><ArrowUpRight className="h-5 w-5 flex-none text-[var(--mute)]" /></a></motion.li>))}</ul>
            : <p className="mt-3 text-[var(--mute)]">Ninguém em avaliação agora.</p>}
        </section>}
        {ed && <section className="painel col-span-2 xl:col-span-5">
          <h2>Últimas movimentações</h2>
          {dados?.movimentos.length ? <ol className="mt-4 grid gap-3.5">{dados.movimentos.slice(0, 5).map((m) => <li key={m.id} className="border-l-[3px] border-[var(--ouro)] pl-3.5 leading-snug"><span className="block font-semibold">{m.texto}</span><span className="text-[13px] text-[var(--mute)]">{m.por && m.por + ", "}{new Date(m.quando).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span></li>)}</ol>
            : <p className="mt-3 text-[var(--mute)]">{dados ? "Cadastros, aprovações e dispensas aparecem aqui com o nome de quem fez." : "Carregando"}</p>}
        </section>}
      </div>
    </>
  );
}
