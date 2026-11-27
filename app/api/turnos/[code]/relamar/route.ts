/** Re-llama a un turno en atención sin cambiar su estado (FC-08 y FC-09). */

import { connection } from "next/server";

import { ErrorTransicion, rellamar } from "../../../../../lib/transitions";

const SIN_CACHE = { headers: { "Cache-Control": "no-store" } };

function responderFallo(error: unknown) {
  if (error instanceof ErrorTransicion) {
    return Response.json({ error: error.message }, { status: error.status, ...SIN_CACHE });
  }
  console.error("[fila-cero] fallo al re-llamar el turno", error);
  return Response.json(
    { error: "No se pudo re-llamar el turno." },
    { status: 500, ...SIN_CACHE },
  );
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  // `dynamic = "force-dynamic"` es incompatible con `cacheComponents: true`.
  await connection();
  const { code } = await params;

  try {
    return Response.json(rellamar(code), SIN_CACHE);
  } catch (error) {
    return responderFallo(error);
  }
}
