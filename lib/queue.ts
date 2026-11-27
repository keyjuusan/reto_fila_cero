/**
 * Reglas de negocio y proyecciones de lectura de la cola (FC-02 y FC-03).
 *
 * Las funciones de cálculo son puras salvo `nextCode`, que incrementa el
 * correlativo del estado que recibe; por eso debe llamarse dentro de
 * `mutate()`, sobre la copia mutable del store. Las proyecciones `snapshotPara`,
 * `turnoPorCedula` y `turnoPorCode` leen el store y devuelven siempre copias.
 */

import { getSnapshot, getStore } from "./store";
import type {
  EstadoVisual,
  QueueSnapshot,
  StoreState,
  Ticket,
  TicketStatus,
} from "./types";
import { normalizarCedula } from "./validation";

/** Subconjunto del estado que necesitan los cálculos de la cola. */
export type QueueState = Pick<StoreState, "servicios" | "turnos" | "correlativos">;

export interface TurnoDetalle extends Ticket {
  /** Turnos en espera delante de este, con `createdAt` estrictamente menor. */
  posicion: number;
  etaMinutos: number;
  estadoVisual: EstadoVisual;
}

/** Turno sin datos personales, apto para la pantalla pública (FC-11). */
export interface TurnoResumen {
  code: string;
  serviceId: string;
  status: TicketStatus;
  estadoVisual: EstadoVisual;
  posicion: number;
  etaMinutos: number;
  counterId?: string;
  createdAt: string;
  calledAt?: string;
  servedAt?: string;
}

/** Snapshot de lectura con las proyecciones que consumen monitor, panel y pantalla. */
export interface SnapshotPara extends QueueSnapshot {
  /** Turnos en espera o atención del servicio, de más antiguo a más reciente. */
  turnosActivos: TurnoDetalle[];
  /** Turno en atención de cada taquilla; `null` si la taquilla está libre. */
  enCursoPorTaquilla: Record<string, TurnoDetalle | null>;
  /** Últimos 6 turnos llamados (sin cédula ni nombre). */
  ultimosLlamados: TurnoResumen[];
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

/** Proyección sin PII para la pantalla pública. */
function resumenDe(ticket: Ticket, state: QueueState): TurnoResumen {
  const detalle = detalleTurno(ticket, state);
  return {
    code: detalle.code,
    serviceId: detalle.serviceId,
    status: detalle.status,
    estadoVisual: detalle.estadoVisual,
    posicion: detalle.posicion,
    etaMinutos: detalle.etaMinutos,
    ...(detalle.counterId ? { counterId: detalle.counterId } : {}),
    createdAt: detalle.createdAt,
    ...(detalle.calledAt ? { calledAt: detalle.calledAt } : {}),
    ...(detalle.servedAt ? { servedAt: detalle.servedAt } : {}),
  };
}

/**
 * Snapshot serializable para `/api/state` y el SSE (FC-04).
 * `servicioId` filtra taquillas y turnos; los servicios se devuelven completos
 * para que la UI pueda mostrar el selector.
 */
export function snapshotPara(servicioId?: string): SnapshotPara {
  const snapshot = getSnapshot();
  const filtro = servicioId?.trim();
  const turnos = filtro
    ? snapshot.turnos.filter((ticket) => ticket.serviceId === filtro)
    : snapshot.turnos;
  const taquillas = filtro
    ? snapshot.taquillas.filter((taquilla) => taquilla.serviceId === filtro)
    : snapshot.taquillas;
  const estado: QueueState = {
    servicios: snapshot.servicios,
    turnos: snapshot.turnos,
    correlativos: snapshot.correlativos,
  };

  const turnosActivos = turnos
    .filter(
      (ticket) =>
        ticket.status === "en_espera" || ticket.status === "en_atencion",
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((ticket) => detalleTurno(ticket, estado));

  const enCursoPorTaquilla: Record<string, TurnoDetalle | null> = {};
  for (const taquilla of taquillas) {
    const actual = turnos.find(
      (ticket) =>
        ticket.counterId === taquilla.id && ticket.status === "en_atencion",
    );
    enCursoPorTaquilla[taquilla.id] = actual
      ? detalleTurno(actual, estado)
      : null;
  }

  const ultimosLlamados = turnos
    .filter((ticket) => Boolean(ticket.calledAt))
    .sort((a, b) => (b.calledAt ?? "").localeCompare(a.calledAt ?? ""))
    .slice(0, 6)
    .map((ticket) => resumenDe(ticket, estado));

  return {
    ...snapshot,
    taquillas,
    turnos,
    turnosActivos,
    enCursoPorTaquilla,
    ultimosLlamados,
  };
}

/** Prioridad al recuperar: en atención > en espera > estados finales. */
function prioridad(ticket: Ticket): number {
  if (ticket.status === "en_atencion") return 2;
  if (ticket.status === "en_espera") return 1;
  return 0;
}

function momento(ticket: Ticket): string {
  return ticket.servedAt ?? ticket.calledAt ?? ticket.createdAt;
}

function elegirTurno(candidatos: Ticket[]): Ticket | undefined {
  return candidatos.reduce<Ticket | undefined>((mejor, actual) => {
    if (!mejor) return actual;
    const diferencia = prioridad(actual) - prioridad(mejor);
    if (diferencia !== 0) return diferencia > 0 ? actual : mejor;
    return momento(actual) >= momento(mejor) ? actual : mejor;
  }, undefined);
}

/**
 * Recupera el turno de una cédula: prefiere el activo (servicio opcional) y,
 * si no hay ninguno, devuelve el último cerrado para mostrar el cierre.
 * Nunca incluye turnos de otras cédulas.
 */
export function turnoPorCedula(
  cedula: string,
  servicioId?: string,
): TurnoDetalle | undefined {
  const estado = getStore();
  const filtro = servicioId?.trim();
  const candidatos = estado.turnos.filter(
    (ticket) =>
      normalizarCedula(ticket.cedula) === cedula &&
      (!filtro || ticket.serviceId === filtro),
  );
  if (candidatos.length === 0) return undefined;

  const activos = candidatos.filter(
    (ticket) =>
      ticket.status === "en_espera" || ticket.status === "en_atencion",
  );
  const elegido = elegirTurno(activos.length > 0 ? activos : candidatos);
  return elegido ? detalleTurno(elegido, estado) : undefined;
}

/** Detalle completo de un turno por su código (p. ej. `A-014`). */
export function turnoPorCode(code: string): TurnoDetalle | undefined {
  const estado = getStore();
  const buscado = code.trim().toUpperCase();
  const ticket = estado.turnos.find((item) => item.code === buscado);
  return ticket ? detalleTurno(ticket, estado) : undefined;
}
