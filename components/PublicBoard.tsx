"use client";

/** Sala de espera pública: últimos llamados, taquillas y reloj local (FC-11). */

import { useEffect, useRef, useState } from "react";

import type { SnapshotPara } from "@/lib/queue";
import type { EstadoVisual } from "@/lib/types";

import ConnectionBadge from "./ConnectionBadge";

interface PublicBoardProps {
  snapshot: SnapshotPara | null;
  connected: boolean;
  connectionError?: string | null;
}

const ESTILO_ESTADO: Record<EstadoVisual, { texto: string; clase: string }> = {
  en_espera: {
    texto: "En espera",
    clase: "border-slate-400 bg-slate-700 text-slate-50",
  },
  proximo: {
    texto: "Próximo",
    clase: "border-amber-300 bg-amber-400/20 text-amber-100",
  },
  en_atencion: {
    texto: "En atención",
    clase: "border-cyan-300 bg-cyan-400/20 text-cyan-100",
  },
  atendido: {
    texto: "Atendido",
    clase: "border-emerald-400 bg-emerald-500/25 text-emerald-100",
  },
  ausente: {
    texto: "Ausente",
    clase: "border-red-400 bg-red-500/25 text-red-100",
  },
  cancelado: {
    texto: "Cancelado",
    clase: "border-slate-500 bg-slate-800 text-slate-300",
  },
};

