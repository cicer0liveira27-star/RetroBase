// Usada por Master e Admin: libera ou edita o acesso de uma pessoa.
// O registro é gravado com a sessão de quem chamou, então as regras do banco decidem se pode.
import { createClient } from "npm:@supabase/supabase-js@2";

const cab = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Content-Type": "application/json" };
const resp = (c: unknown, status = 200) => new Response(JSON.stringify(c), { status, headers: cab });
const sha = async (t: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cab });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth || req.method !== "POST") return resp({ erro: "permission denied" }, 401);
    const url = Deno.env.get("SUPABASE_URL")!;
    const quem = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const chefe = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { acesso, novo, senha, convite, aprovar } = await req.json();
    const email = String(acesso?.email ?? "").trim().toLowerCase();
    const linha = { nome: String(acesso?.nome ?? "").trim(), papel: acesso?.papel, tipo: acesso?.tipo ?? "", categorias: acesso?.categorias ?? [] };
    if (senha !== undefined && (typeof senha !== "string" || senha.length < 8)) return resp({ erro: "password short" }, 400);
    if (novo && !senha && !convite && !aprovar) return resp({ erro: "sem_entrada" }, 400);

    const { data: id } = await chefe.rpc("id_do_email", { p_email: email });
    if (aprovar && !id) return resp({ erro: "sem_conta" }, 400);
    // Conta criada por conta própria com este e-mail não vale quando o acesso vem por senha ou convite.
    if (novo && id && !aprovar) {
      const { data: ja } = await quem.from("acessos").select("email").eq("email", email).maybeSingle();
      if (ja) return resp({ erro: "duplicate key" }, 409);
    }
    const g = novo
      ? await quem.from("acessos").insert({ email, ...linha }).select("email").single()
      : await quem.from("acessos").update(linha).eq("email", email).select("email").single();
    if (g.error) return resp({ erro: g.error.message }, 403);

    const desfaz = async (m: string) => { if (novo) await chefe.from("acessos").delete().eq("email", email); return resp({ erro: m }, 400); };
    if (novo && id && !aprovar) { const r = await chefe.auth.admin.deleteUser(id); if (r.error) return await desfaz(r.error.message); }
    if (senha) {
      const r = id && !novo
        ? await chefe.auth.admin.updateUserById(id, { password: senha, email_confirm: true })
        : await chefe.auth.admin.createUser({ email, password: senha, email_confirm: true, user_metadata: { nome: linha.nome } });
      if (r.error) return await desfaz(r.error.message);
    }
    if (convite) {
      const token = [...crypto.getRandomValues(new Uint8Array(20))].map((b) => b.toString(16).padStart(2, "0")).join("");
      const r = await chefe.from("convites").upsert({ email, hash: await sha(token), expira: new Date(Date.now() + 7 * 864e5).toISOString() });
      if (r.error) return await desfaz(r.error.message);
      return resp({ ok: true, convite: token });
    }
    return resp({ ok: true });
  } catch (e) {
    return resp({ erro: e instanceof Error ? e.message : "erro" }, 500);
  }
});
