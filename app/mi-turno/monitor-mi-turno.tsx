"use client";

/** Monitor ciudadano y recuperación (FC-06): URL, localStorage y SSE/polling. */

import { useSearchParams } from "next/navigation";
import { use, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { browser } from "react-dom";

import AlertBanner from "@/components/AlertBanner";
import ConnectionBadge from "@/components/ConnectionBadge";
import TicketCard from "@/components/TicketCard";
import { guardarTurno, leerTurno, limpiarTurno } from "@/lib/local-session";
import type { TurnoDetalle } from "@/lib/queue";
import { useQueueSnapshot } from "@/lib/use-queue";
import { normalizarCedula, validarCedula } from "@/lib/validation";

type Origen = "url" | "local" | "formulario";

interface EstadoMonitor {
  cedula: string | null;
  entrada: string;
  origen: Origen | null;
  error: string | null;
  buscando: boolean;
}

const CLASE_INPUT =
  "min-h-12 w-full rounded-lg border-2 border-slate-400 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-500 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

/** La URL prevalece; si no trae cédula se usa la guardada en este dispositivo. */
function estadoInicial(parametro: string | null): EstadoMonitor {
  if (parametro) {
    const validacion = validarCedula(parametro);
    if (validacion.ok) {
      return {
        cedula: validacion.value,
        entrada: validacion.value,
        origen: "url",
        error: null,
        buscando: true,
      };
    }
    return {
      cedula: null,
      entrada: parametro,
      origen: null,
      error: validacion.error,
      buscando: false,
    };
  }

  const guardado = leerTurno();
  if (guardado) {
    return {
      cedula: guardado.cedula,
      entrada: guardado.cedula,
      origen: "local",
      error: null,
      buscando: true,
    };
  }

  return { cedula: null, entrada: "", origen: null, error: null, buscando: false };
}

type ResultadoConsulta =
  | { ok: true; turno: TurnoDetalle }
  | { ok: false; error: string; sinTurno?: boolean; abortado?: boolean };

/** Consulta pura a la API: no toca estado, por eso puede llamarse desde un efecto. */
async function consultarTurno(
  valor: string,
  senal?: AbortSignal,
): Promise<ResultadoConsulta> {
  try {
    const respuesta = await fetch(
      `/api/turnos?cedula=${encodeURIComponent(valor)}`,
      { cache: "no-store", signal: senal },
    );
    if (respuesta.status === 404) {
      return { ok: false, error: "No hay turnos para esa cédula.", sinTurno: true };
    }
    if (!respuesta.ok) {
      const datos = (await respuesta.json().catch(() => ({}))) as {
        error?: string;
      };
      return {
        ok: false,
        error: datos.error ?? `No se pudo consultar el turno (HTTP ${respuesta.status}).`,
      };
    }
    return { ok: true, turno: (await respuesta.json()) as TurnoDetalle };
  } catch (causa) {
    if ((causa as Error).name === "AbortError") {
      return { ok: false, error: "", abortado: true };
    }
    return {
      ok: false,
      error:
        causa instanceof Error
          ? causa.message
          : "No se pudo consultar el turno. Inténtalo de nuevo.",
    };
  }
}

export default function MonitorMiTurno() {
  // Mantiene la lectura de localStorage fuera del render del servidor.
  use(browser("La cédula se recupera de este dispositivo."));

  const searchParams = useSearchParams();
  const { snapshot, connected, error: errorConexion } = useQueueSnapshot();
  const [estado, setEstado] = useState<EstadoMonitor>(() =>
    estadoInicial(searchParams.get("cedula")),
  );
  const [turno, setTurno] = useState<TurnoDetalle | null>(null);
  const [intento, setIntento] = useState(0);

  const aplicarResultado = useCallback((resultado: ResultadoConsulta) => {
    if (!resultado.ok && resultado.abortado) return;
    if (!resultado.ok) {
      if (resultado.sinTurno) {
        setTurno(null);
        limpiarTurno();
      }
      setErrorBusqueda(resultado.error);
      setBuscando(false);
      return;
    }
    setTurno(resultado.turno);
    guardarTurno({ code: resultado.turno.code, cedula: resultado.turno.cedula });
    setErrorBusqueda(null);
    setBuscando(false);
  }, []);

  function setErrorBusqueda(error: string | null) {
    setEstado((anterior) => ({ ...anterior, error }));
  }

  function setBuscando(buscando: boolean) {
    setEstado((anterior) => ({ ...anterior, buscando }));
  }

  useEffect(() => {
    if (!estado.cedula) return;
    const controlador = new AbortController();
    void consultarTurno(estado.cedula, controlador.signal).then(aplicarResultado);
    return () => controlador.abort();
  }, [estado.cedula, intento, aplicarResultado]);

  // El snapshot SSE sustituye a la consulta inicial. El estado final se obtiene
  // con una nueva consulta cuando el turno sale de la lista de activos.
  const turnoVisible = useMemo(() => {
    if (!turno || !snapshot) return turno;
    return (
      snapshot.turnosActivos.find(
        (item) => item.code === turno.code && normalizarCedula(item.cedula) === estado.cedula,
      ) ?? turno
    );
  }, [snapshot, turno, estado.cedula]);

  useEffect(() => {
    if (!snapshot || !turnoVisible || !estado.cedula) return;
    const sigueActivo = snapshot.turnosActivos.some(
      (item) => item.code === turnoVisible.code && normalizarCedula(item.cedula) === estado.cedula,
    );
    if (
      !sigueActivo &&
      (turnoVisible.status === "en_espera" || turnoVisible.status === "en_atencion")
    ) {
      void consultarTurno(estado.cedula).then(aplicarResultado);
    }
  }, [snapshot, turnoVisible, estado.cedula, aplicarResultado]);

  const servicio = useMemo(
    () => snapshot?.servicios.find((item) => item.id === turnoVisible?.serviceId),
    [snapshot, turnoVisible],
  );
  const taquilla = useMemo(
    () => snapshot?.taquillas.find((item) => item.id === turnoVisible?.counterId),
    [snapshot, turnoVisible],
  );
  const turnoEnAtencion = useMemo(() => {
    if (!snapshot || !turnoVisible) return undefined;
    if (turnoVisible.status === "en_atencion") return turnoVisible.code;
    const actual = turnoVisible.counterId
      ? snapshot.enCursoPorTaquilla[turnoVisible.counterId]
      : undefined;
    return (
      actual?.code ??
      snapshot.turnosActivos.find(
        (item) =>
          item.serviceId === turnoVisible.serviceId && item.status === "en_atencion",
      )?.code
    );
  }, [snapshot, turnoVisible]);

  function alBuscar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const validacion = validarCedula(estado.entrada);
    if (!validacion.ok) {
      setErrorBusqueda(validacion.error);
      return;
    }
    setIntento((valor) => valor + 1);
    if (estado.cedula === validacion.value) {
      setEstado((anterior) => ({ ...anterior, error: null, buscando: true }));
      return;
    }
    setEstado({
      cedula: validacion.value,
      entrada: validacion.value,
      origen: "formulario",
      error: null,
      buscando: true,
    });
    window.history.replaceState(
      null,
      "",
      `/mi-turno?cedula=${encodeURIComponent(validacion.value)}`,
    );
  }

  function reintentar() {
    setEstado((anterior) => ({ ...anterior, error: null, buscando: true }));
    setIntento((valor) => valor + 1);
  }

  function cambiarCedula() {
    limpiarTurno();
    setTurno(null);
    setEstado({ cedula: null, entrada: "", origen: null, error: null, buscando: false });
    window.history.replaceState(null, "", "/mi-turno");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-slate-700">Estado de la conexión:</p>
        <ConnectionBadge connected={connected} error={errorConexion} />
      </div>

      {estado.origen === "local" && turnoVisible ? (
        <p
          role="status"
          className="rounded-lg border-l-4 border-slate-900 bg-white p-3 text-base text-slate-800"
        >
          Recuperamos tu turno guardado en este dispositivo.
        </p>
      ) : null}

      {estado.error && turnoVisible ? (
        <p
          role="alert"
          className="rounded-lg border-2 border-amber-700 bg-amber-50 p-3 font-semibold text-amber-950"
        >
          {estado.error}
        </p>
      ) : null}

      {estado.buscando && !turnoVisible ? (
        <p role="status" aria-live="polite" className="font-semibold text-slate-800">
          Buscando tu turno…
        </p>
      ) : null}

      {turnoVisible ? (
        <>
          <AlertBanner notificaciones={turnoVisible.notificaciones} />
          <TicketCard
            turno={turnoVisible}
            servicio={servicio}
            taquilla={taquilla}
            turnoEnAtencion={turnoEnAtencion}
          />
        </>
      ) : null}

      {!turnoVisible && !estado.buscando && estado.cedula ? (
        <section aria-live="polite" className="rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-7">
          <h2 className="text-xl font-bold text-slate-900">No encontramos tu turno</h2>
          <p id="error-busqueda" role="alert" className="mt-2 text-base font-semibold text-red-800">
            {estado.error ?? "No hay turnos para esa cédula."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={reintentar}
              className="min-h-12 rounded-lg bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Reintentar
            </button>
            <button
              type="button"
              onClick={cambiarCedula}
              className="min-h-12 rounded-lg border-2 border-slate-800 px-5 py-3 font-bold text-slate-900 hover:bg-slate-100 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Buscar con otra cédula
            </button>
          </div>
        </section>
      ) : null}

      {!turnoVisible ? (
        <form
          onSubmit={alBuscar}
          noValidate
          className="rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-7"
        >
          <label htmlFor="cedula-monitor" className="block font-bold text-slate-900">
            Buscar mi turno por cédula
          </label>
          <p id="ayuda-cedula-monitor" className="mt-1 text-sm text-slate-700">
            Formato: V-12345678 o E-12345678. Puedes dejar espacios o escribirla en minúsculas.
          </p>
          {estado.error && !estado.cedula ? (
            <p id="error-busqueda" role="alert" className="mt-3 font-semibold text-red-800">
              {estado.error}
            </p>
          ) : null}
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              id="cedula-monitor"
              name="cedula"
              type="text"
              value={estado.entrada}
              onChange={(evento) =>
                setEstado((anterior) => ({
                  ...anterior,
                  entrada: evento.target.value,
                  error: null,
                }))
              }
              placeholder="V-12345678"
              autoComplete="off"
              required
              aria-invalid={Boolean(estado.error && !turnoVisible)}
              aria-describedby={
                estado.error && !turnoVisible
                  ? "ayuda-cedula-monitor error-busqueda"
                  : "ayuda-cedula-monitor"
              }
              className={CLASE_INPUT}
            />
            <button
              type="submit"
              className="min-h-12 shrink-0 rounded-lg bg-slate-900 px-6 py-3 font-bold text-white hover:bg-slate-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Buscar mi turno
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={cambiarCedula}
          className="min-h-11 rounded-lg border-2 border-slate-800 px-5 py-2 font-bold text-slate-900 hover:bg-slate-100 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          Consultar otro turno
        </button>
      )}
    </div>
  );
}
