/** Aviso de que un bloque no ha podido cargar sus datos. */
export function UnavailableNotice({
  message = "El catálogo no está disponible ahora mismo. Vuelve a cargar la página en un momento.",
}: {
  message?: string;
}) {
  return (
    <div className="signal-notice" role="status">
      <div className="signal-bars" aria-hidden="true"></div>
      <p className="signal-title">SIN SEÑAL</p>
      <p>{message}</p>
    </div>
  );
}
