export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

// Las variables se leen de forma literal para que Next las incluya en el bundle.
export function getSupabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) return null;

  return { url, publishableKey };
}
