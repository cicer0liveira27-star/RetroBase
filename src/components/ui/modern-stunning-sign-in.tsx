import { useEffect, useState, type FormEvent } from "react";
import { api, temBanco, usarDemo } from "@/lib/api";
import { PAPEIS, type Papel } from "@/lib/tipos";
import { Icone, Nome } from "../Marca";
import { BotaoProgresso, useProgresso } from "./botao-progresso";
import { Tema } from "./tema";

/** Campo com uma jogada sendo desenhada, como na entrada do Scout Pro. */
function Campo() {
  const J = [[72, 300], [170, 392], [262, 296], [330, 168], [462, 118], [516, 262]], R = [[160, 236], [160, 330], [186, 150], [268, 206], [352, 392]];
  return (
    <svg className="absolute inset-0 h-full w-full text-white" viewBox="0 0 640 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" stroke="currentColor">
      <g strokeWidth="2" opacity=".13"><path d="M20 30h600v540H20zM320 30v540M20 160h104v280H20M20 235h40v130H20M620 160H516v280h104M620 235h-40v130h40M124 252a60 60 0 0 1 0 96M516 252a60 60 0 0 0 0 96" /><circle cx="320" cy="300" r="74" /></g>
      <g className="max-lg:opacity-35">
      <polyline className="passe" pathLength={1} points={[...J, [612, 292]].join(" ")} stroke="#f3b63f" strokeWidth="2.5" strokeLinejoin="round" opacity=".6" />
      {R.map(([x, y]) => <circle key={x + "," + y} cx={x} cy={y} r="12" strokeWidth="2.5" opacity=".22" />)}
      {J.map(([x, y], i) => <circle key={i} className="jog" style={{ animationDelay: 0.15 + i * 0.16 + "s" }} cx={x} cy={y} r="11" fill="#d58e18" stroke="none" />)}
      <circle className="jog" style={{ animationDelay: "1.4s" }} cx="612" cy="292" r="7" fill="#f3b63f" stroke="none" />
      </g>
    </svg>
  );
}
const Google = () => <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" /><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" /></svg>;
const lk = "min-h-11 font-semibold text-[var(--marca)] hover:underline underline-offset-4";

