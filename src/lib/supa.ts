import { createClient } from "@supabase/supabase-js";
import type { Api } from "./api";
import type { Acesso, Atleta, Pedido } from "./tipos";

const ERROS: [RegExp, string][] = [
  [/invalid login|invalid.*credential/i, "E-mail ou senha incorretos."],
  [/not confirmed/i, "Este login ainda não foi liberado. Peça a um Master ou Admin."],
  [/password.*(least|short|weak)|weak.*password/i, "A senha é fraca. Use pelo menos 8 caracteres."],
  [/different from the old/i, "A senha nova precisa ser diferente da atual."],
  [/rate|too many|security purposes/i, "Muitas tentativas. Aguarde um pouco e tente de novo."],
  [/ja_tem_conta/, "Este e-mail já tem conta ou já foi liberado. Use Entrar, ou peça o link de convite a um Master."],
  [/convite_vencido/, "Este convite não vale mais. Peça um link novo a um Master ou Admin."],
  [/sem_conta/, "Esta pessoa ainda não criou a conta. Envie um convite."],
  [/duplicate key/i, "Este e-mail já tem acesso."],
  [/row-level|permission denied|no rows|0 rows|multiple \(or no\)/i, "Seu perfil não permite esta ação."],
  [/ultimo_master/i, "Precisa existir pelo menos um Master."],
  [/schema cache|does not exist/i, "O banco ainda não foi preparado: falta rodar o arquivo schema.sql no Supabase."],
  [/fetch|network/i, "Sem conexão com o banco. Confira a internet."],
];
const falha = (m: string) => new Error(ERROS.find(([r]) => r.test(m))?.[1] ?? "Não deu para concluir: " + m);

