"use client";

/** Hook de tiempo real con SSE y fallback a polling (FC-04). */

import { useEffect, useState } from "react";

import type { SnapshotPara } from "./queue";

const POLL_MS = 5_000;
export const MENSAJE_SIN_CONEXION = "Sin conexión — actualizando cada 5 s";

export interface UseQueueSnapshot {
  snapshot: SnapshotPara | null;
  connected: boolean;
  error: string | null;
}

/**
 * Carga el estado inicial, se suscribe a `/api/stream` y, si EventSource falla,
 * consulta `/api/state` cada 5 s mientras intenta reconectar.
 */
export function useQueueSnapshot(servicioId?: string): UseQueueSnapshot {
  const [snapshot, setSnapshot] = useState<SnapshotPara | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    let fuente: EventSource | null = null;
    let polling: ReturnType<typeof setInterval> | null = null;
    let reintento: ReturnType<typeof setTimeout> | null = null;
    let abortador: AbortController | null = null;
    /** Mientras SSE está caído, los datos vienen del polling de respaldo. */
    let enPolling = false;

    const consulta = servicioId
      ? `?servicioId=${encodeURIComponent(servicioId)}`
      : "";

    async function cargarEstado() {
      abortador?.abort();
      abortador = new AbortController();
      try {
        const respuesta = await fetch(`/api/state${consulta}`, {
          cache: "no-store",
          signal: abortador.signal,
        });
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        const datos = (await respuesta.json()) as SnapshotPara;
        if (!vivo) return;
        setSnapshot(datos);
        // Si el polling responde aunque SSE siga caído, el badge debe indicarlo.
        if (enPolling) setError(MENSAJE_SIN_CONEXION);
      } catch (causa) {
        if (vivo && (causa as Error).name !== "AbortError") {
          setError(MENSAJE_SIN_CONEXION);
        }
      }
    }

    function detenerPolling() {
      if (polling) {
        clearInterval(polling);
        polling = null;
      }
    }

    function iniciarPolling() {
      if (polling) return;
      enPolling = true;
      void cargarEstado();
      polling = setInterval(() => void cargarEstado(), POLL_MS);
    }

    function conectar() {
      if (!vivo) return;
      fuente?.close();
      fuente = new EventSource(`/api/stream${consulta}`);

      fuente.addEventListener("open", () => {
        if (!vivo) return;
        enPolling = false;
        setConnected(true);
        setError(null);
        detenerPolling();
        if (reintento) {
          clearTimeout(reintento);
          reintento = null;
        }
      });

      fuente.addEventListener("snapshot", (evento: MessageEvent) => {
        if (!vivo) return;
        try {
          const datos = JSON.parse(evento.data as string) as SnapshotPara;
          enPolling = false;
          setSnapshot(datos);
          setConnected(true);
          setError(null);
        } catch {
          setError("El estado recibido no es válido.");
        }
      });

      fuente.addEventListener("error", () => {
        if (!vivo) return;
        setConnected(false);
        setError("Reconectando…");
        fuente?.close();
        fuente = null;
        iniciarPolling();
        if (!reintento) {
          reintento = setTimeout(() => {
            reintento = null;
            conectar();
          }, POLL_MS);
        }
      });
    }

    void cargarEstado();
    conectar();

    return () => {
      vivo = false;
      fuente?.close();
      detenerPolling();
      if (reintento) clearTimeout(reintento);
      abortador?.abort();
    };
  }, [servicioId]);

  return { snapshot, connected, error };
}
