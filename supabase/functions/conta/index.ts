// Aberta para quem ainda não entrou: cria a conta ou aceita um convite.
// Conta criada aqui não dá acesso a nada: fica esperando um Master ou Admin liberar.
import { createClient } from "npm:@supabase/supabase-js@2";

const cab = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const resp = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: cab });
const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cab });
  if (req.method !== "POST") return resp({ erro: "use POST" }, 405);
  try {
    const chefe = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const b = await req.json();
    const senhaOk = typeof b.senha === "string" && b.senha.length >= 8 && b.senha.length <= 72;

    if (b.convite) {
      const { data: c } = await chefe.from("convites").select("email, expira, acessos(nome)").eq("hash", await sha(String(b.convite))).maybeSingle();
      if (!c || new Date(c.expira) < new Date()) return resp({ erro: "convite_vencido" }, 400);
      const nome = (c.acessos as unknown as { nome: string } | null)?.nome ?? "";
      if (b.ver) return resp({ email: c.email, nome });
      if (!senhaOk) return resp({ erro: "password short" }, 400);
      const { data: id } = await chefe.rpc("id_do_email", { p_email: c.email });
      if (id) { const r = await chefe.auth.admin.deleteUser(id); if (r.error) return resp({ erro: r.error.message }, 400); }
      const r = await chefe.auth.admin.createUser({ email: c.email, password: b.senha, email_confirm: true, user_metadata: { nome } });
      if (r.error) return resp({ erro: r.error.message }, 400);
      await chefe.from("convites").delete().eq("email", c.email);
      return resp({ email: c.email });
    }

    const email = String(b.email ?? "").trim().toLowerCase(), nome = String(b.nome ?? "").trim().slice(0, 80);
    if (!nome || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return resp({ erro: "dados" }, 400);
    if (!senhaOk) return resp({ erro: "password short" }, 400);
    const { data: ja } = await chefe.from("acessos").select("email").eq("email", email).maybeSingle();
    const { data: id } = await chefe.rpc("id_do_email", { p_email: email });
    if (ja || id) return resp({ erro: "ja_tem_conta" }, 409);
    const r = await chefe.auth.admin.createUser({ email, password: b.senha, email_confirm: true, user_metadata: { nome } });
    if (r.error) return resp({ erro: r.error.message }, 400);
    return resp({ email });
  } catch (e) {
    return resp({ erro: e instanceof Error ? e.message : "erro" }, 500);
  }
});
