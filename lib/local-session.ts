/** Sesión local del ciudadano (FC-06): solo código y cédula, en este dispositivo. */

import { normalizarCedula } from "./validation";

const CLAVE = "filaCero";

export interface TurnoGuardado {
  code: string;
  cedula: string;
}

function esTurnoGuardado(valor: unknown): valor is TurnoGuardado {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) {
    return false;
  }
  const datos = valor as Record<string, unknown>;
  return (
    typeof datos.code === "string" &&
    datos.code.trim() !== "" &&
    typeof datos.cedula === "string" &&
    datos.cedula.trim() !== ""
  );
}

/** Guarda únicamente el turno de la cédula consultada; nunca datos de terceros. */
export function guardarTurno({ code, cedula }: TurnoGuardado): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      CLAVE,
      JSON.stringify({
        code: code.trim().toUpperCase(),
        cedula: normalizarCedula(cedula),
      }),
    );
  } catch {
    // localStorage puede estar bloqueado; la recuperación por cédula sigue disponible.
  }
}

export function leerTurno(): TurnoGuardado | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CLAVE);
    if (!raw) return null;
    const datos: unknown = JSON.parse(raw);
    if (!esTurnoGuardado(datos)) return null;
    return {
      code: datos.code.trim().toUpperCase(),
      cedula: normalizarCedula(datos.cedula),
    };
  } catch {
    return null;
  }
}

export function limpiarTurno(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    // Nada que limpiar si el almacenamiento no está disponible.
  }
}
