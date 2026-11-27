/** Llama a un turno en espera y dispara `tu_turno` (FC-08 y FC-09). */

import { connection } from "next/server";

import { ErrorTransicion, llamar } from "../../../../../lib/transitions";

const SIN_CACHE = { headers: { "Cache-Control": "no-store" } };

function responderFallo(error: unknown) {
  if (error instanceof ErrorTransicion) {
    return Response.json({ error: error.message }, { status: error.status, ...SIN_CACHE });
  }
  console.error("[fila-cero] fallo al llamar el turno", error);
  return Response.json(
    { error: "No se pudo llamar el turno." },
    { status: 500, ...SIN_CACHE },
  );
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  // `dynamic = "force-dynamic"` es incompatible con `cacheComponents: true`.
  await connection();
  const { code } = await params;

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json(
      { error: "El cuerpo de la solicitud debe ser un JSON válido." },
      { status: 400, ...SIN_CACHE },
    );
  }

  const taquillaId =
    typeof cuerpo === "object" && cuerpo !== null
      ? (cuerpo as { taquillaId?: unknown }).taquillaId
      : undefined;
  if (typeof taquillaId !== "string" || !taquillaId.trim()) {
    return Response.json(
      { error: "Indica la taquilla que atenderá el turno." },
      { status: 400, ...SIN_CACHE },
    );
  }

  try {
    return Response.json(llamar(code, taquillaId), SIN_CACHE);
  } catch (error) {
    return responderFallo(error);
  }
}
