import { UnavailableNotice } from "@/components/unavailable-notice";

/** Ranking sin marcas: el primer puesto, con las iniciales por escribir. */
export function EmptyScores() {
  return (
    <div className="empty-scores">
      <div className="empty-slot" aria-hidden="true">
        <span className="rk">#01</span>
        <span className="initials">
          <i></i>
          <i></i>
          <i></i>
        </span>
        <span className="sc">0</span>
      </div>
      <p>SÉ EL PRIMERO EN PUNTUAR</p>
    </div>
  );
}

export function ScoresUnavailable() {
  return (
    <UnavailableNotice message="Las puntuaciones no están disponibles ahora mismo. Vuelve a cargar la página en un momento." />
  );
}
