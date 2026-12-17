export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const plural = (n: number, um: string, v: string) => `${n} ${n === 1 ? um : v}`;
export const hoje = () => {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
};
export const dataBr = (s?: string | null) => (s ? s.slice(0, 10).split("-").reverse().join("/") : "");
export const iniciais = (n: string) => {
  const p = n.trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] ?? "") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
};
export const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
