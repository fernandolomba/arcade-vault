import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseEnv } from "@/lib/supabase/env";

// Cliente para Client Components.
export function createClient() {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(
      "Falta la configuración de Supabase: define las variables de .env.example en .env.local",
    );
  }

  return createBrowserClient(env.url, env.publishableKey);
}
