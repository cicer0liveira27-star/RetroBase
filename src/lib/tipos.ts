export type CatId = "iniciacao" | "sub-13" | "sub-15" | "sub-17" | "sub-20";
export type Status = "elenco" | "avaliacao" | "dispensado";
export type Papel = "master" | "admin" | "comissao" | "pessoa";

export interface Atleta {
  id: string; nome: string; categoria: CatId; posicoes: string[]; status: Status;
  bid: "ok" | "pend" | null; alojado: boolean | null;
  foto: string | null; fotoUrl?: string; entrada: string;
}
export interface Dispensa { id: string; atleta: string; motivo: string; data: string; por: string }
export interface Anotacao { id: string; atleta: string; texto: string; por: string; autor: string; criado: string }
export interface Acesso { email: string; nome: string; papel: Papel; tipo: string; categorias: CatId[]; entrou: string | null; foto?: string | null; fotoUrl?: string }
export interface Movimento { id: string; texto: string; por: string; quando: string }
export interface Pedido { email: string; nome: string; recusado: boolean; criado: string }
/** Entrou, mas ninguém liberou ainda. */
export interface Espera { espera: true; email: string; recusado: boolean }
/** Como a pessoa liberada vai entrar. */
export interface Entrada { senha?: string; convite?: boolean; aprovar?: boolean }
export interface Dados { pedidos: Pedido[]; atletas: Atleta[]; dispensas: Dispensa[]; anotacoes: Anotacao[]; acessos: Acesso[]; movimentos: Movimento[] }

export const CATS: { id: CatId; nome: string; aloja: boolean }[] = [
  { id: "iniciacao", nome: "Iniciação", aloja: false },
  { id: "sub-13", nome: "Sub 13", aloja: false },
  { id: "sub-15", nome: "Sub 15", aloja: true },
  { id: "sub-17", nome: "Sub 17", aloja: true },
  { id: "sub-20", nome: "Sub 20", aloja: true },
];
export const cat = (id: string) => CATS.find((c) => c.id === id);
export const POSICOES = ["Goleiro", "Lateral Direito", "Lateral Esquerdo", "Zagueiro", "Volante", "Meia", "Extremo", "Atacante"];

export const PAPEIS: Record<Papel, { nome: string; plural: string; faz: string; tipos: string[] }> = {
  master: { nome: "Master", plural: "Master", faz: "Controla tudo, inclusive quem é Master e Admin.", tipos: [] },
  admin: { nome: "Admin", plural: "Admins", faz: "Cadastra, edita e exclui atletas. Libera comissão técnica e pessoas.", tipos: [] },
  comissao: { nome: "Comissão técnica", plural: "Comissão", faz: "Cadastra, avalia, aprova e dispensa atletas das categorias liberadas.",
    tipos: ["Treinador", "Auxiliar técnico", "Preparador físico", "Preparador de goleiros", "Analista de desempenho", "Coordenador"] },
  pessoa: { nome: "Pessoa", plural: "Pessoas", faz: "Só consulta o elenco. Não vê avaliações nem motivos de dispensa.",
    tipos: ["Diretoria", "Captação", "Assistente social", "Fisioterapeuta", "Nutricionista", "Psicólogo", "Roupeiro", "Motorista", "Responsável", "Atleta"] },
};
export const edita = (a: Acesso) => a.papel !== "pessoa";
export const gere = (a: Acesso) => a.papel === "master" || a.papel === "admin";
export const catsDe = (a: Acesso) => (gere(a) || !a.categorias.length ? CATS : CATS.filter((c) => a.categorias.includes(c.id)));
/** Perfis que esta pessoa pode dar, trocar ou remover. */
export const podeDar = (a: Acesso): Papel[] => (a.papel === "master" ? ["master", "admin", "comissao", "pessoa"] : a.papel === "admin" ? ["comissao", "pessoa"] : []);
