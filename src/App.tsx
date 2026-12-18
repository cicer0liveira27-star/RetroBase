import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, LayoutDashboard, LogOut, Equal as Menu, ShieldCheck, UserRound, Users, X } from "lucide-react";
import { api } from "@/lib/api";
import { PAPEIS, cat, catsDe, gere, CATS, type Acesso, type Dados, type Espera } from "@/lib/tipos";
import { cn, esperar } from "@/lib/utils";
import { Icone, Marca, Nome } from "@/components/Marca";
import { Avatar } from "@/components/ui/avatar";
import { Esperando, FotoObrigatoria, SignIn1 } from "@/components/ui/modern-stunning-sign-in";
import { Tema } from "@/components/ui/tema";
import { Inicio } from "@/telas/Inicio";
import { Categoria } from "@/telas/Categoria";
import { Acessos } from "@/telas/Acessos";
import { Conta } from "@/telas/Conta";

const rotaAtual = () => location.hash.slice(1) || "inicio";
export interface TelaP { eu: Acesso; dados: Dados | null; avisar: (t: string) => void; recarregar: () => Promise<void>; ver: () => Promise<void> }

export default function App() {
  const [eu, setEu] = useState<Acesso | Espera | null | undefined>();
  const [aviso, setAviso] = useState("");
  const versao = useRef(0), fora = useRef(false);
  const ver = useCallback(async () => {
    const v = ++versao.current;
    try {
      const s = await api.sessao();
      if (v !== versao.current) return;
      if (s) setAviso("");
      /* Dá tempo de a asa abrir antes de trocar de tela. */
      if (s && !("espera" in s) && fora.current) { await esperar(620); if (v !== versao.current) return; }
      if (!s) fora.current = true;
      setEu(s);
    } catch (e) { if (v === versao.current) { setAviso((e as Error).message); setEu(null); } }
  }, []);
  useEffect(() => { void ver(); return api.aoTrocarSessao(() => void ver()); }, [ver]);
  if (eu === undefined) return <div className="grid min-h-dvh place-items-center" role="status" aria-label="Abrindo"><Marca className="h-16 animate-pulse" /></div>;
  if (eu && "espera" in eu) return <Esperando e={eu} ver={ver} />;
  if (eu && !api.demo && !eu.foto) return <FotoObrigatoria nome={eu.nome} pronto={ver} />;
  return eu ? <><Dentro key={eu.email} eu={eu} ver={ver} />{fora.current && <Passagem key={"p" + eu.email} />}</> : <SignIn1 aviso={aviso} />;
}

