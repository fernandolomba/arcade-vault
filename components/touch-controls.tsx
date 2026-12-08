"use client";

import {
  useEffect,
  useState,
  type PointerEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import type { ArrowCode, TouchLayout } from "@/lib/games/registry";
import { pressKey, releaseKey } from "@/lib/games/touch-keys";

// Como el teclado de escritorio: espera y luego repite.
const REPEAT_DELAY_MS = 250;
const REPEAT_INTERVAL_MS = 70;

interface Hold {
  pointers: Set<number>;
  delay?: ReturnType<typeof setTimeout>;
  interval?: ReturnType<typeof setInterval>;
}

/**
 * Lleva la cuenta de qué teclas sostiene cada dedo. Una tecla se suelta cuando
 * se levanta el último dedo que la mantiene (A y B pueden compartir tecla).
 */
function createPad() {
  const holds = new Map<string, Hold>();
  let active = true;

  function release(code: string, pointerId: number) {
    const hold = holds.get(code);
    if (!hold?.pointers.delete(pointerId)) return;
    if (hold.pointers.size > 0) return;
    clearTimeout(hold.delay);
    clearInterval(hold.interval);
    holds.delete(code);
    releaseKey(code);
  }

  function releaseAll() {
    for (const [code, hold] of holds) {
      clearTimeout(hold.delay);
      clearInterval(hold.interval);
      releaseKey(code);
    }
    holds.clear();
  }

  return {
    press(code: string, pointerId: number, repeat: boolean) {
      if (!active) return;
      const existing = holds.get(code);
      if (existing) {
        existing.pointers.add(pointerId);
        return;
      }
      const hold: Hold = { pointers: new Set([pointerId]) };
      holds.set(code, hold);
      pressKey(code);
      if (repeat) {
        hold.delay = setTimeout(() => {
          hold.interval = setInterval(() => pressKey(code), REPEAT_INTERVAL_MS);
        }, REPEAT_DELAY_MS);
      }
    },
    release,
    releaseAll,
    setActive(value: boolean) {
      active = value;
      if (!value) releaseAll();
    },
  };
}

type Pad = ReturnType<typeof createPad>;

const ARROW_LABELS: Record<ArrowCode, string> = {
  ArrowUp: "Arriba",
  ArrowDown: "Abajo",
  ArrowLeft: "Izquierda",
  ArrowRight: "Derecha",
};

const ARROW_ROTATION: Record<ArrowCode, number> = {
  ArrowUp: 0,
  ArrowRight: 90,
  ArrowDown: 180,
  ArrowLeft: 270,
};

function PadButton({
  pad,
  code,
  repeat = false,
  enabled,
  className,
  ariaLabel,
  children,
}: {
  pad: Pad;
  code: string;
  repeat?: boolean;
  enabled: boolean;
  className: string;
  ariaLabel: string;
  children: React.ReactNode;
}) {
  const onDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault(); // sin foco ni clic fantasma
    // Soltar el dedo fuera del botón también debe soltar la tecla.
    e.currentTarget.setPointerCapture(e.pointerId);
    pad.press(code, e.pointerId, repeat);
  };
  const onUp = (e: PointerEvent<HTMLButtonElement>) =>
    pad.release(code, e.pointerId);

  return (
    <button
      type="button"
      className={className}
      disabled={!enabled}
      aria-label={ariaLabel}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onLostPointerCapture={onUp}
      onContextMenu={(e: ReactMouseEvent) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

function Triangle({ rotation }: { rotation: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="26"
      height="26"
      aria-hidden="true"
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      <polygon points="12,5 20,18 4,18" fill="currentColor" />
    </svg>
  );
}

const DPAD: ArrowCode[] = ["ArrowUp", "ArrowLeft", "ArrowRight", "ArrowDown"];

/**
 * Mando en pantalla (D-pad + A y B). Emite las mismas teclas que los motores
 * ya leen. `active` es falso en pausa o con la partida terminada: se sueltan
 * todas las teclas y se ignoran los toques.
 */
export function TouchControls({
  layout,
  active,
}: {
  layout: TouchLayout;
  active: boolean;
}) {
  const [pad] = useState(createPad);

  useEffect(() => {
    pad.setActive(active);
  }, [pad, active]);

  useEffect(() => {
    const releaseAll = () => pad.releaseAll();
    const onVisibility = () => {
      if (document.hidden) pad.releaseAll();
    };
    window.addEventListener("blur", releaseAll);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", releaseAll);
      document.removeEventListener("visibilitychange", onVisibility);
      pad.releaseAll();
    };
  }, [pad]);

  return (
    <div className="touch-pad" role="group" aria-label="Mando táctil">
      <div className="dpad">
        {DPAD.map((code) => (
          <PadButton
            key={code}
            pad={pad}
            code={code}
            repeat={layout.repeatArrows}
            enabled={layout.arrows.includes(code)}
            className={"pad-btn dpad-btn " + code}
            ariaLabel={ARROW_LABELS[code]}
          >
            <Triangle rotation={ARROW_ROTATION[code]} />
          </PadButton>
        ))}
      </div>
      <div className="ab">
        {(["b", "a"] as const).map((key) => {
          const button = layout[key];
          return (
            <PadButton
              key={key}
              pad={pad}
              code={button?.code ?? ""}
              enabled={Boolean(button)}
              className={"pad-btn action-btn " + key}
              ariaLabel={button?.ariaLabel ?? `Botón ${key.toUpperCase()}`}
            >
              <span className="action-key">{key.toUpperCase()}</span>
              {button && (
                <span className="action-name">{button.ariaLabel}</span>
              )}
            </PadButton>
          );
        })}
      </div>
    </div>
  );
}
