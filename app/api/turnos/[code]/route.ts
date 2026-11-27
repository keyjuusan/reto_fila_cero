/** Detalle de un turno por código (FC-03). */

import { connection } from "next/server";

import { turnoPorCode } from "../../../../lib/queue";

const SIN_CACHE = { headers: { "Cache-Control": "no-store" } };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  // `dynamic = "force-dynamic"` es incompatible con `cacheComponents: true`.
  await connection();

  const { code } = await params;
  const turno = turnoPorCode(code);
  if (!turno) {
    return Response.json(
      { error: "No se encontró el turno indicado." },
      { status: 404 },
    );
  }

  return Response.json(turno, SIN_CACHE);
}
