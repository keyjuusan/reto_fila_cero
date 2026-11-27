/** Indicador de conexión del monitor ciudadano (FC-04 y FC-06). */

import { MENSAJE_SIN_CONEXION } from "@/lib/use-queue";

interface ConnectionBadgeProps {
  connected: boolean;
  error?: string | null;
}

export default function ConnectionBadge({
  connected,
  error,
}: ConnectionBadgeProps) {
  if (connected) {
    return (
      <span
        role="status"
        className="inline-flex min-h-9 items-center gap-2 rounded-full border-2 border-emerald-700 bg-emerald-50 px-4 py-1 text-sm font-bold text-emerald-900"
      >
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
        En vivo
      </span>
    );
  }

  const mensaje = error === MENSAJE_SIN_CONEXION ? MENSAJE_SIN_CONEXION : "Reconectando…";

  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex min-h-9 items-center gap-2 rounded-full border-2 border-amber-700 bg-amber-50 px-4 py-1 text-sm font-bold text-amber-900"
    >
      <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-amber-600" />
      {mensaje}
    </span>
  );
}
