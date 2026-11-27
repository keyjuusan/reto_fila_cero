/** Flujo SSE de snapshots completos (FC-04). */

import { connection } from "next/server";

import { snapshotPara } from "../../../lib/queue";
import { subscribe } from "../../../lib/store";

const HEARTBEAT_MS = 20_000;

export async function GET(request: Request) {
  // `dynamic = "force-dynamic"` es incompatible con `cacheComponents: true`.
  await connection();

  const servicioId =
    new URL(request.url).searchParams.get("servicioId") || undefined;
  const encoder = new TextEncoder();

  let controller: ReadableStreamDefaultController<Uint8Array> | null = null;
  let unsubscribe: (() => void) | undefined;
  let heartBeat: ReturnType<typeof setInterval> | undefined;
  let cerrado = false;

  const cerrar = () => {
    if (cerrado) return;
    cerrado = true;
    request.signal.removeEventListener("abort", cerrar);
    if (heartBeat) clearInterval(heartBeat);
    unsubscribe?.();
    try {
      controller?.close();
    } catch {
      // El consumidor ya cerró el stream.
    }
    controller = null;
  };

  const escribir = (texto: string) => {
    if (cerrado || !controller) return;
    try {
      controller.enqueue(encoder.encode(texto));
    } catch {
      cerrar();
    }
  };

  const enviarSnapshot = () => {
    escribir(
      `event: snapshot\ndata: ${JSON.stringify(snapshotPara(servicioId))}\n\n`,
    );
  };

  const stream = new ReadableStream<Uint8Array>({
    start(control) {
      controller = control;
      enviarSnapshot();
      if (cerrado) return;
      unsubscribe = subscribe(enviarSnapshot);
      heartBeat = setInterval(() => escribir(":keep-alive\n\n"), HEARTBEAT_MS);
      request.signal.addEventListener("abort", cerrar, { once: true });
    },
    cancel() {
      cerrar();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
