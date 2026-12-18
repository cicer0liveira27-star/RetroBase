import { useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { Check, Copy, Pencil, Trash2, UserPlus } from "lucide-react";
import type { TelaP } from "@/App";
import { Abas, Desliza } from "@/components/ui/abas-deslizantes";
import { Avatar } from "@/components/ui/avatar";
import { BotaoProgresso, useProgresso } from "@/components/ui/botao-progresso";
import { BuscaLupa } from "@/components/ui/busca-lupa";
import { Janela } from "@/components/ui/janela";
import { api } from "@/lib/api";
import { CATS, PAPEIS, cat, podeDar, type Acesso, type CatId, type Papel, type Pedido } from "@/lib/tipos";
import { cn, dataBr, plural, semAcento } from "@/lib/utils";

interface Jan { a?: Acesso; tira?: boolean; pedido?: Pedido }
const AB = ["todos", "master", "admin", "comissao", "pessoa"] as const;
export function Acessos({ eu, dados, avisar, recarregar }: TelaP) {
  const [aba, setAba] = useState<(typeof AB)[number]>("todos"), [q, setQ] = useState(""), [jan, setJan] = useState<Jan | null>(null);
  const [rec, setRec] = useState(""), pedidos = (dados?.pedidos ?? []).filter((x) => !x.recusado);
  const s = useRef(0), dar = podeDar(eu), b = semAcento(q);
  const l = (dados?.acessos ?? []).filter((a) => (aba === "todos" || a.papel === aba) && (!b || semAcento(a.nome + " " + a.email + " " + a.tipo).includes(b))).sort((x, y) => AB.indexOf(x.papel) - AB.indexOf(y.papel) || x.nome.localeCompare(y.nome, "pt-BR"));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><h1>Quem tem <i>acesso</i></h1><button type="button" className="bt max-sm:w-full" onClick={() => setJan({})}><UserPlus strokeWidth={1.9} />Liberar acesso</button></div>
      {pedidos.length > 0 && <section className="painel mb-5"><h2>Pedidos de acesso</h2><p className="mt-1 text-[14px] text-[var(--mute)]">Confirme com a pessoa antes de liberar: qualquer um pode digitar um nome.</p>
        <ul className="mt-3 grid grid-cols-1">{pedidos.map((x) => <li key={x.email} className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] py-3 first:border-0 last:pb-0"><Avatar nome={x.nome} className="h-11 w-11 rounded-full text-sm" /><div className="min-w-0 flex-1 basis-[150px]"><b className="block font-semibold [overflow-wrap:anywhere]">{x.nome}</b><span className="block text-[13.5px] text-[var(--mute)] [overflow-wrap:anywhere]">{x.email}</span></div><div className="flex gap-2"><button type="button" className="bt linha sm" disabled={rec === x.email} aria-label={"Recusar " + x.nome} onClick={async () => { setRec(x.email); try { await api.recusarPedido(x.email); await recarregar(); avisar(`Pedido de ${x.nome} recusado`); } catch (e) { avisar((e as Error).message); } setRec(""); }}>Recusar</button><button type="button" className="bt sm" aria-label={"Liberar " + x.nome} onClick={() => setJan({ pedido: x })}>Liberar</button></div></li>)}</ul></section>}
      <div className="mb-4 flex items-center gap-2.5"><Abas rotulo="Perfis" ops={AB.map((k) => ({ id: k, nome: k === "todos" ? "Todos" : PAPEIS[k].plural }))} valor={aba} trocar={(v) => { s.current = Math.sign(AB.indexOf(v) - AB.indexOf(aba)); setAba(v); }} /><div className="ml-auto flex flex-none"><BuscaLupa valor={q} trocar={setQ} rotulo="Buscar pessoa" largura={220} /></div></div>
      <Desliza chave={aba} sentido={s.current}>
        <p className="mb-4 text-[var(--mute)]">{aba === "todos" ? (dados ? plural(l.length, "pessoa com acesso", "pessoas com acesso") : "Carregando") : PAPEIS[aba].faz}</p>
        <ul className="painel !p-2">
          {!dados ? [0, 1, 2, 3].map((i) => <li key={i} className="flex items-center gap-4 p-3.5"><span className="osso h-12 w-12" /><span className="osso h-3.5 w-1/3" /></li>) : l.map((a, i) => (
            <motion.li key={a.email} initial={{ opacity: 0, filter: "blur(6px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ delay: i * 0.03 }} className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl p-3 [&+li]:border-t [&+li]:border-[var(--line)]">
              <Avatar nome={a.nome} foto={a.fotoUrl} className="h-12 w-12 rounded-full" />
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

function Form({ jan: { a, tira, pedido }, eu, dar, fechar, feito, recarregar }: { jan: Jan; eu: Acesso; dar: Papel[]; fechar: () => void; feito: (t: string) => void; recarregar: () => Promise<void> }) {
  const [nome, setNome] = useState(a?.nome ?? pedido?.nome ?? ""), [email, setEmail] = useState(a?.email ?? pedido?.email ?? ""), [papel, setPapel] = useState<Papel>(a?.papel ?? "comissao"), [senha, setSenha] = useState("");
  const lista = PAPEIS[papel].tipos, [tipo, setTipo] = useState(a?.tipo ?? ""), [livre, setLivre] = useState(!!a?.tipo && !PAPEIS[a.papel].tipos.includes(a.tipo));
  const [cs, setCs] = useState<CatId[]>(a?.categorias ?? []), p = useProgresso(), restr = papel === "comissao" || papel === "pessoa", preso = p.fase !== "parado";
  const [como, setComo] = useState<"nada" | "link" | "senha">(a || pedido ? "nada" : "link"), [link, setLink] = useState(""), [copiou, setCopiou] = useState(false);
  const eumesmo = a?.email === eu.email;
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const em = email.trim().toLowerCase(), n = nome.trim();
    if (!tira) {
      if (!n) return p.setErro("Escreva o nome da pessoa.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) && !(api.demo && (a || pedido))) return p.setErro("Digite um e-mail válido.");
      if (restr && !tipo.trim()) return p.setErro(papel === "pessoa" ? "Escolha o tipo de pessoa." : "Escolha a função na comissão.");
      if (como === "senha" && senha.length < 8) return p.setErro("A senha precisa de pelo menos 8 caracteres.");
    }
    let cod: string | undefined;
    void p.rodar(async () => { if (tira) await api.excluirAcesso(a!.email); else cod = await api.salvarAcesso({ nome: n, email: em, papel, tipo: restr ? tipo.trim() : "", categorias: restr ? cs : [], entrou: a?.entrou ?? null }, !a, { aprovar: !!pedido || undefined, convite: como === "link" || undefined, senha: como === "senha" ? senha : undefined }); await recarregar(); }, () => cod ? setLink(`${location.origin}/#convite-${cod}`) : feito(tira ? `${a!.nome} não tem mais acesso` : a ? "Acesso atualizado" : `${n} já pode entrar`));
  };
  if (link) {
    const msg = `Olá, ${nome.trim().split(" ")[0]}! Este é o seu acesso ao RetrôBase. Abra o link e crie a sua senha: ${link}`;
    return (
      <Janela titulo="Link de convite" sub={`Envie só para ${nome.trim()}. Vale por 7 dias e funciona uma vez.`} fechar={() => feito("Acesso salvo")}>
        <div className="grid gap-4 p-6">
          <textarea readOnly aria-label="Link de convite" className="campo !min-h-[84px] text-[15px] [overflow-wrap:anywhere]" value={link} onFocus={(e) => e.target.select()} />
          <div className="flex flex-wrap gap-2"><button type="button" className="bt" onClick={async () => { try { await navigator.clipboard.writeText(link); setCopiou(true); } catch { (document.querySelector("dialog textarea") as HTMLTextAreaElement).select(); } }}>{copiou ? <Check /> : <Copy />}{copiou ? "Link copiado" : "Copiar link"}</button><a className="bt linha" target="_blank" rel="noreferrer" href={"https://wa.me/?text=" + encodeURIComponent(msg)}>Enviar no WhatsApp</a></div>
        </div>
      </Janela>
    );
  }
  return (
    <Janela titulo={tira ? `Remover o acesso de ${a!.nome}?` : a ? "Editar acesso" : "Liberar acesso"} sub={tira ? "A pessoa deixa de ver e mexer nos atletas. O que ela já fez continua registrado." : undefined} fechar={fechar} presa={preso}>
      <form noValidate onSubmit={enviar}>
        {!tira && <fieldset disabled={preso} className="grid gap-5 p-6">
          <div><label className="rot" htmlFor="a-n">Nome</label><input id="a-n" className="campo" maxLength={80} autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} /></div>
          {a || pedido ? <p className="text-[var(--mute)]">Entra com {email}</p> : <div><label className="rot" htmlFor="a-e">E-mail</label><input id="a-e" type="email" className="campo" autoComplete="off" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} /></div>}
          {!eumesmo && !pedido && <fieldset><legend className="rot">{a ? "Senha" : "Como a pessoa entra"}</legend><div className="flex flex-wrap gap-2">{([...(a ? [["nada", "Não mudar"]] : []), ["link", "Link de convite"], ["senha", "Eu defino a senha"]] as ["nada" | "link" | "senha", string][]).map(([k, n]) => <button key={k} type="button" className="chip" aria-pressed={como === k} onClick={() => setComo(k)}>{n}</button>)}</div>
            {como === "senha" ? <input type="text" className="campo mt-2.5" aria-label="Senha" placeholder="Pelo menos 8 caracteres" autoComplete="off" autoCapitalize="none" spellCheck={false} value={senha} onChange={(e) => setSenha(e.target.value)} /> : como === "link" && <p className="mt-2 text-[14px] text-[var(--mute)]">{a ? "Gera um link para criar outra senha." : "Você recebe um link para enviar, e a pessoa cria a própria senha."}</p>}</fieldset>}
          {!eumesmo && <fieldset><legend className="rot">Perfil de acesso</legend><div className="flex flex-wrap gap-2">{dar.map((k) => <button key={k} type="button" className="chip" aria-pressed={papel === k} onClick={() => { setPapel(k); setTipo(""); setLivre(false); }}>{PAPEIS[k].nome}</button>)}</div><p className="mt-2 text-[14px] text-[var(--mute)]">{PAPEIS[papel].faz}</p></fieldset>}
          {restr && <fieldset><legend className="rot">{papel === "pessoa" ? "Tipo de pessoa" : "Função"}</legend><div className="flex flex-wrap gap-2">{lista.map((x) => <button key={x} type="button" className="chip" aria-pressed={!livre && tipo === x} onClick={() => { setTipo(x); setLivre(false); }}>{x}</button>)}<button type="button" className="chip" aria-pressed={livre} onClick={() => { setLivre(true); setTipo(""); }}>Outro</button></div>{livre && <input autoFocus className="campo mt-2.5" maxLength={40} placeholder="Escreva o tipo" aria-label="Outro tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} />}</fieldset>}
          {restr && <fieldset><legend className="rot">Categorias</legend><div className="flex flex-wrap gap-2"><button type="button" className="chip" aria-pressed={!cs.length} onClick={() => setCs([])}>Todas</button>{CATS.map((c) => <button key={c.id} type="button" className="chip" aria-pressed={cs.includes(c.id)} onClick={() => setCs(cs.includes(c.id) ? cs.filter((x) => x !== c.id) : [...cs, c.id])}>{c.nome}</button>)}</div></fieldset>}
        </fieldset>}
        <div className="sticky bottom-0 bg-[var(--panel)] px-6 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">{p.erro && <p role="alert" className="erro mb-2 !mt-0">{p.erro}</p>}<div className="flex items-center gap-2"><button type="button" className="bt linha !min-h-[50px]" disabled={preso} onClick={fechar}>Cancelar</button><BotaoProgresso p={p} className="flex-1">{tira ? "Remover acesso" : a ? "Salvar alterações" : "Liberar acesso"}</BotaoProgresso></div></div>
      </form>
    </Janela>
  );
}
