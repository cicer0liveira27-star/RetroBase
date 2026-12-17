import { useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Pencil, Trash2, UserPlus } from "lucide-react";
import type { TelaP } from "@/App";
import { Abas, Desliza } from "@/components/ui/abas-deslizantes";
import { Avatar } from "@/components/ui/avatar";
import { BotaoProgresso, useProgresso } from "@/components/ui/botao-progresso";
import { BuscaLupa } from "@/components/ui/busca-lupa";
import { Janela } from "@/components/ui/janela";
import { api } from "@/lib/api";
import { CATS, PAPEIS, cat, podeDar, type Acesso, type CatId, type Papel } from "@/lib/tipos";
import { cn, dataBr, plural, semAcento } from "@/lib/utils";

const AB = ["todos", "master", "admin", "comissao", "pessoa"] as const;
export function Acessos({ eu, dados, avisar, recarregar }: TelaP) {
  const [aba, setAba] = useState<(typeof AB)[number]>("todos"), [q, setQ] = useState(""), [jan, setJan] = useState<{ a?: Acesso; tira?: boolean } | null>(null);
  const s = useRef(0), dar = podeDar(eu), b = semAcento(q);
  const l = (dados?.acessos ?? []).filter((a) => (aba === "todos" || a.papel === aba) && (!b || semAcento(a.nome + " " + a.email + " " + a.tipo).includes(b))).sort((x, y) => AB.indexOf(x.papel) - AB.indexOf(y.papel) || x.nome.localeCompare(y.nome, "pt-BR"));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><h1>Quem tem <i>acesso</i></h1><button type="button" className="bt max-sm:w-full" onClick={() => setJan({})}><UserPlus strokeWidth={1.9} />Liberar acesso</button></div>
      <div className="mb-4 flex items-center gap-2.5"><Abas rotulo="Perfis" ops={AB.map((k) => ({ id: k, nome: k === "todos" ? "Todos" : PAPEIS[k].plural }))} valor={aba} trocar={(v) => { s.current = Math.sign(AB.indexOf(v) - AB.indexOf(aba)); setAba(v); }} /><div className="ml-auto flex flex-none"><BuscaLupa valor={q} trocar={setQ} rotulo="Buscar pessoa" largura={220} /></div></div>
      <Desliza chave={aba} sentido={s.current}>
        <p className="mb-4 text-[var(--mute)]">{aba === "todos" ? (dados ? plural(l.length, "pessoa com acesso", "pessoas com acesso") : "Carregando") : PAPEIS[aba].faz}</p>
        <ul className="painel !p-2">
          {!dados ? [0, 1, 2, 3].map((i) => <li key={i} className="flex items-center gap-4 p-3.5"><span className="osso h-12 w-12" /><span className="osso h-3.5 w-1/3" /></li>) : l.map((a, i) => (
            <motion.li key={a.email} initial={{ opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: i * 0.03 }} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl p-3 [&+li]:border-t [&+li]:border-[var(--line)]">
              <Avatar nome={a.nome} className="h-12 w-12 rounded-full" />
              <div className="min-w-0 flex-1 basis-[110px]"><b className="block font-semibold [overflow-wrap:anywhere]">{a.nome}{a.email === eu.email && " (você)"}</b><span className="block text-[13.5px] text-[var(--mute)] [overflow-wrap:anywhere]">{a.email}</span></div>
              <div className="w-[210px] text-[14px] max-sm:order-1 max-sm:w-full max-sm:pl-16"><span className={cn("inline-block rounded-lg px-2.5 py-1 text-[13px] font-bold", a.papel === "master" ? "bg-[var(--ouro)] text-[#171206]" : a.papel === "admin" ? "bg-[var(--fg)] text-[var(--bg)]" : "bg-[var(--panel2)] shadow-[inset_0_0_0_1.5px_var(--line2)]")}>{a.tipo || PAPEIS[a.papel].nome}</span><span className="mt-1 block text-[13px] text-[var(--mute)]">{a.categorias.length ? a.categorias.map((c) => cat(c)?.nome).join(", ") : "Todas as categorias"}</span></div>
              <span className="w-[130px] text-[13px] text-[var(--mute)] max-lg:hidden">{a.entrou ? "Entrou em " + dataBr(a.entrou) : "Ainda não entrou"}</span>
              <div className="flex w-[88px] justify-end">{dar.includes(a.papel) && <><button type="button" aria-label={"Editar o acesso de " + a.nome} className="grid h-11 w-11 place-items-center rounded-full text-[var(--mute)] hover:bg-[var(--panel2)] hover:text-[var(--fg)]" onClick={() => setJan({ a })}><Pencil className="h-[18px] w-[18px]" /></button>{a.email !== eu.email && <button type="button" aria-label={"Remover o acesso de " + a.nome} className="grid h-11 w-11 place-items-center rounded-full text-[var(--mute)] hover:bg-[var(--panel2)] hover:text-[var(--bad)]" onClick={() => setJan({ a, tira: true })}><Trash2 className="h-[18px] w-[18px]" /></button>}</>}</div>
            </motion.li>))}
          {dados && !l.length && <li className="p-6 text-center text-[var(--mute)]">{q ? "Ninguém com essa busca." : "Ninguém com este perfil ainda."}</li>}
        </ul>
      </Desliza>
      {jan && <Form jan={jan} eu={eu} dar={dar} fechar={() => setJan(null)} feito={(t) => { setJan(null); avisar(t); }} recarregar={recarregar} />}
    </>
  );
}