export function criar(url: string, chave: string): Api {
  const s = createClient(url, chave);
  async function q<R extends { data: unknown; error: { message: string } | null }>(p: PromiseLike<R>): Promise<NonNullable<R["data"]>> {
    const { data, error } = await p;
    if (error) throw falha(error.message);
    return data as NonNullable<R["data"]>;
  }
  /** O banco devolve no máximo 1000 linhas por vez. */
  async function tudo<T>(tabela: string, ordem: string): Promise<T[]> {
    const r: T[] = [];
    for (let i = 0; ; i += 1000) {
      const l = (await q(s.from(tabela).select("*").order(ordem).order(tabela === "acessos" ? "nome" : "id").range(i, i + 999))) as T[];
      r.push(...l);
      if (l.length < 1000) return r;
    }
  }
  async function funcao<T>(nome: string, body: object): Promise<T> {
    const { data, error } = await s.functions.invoke(nome, { body });
    if (error) {
      const c = await (error.context as Response | undefined)?.json?.().catch(() => null);
      throw falha(c?.erro ?? error.message);
    }
    if (data?.erro) throw falha(data.erro);
    return data as T;
  }
  return {
    demo: false,
    async google() {
      try { return !!(await (await fetch(url + "/auth/v1/settings", { headers: { apikey: chave } })).json()).external?.google; } catch { return false; }
    },
    async sessao() {
      const { data } = await s.auth.getSession();
      if (!data.session) return null;
      /* Sessão encerrada no servidor (por exemplo, quando todos são deslogados) não vale mais aqui. */
      const viva = await s.auth.getUser();
      if (viva.error && [401, 403].includes(viva.error.status ?? 0)) { await s.auth.signOut({ scope: "local" }); return null; }
      const r = await q(s.rpc("registrar_entrada")) as Acesso[];
      if (r[0]) return { ...r[0], fotoUrl: r[0].foto ? (await s.storage.from("fotos").createSignedUrl(r[0].foto, 43200)).data?.signedUrl : undefined };
      const u = data.session.user;
      const recusado = (await s.rpc("pedir_acesso", { p_nome: u.user_metadata?.nome ?? u.user_metadata?.full_name ?? "" }));
      if (recusado.error) throw falha(recusado.error.message);
      return { espera: true as const, email: u.email ?? "", recusado: !!recusado.data };
    },
    aoTrocarSessao(f) {
      const { data } = s.auth.onAuthStateChange((ev) => {
        if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") setTimeout(f, 0);
      });
      return () => data.subscription.unsubscribe();
    },
    aoMudarDados(f) {
      let t: ReturnType<typeof setTimeout>;
      const avisa = () => { clearTimeout(t); t = setTimeout(f, 250); };
      const c = s.channel("garra");
      for (const table of ["atletas", "dispensas", "anotacoes", "acessos", "pedidos"]) c.on("postgres_changes", { event: "*", schema: "public", table }, avisa);
      c.subscribe();
      const volta = () => { if (!document.hidden) avisa(); };
      document.addEventListener("visibilitychange", volta);
      return () => { clearTimeout(t); document.removeEventListener("visibilitychange", volta); void s.removeChannel(c); };
    },
    async entrar(email, password) { await q(s.auth.signInWithPassword({ email, password })); },
    async criarConta(nome, email, senha) { await funcao("conta", { nome, email, senha }); await q(s.auth.signInWithPassword({ email, password: senha })); },
    async verConvite(convite) { return funcao("conta", { convite, ver: true }); },
    async aceitarConvite(convite, senha) {
      const { email } = await funcao<{ email: string }>("conta", { convite, senha });
      await q(s.auth.signInWithPassword({ email, password: senha }));
    },
    async entrarDemo() {},
    async entrarGoogle() { await q(s.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin } })); },
    async trocarSenha(password) { await q(s.auth.updateUser({ password })); },
    async salvarFoto(foto) {
      const { data } = await s.auth.getSession(), id = data.session?.user.id;
      if (!id) throw new Error("Sua sessão terminou. Entre de novo.");
      const { data: velhas } = await s.storage.from("fotos").list("perfil/" + id);
      const novo = `perfil/${id}/${Date.now()}.jpg`;
      await q(s.storage.from("fotos").upload(novo, foto, { contentType: "image/jpeg", cacheControl: "31536000" }));
      const { error } = await s.rpc("salvar_foto", { p_foto: novo });
      if (error) { await s.storage.from("fotos").remove([novo]); throw falha(error.message); }
      if (velhas?.length) await s.storage.from("fotos").remove(velhas.map((x) => `perfil/${id}/${x.name}`));
    },
    async sair() { await s.auth.signOut(); },
    async carregar() {
      const [atletas, dispensas, anotacoes, acessos, movimentos, pedidos] = await Promise.all([
        tudo<Atleta>("atletas", "nome"), tudo<any>("dispensas", "criado"), tudo<any>("anotacoes", "criado"), tudo<Acesso>("acessos", "papel"),
        q(s.from("movimentos").select("*").order("quando", { ascending: false }).limit(12)) as Promise<any[]>,
        q(s.from("pedidos").select("*").eq("recusado", false).order("criado").limit(200)) as Promise<Pedido[]>,
      ]);
      const fotos = [...atletas, ...acessos].flatMap((a) => (a.foto ? [a.foto] : []));
      const links = new Map<string, string>();
      for (let i = 0; i < fotos.length; i += 200) {
        const { data } = await s.storage.from("fotos").createSignedUrls(fotos.slice(i, i + 200), 43200);
        data?.forEach((x) => x.path && x.signedUrl && links.set(x.path, x.signedUrl));
      }
      return { atletas: atletas.map((a) => ({ ...a, fotoUrl: a.foto ? links.get(a.foto) : undefined })), dispensas: dispensas.reverse(), anotacoes: anotacoes.map((n) => ({ ...n, id: String(n.id) })), acessos: acessos.map((a) => ({ ...a, fotoUrl: a.foto ? links.get(a.foto) : undefined })), movimentos, pedidos };
    },
    async salvarAtleta(a, foto) {
      const id = a.id || crypto.randomUUID();
      const l = { nome: a.nome, categoria: a.categoria, posicoes: a.posicoes, status: a.status, bid: a.bid, alojado: a.alojado };
      if (a.id) await q(s.from("atletas").update(l).eq("id", id).select("id").single());
      else await q(s.from("atletas").insert({ id, ...l }).select("id").single());
      if (foto === undefined) return id;
      let novo: string | null = null;
      if (foto) { novo = `${id}/${Date.now()}.jpg`; await q(s.storage.from("fotos").upload(novo, foto, { contentType: "image/jpeg", cacheControl: "31536000" })); }
      await q(s.from("atletas").update({ foto: novo }).eq("id", id).select("id").single());
      if (a.foto) await s.storage.from("fotos").remove([a.foto]);
      return id;
    },
    async anotar(atleta, novas, tiradas) {
      if (tiradas.length) await q(s.from("anotacoes").delete().in("id", tiradas).select("id"));
      if (novas.length) await q(s.from("anotacoes").insert(novas.map((texto) => ({ atleta, texto }))).select("id"));
    },
    async dispensar(id, motivo) { const { error } = await s.rpc("dispensar", { p_id: id, p_motivo: motivo }); if (error) throw falha(error.message); },
    async excluirAtleta(id) {
      const { data } = await s.storage.from("fotos").list(id);
      if (data?.length) await s.storage.from("fotos").remove(data.map((x) => `${id}/${x.name}`));
      await q(s.from("atletas").delete().eq("id", id).select("id").single());
    },
    async salvarAcesso(a, novo, entrada) {
      const { entrou: _, foto: _f, fotoUrl: _u, ...acesso } = a;
      return (await funcao<{ convite?: string }>("acesso", { acesso, novo, ...entrada })).convite;
    },
    async recusarPedido(email) { await q(s.from("pedidos").update({ recusado: true }).eq("email", email).select("email").single()); },
    async excluirAcesso(email) { const { data } = await s.from("acessos").select("foto").eq("email", email).maybeSingle(); if (data?.foto) await s.storage.from("fotos").remove([data.foto]); await q(s.from("acessos").delete().eq("email", email).select("email").single()); },
  };
}
