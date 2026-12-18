import type { Api } from "./api";
import { paraTexto } from "./foto";
import { CATS, PAPEIS, cat, type Acesso, type Atleta, type Dados, type Papel } from "./tipos";
import { esperar, hoje } from "./utils";

/* Demonstração: dados fictícios guardados só neste navegador, sem login de verdade. */
const CH = "garra.demo.v1", CS = "garra.demo.perfil";
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const le = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };

function semente(): Dados {
  const N = "Kauã,Davi,Ryan,Enzo,João Vitor,Pedro Lucas,Wesley,Arthur,Cauê,Samuel,Murilo,Igor,Breno,Nathan,Caio,Luan,Erick,Vinícius,Thiago,Yuri,Matheus,Otávio,Gustavo,Rafael,Heitor,Danilo,Jonas,Felipe,Ruan,Alisson".split(",");
  const S = "Menezes,Tavares,Queiroz,Barreto,Lacerda,Monteiro,Sampaio,Peixoto,Bezerra,Falcão,Galvão,Siqueira,Amorim,Vasconcelos,Brandão,Paiva,Correia,Leal,Nogueira,Dantas,Lins".split(",");
  const P = [["Goleiro"], ["Zagueiro"], ["Volante", "Meia"], ["Lateral Direito"], ["Extremo"], ["Atacante"], ["Meia"], ["Lateral Esquerdo", "Extremo"], ["Zagueiro", "Volante"], ["Atacante", "Extremo"], ["Volante"]];
  const M = ["Boa técnica, mas com dificuldade na recomposição defensiva. Três treinos observados.", "Chegou sem ritmo de jogo e cansou no segundo treino.", "Dificuldade no passe sob pressão. Orientado a voltar no próximo período de testes.", "Já temos três atletas da mesma idade na posição."];
  const d: Dados = { pedidos: [{ email: "rafaela@demo", nome: "Rafaela Dantas", recusado: false, criado: new Date().toISOString() }], atletas: [], dispensas: [], anotacoes: [], movimentos: [], acessos: [
    { email: "master@demo", nome: "Master da demonstração", papel: "master", tipo: "", categorias: [], entrou: hoje() },
    { email: "admin@demo", nome: "Admin da demonstração", papel: "admin", tipo: "", categorias: [], entrou: hoje() },
    { email: "comissao@demo", nome: "Treinador da demonstração", papel: "comissao", tipo: "Treinador", categorias: ["sub-15", "sub-17"], entrou: hoje() },
    { email: "pessoa@demo", nome: "Assistente social da demonstração", papel: "pessoa", tipo: "Assistente social", categorias: [], entrou: null },
  ] };
  let i = 0;
  const por = ([[18, 3, 2], [22, 4, 3], [24, 5, 4], [25, 4, 3], [21, 2, 4]] as const);
  CATS.forEach((c, ci) => (["elenco", "avaliacao", "dispensado"] as const).forEach((status, si) => {
    for (let k = 0; k < por[ci][si]; k++, i++) {
      const el = status === "elenco", id = "ex" + i;
      d.atletas.push({ id, nome: N[(i * 7) % 30] + " " + S[(i * 5 + Math.floor(i / 30)) % 21], categoria: c.id, posicoes: P[(i * 3 + k) % 11], status, bid: el ? (k % 4 === 1 ? "pend" : "ok") : null, alojado: el && c.aloja ? k % 5 < 3 : null, foto: null, entrada: hoje() });
      if (k === 1) d.anotacoes.push({ id: "n" + i, atleta: id, texto: el ? "Falta a cópia da certidão para regularizar o BID. Família avisada." : "Canhoto, boa leitura de jogo. Observar de novo contra adversário mais físico.", por: "Treinador da demonstração", autor: "comissao@demo", criado: new Date(Date.now() - i * 36e5).toISOString() });
      if (si === 2) d.dispensas.push({ id: "d" + i, atleta: id, motivo: M[k % 4], data: hoje(), por: "Treinador da demonstração" });
    }
  }));
  return d;
}

