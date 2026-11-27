/** Alta de turnos (FC-02). Next 16: ruta dinámica, sin caché. */

import { connection } from "next/server";

import { detalleTurno, nextCode } from "../../../lib/queue";
import { getStore, mutate } from "../../../lib/store";
import type { Ticket } from "../../../lib/types";
import { validarCreacionTurno } from "../../../lib/validation";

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
