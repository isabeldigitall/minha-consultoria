// Cliente Supabase com service_role. Só usar DEPOIS de validar o papel do
// chamador com requireGestora: esta chave ignora RLS.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export function adminDb() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não configuradas.",
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
