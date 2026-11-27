/** Alta y recuperación de turnos (FC-02 y FC-03). Next 16: ruta dinámica. */

import { connection } from "next/server";

import { detalleTurno, nextCode, turnoPorCedula } from "../../../lib/queue";
import { getStore, mutate } from "../../../lib/store";
import type { Ticket } from "../../../lib/types";
import { validarCreacionTurno, validarCedula } from "../../../lib/validation";

const SIN_CACHE = { headers: { "Cache-Control": "no-store" } };

function turnoActivo(
  cedula: string,
  serviceId: string,
  turnos: Ticket[],
): Ticket | undefined {
  return turnos.find(
    (turno) =>
      turno.cedula === cedula &&
      turno.serviceId === serviceId &&
      (turno.status === "en_espera" || turno.status === "en_atencion"),
  );
}

/** Recupera el turno activo de una cédula o, si ya cerró, el último. */
export async function GET(request: Request) {
  // `dynamic = "force-dynamic"` es incompatible con `cacheComponents: true`.
  await connection();

  const parametros = new URL(request.url).searchParams;
  const cedula = validarCedula(parametros.get("cedula"));
  if (!cedula.ok) {
    return Response.json({ error: cedula.error }, { status: 400 });
  }

  const servicioId = parametros.get("servicioId") || undefined;
  const turno = turnoPorCedula(cedula.value, servicioId);
  if (!turno) {
    return Response.json(
      { error: "No hay turnos para esa cédula" },
      { status: 404 },
    );
  }

  return Response.json(turno, SIN_CACHE);
}

export async function POST(request: Request) {
  // `dynamic = "force-dynamic"` es incompatible con `cacheComponents: true`.
  await connection();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "El cuerpo de la solicitud debe ser un JSON válido." },
      { status: 400 },
    );
  }

  const estado = getStore();
  const validacion = validarCreacionTurno(body, estado.servicios);
  if (!validacion.ok) {
    return Response.json({ error: validacion.error }, { status: 400 });
  }

  const { cedula, nombre, servicioId, canal } = validacion.value;
  const existente = turnoActivo(cedula, servicioId, estado.turnos);
  if (existente) {
    return Response.json(
      {
        error: "Ya existe un turno activo para esta cédula en el servicio indicado.",
        turnoExistente: detalleTurno(existente, estado),
      },
      { status: 409 },
    );
  }

  let code = "";
  const snapshot = mutate((draft) => {
    code = nextCode(servicioId, draft);
    draft.turnos.push({
      code,
      serviceId: servicioId,
      cedula,
      nombre,
      canal,
      status: "en_espera",
      createdAt: new Date().toISOString(),
      notificaciones: [],
    });
  });

  const creado = snapshot.turnos.find((turno) => turno.code === code);
  if (!creado) {
    return Response.json(
      { error: "No se pudo crear el turno. Inténtelo de nuevo." },
      { status: 500 },
    );
  }

  return Response.json(detalleTurno(creado, snapshot), { status: 201 });
}
