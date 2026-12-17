import { useState } from "react";
import { LogOut } from "lucide-react";
import type { TelaP } from "@/App";
import { Avatar } from "@/components/ui/avatar";
import { BotaoProgresso, useProgresso } from "@/components/ui/botao-progresso";
import { api } from "@/lib/api";
import { PAPEIS, catsDe } from "@/lib/tipos";

export function Conta({ eu, avisar }: TelaP) {
  const [s, setS] = useState(""), [s2, setS2] = useState(""), p = useProgresso();
  return (
    <>
      <h1 className="mb-6">Minha <i>conta</i></h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="painel flex flex-col gap-5">
          <div className="flex items-center gap-4"><Avatar nome={eu.nome} className="h-20 w-20 rounded-[22px] text-2xl" /><div className="min-w-0"><h2 className="!text-[22px]">{eu.nome}</h2><p className="text-[var(--mute)] [overflow-wrap:anywhere]">{eu.email}</p></div></div>
          <div><b className="font-bold">{PAPEIS[eu.papel].nome}{eu.tipo && `, ${eu.tipo}`}</b><p className="mt-1 text-[var(--mute)]">{PAPEIS[eu.papel].faz}</p></div>
          <p className="text-[var(--mute)]">Categorias: {catsDe(eu).map((c) => c.nome).join(", ")}</p>
          <button type="button" className="bt linha mt-auto self-start" onClick={() => { location.hash = ""; void api.sair(); }}><LogOut strokeWidth={1.9} />Sair</button>
        </section>
        <section className="painel"><h2>Trocar senha</h2>
          <form noValidate className="mt-4 grid gap-4" onSubmit={(e) => { e.preventDefault(); if (s.length < 8) return p.setErro("Use pelo menos 8 caracteres."); if (s !== s2) return p.setErro("As duas senhas precisam ser iguais."); void p.rodar(() => api.trocarSenha(s), () => { setS(""); setS2(""); avisar("Senha trocada"); }); }}>
            <div><label className="rot" htmlFor="s1">Senha nova</label><input id="s1" type="password" autoComplete="new-password" className="campo" value={s} onChange={(e) => setS(e.target.value)} /></div>
            <div><label className="rot" htmlFor="s2">Repita a senha nova</label><input id="s2" type="password" autoComplete="new-password" className="campo" value={s2} onChange={(e) => setS2(e.target.value)} /></div>
            {p.erro && <p role="alert" className="erro !mt-0">{p.erro}</p>}
            <BotaoProgresso p={p}>Trocar senha</BotaoProgresso>
          </form>
        </section>
      </div>
    </>
  );
}
