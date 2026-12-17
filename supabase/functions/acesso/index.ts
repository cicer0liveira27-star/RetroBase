// Libera o acesso de uma pessoa e cria o login dela (ou troca a senha).
// As regras do banco decidem se quem chamou pode: o registro é gravado com a sessão de quem chamou.
import { createClient } from "npm:@supabase/supabase-js@2";

const cab = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const resp = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: cab });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cab });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return resp({ erro: "permission denied" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const quem = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { acesso, novo, senha } = await req.json();
    const email = String(acesso?.email ?? "").trim().toLowerCase();
    const linha = { nome: String(acesso.nome).trim(), papel: acesso.papel, tipo: acesso.tipo ?? "", categorias: acesso.categorias ?? [] };
    if (senha !== undefined && (typeof senha !== "string" || senha.length < 8)) return resp({ erro: "password short" }, 400);

    const g = novo
      ? await quem.from("acessos").insert({ email, ...linha }).select("email").single()
      : await quem.from("acessos").update(linha).eq("email", email).select("email").single();
    if (g.error) return resp({ erro: g.error.message }, 403);

    if (senha) {
      const chefe = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
      const { data: id } = await chefe.rpc("id_do_email", { p_email: email });
      const r = id
        ? await chefe.auth.admin.updateUserById(id, { password: senha, email_confirm: true })
        : await chefe.auth.admin.createUser({ email, password: senha, email_confirm: true });
      if (r.error) {
        if (novo) await chefe.from("acessos").delete().eq("email", email);
        return resp({ erro: r.error.message }, 400);
      }
    }
    return resp({ ok: true });
  } catch (e) {
    return resp({ erro: e instanceof Error ? e.message : "erro" }, 500);
  }
});
