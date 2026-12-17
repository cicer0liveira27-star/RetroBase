import { useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { motion } from "motion/react";
import { api, temBanco, usarDemo } from "@/lib/api";
import { PAPEIS, type Papel } from "@/lib/tipos";
import { BotaoProgresso, useProgresso } from "./botao-progresso";
import { Marca } from "../Marca";
import { Tema } from "./tema";

const campo = "w-full rounded-xl bg-black/[.06] px-5 py-3.5 text-base text-[var(--fg)] placeholder:text-[var(--mute)] focus:outline-none focus:ring-2 focus:ring-[var(--ouro)] dark:bg-white/10";

export function SignIn1({ aviso }: { aviso?: string }) {
  const [email, setEmail] = useState(""), [senha, setSenha] = useState(""), [ver, setVer] = useState(false);
  const p = useProgresso();
  const entrar = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return p.setErro("Digite um e-mail válido.");
    if (!senha) return p.setErro("Digite sua senha.");
    void p.rodar(() => api.entrar(email.trim().toLowerCase(), senha));
  };
  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden px-4 pb-10 pt-24">
      <Marca className="pointer-events-none absolute -right-[12%] bottom-[-6%] w-[min(1050px,150vw)] text-[var(--fg)] opacity-[.07]" />
      <div className="absolute right-4 top-[max(16px,env(safe-area-inset-top))] z-20"><Tema /></div>
      <motion.div initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 flex w-full max-w-sm flex-col items-center rounded-3xl bg-[color-mix(in_srgb,var(--panel)_84%,transparent)] p-8 shadow-[0_40px_90px_-30px_#0009,inset_0_0_0_1px_var(--line)] backdrop-blur-md">
        <Marca className="mb-4 mt-1 h-[88px] w-auto" />
        <h1 className="mb-7 !text-[34px] !font-extrabold">Retrô Base</h1>
        {aviso && <p role="alert" className="mb-4 w-full rounded-xl bg-[var(--soft)] px-4 py-3 text-sm">{aviso}</p>}
        {api.demo ? (
          <div className="flex w-full flex-col gap-2.5">
            <p className="mb-1 text-center text-[var(--mute)]">Demonstração com atletas fictícios. Escolha com qual perfil quer entrar.</p>
            {(Object.keys(PAPEIS) as Papel[]).map((k) => (
              <button key={k} type="button" onClick={() => api.entrarDemo(k)} className="rounded-2xl bg-black/[.05] px-5 py-3 text-left hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20">
                <b className="block font-bold">{PAPEIS[k].nome}</b><span className="block text-[13px] leading-snug text-[var(--mute)]">{PAPEIS[k].faz}</span>
              </button>
            ))}
            {temBanco && <button type="button" onClick={() => usarDemo(false)} className="mt-1 min-h-11 font-semibold text-[var(--marca)]">Entrar com a minha conta</button>}
          </div>
        ) : (
          <>
            <form noValidate onSubmit={entrar} className="flex w-full flex-col gap-3">
              <input type="email" name="email" autoComplete="username" autoCapitalize="none" placeholder="E-mail" aria-label="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} className={campo} />
              <div className="relative">
                <input type={ver ? "text" : "password"} name="password" autoComplete="current-password" placeholder="Senha" aria-label="Senha" value={senha} onChange={(e) => setSenha(e.target.value)} className={campo + " pr-14"} />
                <button type="button" aria-label={ver ? "Ocultar a senha" : "Mostrar a senha"} onClick={() => setVer(!ver)} className="absolute right-1 top-1 grid h-11 w-11 place-items-center rounded-full text-[var(--mute)]">{ver ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
              </div>
              {p.erro && <p role="alert" className="text-sm font-semibold text-[var(--bad)]">{p.erro}</p>}
              <hr className="my-1 border-[var(--line)]" />
              <BotaoProgresso p={p}>Entrar</BotaoProgresso>
            </form>
            {api.google && <button type="button" onClick={() => api.entrarGoogle().catch((e) => p.setErro(e.message))} className="mt-3 min-h-[50px] w-full rounded-full font-semibold shadow-[inset_0_0_0_1.5px_var(--line2)] hover:bg-[var(--panel2)]">Continuar com Google</button>}
            <p className="mt-5 text-center text-[13.5px] leading-snug text-[var(--mute)]">Sem acesso ou esqueceu a senha? Peça a um Master ou Admin.</p>
            <button type="button" onClick={() => usarDemo(true)} className="mt-1 min-h-11 text-[14px] font-semibold text-[var(--marca)]">Ver a demonstração</button>
          </>
        )}
      </motion.div>
    </div>
  );
}
export default SignIn1;
