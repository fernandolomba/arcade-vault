import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

// Cliente para Server Components, Server Actions y Route Handlers.
// Se crea uno nuevo en cada petición.
export async function createClient() {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(
      "Falta la configuración de Supabase: define las variables de .env.example en .env.local",
    );
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Un Server Component no puede escribir cookies.
          // El proxy ya refresca la sesión en cada petición.
        }
      },
    },
  });
}
