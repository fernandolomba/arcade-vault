import { connection } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

type HealthResponse =
  | { ok: true }
  | { ok: false; error: "missing_env" | "rejected" | "unreachable" };

const TIMEOUT_MS = 5000;

function reply(body: HealthResponse): Response {
  return Response.json(body, { status: body.ok ? 200 : 503 });
}

export async function GET(): Promise<Response> {
  // Fuera de cualquier try/catch: impide que la ruta se prerenderice.
  await connection();

  const env = getSupabaseEnv();
  if (!env) return reply({ ok: false, error: "missing_env" });

  try {
    const res = await fetch(new URL("/auth/v1/health", env.url), {
      headers: { apikey: env.publishableKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    return reply(res.ok ? { ok: true } : { ok: false, error: "rejected" });
  } catch {
    return reply({ ok: false, error: "unreachable" });
  }
}
