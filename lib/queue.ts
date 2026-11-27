/**
 * Reglas de negocio de la cola (FC-02).
 *
 * Todas las funciones son puras salvo `nextCode`, que incrementa el
 * correlativo del estado que recibe; por eso debe llamarse dentro de
 * `mutate()`, sobre la copia mutable del store.
 */

import type { EstadoVisual, StoreState, Ticket } from "./types";

/** Subconjunto del estado que necesitan los cálculos de la cola. */
export type QueueState = Pick<StoreState, "servicios" | "turnos" | "correlativos">;

export interface TurnoDetalle extends Ticket {
  /** Turnos en espera delante de este, con `createdAt` estrictamente menor. */
  posicion: number;
  etaMinutos: number;
  estadoVisual: EstadoVisual;
}

function notifyAheadLimit(): number {
  const limite = Number(process.env.NOTIFY_AHEAD_N ?? 3);
  return Number.isFinite(limite) ? limite : 3;
}

/** Devuelve el código siguiente del servicio y actualiza su correlativo. */
export function nextCode(serviceId: string, state: QueueState): string {
  const servicio = state.servicios.find((item) => item.id === serviceId);
  const correlativo = (state.correlativos[serviceId] ?? 0) + 1;
  state.correlativos[serviceId] = correlativo;
  return `${servicio?.prefix ?? serviceId}-${String(correlativo).padStart(3, "0")}`;
}

/** Cuenta los turnos en espera del mismo servicio que se crearon antes. */
export function posicionDe(code: string, state: QueueState): number {
  const ticket = state.turnos.find((item) => item.code === code);
  if (!ticket) return 0;

  return state.turnos.filter(
    (item) =>
      item.serviceId === ticket.serviceId &&
      item.status === "en_espera" &&
      item.createdAt < ticket.createdAt,
  ).length;
}

/** Minutos reales de espera de los últimos 5 turnos atendidos del servicio. */
function promedioReal(serviceId: string, state: QueueState): number | undefined {
  const muestras = state.turnos
    .filter(
      (ticket) =>
        ticket.serviceId === serviceId &&
        ticket.status === "atendido" &&
        Boolean(ticket.servedAt),
    )
    .sort((a, b) => (b.servedAt ?? "").localeCompare(a.servedAt ?? ""))
    .slice(0, 5)
    .map((ticket) => {
      const inicio = Date.parse(ticket.createdAt);
      const fin = Date.parse(ticket.calledAt ?? ticket.servedAt ?? "");
      return Number.isFinite(inicio) && Number.isFinite(fin)
        ? Math.max(0, (fin - inicio) / 60_000)
        : null;
    })
    .filter((minutos): minutos is number => minutos !== null);

  if (muestras.length === 0) return undefined;
  return muestras.reduce((suma, minutos) => suma + minutos, 0) / muestras.length;
}

/**
 * ETA del último turno en espera del servicio: posición × minutos por turno.
 * Si hay muestras reales recientes se usan en lugar del promedio configurado.
 */
export function etaMinutos(serviceId: string, state: QueueState): number {
  const servicio = state.servicios.find((item) => item.id === serviceId);
  if (!servicio) return 0;

  const enEspera = state.turnos.filter(
    (ticket) => ticket.serviceId === serviceId && ticket.status === "en_espera",
  );
  if (enEspera.length === 0) return 0;

  const ultimo = enEspera.reduce((a, b) =>
    b.createdAt >= a.createdAt ? b : a,
  );
  const minutosPorTurno = promedioReal(serviceId, state) ?? servicio.avgMinutes;

  return Math.ceil(posicionDe(ultimo.code, state) * minutosPorTurno);
}

/** Estado derivado: `proximo` no se persiste en el turno. */
export function estadoVisual(ticket: Ticket, state: QueueState): EstadoVisual {
  if (ticket.status !== "en_espera") return ticket.status;
  return posicionDe(ticket.code, state) <= notifyAheadLimit()
    ? "proximo"
    : ticket.status;
}

/** Turno con los campos calculados que consumen la API y la UI. */
export function detalleTurno(ticket: Ticket, state: QueueState): TurnoDetalle {
  return {
    ...structuredClone(ticket),
    posicion: posicionDe(ticket.code, state),
    etaMinutos: etaMinutos(ticket.serviceId, state),
    estadoVisual: estadoVisual(ticket, state),
  };
}
