/**
 * Notificaciones persistentes de la cola (FC-07).
 *
 * Los avisos viven dentro de cada turno para que sobrevivan a reinicios y
 * lleguen en el mismo snapshot del SSE que la mutación que los origina.
 * `sincronizarProximos()` se llama desde `mutate()` (FC-01), por lo que este
 * módulo no importa el store ni la cola: evita ciclos y mantiene la mutación
 * atómica.
 */

import type { Notificacion, StoreState, Ticket, TipoNotificacion } from "./types";

/** Umbral por defecto de turnos que faltan para avisar al ciudadano. */
export const UMBRAL_PROXIMIDAD = 3;

function limiteProximidad(): number {
  const configurado = Number(process.env.NOTIFY_AHEAD_N ?? UMBRAL_PROXIMIDAD);
  return Number.isFinite(configurado) ? configurado : UMBRAL_PROXIMIDAD;
}

/** Misma regla que `posicionDe()` de FC-02, sin importar `lib/queue.ts`. */
function posicionEnEspera(code: string, state: StoreState): number {
  const ticket = state.turnos.find((item) => item.code === code);
  if (!ticket) return 0;

  return state.turnos.filter(
    (item) =>
      item.serviceId === ticket.serviceId &&
      item.status === "en_espera" &&
      item.createdAt < ticket.createdAt,
  ).length;
}

/**
 * Webhook opcional: se lanza en segundo plano y nunca bloquea la mutación.
 * Un fallo de red, un timeout o una URL inválida se ignoran silenciosamente.
 */
function enviarWebhook(notificacion: Notificacion, ticket: Ticket): void {
  const url = process.env.NOTIFY_WEBHOOK_URL?.trim();
  if (!url) return;

  const cuerpo = JSON.stringify({
    code: ticket.code,
    tipo: notificacion.tipo,
    mensaje: notificacion.mensaje,
    taquillaId: notificacion.taquillaId,
    createdAt: notificacion.createdAt,
  });

  void Promise.resolve()
    .then(() =>
      fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: cuerpo,
        signal: AbortSignal.timeout(3_000),
      }),
    )
    .catch(() => {
      // Canal opcional: el aviso en la web es obligatorio, este no.
    });
}

/** Añade el aviso si su ID no existe ya; devuelve si se registró. */
export function anadirNotificacion(
  ticket: Ticket,
  tipo: TipoNotificacion,
  mensaje: string,
  id: string,
  taquillaId?: string,
): boolean {
  if (ticket.notificaciones.some((item) => item.id === id)) return false;

  const notificacion: Notificacion = {
    id,
    tipo,
    mensaje,
    createdAt: new Date().toISOString(),
    leida: false,
    ...(taquillaId ? { taquillaId } : {}),
  };
  ticket.notificaciones.push(notificacion);
  enviarWebhook(notificacion, ticket);
  return true;
}

/** Registra una sola vez el aviso de proximidad de los turnos cercanos. */
export function sincronizarProximos(state: StoreState): void {
  for (const ticket of state.turnos) {
    if (ticket.status !== "en_espera") continue;
    const posicion = posicionEnEspera(ticket.code, state);
    if (posicion <= 0 || posicion > limiteProximidad()) continue;

    const aviso =
      posicion === 1
        ? "Falta 1 turno para su llamado"
        : `Faltan ${posicion} turnos para su llamado`;
    anadirNotificacion(ticket, "proximo", aviso, `${ticket.code}-proximo`);
  }
}
