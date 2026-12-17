# Retrô Base

Gestão de atletas das categorias de base (Iniciação ao Sub 20). React, TypeScript, Tailwind, Supabase.

- `npm install` e `npm run dev` para abrir no computador.
- `supabase/schema.sql`: tabelas, regras de acesso e pasta de fotos. Rode uma vez no SQL Editor.
- `supabase/02-contas-e-convites.sql`: pedidos de acesso e convites. Rode depois do primeiro.
- `supabase/functions/acesso` (Master e Admin liberam pessoas) e `supabase/functions/conta` (criar conta e aceitar convite). As duas conferem quem chama, por isso ficam com verify_jwt desligado.
- `.env.example`: variáveis que também precisam estar na Vercel.
