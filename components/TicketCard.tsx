/** Tarjeta del turno ciudadano (FC-06): código grande, avance, estado y taquilla. */

import type { TurnoDetalle } from "@/lib/queue";
import type {
  Counter,
  EstadoVisual,
  Notificacion,
  Service,
  TipoNotificacion,
} from "@/lib/types";

interface TicketCardProps {
  turno: TurnoDetalle;
  servicio?: Service;
  taquilla?: Counter;
  /** Código del turno que se está atendiendo en el servicio del ciudadano. */
  turnoEnAtencion?: string;
}

const ESTADOS: Record<EstadoVisual, { etiqueta: string; clases: string }> = {
  en_espera: {
    etiqueta: "En espera",
    clases: "border-slate-500 bg-slate-100 text-slate-900",
  },
  proximo: {
    etiqueta: "Próximo",
    clases: "border-amber-700 bg-amber-200 text-amber-950 ring-4 ring-amber-300",
  },
  en_atencion: {
    etiqueta: "En atención",
    clases: "border-blue-700 bg-blue-100 text-blue-950 ring-4 ring-blue-200",
  },
  atendido: {
    etiqueta: "Atendido",
    clases: "border-emerald-700 bg-emerald-100 text-emerald-950",
  },
  ausente: {
    etiqueta: "Ausente",
    clases: "border-red-700 bg-red-100 text-red-950",
  },
  cancelado: {
    etiqueta: "Cancelado",
    clases: "border-slate-600 bg-slate-200 text-slate-900",
  },
};

function porcentaje(turno: TurnoDetalle): number {
  if (turno.status === "en_atencion" || turno.status === "atendido") return 100;
  if (turno.status === "ausente" || turno.status === "cancelado") return 0;
  return Math.max(6, 96 - Math.min(turno.posicion, 10) * 9);
}

function hora(valor?: string): string | null {
  if (!valor) return null;
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return null;
  return fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

/** Últimos tres avisos persistidos, con hora local (FC-07 y FC-08). */
const BORDE_AVISO: Record<TipoNotificacion, string> = {
  proximo: "border-amber-700",
  tu_turno: "border-blue-700",
  rellamada: "border-indigo-700",
};

function HistorialAvisos({ notificaciones }: { notificaciones: Notificacion[] }) {
  const recientes = [...notificaciones]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 3);

  return (
    <section
      aria-label="Historial de avisos"
      className="mt-7 rounded-xl border-2 border-slate-300 bg-slate-50 p-4 sm:p-5"
    >
      <h3 className="text-base font-black text-slate-900">Avisos recibidos</h3>
      {recientes.length === 0 ? (
        <p className="mt-2 text-sm text-slate-700">Todavía no hay avisos para este turno.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {recientes.map((notificacion) => (
            <li
              key={notificacion.id}
              className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border-l-4 bg-white px-3 py-2 ${BORDE_AVISO[notificacion.tipo]}`}
            >
              <span className="font-semibold text-slate-900">{notificacion.mensaje}</span>
              <time
                dateTime={notificacion.createdAt}
                className="text-sm font-semibold tabular-nums text-slate-700"
              >
                {hora(notificacion.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function TicketCard({
  turno,
  servicio,
  taquilla,
  turnoEnAtencion,
}: TicketCardProps) {
  const estado = ESTADOS[turno.estadoVisual] ?? ESTADOS.en_espera;
  const avance = porcentaje(turno);
  const cerrado =
    turno.status === "atendido" ||
    turno.status === "ausente" ||
    turno.status === "cancelado";
  const horaCierre = hora(turno.servedAt ?? turno.calledAt);

  return (
    <section
      aria-labelledby="ticket-titulo"
      className="rounded-2xl border-2 border-slate-300 bg-white p-5 shadow-sm sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="ticket-titulo" className="text-lg font-bold text-slate-800">
            Tu código de turno
          </h2>
          <p className="mt-1 text-5xl font-black tabular-nums tracking-tight text-slate-950 sm:text-6xl">
            {turno.code}
          </p>
        </div>
        <span
          aria-live="polite"
          className={`inline-flex min-h-11 items-center rounded-full border-2 px-5 py-2 text-base font-black ${estado.clases}`}
        >
          {estado.etiqueta}
        </span>
      </div>

      {turnoEnAtencion ? (
        <p
          role="status"
          className="mt-5 rounded-lg border-l-4 border-blue-700 bg-blue-50 p-3 text-base font-semibold text-blue-950"
        >
          {turno.status === "en_atencion"
            ? "Tu turno está en atención ahora."
            : `Turno en atención: ${turnoEnAtencion}`}
        </p>
      ) : null}

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-sm font-semibold text-slate-700">Servicio</dt>
          <dd className="text-lg font-bold text-slate-950">
            {servicio?.nombre ?? turno.serviceId}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-slate-700">Personas delante</dt>
          <dd className="text-lg font-bold tabular-nums text-slate-950">
            {turno.status === "en_espera" || turno.estadoVisual === "proximo"
              ? turno.posicion
              : 0}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-slate-700">Tiempo estimado</dt>
          <dd className="text-lg font-bold tabular-nums text-slate-950">
            {cerrado || turno.status === "en_atencion"
              ? "—"
              : `${turno.etaMinutos} min`}
          </dd>
        </div>
        <div>
          <dt className="text-sm font-semibold text-slate-700">Taquilla</dt>
          <dd className="text-lg font-bold text-slate-950">
            {taquilla?.nombre ?? (turno.counterId ? turno.counterId : "Aún no asignada")}
          </dd>
        </div>
      </dl>

      <div className="mt-7">
        <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold text-slate-700">
          <span>Avance de tu turno</span>
          <span className="tabular-nums">{avance}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Avance de tu turno"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={avance}
          className="mt-2 h-4 w-full overflow-hidden rounded-full bg-slate-200"
        >
          <div
            className="h-full rounded-full bg-slate-900 transition-[width] duration-500"
            style={{ width: `${avance}%` }}
          />
        </div>
        <p className="mt-2 text-sm text-slate-700">
          {turno.estadoVisual === "proximo"
            ? "Estás entre los primeros turnos. Mantente atento."
            : "La estimación se actualiza con cada turno atendido."}
        </p>
      </div>

      <HistorialAvisos notificaciones={turno.notificaciones} />

      {cerrado ? (
        <section
          aria-label="Resumen del turno"
          className="mt-7 rounded-xl border-2 border-slate-900 bg-slate-900 p-5 text-white"
        >
          <h3 className="text-xl font-black">
            {turno.status === "atendido"
              ? "Tu atención terminó"
              : turno.status === "ausente"
                ? "No te presentaste"
                : "Turno cancelado"}
          </h3>
          <p className="mt-2 text-base text-slate-100">
            {turno.status === "atendido"
              ? `Atendido${horaCierre ? ` a las ${horaCierre}` : ""}${taquilla ? ` en ${taquilla.nombre}` : ""}.`
              : horaCierre
                ? `Última actualización a las ${horaCierre}.`
                : "Este turno ya no está activo."}
          </p>
          <p className="mt-2 text-sm text-slate-300">
            Puedes solicitar uno nuevo desde el inicio.
          </p>
        </section>
      ) : null}
    </section>
  );
}
