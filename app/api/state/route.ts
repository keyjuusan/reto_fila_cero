/** Snapshot de lectura para monitor, panel y pantalla (FC-03). */

import { connection } from "next/server";

import { snapshotPara } from "../../../lib/queue";

const SIN_CACHE = { headers: { "Cache-Control": "no-store" } };

export async function GET(request: Request) {
  // `dynamic = "force-dynamic"` es incompatible con `cacheComponents: true`.
  await connection();

  const servicioId = new URL(request.url).searchParams.get("servicioId");
  return Response.json(snapshotPara(servicioId || undefined), SIN_CACHE);
}
