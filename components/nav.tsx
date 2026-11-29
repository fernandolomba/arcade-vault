"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { useSession } from "@/components/session-provider";

// En rutas con parámetros, como /juegos/[id], la dirección no se conoce al
// prerenderizar: mientras tanto se muestra la barra sin enlace activo.
export function Nav() {
  return (
    <Suspense fallback={<NavBar pathname="" />}>
      <CurrentNavBar />
    </Suspense>
  );
}

function CurrentNavBar() {
  return <NavBar pathname={usePathname()} />;
}

function NavBar({ pathname }: { pathname: string }) {
  const { user, logout } = useSession();
  const [open, setOpen] = useState(false);

  const inHome = pathname === "/";
  const inLibrary =
    pathname.startsWith("/biblioteca") || pathname.startsWith("/juegos");
  const inHall = pathname.startsWith("/salon");
  const inAuth = pathname.startsWith("/acceso");
  const close = () => setOpen(false);

  return (
    <>
      <nav className="av-nav">
        <Link href="/" className="logo" onClick={close}>
          <div className="logo-mark"></div>
          <div className="logo-text neon-cyan">
            ARCADE <span className="neon-magenta">VAULT</span>
          </div>
        </Link>
        <div className="links">
          <Link href="/" className={inHome ? "active" : ""}>
            Inicio
          </Link>
          <Link href="/biblioteca" className={inLibrary ? "active" : ""}>
            Biblioteca
          </Link>
          <Link href="/salon" className={inHall ? "active" : ""}>
            Salón de la Fama
          </Link>
        </div>
        <div className="spacer"></div>
        <div className="coin-counter">
          <span className="coin"></span>
          <span>CRÉDITOS · 03</span>
        </div>
        {user ? (
          <button
            type="button"
            className="btn ghost auth-btn"
            onClick={logout}
            title="Cerrar sesión"
          >
            {user.name} ▾
          </button>
        ) : (
          <Link href="/acceso" className="btn auth-btn">
            Iniciar Sesión
          </Link>
        )}
        <button
          type="button"
          className="btn ghost hamburger"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
        >
          ≡
        </button>
      </nav>

      <div
        className={"av-mobile-backdrop" + (open ? " open" : "")}
        onClick={close}
      ></div>
      <aside className={"av-mobile-panel" + (open ? " open" : "")}>
        <div
          className="pixel neon-cyan"
          style={{ fontSize: 11, marginBottom: 16 }}
        >
          MENÚ
        </div>
        <Link href="/" className={inHome ? "active" : ""} onClick={close}>
          Inicio
        </Link>
        <Link
          href="/biblioteca"
          className={inLibrary ? "active" : ""}
          onClick={close}
        >
          Biblioteca
        </Link>
        <Link href="/salon" className={inHall ? "active" : ""} onClick={close}>
          Salón de la Fama
        </Link>
        {user ? (
          <a
            onClick={() => {
              logout();
              close();
            }}
            role="button"
            tabIndex={0}
          >
            Cerrar sesión · {user.name}
          </a>
        ) : (
          <Link
            href="/acceso"
            className={inAuth ? "active" : ""}
            onClick={close}
          >
            Iniciar Sesión
          </Link>
        )}
        <div style={{ flex: 1 }}></div>
        <div
          className="pixel"
          style={{
            fontSize: 9,
            color: "var(--ink-faint)",
            letterSpacing: "0.16em",
          }}
        >
          CRÉDITOS · 03
        </div>
      </aside>
    </>
  );
}
