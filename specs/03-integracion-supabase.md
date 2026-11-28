# SPEC 03 — Integración base con Supabase

> **Estado:** Implementado
> **Depende de:** ninguna
> **Fecha:** 2026-11-28
> **Objetivo:** Conectar la aplicación Next.js con el proyecto de Supabase (dependencias, variables de entorno, clientes, `proxy.ts` y ruta de salud) sin cambiar nada visible en la interfaz.

---

## Por qué existe esta spec

Hoy la app no tiene backend: la sesión y los puntajes viven en `localStorage` y los datos son fijos en `lib/`.

El proyecto de Supabase (`gyugmjxyrbjffdautujx`) no tiene tablas propias.

Las specs futuras de base de datos, autenticación, Realtime y Edge Functions necesitan una base común. Esta spec solo pone esa base.

---

## Alcance

**Dentro:**

- Instalar `@supabase/supabase-js` y `@supabase/ssr` como dependencias.
- Variables de entorno en `.env.local` (fuera de git) y plantilla `.env.example` versionada.
- Excepción `!.env.example` en `.gitignore`, porque hoy `.env*` la ignoraría.
- Cliente de navegador en `lib/supabase/client.ts`.
- Cliente de servidor en `lib/supabase/server.ts`.
- Refresco de sesión por cookies en `lib/supabase/proxy.ts`, invocado desde `proxy.ts` en la raíz.
- Ruta de salud `GET /api/health/supabase`.

**Fuera de alcance (para otras specs):**

- Tablas, migraciones, carpeta `supabase/`, políticas RLS y tipos TypeScript generados.
- Autenticación funcional: registro, inicio y cierre de sesión, OAuth.
- Redirecciones o protección de rutas.
- Sustituir `av_user` y `av_scores` de `localStorage`.
- Puntuaciones y ranking reales.
- Realtime.
- Edge Functions.
- Claves secretas (`sb_secret_...` o `service_role`).
- Cualquier cambio en la interfaz.
- Configurar variables de entorno en un hosting.
- Tests automatizados.

---

## Modelo de datos

Esta spec no introduce tablas ni datos persistidos. Solo añade configuración.

Variables de entorno, en `.env.local` y `.env.example`:

| Variable                               | Valor en `.env.local`                      |
| -------------------------------------- | ------------------------------------------ |
| `NEXT_PUBLIC_SUPABASE_URL`             | `https://gyugmjxyrbjffdautujx.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | La clave `sb_publishable_...` del proyecto |

En `.env.example` las dos variables van sin valor.

```ts
// lib/supabase/env.ts
export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}
export function getSupabaseEnv(): SupabaseEnv | null; // null si falta alguna variable

// lib/supabase/client.ts (navegador)
export function createClient(); // SupabaseClient; lanza Error si falta la configuración

// lib/supabase/server.ts (Server Components, Server Actions, Route Handlers)
export async function createClient(); // SupabaseClient ligado a cookies(); lanza Error si falta la configuración

// lib/supabase/proxy.ts
export async function updateSession(
  request: NextRequest,
): Promise<NextResponse>;

// app/api/health/supabase/route.ts
type HealthResponse =
  | { ok: true }
  | { ok: false; error: "missing_env" | "rejected" | "unreachable" };
