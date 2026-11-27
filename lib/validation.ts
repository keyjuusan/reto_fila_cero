/** Validación manual de entradas (FC-02), sin dependencias externas. */

import type { Canal, Service } from "./types";

const CANALES: readonly Canal[] = ["web", "telegram", "presencial"];
const CEDULA_PATTERN = /^(?:V|E)-\d{6,9}$/;

export interface TurnoInput {
  cedula: string;
  nombre: string;
  servicioId: string;
  canal: Canal;
}

export type ValidationResult =
  | { ok: true; value: TurnoInput }
  | { ok: false; error: string };

function texto(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Acepta `v - 12345678` y devuelve `V-12345678`. */
export function normalizarCedula(value: unknown): string {
  return texto(value).replace(/\s+/g, "").toUpperCase();
}

export type CedulaResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

/** Valida una cédula suelta: la usan el alta y la recuperación de turnos. */
export function validarCedula(value: unknown): CedulaResult {
  const cedula = normalizarCedula(value);
  if (cedula === "") {
    return { ok: false, error: "La cédula es obligatoria." };
  }
  if (!CEDULA_PATTERN.test(cedula)) {
    return {
      ok: false,
      error: "La cédula debe tener el formato V-12345678 o E-12345678 (6 a 9 dígitos).",
    };
  }
  return { ok: true, value: cedula };
}

/**
 * Valida el cuerpo de `POST /api/turnos`.
 * Los servicios se reciben como parámetro para mantener esta función pura.
 */
export function validarCreacionTurno(
  body: unknown,
  servicios: Service[],
): ValidationResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return {
      ok: false,
      error: "Debe enviar un objeto JSON con cédula, nombre, servicioId y canal.",
    };
  }

  const data = body as Record<string, unknown>;

  const cedulaValidada = validarCedula(data.cedula);
  if (!cedulaValidada.ok) {
    return { ok: false, error: cedulaValidada.error };
  }
  const cedula = cedulaValidada.value;

  const nombre = texto(data.nombre).replace(/\s+/g, " ");
  if (nombre.length < 2 || nombre.length > 80) {
    return {
      ok: false,
      error: "El nombre debe tener entre 2 y 80 caracteres.",
    };
  }

  const servicioId = texto(data.servicioId);
  if (servicioId === "") {
    return { ok: false, error: "El servicio es obligatorio." };
  }
  if (!servicios.some((servicio) => servicio.id === servicioId && servicio.activo)) {
    return {
      ok: false,
      error: "El servicio indicado no existe o no está activo.",
    };
  }

  const canal = texto(data.canal);
  if (!CANALES.some((opcion) => opcion === canal)) {
    return {
      ok: false,
      error: "El canal debe ser web, telegram o presencial.",
    };
  }

  return {
    ok: true,
    value: { cedula, nombre, servicioId, canal: canal as Canal },
  };
}
