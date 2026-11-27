/**
 * Acciones del operador (FC-09).
 *
 * Todas las transiciones se ejecutan dentro de `mutate()` (FC-01): validan,
 * mutan, fuerzan el recálculo de proyecciones y emiten el snapshot del SSE.
 * Los errores de reglas de negocio viajan como `ErrorTransicion` para que los
 * Route Handlers respondan con el código HTTP adecuado.
 */

import { notificarRellamada, notificarTurno } from "./notifications";
import {
  detalleTurno,
  snapshotPara,
  type SnapshotPara,
  type TurnoDetalle,
} from "./queue";
import { mutate } from "./store";
import type { StoreState, Ticket, TicketStatus } from "./types";

export interface ResultadoAccion {
  turno: TurnoDetalle;
  snapshot: SnapshotPara;
}

/** Error de validación de una acción: `status` es el código HTTP a devolver. */
export class ErrorTransicion extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ErrorTransicion";
  }
}

const ETIQUETAS: Record<TicketStatus, string> = {
  en_espera: "en espera",
  en_atencion: "en atención",
  atendido: "atendido",
  ausente: "ausente",
  cancelado: "cancelado",
};

function codigoNormal(code: string): string {
  return code.trim().toUpperCase();
}

function obtenerTicket(state: StoreState, code: string): Ticket {
  const ticket = state.turnos.find((item) => item.code === code);
  if (!ticket) {
    throw new ErrorTransicion(404, `No se encontró el turno ${code}.`);
  }
  return ticket;
}

function validarEstado(
  ticket: Ticket,
  permitidos: TicketStatus[],
  accion: string,
): void {
  if (permitidos.includes(ticket.status)) return;
  throw new ErrorTransicion(
    400,
    `No se puede ${accion}: el turno ${ticket.code} está ${ETIQUETAS[ticket.status]}.`,
  );
}

function liberarTaquilla(state: StoreState, counterId?: string): void {
  if (!counterId) return;
  const counter = state.taquillas.find((item) => item.id === counterId);
  if (counter) counter.estado = "libre";
}

function respuesta(code: string): ResultadoAccion {
  const snapshot = snapshotPara();
  const turno = snapshot.turnos.find((item) => item.code === code);
  if (!turno) {
    throw new ErrorTransicion(500, "No se pudo leer el turno tras la acción.");
  }
  return { turno: detalleTurno(turno, snapshot), snapshot };
}

/** Llama a un turno en espera, ocupa su taquilla y dispara `tu_turno`. */
export function llamar(code: string, taquillaId: string): ResultadoAccion {
  const buscado = codigoNormal(code);
  const idTaquilla = taquillaId.trim().toUpperCase();

  mutate((draft) => {
    const ticket = obtenerTicket(draft, buscado);
    validarEstado(ticket, ["en_espera"], "llamar");

    const counter = draft.taquillas.find((item) => item.id === idTaquilla);
    if (!counter) {
      throw new ErrorTransicion(400, `La taquilla ${idTaquilla || "indicada"} no existe.`);
    }
    if (counter.serviceId !== ticket.serviceId) {
      throw new ErrorTransicion(
        400,
        `La taquilla ${counter.id} no atiende el servicio ${ticket.serviceId}.`,
      );
    }
    const ocupada = draft.turnos.some(
      (item) =>
        item.code !== ticket.code &&
        item.counterId === counter.id &&
        item.status === "en_atencion",
    );
    if (ocupada || counter.estado === "ocupado") {
      throw new ErrorTransicion(409, "La taquilla ya está atendiendo un turno");
    }

    if (!notificarTurno(draft, ticket.code, counter.id)) {
      throw new ErrorTransicion(500, "No se pudo registrar el aviso del turno.");
    }
  });

  return respuesta(buscado);
}

/** Añade `rellamada` sin alterar el estado del turno en atención. */
export function rellamar(code: string): ResultadoAccion {
  const buscado = codigoNormal(code);

  mutate((draft) => {
    const ticket = obtenerTicket(draft, buscado);
    validarEstado(ticket, ["en_atencion"], "re-llamar");
    if (!notificarRellamada(draft, ticket.code)) {
      throw new ErrorTransicion(500, "No se pudo registrar la re-llamada.");
    }
  });

  return respuesta(buscado);
}

/** Finaliza la atención, guarda `servedAt` y libera la taquilla. */
export function atender(code: string): ResultadoAccion {
  const buscado = codigoNormal(code);

  mutate((draft) => {
    const ticket = obtenerTicket(draft, buscado);
    validarEstado(ticket, ["en_atencion"], "atender");
    const counterId = ticket.counterId;
    ticket.status = "atendido";
    ticket.servedAt = new Date().toISOString();
    liberarTaquilla(draft, counterId);
  });

  return respuesta(buscado);
}

/** Marca como ausente un turno en espera o en atención y libera su taquilla. */
export function marcarAusente(code: string): ResultadoAccion {
  const buscado = codigoNormal(code);

  mutate((draft) => {
    const ticket = obtenerTicket(draft, buscado);
    validarEstado(ticket, ["en_espera", "en_atencion"], "marcar como ausente");
    const estabaEnAtencion = ticket.status === "en_atencion";
    const counterId = ticket.counterId;
    ticket.status = "ausente";
    ticket.servedAt = new Date().toISOString();
    if (estabaEnAtencion) liberarTaquilla(draft, counterId);
  });

  return respuesta(buscado);
}