export function SignIn1({ aviso }: { aviso?: string }) {
  const [email, setEmail] = useState(""), [senha, setSenha] = useState(""), [ver, setVer] = useState(false), [ajuda, setAjuda] = useState(false), [google, setGoogle] = useState(false);
  const p = useProgresso();
  useEffect(() => { let v = true; void api.google().then((g) => v && setGoogle(g)); return () => { v = false; }; }, []);
  const entrar = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return p.setErro("Digite um e-mail válido.");
    if (!senha) return p.setErro("Digite sua senha.");
    void p.rodar(() => api.entrar(email.trim().toLowerCase(), senha));
  };
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--login)] lg:grid lg:grid-cols-[1.15fr_1fr]">
      <section className="relative flex flex-col justify-end overflow-hidden bg-[#141c26] px-[22px] pb-14 pt-[calc(env(safe-area-inset-top)+84px)] text-white lg:p-12">
        <Campo />
        <div className="absolute right-4 top-[calc(env(safe-area-inset-top)+16px)] z-10 lg:hidden"><Tema /></div>
        <div className="relative flex items-center gap-4 lg:max-w-[430px] lg:flex-col lg:items-start lg:gap-[18px]">
          <Icone claro className="h-[52px] w-[52px] rounded-[14px] lg:h-[60px] lg:w-[60px] lg:rounded-2xl" />
          <div><Nome className="block text-[30px] font-bold leading-none tracking-[-.04em] lg:text-[46px]" /><p className="mt-2 text-[15px] leading-[1.45] lg:text-[17px]">Elenco, avaliações e alojamento da base no mesmo lugar.</p></div>
        </div>
      </section>
      <section className="relative -mt-6 flex flex-1 justify-center rounded-t-[24px] bg-[var(--login)] px-7 pb-[calc(36px+env(safe-area-inset-bottom))] pt-8 lg:mt-0 lg:items-center lg:rounded-none">
        <div className="absolute right-5 top-5 max-lg:hidden"><Tema /></div>
        <div className="w-full max-w-[400px]">
          <h1 className="!text-[34px]">{api.demo ? "Demonstração" : "Entrar"}</h1>
          <p className="mb-6 mt-2 text-[var(--mute)]">{api.demo ? "Atletas fictícios. Escolha com qual perfil quer entrar." : "Use a conta que o clube liberou para você."}</p>
          {aviso && <p role="alert" className="mb-5 rounded-2xl bg-[var(--soft)] px-4 py-3 text-[14px]">{aviso}</p>}
          {api.demo ? (
            <div className="grid gap-2.5">
              {(Object.keys(PAPEIS) as Papel[]).map((k) => (
                <button key={k} type="button" onClick={() => api.entrarDemo(k)} className="rounded-2xl bg-[var(--panel)] px-5 py-3.5 text-left shadow-[inset_0_0_0_1.5px_var(--line2)] hover:shadow-[inset_0_0_0_2px_var(--ouro)]"><b className="block font-bold">{PAPEIS[k].nome}</b><span className="block text-[13.5px] leading-snug text-[var(--mute)]">{PAPEIS[k].faz}</span></button>
              ))}
              {temBanco && <button type="button" onClick={() => usarDemo(false)} className={lk + " mt-1 justify-self-start"}>Entrar com a minha conta</button>}
            </div>
          ) : (
            <>
              {google && <><button type="button" onClick={() => api.entrarGoogle().catch((e) => p.setErro(e.message))} className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-[var(--panel)] text-[16px] font-semibold shadow-[inset_0_0_0_1px_var(--line2)] hover:bg-[var(--panel2)]"><Google />Continuar com Google</button>
                <div className="my-5 flex items-center gap-3 text-[14px] text-[var(--mute)] before:h-px before:flex-1 before:bg-[var(--line2)] after:h-px after:flex-1 after:bg-[var(--line2)]">ou com senha</div></>}
              <form noValidate onSubmit={entrar}>
                <label htmlFor="l-e" className="mb-2 block text-[14px]">E-mail</label>
                <input id="l-e" type="email" name="email" autoComplete="username" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} className="campo !bg-[var(--panel)]" />
                <label htmlFor="l-s" className="mb-2 mt-5 block text-[14px]">Senha</label>
                <div className="relative"><input id="l-s" type={ver ? "text" : "password"} name="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} className="campo !bg-[var(--panel)] !pr-24" /><button type="button" aria-label={ver ? "Ocultar a senha" : "Mostrar a senha"} onClick={() => setVer(!ver)} className="absolute right-1 top-[3px] h-11 px-3 text-[14px] font-semibold text-[var(--marca)]">{ver ? "Ocultar" : "Mostrar"}</button></div>
                <div className="flex justify-end"><button type="button" aria-expanded={ajuda} onClick={() => setAjuda(!ajuda)} className={lk + " text-[14px]"}>Esqueci minha senha</button></div>
                {ajuda && <p role="status" className="mb-3 rounded-2xl bg-[var(--soft)] px-4 py-3 text-[14px]">Peça a um Master ou Admin. Ele define uma senha nova para você em Acessos.</p>}
                {p.erro && <p role="alert" className="mb-3 text-[14px] font-semibold text-[var(--bad)]">{p.erro}</p>}
                <BotaoProgresso p={p} className="mt-2" cor="bg-[var(--fg)] text-[var(--bg)] hover:opacity-90">Entrar</BotaoProgresso>
              </form>
              <p className="mt-6 text-[var(--mute)]">Ainda não tem conta? <button type="button" onClick={() => usarDemo(true)} className={lk}>Ver demonstração</button></p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
export default SignIn1;
