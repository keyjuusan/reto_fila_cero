/** Tipos del dominio de Fila Cero (FC-01). */

export type TicketStatus =
  | "en_espera"
  | "en_atencion"
  | "atendido"
  | "ausente"
  | "cancelado";

/** `proximo` es un estado visual derivado: no se persiste en el turno. */
export type EstadoVisual = TicketStatus | "proximo";

export type Canal = "web" | "telegram" | "presencial";

export type TipoNotificacion = "proximo" | "tu_turno" | "rellamada";

export interface Notificacion {
  id: string;
  tipo: TipoNotificacion;
  mensaje: string;
  createdAt: string;
  leida: boolean;
  taquillaId?: string;
}

export interface Service {
  id: string;
  nombre: string;
  prefix: string;
  avgMinutes: number;
  activo: boolean;
}

export interface Counter {
  id: string;
  nombre: string;
  serviceId: string;
  estado: "libre" | "ocupado";
}

export interface Ticket {
  code: string;
  serviceId: string;
  cedula: string;
  nombre: string;
  canal: Canal;
  status: TicketStatus;
  createdAt: string;
  calledAt?: string;
  servedAt?: string;
  counterId?: string;
  notificaciones: Notificacion[];
}

export interface StoreState {
  version: 1;
  servicios: Service[];
  taquillas: Counter[];
  turnos: Ticket[];
  /** Último correlativo usado por servicio (A: 13 -> siguiente A-014). */
  correlativos: Record<string, number>;
}

/** Snapshot inmutable que se emite a los suscriptores (SSE) y leen los handlers. */
export interface QueueSnapshot {
  servicios: Service[];
  taquillas: Counter[];
  turnos: Ticket[];
  correlativos: Record<string, number>;
  serverTime: string;
}