```

Respuestas de `GET /api/health/supabase`:

| Situación                                                  | HTTP | Cuerpo                                    |
| ---------------------------------------------------------- | ---- | ----------------------------------------- |
| Supabase responde 2xx                                      | 200  | `{ "ok": true }`                          |
| Falta alguna variable de entorno                           | 503  | `{ "ok": false, "error": "missing_env" }` |
| Supabase responde con un estado no 2xx (p. ej. clave mala) | 503  | `{ "ok": false, "error": "rejected" }`    |
| Error de red o más de 5 s sin respuesta                    | 503  | `{ "ok": false, "error": "unreachable" }` |

Convenciones:

- La comprobación es una petición a `<url>/auth/v1/health` con la cabecera `apikey`.
- Las variables se leen como `process.env.NEXT_PUBLIC_...` literal, para que Next las incluya en el bundle del navegador.
- Solo `lib/supabase/env.ts` lee esas variables.
- Cada llamada a `createClient` del servidor crea un cliente nuevo; no se guarda en una variable global.

---

## Plan de implementación

Antes de empezar, leer en `node_modules/next/dist/docs/` las guías de Proxy, Route Handlers, `connection`, variables de entorno y Cache Components (Next 16). Consultar la guía vigente de Supabase para autenticación en servidor con Next.js.

1. Instalar `@supabase/supabase-js` y `@supabase/ssr` con `npm install`. Verificación: ambas aparecen en `dependencies` y `npm run build` termina.
2. Crear `.env.example` y `.env.local` según el Modelo de datos y añadir `!.env.example` a `.gitignore`. Verificación: `git status` muestra `.env.example` y no muestra `.env.local`.
3. Crear `lib/supabase/env.ts`. Verificación: `npm run lint` y `npx tsc --noEmit` sin errores.
4. Crear `app/api/health/supabase/route.ts`, llamando a `await connection()` antes de cualquier `try/catch`. Verificación: `/api/health/supabase` responde 200 con `{ "ok": true }`.
5. Crear `lib/supabase/client.ts` con `createBrowserClient` y `lib/supabase/server.ts` con `createServerClient` y `cookies()`. En el servidor, `setAll` ignora el error de escritura desde un Server Component. Verificación: `npx tsc --noEmit` sin errores.
6. Crear `lib/supabase/proxy.ts` con `updateSession`: llama a `supabase.auth.getClaims()`, copia cookies y cabeceras a la respuesta y no redirige. Sin configuración, devuelve `NextResponse.next()`.
7. Crear `proxy.ts` en la raíz, que llama a `updateSession` y usa un `matcher` que excluye `_next/static`, `_next/image`, `favicon.ico` e imágenes. Verificación: las seis pantallas cargan igual que antes.

---

## Criterios de aceptación

- [ ] `npm run build` termina sin errores y `npm run lint` queda limpio.
- [ ] `npx tsc --noEmit` termina sin errores.
- [ ] `package.json` incluye `@supabase/supabase-js` y `@supabase/ssr` en `dependencies`.
- [ ] `.env.example` está en git con las dos variables sin valor.
- [ ] `git check-ignore .env.local` confirma que `.env.local` está ignorado.
- [ ] Con `.env.local` correcto, `GET /api/health/supabase` responde 200 con `{ "ok": true }`.
- [ ] Con una clave inválida, responde 503 con `error: "rejected"`.
- [ ] Con una URL que no resuelve, responde 503 con `error: "unreachable"`.
- [ ] Sin las variables de entorno, responde 503 con `error: "missing_env"`.
- [ ] Sin las variables de entorno, `/` y `/biblioteca` cargan con normalidad.
- [ ] La salida de `npm run build` muestra la ruta de salud como dinámica y la presencia del proxy.
- [ ] Ninguna respuesta de la ruta de salud incluye la URL ni la clave.
- [ ] El repositorio no contiene ninguna clave `sb_secret_` ni `service_role`.
- [ ] `/`, `/biblioteca`, `/juegos/[id]`, `/juegos/[id]/jugar`, `/acceso` y `/salon` cargan sin redirecciones.
- [ ] Iniciar sesión en `/acceso` sigue guardando `av_user` en `localStorage`.
- [ ] La consola del navegador no muestra errores ni warnings nuevos.

---

## Decisiones

- **Sí:** esta spec cubre solo la integración. El resto se definirá en specs futuras.
- **No:** base de datos y autenticación en la misma spec. Son piezas grandes y se revisan mejor por separado.
- **Sí:** `@supabase/supabase-js` junto con `@supabase/ssr` y `proxy.ts`. Es el montaje completo para Next.js y la spec de auth no tendrá que tocar la base.
- **No:** un único cliente sin cookies. Habría que rehacerlo para autenticar en el servidor.
- **Sí:** `proxy.ts`, no `middleware.ts`. Next 16 renombró la convención.
- **No:** redirigir a `/login` desde el proxy como hace el ejemplo de Supabase. Todavía no hay auth y esa ruta no existe.
- **Sí:** el proxy deja pasar las peticiones si falta la configuración. Un clon sin `.env.local` sigue funcionando como hoy.
- **Sí:** los clientes lanzan un error claro si falta la configuración. Quien los use depende de Supabase.
- **Sí:** ruta de salud permanente en `/api/health/supabase`. Verifica la conexión sin tocar la interfaz.
- **No:** script de terminal o página temporal para verificar. La ruta comprueba la configuración dentro de Next.
- **Sí:** comprobar contra el endpoint de salud de Auth. Funciona sin tablas y rechaza claves inválidas.
- **No:** carpeta `supabase/migrations/` ni tipos generados. Se deciden en la spec que cree la primera tabla.
- **Sí:** clave publishable, no la clave `anon` heredada. Es la recomendada y se rota de forma independiente.
- **No:** clave secreta. Nada de esta spec la necesita.

---

## Riesgos

| Riesgo                                                                             | Mitigación                                                                                            |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Con `cacheComponents`, la ruta de salud se prerenderiza y devuelve un estado viejo | `await connection()` al principio del handler y fuera del `try/catch`; comprobar la salida del build. |
| El proxy se ejecuta en casi todas las peticiones y un fallo tumba toda la app      | Devolver `NextResponse.next()` sin configuración y probar las seis pantallas en el paso 7.            |
| La API de `@supabase/ssr` o de Next 16 difiere de lo conocido                      | Leer las guías vigentes de ambos antes del paso 1.                                                    |
| Una clave secreta acaba en una variable `NEXT_PUBLIC_`                             | Solo se usa la clave publishable y hay un criterio que busca claves secretas.                         |
| `.env.local` se sube a git al tocar `.gitignore`                                   | La excepción solo afecta a `.env.example`; criterio con `git check-ignore`.                           |

---

## Qué **no** está en esta spec

- Tablas, migraciones, RLS y tipos generados.
- Autenticación y protección de rutas.
- Puntuaciones y ranking reales.
- Realtime y Edge Functions, previstos para más adelante.
- Cambios visibles en la interfaz.
- Tests automatizados.

Cada una de estas cosas, si se aborda, va en su propia spec.
