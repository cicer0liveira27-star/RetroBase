import { useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
import { Camera } from "lucide-react";
import { api, temBanco, usarDemo } from "@/lib/api";
import { PAPEIS, type Espera, type Papel } from "@/lib/tipos";
import { prepararFoto } from "@/lib/foto";
import { Asa3D, type FaseAsa } from "../Asa3D";
import { Nome } from "../Marca";
import { BotaoProgresso, useProgresso } from "./botao-progresso";
import { Tema } from "./tema";

const Google = () => <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" /><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" /></svg>;
const lk = "min-h-11 font-semibold text-[var(--marca)] hover:underline underline-offset-4";


/** Faixa dourada encostada na borda, como nas artes do clube. */
const Faixa = ({ className }: { className: string }) => <p aria-hidden="true" className={"bg-[var(--ouro)] px-3.5 py-1.5 text-[11.5px] font-extrabold uppercase leading-none tracking-[.02em] text-[#04225a] lg:px-5 lg:py-2.5 lg:text-[15px] " + className}>Avante Retrô<span className="mx-2 inline-block h-[5px] w-[5px] bg-current align-middle" /><span className="max-[380px]:hidden">Avante Retrô</span></p>;

const MOLA = { type: "spring", bounce: 0.24, duration: 0.7 } as const;
interface CascaP { titulo: string; frase: ReactNode; aviso?: string; fase?: FaseAsa; aberta?: boolean; abrir?: (criar: boolean) => void; fechar?: () => void; children: ReactNode }

/** Entrada em dois tempos: a asa sozinha na tela e, ao apertar, o botão cresce até virar o painel. */
function Casca({ titulo, frase, aviso, fase = "solta", aberta = true, abrir, fechar, children }: CascaP) {
  const alvo = useRef<HTMLDivElement>(null), botao = useRef<HTMLButtonElement>(null), folha = useRef<HTMLElement>(null), veu = useRef<HTMLDivElement>(null), dentro = useRef<HTMLDivElement>(null);
  const de = useRef<DOMRect>(), calmo = useReducedMotion();
  useLayoutEffect(() => {
    const f = folha.current, b = de.current;
    if (!aberta || !f || !b) return;
    de.current = undefined; scrollTo(0, 0);
    if (calmo) return;
    const r = f.getBoundingClientRect(), base = Math.max(0, r.bottom - innerHeight), lg = matchMedia("(min-width:1024px)").matches;
    const ini = [b.top - r.top, r.right - b.right, r.bottom - b.bottom, b.left - r.left, 30, 30], fim = [0, 0, base, 0, lg ? 0 : 28, 0];
    /* Recorte feito à mão para sumir de vez no fim: se ficasse, cortaria o painel ao rolar. */
    const corta = (k: number) => { const [c, d, e, g, h, i] = ini.map((v, j) => v + (fim[j] - v) * k); f.style.clipPath = `inset(${c}px ${d}px ${e}px ${g}px round ${Math.max(h, 0)}px ${Math.max(h, 0)}px ${Math.max(i, 0)}px ${Math.max(i, 0)}px)`; };
    corta(0);
    const c = animate(0, 1, { type: "spring", bounce: 0.16, duration: 0.62, onUpdate: corta, onComplete: () => { f.style.clipPath = ""; } });
    animate(veu.current!, { opacity: [1, 0] }, { duration: 0.34, delay: 0.06, ease: "easeOut" });
    animate([...dentro.current!.children], { opacity: [0, 1], y: [26, 0], filter: ["blur(8px)", "blur(0px)"] }, { type: "spring", bounce: 0.2, duration: 0.6, delay: (i: number) => 0.12 + i * 0.045 });
    return () => { c.stop(); f.style.clipPath = ""; };
  }, [aberta, calmo]);
  const vai = (criar: boolean) => { de.current = botao.current?.getBoundingClientRect(); abrir?.(criar); };
  useEffect(() => {
    if (!aberta || !fechar) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") fechar(); };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [aberta, fechar]);
  return (
    <div className={"relative isolate flex min-h-dvh flex-col overflow-x-clip bg-[#030f33] " + (aberta ? "lg:grid lg:grid-cols-[1.15fr_1fr]" : "")}>
      <div aria-hidden="true" className="fixed inset-0 -z-10 bg-[radial-gradient(75%_55%_at_72%_12%,#1c62c8,transparent_74%),radial-gradient(60%_42%_at_8%_78%,#0f3c93,transparent_76%),linear-gradient(170deg,#06296b,#04184a_58%,#030f33)]" />
      <Faixa className="absolute left-0 top-[calc(env(safe-area-inset-top)+24px)] lg:top-12" />
      <div className={"absolute right-4 top-[calc(env(safe-area-inset-top)+16px)] z-20 lg:right-5 lg:top-5"}><Tema /></div>
      <section className={"relative flex text-white " + (aberta
        ? "items-center gap-3 px-5 pb-12 pt-[calc(env(safe-area-inset-top)+78px)] lg:flex-col lg:items-start lg:justify-end lg:gap-8 lg:p-12"
        : "flex-1 flex-col items-center justify-center gap-7 px-6 pb-8 pt-24 text-center [@media(max-height:720px)]:gap-4 [@media(max-height:720px)]:pb-5 [@media(max-height:720px)]:pt-20")}>
        <div ref={alvo} className={aberta ? "h-[70px] w-[94px] flex-none lg:mb-auto lg:mt-[12vh] lg:h-[min(46vh,400px)] lg:w-full" : "h-[min(38vh,330px)] w-[min(84vw,470px)] [@media(max-height:720px)]:h-[30vh]"} />
        <motion.div layout transition={MOLA} className="min-w-0">
          <Nome parte="text-[var(--ouro)]" className={"block font-bold leading-none tracking-[-.045em] " + (aberta ? "text-[29px] lg:text-[46px]" : "text-[50px] sm:text-[68px]")} />
          <p className={"leading-[1.45] text-[#d5e1f8] " + (aberta ? "mt-1.5 text-[14.5px] lg:max-w-[400px] lg:text-[17px]" : "mx-auto mt-3.5 max-w-[300px] text-[17px]")}>Elenco, avaliações e alojamento da base no mesmo lugar.</p>
        </motion.div>
      </section>
      <Asa3D alvo={alvo} fase={fase} />
      {!aberta && <div className="relative z-10 mx-auto grid w-full max-w-[460px] gap-1.5 px-5 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <motion.button ref={botao} type="button" onClick={() => vai(false)} whileTap={{ scale: 0.95 }} initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...MOLA, delay: 0.45 }} className="min-h-[62px] rounded-full bg-white text-[18px] font-bold tracking-[-.01em] text-[#0b1f4d] shadow-[0_18px_50px_-14px_#000c]">Entrar</motion.button>
        <motion.button type="button" onClick={() => vai(true)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }} className="min-h-12 text-[16px] font-semibold text-white">Criar conta</motion.button>
      </div>}
      {aberta && <section ref={folha} className="relative z-10 -mt-6 flex flex-1 justify-center rounded-t-[28px] bg-[var(--login)] px-7 pb-[calc(36px+env(safe-area-inset-bottom))] pt-3 lg:mt-0 lg:items-center lg:rounded-none lg:pt-20">
        <div ref={dentro} className="w-full max-w-[400px]">
          {fechar ? <button type="button" aria-label="Voltar" onClick={fechar} className="mx-auto mb-1 grid h-8 w-24 place-items-center lg:mx-0 lg:mb-6 lg:h-11 lg:w-auto lg:text-[14px] lg:font-semibold lg:text-[var(--marca)]"><span className="h-[5px] w-11 rounded-full bg-[var(--line2)] lg:hidden" /><span className="max-lg:hidden">Voltar</span></button> : <div className="mb-1 h-8 lg:mb-6 lg:h-11" />}
          <h1 className="!text-[34px]">{titulo}</h1>
          <p className="mb-6 mt-2 text-[var(--mute)] [overflow-wrap:anywhere]">{frase}</p>
          {aviso && <p role="alert" className="mb-5 rounded-2xl bg-[var(--soft)] px-4 py-3 text-[14px]">{aviso}</p>}
          {children}
          <a href="/privacidade.html" className="mt-4 flex min-h-11 w-fit items-center text-[13.5px] text-[var(--mute)] underline underline-offset-4">Política de Privacidade</a>
        </div>
        <div ref={veu} aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-white opacity-0" />
      </section>}
    </div>
  );
}

const escuro = "bg-[var(--fg)] text-[var(--bg)] hover:opacity-90";
const codigo = () => /^#convite-([a-z0-9-]+)$/.exec(location.hash)?.[1] ?? "";

export function SignIn1({ aviso }: { aviso?: string }) {
  const [conv, setConv] = useState(codigo), [dono, setDono] = useState<{ email: string; nome: string }>(), [falhou, setFalhou] = useState("");
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [nome, setNome] = useState(""), [email, setEmail] = useState(""), [senha, setSenha] = useState(""), [ver, setVer] = useState(false), [ajuda, setAjuda] = useState(false), [google, setGoogle] = useState(false);
  const p = useProgresso(), [aberta, setAberta] = useState(() => !!conv || !!aviso || api.demo), [festa, setFesta] = useState<FaseAsa>("solta");
  const fase: FaseAsa = festa !== "solta" ? festa : p.fase === "indo" ? "entrando" : p.fase === "feito" ? "feito" : "solta";
  const fechar = useCallback(() => setAberta(false), []);
  useEffect(() => { if (aviso) setAberta(true); }, [aviso]);
  const criar = modo === "criar" || !!conv;
  useEffect(() => { let v = true; void api.google().then((g) => v && setGoogle(g)); return () => { v = false; }; }, []);
  useEffect(() => { const f = () => codigo() && location.reload(); addEventListener("hashchange", f); return () => removeEventListener("hashchange", f); }, []);
  useEffect(() => {
    if (!conv || api.demo) return;
    let v = true;
    api.verConvite(conv).then((d) => v && setDono(d)).catch((e) => { if (v) { setFalhou(e.message); setConv(""); history.replaceState(null, "", "/"); } });
    return () => { v = false; };
  }, [conv]);
  const troca = (m: "entrar" | "criar") => { setModo(m); setConv(""); setAjuda(false); setFalhou(""); setSenha(""); p.setErro(""); if (codigo()) history.replaceState(null, "", "/"); };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const em = email.trim().toLowerCase();
    if (modo === "criar" && !conv && !nome.trim()) return p.setErro("Escreva seu nome.");
    if (!conv && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return p.setErro("Digite um e-mail válido.");
    if (criar && senha.length < 8) return p.setErro("A senha precisa de pelo menos 8 caracteres.");
    if (!senha) return p.setErro("Digite sua senha.");
    void p.rodar(async () => {
      if (conv) { await api.aceitarConvite(conv, senha); history.replaceState(null, "", "/"); }
      else if (modo === "criar") await api.criarConta(nome.trim(), em, senha);
      else await api.entrar(em, senha);
    });
  };
  if (api.demo) return (
    <Casca titulo="Demonstração" frase="Atletas fictícios. Escolha com qual perfil quer entrar." aviso={aviso} fase={fase}>
      <div className="grid gap-2.5">
        {(Object.keys(PAPEIS) as Papel[]).map((k) => (
          <button key={k} type="button" onClick={() => { setFesta("feito"); void api.entrarDemo(k); }} className="rounded-2xl bg-[var(--panel)] px-5 py-3.5 text-left shadow-[inset_0_0_0_1.5px_var(--line2)] hover:shadow-[inset_0_0_0_2px_var(--ouro)]"><b className="block font-bold">{PAPEIS[k].nome}</b><span className="block text-[13.5px] leading-snug text-[var(--mute)]">{PAPEIS[k].faz}</span></button>
        ))}
        {temBanco && <button type="button" onClick={() => usarDemo(false)} className={lk + " mt-1 justify-self-start"}>Entrar com a minha conta</button>}
      </div>
    </Casca>
  );
  return (
    <Casca titulo={conv ? "Criar sua senha" : criar ? "Criar conta" : "Entrar"} aviso={falhou || aviso} fase={fase} aberta={aberta} abrir={(c) => { troca(c ? "criar" : "entrar"); setAberta(true); }} fechar={conv || p.fase !== "parado" ? undefined : fechar}
      frase={conv ? (dono ? `Olá, ${dono.nome}. Você vai entrar com ${dono.email}.` : "Conferindo o convite") : criar ? "Depois de criar, um Master ou Admin libera o seu acesso." : "Abra a base em que você trabalha."}>
      {google && !conv && <><button type="button" onClick={() => { setFesta("entrando"); api.entrarGoogle().catch((e) => { setFesta("solta"); p.setErro(e.message); }); }} className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-[var(--panel)] text-[16px] font-semibold shadow-[inset_0_0_0_1px_var(--line2)] hover:bg-[var(--panel2)]"><Google />Continuar com Google</button>
        <div className="my-5 flex items-center gap-3 text-[14px] text-[var(--mute)] before:h-px before:flex-1 before:bg-[var(--line2)] after:h-px after:flex-1 after:bg-[var(--line2)]">ou com senha</div></>}
      <form noValidate onSubmit={enviar}>
        {modo === "criar" && !conv && <div className="mb-5"><label htmlFor="l-n" className="mb-2 block text-[14px]">Nome completo</label><input id="l-n" name="name" autoComplete="name" autoCapitalize="words" maxLength={80} value={nome} onChange={(e) => setNome(e.target.value)} className="campo !bg-[var(--panel)]" /></div>}
        {conv ? <input type="email" name="email" autoComplete="username" value={dono?.email ?? ""} readOnly hidden /> : <><label htmlFor="l-e" className="mb-2 block text-[14px]">E-mail</label><input id="l-e" type="email" name="email" autoComplete="username" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} className="campo mb-5 !bg-[var(--panel)]" /></>}
        <label htmlFor="l-s" className="mb-2 block text-[14px]">{criar ? "Senha, com pelo menos 8 caracteres" : "Senha"}</label>
        <div className="relative"><input id="l-s" type={ver ? "text" : "password"} name="password" autoComplete={criar ? "new-password" : "current-password"} value={senha} onChange={(e) => setSenha(e.target.value)} className="campo !bg-[var(--panel)] !pr-24" /><button type="button" aria-label={ver ? "Ocultar a senha" : "Mostrar a senha"} onClick={() => setVer(!ver)} className="absolute right-1 top-[3px] h-11 px-3 text-[14px] font-semibold text-[var(--marca)]">{ver ? "Ocultar" : "Mostrar"}</button></div>
        {!criar && <div className="flex justify-end"><button type="button" aria-expanded={ajuda} onClick={() => setAjuda(!ajuda)} className={lk + " text-[14px]"}>Esqueci minha senha</button></div>}
        {ajuda && <p role="status" className="mb-3 rounded-2xl bg-[var(--soft)] px-4 py-3 text-[14px]">Peça a um Master ou Admin. Ele gera um link para você criar outra senha.</p>}
        {p.erro && <p role="alert" className="mb-3 mt-3 text-[14px] font-semibold text-[var(--bad)]">{p.erro}</p>}
        <BotaoProgresso p={p} className={criar ? "mt-6" : "mt-2"} cor={escuro}>{criar ? "Criar conta" : "Entrar"}</BotaoProgresso>
      </form>
      <p className="mt-6 text-[var(--mute)]">{criar ? "Já tem conta? " : "Ainda não tem conta? "}<button type="button" onClick={() => troca(criar ? "entrar" : "criar")} className={lk}>{criar ? "Entrar" : "Criar conta"}</button></p>
      {!criar && <button type="button" onClick={() => usarDemo(true)} className={lk + " text-[14px]"}>Ver demonstração</button>}
    </Casca>
  );
}
export default SignIn1;

export function Esperando({ e, ver }: { e: Espera; ver: () => Promise<void> }) {
  const p = useProgresso();
  return (
    <Casca titulo={e.recusado ? "Acesso não liberado" : "Aguardando liberação"} frase={e.recusado ? `O pedido de ${e.email} foi recusado. Se foi engano, fale com um Master ou Admin.` : `Sua conta (${e.email}) está criada. Um Master ou Admin precisa liberar o acesso e escolher o seu perfil.`} fase={p.fase === "indo" ? "entrando" : "solta"}>
      {p.erro && <p role="alert" className="erro mb-3">{p.erro}</p>}
      <BotaoProgresso p={p} type="button" cor={escuro} onClick={() => void p.rodar(ver)}>Verificar de novo</BotaoProgresso>
      <button type="button" onClick={() => void api.sair()} className={lk + " mt-4"}>Sair e usar outra conta</button>
    </Casca>
  );
}

/** Primeira entrada: ninguém passa daqui sem foto de perfil. */
export function FotoObrigatoria({ nome, pronto }: { nome: string; pronto: () => Promise<void> }) {
  const p = useProgresso();
  const [foto, setFoto] = useState<Blob>(), [previa, setPrevia] = useState("");
  const arq = useRef<HTMLInputElement>(null), cam = useRef<HTMLInputElement>(null);
  const escolheu = async (f?: File) => {
    if (!f) return;
    try { const b = await prepararFoto(f); setFoto(b); setPrevia(URL.createObjectURL(b)); p.setErro(""); } catch { p.setErro("Não deu para abrir esta imagem. Use uma foto JPG ou PNG."); }
  };
  return (
    <Casca titulo="Sua foto de perfil" frase={`Falta só isto, ${nome.split(" ")[0]}. Use uma foto em que dê para ver o seu rosto.`} fase={p.fase === "indo" ? "entrando" : p.fase === "feito" ? "feito" : "solta"}>
      <button type="button" onClick={() => arq.current?.click()} disabled={p.fase !== "parado"} aria-label={previa ? "Trocar a foto" : "Escolher a foto"} className="mx-auto mb-6 block rounded-full">
        {previa ? <motion.img key={previa} src={previa} alt="Sua foto" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={MOLA} className="h-44 w-44 rounded-full object-cover shadow-[0_0_0_4px_var(--login),0_0_0_8px_var(--ouro)]" />
          : <span className="grid h-44 w-44 place-items-center rounded-full border-2 border-dashed border-[var(--line2)] bg-[var(--panel)] text-[var(--mute)]"><Camera className="h-11 w-11" strokeWidth={1.5} /></span>}
      </button>
      <div className="mb-3 flex gap-2">
        <button type="button" disabled={p.fase !== "parado"} onClick={() => cam.current?.click()} className="bt linha flex-1 !px-3 pointer-fine:hidden">Tirar foto</button>
        <button type="button" disabled={p.fase !== "parado"} onClick={() => arq.current?.click()} className="bt linha flex-1 !px-3">{previa ? "Escolher outra" : "Escolher foto"}</button>
      </div>
      {[cam, arq].map((r, i) => <input key={i} ref={r} type="file" accept="image/*" capture={i ? undefined : "user"} className="hidden" aria-label={i ? "Arquivo da foto" : "Câmera"} onChange={(e) => { void escolheu(e.target.files?.[0]); e.target.value = ""; }} />)}
      {p.erro && <p role="alert" className="erro mb-3">{p.erro}</p>}
      <BotaoProgresso p={p} type="button" cor={escuro} onClick={() => { if (!foto) return p.setErro("Escolha uma foto para continuar."); void p.rodar(() => api.salvarFoto(foto), () => void pronto()); }}>Salvar e entrar</BotaoProgresso>
      <button type="button" onClick={() => void api.sair()} className={lk + " mt-4"}>Sair</button>
    </Casca>
  );
}
