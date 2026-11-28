import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

// Refresca la sesión de Supabase guardada en cookies. No redirige.
export async function updateSession(
  request: NextRequest,
): Promise<NextResponse> {
  const env = getSupabaseEnv();
  if (!env) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // La petición lleva las cookies nuevas al render del servidor
        // y la respuesta las entrega al navegador.
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });

  // No añadir código entre createServerClient y getClaims: puede provocar
  // cierres de sesión aleatorios.
  await supabase.auth.getClaims();

  return response;
}
