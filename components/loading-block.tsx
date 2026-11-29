/** Hueco de carga; `minHeight` reserva el sitio del contenido que llega. */
export function LoadingBlock({
  label = "CARGANDO",
  minHeight = 240,
}: {
  label?: string;
  minHeight?: number;
}) {
  return (
    <div className="loading-block" role="status" style={{ minHeight }}>
      <span className="spinner" aria-hidden="true"></span>
      <span>{label}</span>
    </div>
  );
}
