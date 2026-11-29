import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

const TIMEOUT_MS = 5000;

// El temporizador se cancela al terminar. Con AbortSignal.timeout() queda
// pendiente y `next dev` entra en un bucle de recargas ("HMR hash mismatch").
async function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(input, {
      ...init,
      signal: controller.signal,
    });
    // El cuerpo se lee aquí para que también cuente dentro del límite.
    const body = await response.arrayBuffer();
    return new Response(body.byteLength ? body : null, response);
  } finally {
    clearTimeout(timer);
  }
}

// Cliente sin sesión ni cookies, para lecturas públicas que se pueden cachear.
export function createPublicClient() {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(
      "Falta la configuración de Supabase: define las variables de .env.example en .env.local",
    );
  }

  return createClient<Database>(env.url, env.publishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    // Sin reintentos: así los 5 s son el tiempo máximo de una lectura.
    db: { retry: false },
    global: { fetch: fetchWithTimeout },
  });
}
