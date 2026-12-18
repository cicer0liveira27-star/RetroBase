import { criar as criarDemo } from "./demo";
import { criar as criarSupa } from "./supa";
import type { Acesso, Atleta, Dados, Entrada, Espera, Papel } from "./tipos";

/** O que as telas precisam do banco. Há duas versões: Supabase e demonstração. */
export interface Api {
  demo: boolean;
  /** Diz se a entrada com Google está ligada no banco. */
  google(): Promise<boolean>;
  /** null = ninguém entrou; Espera = tem conta, mas ainda não foi liberado. */
  sessao(): Promise<Acesso | Espera | null>;
  aoTrocarSessao(f: () => void): () => void;
  aoMudarDados(f: () => void): () => void;
  entrar(email: string, senha: string): Promise<void>;
  criarConta(nome: string, email: string, senha: string): Promise<void>;
  verConvite(codigo: string): Promise<{ email: string; nome: string }>;
  aceitarConvite(codigo: string, senha: string): Promise<void>;
  entrarDemo(papel: Papel): Promise<void>;
  entrarGoogle(): Promise<void>;
  trocarSenha(nova: string): Promise<void>;
  /** Troca a foto de perfil de quem está logado. */
  salvarFoto(foto: Blob): Promise<void>;
  sair(): Promise<void>;
  carregar(): Promise<Dados>;
  /** foto: Blob troca, null remove, undefined mantém. Devolve o id. */
  salvarAtleta(a: Atleta, foto?: Blob | null): Promise<string>;
  anotar(atleta: string, novas: string[], tiradas: string[]): Promise<void>;
  dispensar(id: string, motivo: string): Promise<void>;
  excluirAtleta(id: string): Promise<void>;
  /** Devolve o código do convite quando pedido. */
  salvarAcesso(a: Acesso, novo: boolean, entrada: Entrada): Promise<string | undefined>;
  recusarPedido(email: string): Promise<void>;
  excluirAcesso(email: string): Promise<void>;
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const chave = import.meta.env.VITE_SUPABASE_KEY as string | undefined;

/** A demonstração continua disponível ao lado do banco real: nada do que se faz nela chega ao Supabase. */
const CH = "garra.demonstracao";
/* Quem abre um convite sai da demonstração. */
if (temConvite()) { try { localStorage.removeItem(CH); } catch { /* sem memória no navegador */ } }
function temConvite() { return /^#convite-/.test(location.hash); }
const guarda = (() => { try { return localStorage.getItem(CH) === "1"; } catch { return false; } })();
export const temBanco = !!(url && chave);
export function usarDemo(liga: boolean) {
  try { if (liga) localStorage.setItem(CH, "1"); else localStorage.removeItem(CH); } catch { /* sem memória no navegador */ }
  location.reload();
}

export const api: Api = temBanco && !guarda
  ? criarSupa(url!, chave!)
  : criarDemo();