/** La hora se calcula sólo en el cliente para evitar desajustes de hidratación. */
function useReloj(): { hora: string; fecha: string } {
  const [hora, setHora] = useState("");
  const [fecha, setFecha] = useState("");

  useEffect(() => {
    const actualizar = () => {
      const ahora = new Date();
      setHora(
        ahora.toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
      const dia = ahora.toLocaleDateString("es-ES", {
        weekday: "long",
        day: "numeric",
        month: "long",
      });
      setFecha(dia.charAt(0).toUpperCase() + dia.slice(1));
    };

    actualizar();
    // 15 s garantizan que el minuto cambie a más tardar justo al pasar la hora.
    const temporizador = setInterval(actualizar, 15_000);
    return () => clearInterval(temporizador);
  }, []);

  return { hora, fecha };
}

export default function PublicBoard({
  snapshot,
  connected,
  connectionError,
}: PublicBoardProps) {
  const { hora, fecha } = useReloj();
  const tablero = useRef<HTMLElement>(null);
  const [pantallaCompleta, setPantallaCompleta] = useState(false);

  useEffect(() => {
    const sincronizar = () => {
      setPantallaCompleta(document.fullscreenElement === tablero.current);
    };
    document.addEventListener("fullscreenchange", sincronizar);
    return () => document.removeEventListener("fullscreenchange", sincronizar);
  }, []);

  async function alternarPantallaCompleta(): Promise<void> {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await tablero.current?.requestFullscreen();
      }
    } catch {
      // El navegador puede denegar la petición: la vista normal sigue siendo válida.
    }
  }

  const nombreServicio = (serviceId: string): string =>
    snapshot?.servicios.find((servicio) => servicio.id === serviceId)?.nombre ??
    serviceId;

  /** `ultimosLlamados` ya viene ordenado por `calledAt` descendente y limitado a 6. */
  const llamados = snapshot?.ultimosLlamados ?? [];

  return (
    <section
      ref={tablero}
      aria-labelledby="pantalla-titulo"
      className="flex w-full flex-1 flex-col bg-slate-950 px-5 py-8 text-white sm:px-10 sm:py-10"
    >
      <div className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-slate-700 pb-6">
        <div>
          <p className="text-sm font-black uppercase tracking-[0.3em] text-cyan-300 sm:text-base">
            Fila Cero · Sala de espera
          </p>
          <h1
            id="pantalla-titulo"
            className="mt-2 text-3xl font-black tracking-tight sm:text-5xl"
          >
            Últimos turnos llamados
          </h1>
        </div>
        <div className="flex flex-col items-start gap-4 sm:items-end">
          <div aria-label="Hora local" className="text-left sm:text-right">
            <p className="text-4xl font-black tabular-nums text-white sm:text-5xl">
              {hora || "--:--"}
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-300 sm:text-base">
              {fecha || "Cargando hora local…"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <ConnectionBadge connected={connected} error={connectionError} />
            <button
              type="button"
              aria-pressed={pantallaCompleta}
              onClick={() => void alternarPantallaCompleta()}
              className="min-h-11 rounded-lg border-2 border-cyan-300 px-4 py-2 text-sm font-bold text-cyan-100 hover:bg-cyan-400/20 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              {pantallaCompleta ? "Salir de pantalla completa" : "Pantalla completa"}
            </button>
          </div>
        </div>
      </div>

      <section aria-labelledby="taquillas-titulo" className="mt-7">
        <h2
          id="taquillas-titulo"
          className="text-lg font-bold uppercase tracking-wide text-slate-300 sm:text-xl"
        >
          Estado de taquillas
        </h2>
        {snapshot ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {snapshot.taquillas.map((taquilla) => {
              const actual = snapshot.enCursoPorTaquilla[taquilla.id];
              return (
                <div
                  key={taquilla.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-slate-700 bg-slate-900 px-5 py-3"
                >
                  <span className="text-2xl font-black text-white">{taquilla.id}</span>
                  <span
                    className={`text-lg font-bold ${
                      actual ? "text-cyan-200" : "text-slate-400"
                    }`}
                  >
                    {actual ? `Atendiendo ${actual.code}` : "Libre"}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p role="status" className="mt-3 text-lg font-semibold text-slate-300">
            Cargando el estado de las taquillas…
          </p>
        )}
      </section>

      <section aria-labelledby="llamados-titulo" className="mt-8 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="llamados-titulo" className="text-2xl font-black sm:text-3xl">
            Últimos 6 llamados
          </h2>
          <p className="text-sm font-semibold text-slate-400 sm:text-base">
            Código · Servicio · Taquilla · Estado
          </p>
        </div>

        {llamados.length > 0 ? (
          <div
            aria-live="polite"
            className="mt-4 overflow-x-auto rounded-2xl border-2 border-slate-700"
          >
            <table className="w-full min-w-[720px] border-collapse text-left">
              <caption className="sr-only">
                Últimos seis turnos llamados con su servicio, taquilla y estado
              </caption>
              <thead className="bg-slate-800 text-base font-bold uppercase tracking-wide text-slate-200 sm:text-lg">
                <tr>
                  <th scope="col" className="px-5 py-4">
                    Turno
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Servicio
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Taquilla
                  </th>
                  <th scope="col" className="px-5 py-4">
                    Estado
                  </th>
                </tr>
              </thead>
              <tbody>
                {llamados.map((turno) => {
                  const estado = ESTILO_ESTADO[turno.estadoVisual];
                  return (
                    <tr
                      key={turno.code}
                      className="border-t-2 border-slate-700 odd:bg-slate-900 even:bg-slate-950"
                    >
                      <td className="px-5 py-4 text-3xl font-black tabular-nums text-white sm:text-4xl">
                        {turno.code}
                      </td>
                      <td className="px-5 py-4 text-xl font-bold text-slate-100 sm:text-2xl">
                        {nombreServicio(turno.serviceId)}
                      </td>
                      <td className="px-5 py-4 text-2xl font-black text-white sm:text-3xl">
                        {turno.counterId ?? "—"}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex min-h-11 items-center rounded-lg border-2 px-4 py-2 text-lg font-black sm:text-xl ${estado.clase}`}
                        >
                          {estado.texto}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            role="status"
            className="mt-4 rounded-2xl border-2 border-dashed border-slate-700 bg-slate-900 px-6 py-10 text-xl font-semibold text-slate-200 sm:text-2xl"
          >
            {snapshot
              ? "Aún no hay turnos llamados. La pantalla se actualizará en cuanto se llame uno."
              : "Cargando la sala de espera…"}
          </div>
        )}
      </section>

      <p className="mt-8 text-sm text-slate-400 sm:text-base">
        Los datos se actualizan en tiempo real. Esta pantalla no muestra nombres ni
        cédulas de los ciudadanos.
      </p>
    </section>
  );
}
