// Exige que o pedido venha de uma gestora com sessão válida.
// Valida o JWT do utilizador e confirma que está na tabela cons_gestoras.
//
// Uso:
//   const auth = await requireGestora(req, corsHeaders);
//   if (!auth.ok) return auth.response;
//   // ... auth.userId disponível
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type AuthResult =
  { ok: true; userId: string } | { ok: false; response: Response };

export async function requireGestora(
  req: Request,
  corsHeaders: Record<string, string>,
): Promise<AuthResult> {
  const deny = (message: string, status: number): AuthResult => ({
    ok: false,
    response: new Response(JSON.stringify({ error: message }), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }),
  });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return deny("Não autorizado", 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
  } = await userClient.auth.getUser();
  if (!user) return deny("Não autorizado", 401);

  const adminClient = createClient(supabaseUrl, serviceKey);
  const { data: allowed } = await adminClient.rpc("cons_is_gestora", {
    _user_id: user.id,
  });
  if (!allowed) return deny("Sem permissão", 403);

  return { ok: true, userId: user.id };
}