function Form({ jan: { a, tira }, eu, dar, fechar, feito, recarregar }: { jan: { a?: Acesso; tira?: boolean }; eu: Acesso; dar: Papel[]; fechar: () => void; feito: (t: string) => void; recarregar: () => Promise<void> }) {
  const [nome, setNome] = useState(a?.nome ?? ""), [email, setEmail] = useState(a?.email ?? ""), [papel, setPapel] = useState<Papel>(a?.papel ?? "comissao"), [senha, setSenha] = useState("");
  const lista = PAPEIS[papel].tipos, [tipo, setTipo] = useState(a?.tipo ?? ""), [livre, setLivre] = useState(!!a?.tipo && !PAPEIS[a.papel].tipos.includes(a.tipo));
  const [cs, setCs] = useState<CatId[]>(a?.categorias ?? []), p = useProgresso(), restr = papel === "comissao" || papel === "pessoa", preso = p.fase !== "parado";
  const eumesmo = a?.email === eu.email;
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const em = email.trim().toLowerCase(), n = nome.trim();
    if (!tira) {
      if (!n) return p.setErro("Escreva o nome da pessoa.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) && !(api.demo && a)) return p.setErro("Digite um e-mail válido.");
      if (restr && !tipo.trim()) return p.setErro(papel === "pessoa" ? "Escolha o tipo de pessoa." : "Escolha a função na comissão.");
      if ((!a || senha) && senha.length < 8) return p.setErro("A senha precisa de pelo menos 8 caracteres.");
    }
    void p.rodar(async () => { if (tira) await api.excluirAcesso(a!.email); else await api.salvarAcesso({ nome: n, email: em, papel, tipo: restr ? tipo.trim() : "", categorias: restr ? cs : [], entrou: a?.entrou ?? null }, !a, senha || undefined); await recarregar(); }, () => feito(tira ? `${a!.nome} não tem mais acesso` : a ? "Acesso atualizado" : `${n} já pode entrar`));
  };
  return (
    <Janela titulo={tira ? `Remover o acesso de ${a!.nome}?` : a ? "Editar acesso" : "Liberar acesso"} sub={tira ? "A pessoa deixa de ver e mexer nos atletas. O que ela já fez continua registrado." : undefined} fechar={fechar} presa={preso}>
      <form noValidate onSubmit={enviar}>
        {!tira && <fieldset disabled={preso} className="grid gap-5 p-6">
          <div><label className="rot" htmlFor="a-n">Nome</label><input id="a-n" className="campo" maxLength={80} autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
          {a ? <p className="text-[var(--mute)]">Entra com {a.email}</p> : <div><label className="rot" htmlFor="a-e">E-mail</label><input id="a-e" type="email" className="campo" autoComplete="off" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} /></div>}
          {!eumesmo && <div><label className="rot" htmlFor="a-s">{a ? "Nova senha (só se for trocar)" : "Senha inicial"}</label><input id="a-s" type="text" className="campo" autoComplete="off" autoCapitalize="none" spellCheck={false} value={senha} onChange={(e) => setSenha(e.target.value)} /><p className="mt-1.5 text-[13px] text-[var(--mute)]">Passe à pessoa. Ela pode trocar em Minha conta.</p></div>}
          {!eumesmo && <fieldset><legend className="rot">Perfil de acesso</legend><div className="flex flex-wrap gap-2">{dar.map((k) => <button key={k} type="button" className="chip" aria-pressed={papel === k} onClick={() => { setPapel(k); setTipo(""); setLivre(false); }}>{PAPEIS[k].nome}</button>)}</div><p className="mt-2 text-[14px] text-[var(--mute)]">{PAPEIS[papel].faz}</p></fieldset>}
          {restr && <fieldset><legend className="rot">{papel === "pessoa" ? "Tipo de pessoa" : "Função"}</legend><div className="flex flex-wrap gap-2">{lista.map((x) => <button key={x} type="button" className="chip" aria-pressed={!livre && tipo === x} onClick={() => { setTipo(x); setLivre(false); }}>{x}</button>)}<button type="button" className="chip" aria-pressed={livre} onClick={() => { setLivre(true); setTipo(""); }}>Outro</button></div>{livre && <input autoFocus className="campo mt-2.5" maxLength={40} placeholder="Escreva o tipo" aria-label="Outro tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} />}</fieldset>}
          {restr && <fieldset><legend className="rot">Categorias</legend><div className="flex flex-wrap gap-2"><button type="button" className="chip" aria-pressed={!cs.length} onClick={() => setCs([])}>Todas</button>{CATS.map((c) => <button key={c.id} type="button" className="chip" aria-pressed={cs.includes(c.id)} onClick={() => setCs(cs.includes(c.id) ? cs.filter((x) => x !== c.id) : [...cs, c.id])}>{c.nome}</button>)}</div></fieldset>}
        </fieldset>}
        <div className="sticky bottom-0 bg-[var(--panel)] px-6 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">{p.erro && <p role="alert" className="erro mb-2 !mt-0">{p.erro}</p>}<div className="flex items-center gap-2"><button type="button" className="bt linha !min-h-[50px]" disabled={preso} onClick={fechar}>Cancelar</button><BotaoProgresso p={p} className="flex-1">{tira ? "Remover acesso" : a ? "Salvar alterações" : "Liberar acesso"}</BotaoProgresso></div></div>
      </form>
    </Janela>
  );
}