export function criar(): Api {
  let d: Dados;
  try { d = JSON.parse(le(CH) || "null") || semente(); } catch { d = semente(); }
  d.pedidos ??= []; d.anotacoes ??= [];
  const ouvintes = new Set<() => void>(), dados = new Set<() => void>();
  const eu = () => { const p = le(CS) as Papel | null; return (p && PAPEIS[p] && d.acessos.find((a) => a.email === p + "@demo")) || null; };
  const grava = () => {
    try { localStorage.setItem(CH, JSON.stringify(d)); } catch { throw new Error("A memória deste navegador encheu. Na versão com Supabase as fotos ficam no servidor."); }
    dados.forEach((f) => f());
  };
  const muda = async (f: () => void, texto?: string) => {
    await esperar(700);
    const antes = structuredClone(d);
    f();
    if (texto) d.movimentos = [{ id: novoId(), texto, por: eu()?.nome ?? "", quando: new Date().toISOString() }, ...d.movimentos].slice(0, 60);
    try { grava(); } catch (e) { d = antes; throw e; }
  };
  const banco = () => { throw new Error("O banco ainda não foi ligado. Por enquanto, entre pela demonstração."); };
  addEventListener("storage", (e) => { if (e.key === CH && e.newValue) { d = JSON.parse(e.newValue); dados.forEach((f) => f()); } });
  return {
    demo: true, async google() { return false; },
    async sessao() { const a = eu(); return a && { ...a, fotoUrl: a.foto ?? undefined }; },
    aoTrocarSessao(f) { ouvintes.add(f); return () => ouvintes.delete(f); },
    aoMudarDados(f) { dados.add(f); return () => dados.delete(f); },
    async entrar() { await esperar(500); banco(); },
    async criarConta() { await esperar(400); banco(); },
    async verConvite() { return banco(); },
    async aceitarConvite() { banco(); },
    async entrarGoogle() { banco(); },
    async trocarSenha() { await esperar(500); banco(); },
    async salvarFoto(foto) { const f = await paraTexto(foto), e = eu()?.email; await muda(() => { const a = d.acessos.find((x) => x.email === e); if (a) a.foto = f; }); },
    async entrarDemo(p) { localStorage.setItem(CS, p); ouvintes.forEach((f) => f()); },
    async sair() { localStorage.removeItem(CS); ouvintes.forEach((f) => f()); },
    async carregar() {
      await esperar(900);
      const r = structuredClone(d), p = eu();
      const vale = (a: Atleta) => !p?.categorias.length || p.categorias.includes(a.categoria);
      r.atletas = r.atletas.filter((a) => vale(a) && (p?.papel !== "pessoa" || a.status === "elenco")).map((a) => ({ ...a, fotoUrl: a.foto ?? undefined }));
      r.acessos = r.acessos.map((a) => ({ ...a, fotoUrl: a.foto ?? undefined }));
      if (p?.papel !== "master" && p?.papel !== "admin") r.pedidos = [];
      if (p?.papel === "pessoa") { r.dispensas = []; r.anotacoes = []; r.movimentos = []; }
      return r;
    },
    async salvarAtleta(a, foto) {
      const { fotoUrl: _, ...n } = a;
      if (foto) n.foto = await paraTexto(foto); else if (foto === null) n.foto = null;
      const id = a.id || novoId(), v = d.atletas.find((x) => x.id === a.id), c = cat(a.categoria)!.nome;
      await muda(() => { if (v) Object.assign(d.atletas.find((x) => x.id === a.id)!, n); else d.atletas.push({ ...n, id }); },
        !v ? (a.status === "avaliacao" ? `${a.nome} chegou para avaliação no ${c}` : `${a.nome} entrou no ${c}`)
          : v.status !== a.status ? (a.status === "elenco" ? `${a.nome} foi aprovado no ${c}` : `${a.nome} voltou para avaliação no ${c}`)
          : v.categoria !== a.categoria ? `${a.nome} foi para o ${c}` : `${a.nome} teve o cadastro alterado`);
      return id;
    },
    async anotar(atleta, novas, tiradas) {
      if (!novas.length && !tiradas.length) return;
      const e = eu();
      d.anotacoes = [...d.anotacoes.filter((x) => !tiradas.includes(x.id)), ...novas.map((texto) => ({ id: novoId(), atleta, texto, por: e?.nome ?? "", autor: e?.email ?? "", criado: new Date().toISOString() }))];
      grava();
    },
    async dispensar(id, motivo) {
      const a = d.atletas.find((x) => x.id === id)!;
      await muda(() => { d.atletas.find((x) => x.id === id)!.status = "dispensado"; d.dispensas.unshift({ id: novoId(), atleta: id, motivo, data: hoje(), por: eu()?.nome ?? "" }); }, `${a.nome} foi dispensado do ${cat(a.categoria)!.nome}`);
    },
    async excluirAtleta(id) {
      const a = d.atletas.find((x) => x.id === id);
      await muda(() => { d.atletas = d.atletas.filter((x) => x.id !== id); d.dispensas = d.dispensas.filter((x) => x.atleta !== id); d.anotacoes = d.anotacoes.filter((x) => x.atleta !== id); }, `${a?.nome} foi excluído`);
    },
    async salvarAcesso(a: Acesso, novo, entrada) {
      if (novo && d.acessos.some((x) => x.email === a.email)) throw new Error("Este e-mail já tem acesso.");
      await muda(() => { if (novo) d.acessos.push(a); else d.acessos = d.acessos.map((x) => (x.email === a.email ? { ...a, foto: x.foto } : x)); d.pedidos = d.pedidos.filter((x) => x.email !== a.email); });
      return entrada.convite ? "exemplo-da-demonstracao" : undefined;
    },
    async recusarPedido(email) { await muda(() => { d.pedidos = d.pedidos.map((x) => (x.email === email ? { ...x, recusado: true } : x)); }); },
    async excluirAcesso(email) { await muda(() => { d.acessos = d.acessos.filter((x) => x.email !== email); }); },
  };
}