/** Do login para o app: a asa vem na direção de quem olha e some. */
function Passagem() {
  const [fim, setFim] = useState(false);
  return fim ? null : (
    <motion.div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[80] grid place-items-center bg-[radial-gradient(80%_60%_at_60%_20%,#1455b4,#04184a_70%)] text-white" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.55, delay: 0.12 }} onAnimationComplete={() => setFim(true)}>
      <motion.div initial={{ scale: 1 }} animate={{ scale: 7 }} transition={{ duration: 0.7, ease: [0.6, 0, 0.9, 0.5] }}><Marca className="w-56" /></motion.div>
    </motion.div>
  );
}

function Dentro({ eu, ver }: { eu: Acesso; ver: () => Promise<void> }) {
  const [rota, setRota] = useState(rotaAtual);
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState("");
  const [toast, setToast] = useState("");
  const [largo, setLargo] = useState(() => matchMedia("(min-width:1200px)").matches);
  const [menu, setMenu] = useState(largo);
  const btMenu = useRef<HTMLButtonElement>(null);
  const pedido = useRef(0);

  const recarregar = useCallback(async () => {
    const n = ++pedido.current;
    try { const d = await api.carregar(); if (n === pedido.current) { setDados(d); setErro(""); } }
    catch (e) { if (n === pedido.current) setErro((e as Error).message); }
  }, []);
  useEffect(() => { void recarregar(); return api.aoMudarDados(() => void recarregar()); }, [recarregar]);
  useEffect(() => {
    const h = () => { setRota(rotaAtual()); scrollTo(0, 0); if (!matchMedia("(min-width:1200px)").matches) setMenu(false); };
    const mq = matchMedia("(min-width:1200px)"), m = () => { setLargo(mq.matches); setMenu(mq.matches); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape" && !mq.matches) setMenu((v) => { if (v) btMenu.current?.focus(); return false; }); };
    addEventListener("hashchange", h); mq.addEventListener("change", m); addEventListener("keydown", k);
    return () => { removeEventListener("hashchange", h); mq.removeEventListener("change", m); removeEventListener("keydown", k); };
  }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(""), 3200); return () => clearTimeout(t); }, [toast]);

  const cats = catsDe(eu), c = cat(rota);
  const tela = c && cats.includes(c) ? rota : (rota === "acessos" && gere(eu)) || rota === "conta" ? rota : "inicio";
  const p: TelaP = { eu, dados, avisar: setToast, recarregar, ver };
  return (
    <div className={cn(menu && largo && "fixado")}>
      <header className="topo">
        <button ref={btMenu} type="button" className="redondo sm:!px-[18px]" aria-label={menu ? "Fechar o menu" : "Abrir o menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? <X strokeWidth={1.9} /> : <Menu strokeWidth={1.9} />}<span className="text-[15px] max-sm:hidden">Menu</span></button>
        <a href="#inicio" className="flex min-h-11 items-center gap-2.5"><Icone className="h-[34px] w-[34px] rounded-[10px]" /><Nome className="text-[18px] font-extrabold tracking-[-.02em] max-[339px]:sr-only" parte="text-[var(--marca)]" /></a>
        <div className="ml-auto flex items-center gap-2"><Tema />
          <a href="#conta" aria-label="Minha conta" className="hidden min-h-11 items-center gap-2.5 sm:flex"><Avatar nome={eu.nome} foto={eu.fotoUrl} className="h-11 w-11 rounded-full !bg-[var(--panel)] text-sm" /><span className="hidden leading-tight lg:block"><b className="block font-semibold">{eu.nome}</b><span className="text-[13px] text-[var(--mute)]">{PAPEIS[eu.papel].nome}</span></span></a>
        </div>
      </header>
      <AnimatePresence>{menu && !largo && <motion.button key="v" type="button" tabIndex={-1} aria-label="Fechar o menu" onClick={() => setMenu(false)} className="fixed inset-0 z-[35] cursor-default bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />}</AnimatePresence>
      <AnimatePresence initial={false}>{menu && <MenuFlutuante key="m" eu={eu} tela={tela} fixo={largo} pedidos={dados?.pedidos.filter((x) => !x.recusado).length ?? 0} />}</AnimatePresence>
      <main className="miolo">
        {api.demo && <p className="mb-5 rounded-2xl bg-[var(--soft)] px-4 py-2.5 text-[14px]">Demonstração: os atletas são fictícios e ficam só neste navegador.</p>}
        {erro && <div role="alert" className="painel mb-5 flex flex-wrap items-center gap-3"><span className="flex-1 font-semibold text-[var(--bad)]">{erro}</span><button type="button" className="bt linha" onClick={() => void recarregar()}>Tentar de novo</button></div>}
        {tela === "inicio" ? <Inicio {...p} /> : tela === "acessos" ? <Acessos {...p} /> : tela === "conta" ? <Conta {...p} /> : <Categoria {...p} id={CATS.find((x) => x.id === tela)!.id} />}
      </main>
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[max(22px,env(safe-area-inset-bottom))] z-[60] flex justify-center px-4">
        <AnimatePresence>{toast && <motion.p key={toast} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} className="rounded-full bg-[var(--fg)] px-5 py-3 font-semibold text-[var(--bg)] shadow-xl">{toast}</motion.p>}</AnimatePresence>
      </div>
    </div>
  );
}

function MenuFlutuante({ eu, tela, fixo, pedidos }: { pedidos: number; eu: Acesso; tela: string; fixo: boolean }) {
  const [ab, setAb] = useState(true);
  const trilho = <motion.span layoutId="trilho" className="trilho" transition={{ type: "spring", bounce: 0, duration: 0.45 }} />;
  const item = (id: string, nome: string, I: typeof Users) => <a href={"#" + id} className={cn("it", tela === id && "on")} aria-current={tela === id ? "page" : undefined}>{tela === id && trilho}<I className="ic" strokeWidth={1.8} /><span>{nome}</span>{id === "acessos" && pedidos > 0 && <b aria-label={`${pedidos} pedidos de acesso`} className="rounded-full bg-[var(--ouro)] px-2 text-[12.5px] font-bold leading-[22px] text-[#171206]">{pedidos}</b>}</a>;
  return (
    <motion.aside aria-label="Menu" className={cn("flut", fixo && "fixo")} initial={{ opacity: 0, scale: 0.95, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: -6, transition: { duration: 0.14 } }} transition={{ type: "spring", bounce: 0, duration: 0.35 }}>
      <nav aria-label="Páginas">
        {item("inicio", "Início", LayoutDashboard)}
        <button type="button" className="it" aria-expanded={ab} onClick={() => setAb(!ab)}><Users strokeWidth={1.8} /><span>Categorias</span><ChevronDown className={cn("!h-4 !w-4 transition-transform", ab && "rotate-180")} /></button>
        <AnimatePresence initial={false}>{ab && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="grid gap-0.5 overflow-clip [overflow-clip-margin:12px]">
          {catsDe(eu).map((c) => <a key={c.id} href={"#" + c.id} className={cn("it filho", tela === c.id && "on")} aria-current={tela === c.id ? "page" : undefined}>{tela === c.id && trilho}<Marca acesa={CATS.indexOf(c)} className="ml-1 !h-5 !w-7" /><span>{c.nome}</span></a>)}
        </motion.div>}</AnimatePresence>
        {gere(eu) && item("acessos", "Acessos", ShieldCheck)}
        {item("conta", "Minha conta", UserRound)}
      </nav>
      <div className="flex items-center gap-3 border-t border-[var(--line)] p-3 pl-5">
        <Avatar nome={eu.nome} foto={eu.fotoUrl} className="h-11 w-11 rounded-full text-sm" /><span className="min-w-0 flex-1 leading-tight"><b className="block truncate text-sm font-semibold">{eu.nome}</b><span className="text-[13px] text-[var(--mute)]">{PAPEIS[eu.papel].nome}</span></span>
        <button type="button" aria-label="Sair" title="Sair" onClick={() => { location.hash = ""; void api.sair(); }} className="grid h-11 w-11 place-items-center rounded-full text-[var(--mute)] hover:bg-[var(--panel2)] hover:text-[var(--fg)]"><LogOut className="h-5 w-5" strokeWidth={1.8} /></button>
      </div>
    </motion.aside>
  );
}
