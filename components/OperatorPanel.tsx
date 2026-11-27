"use client";

/** Panel del funcionario: selecciona taquilla y ejecuta las 4 acciones (FC-10). */

import Link from "next/link";
import { useRef, useState } from "react";

import type { SnapshotPara } from "@/lib/queue";

import ConfirmButton from "./ConfirmButton";
import ConnectionBadge from "./ConnectionBadge";

interface OperatorPanelProps {
  snapshot: SnapshotPara | null;
  connected: boolean;
  connectionError?: string | null;
  taquillaId: string;
  onSeleccionarTaquilla: (id: string) => void;
}

type Accion = "llamar" | "rellamar" | "atender" | "ausente";

interface RespuestaAccion {
  error?: string;
  snapshot?: SnapshotPara;
}

const RUTA_ACCION: Record<Accion, string> = {
  llamar: "llamar",
  rellamar: "relamar",
  atender: "atender",
  ausente: "ausente",
};

const CLASE_BOTON =
  "min-h-20 rounded-xl border-2 px-4 py-4 text-lg font-black transition-colors disabled:cursor-not-allowed disabled:border-slate-400 disabled:bg-slate-300 disabled:text-slate-600 focus-visible:outline-4 focus-visible:outline-offset-2";

/** V-12345678 → V-12***78; nunca se muestra la cédula completa en pantalla. */
function mascaraCedula(cedula: string): string {
  const valor = cedula.trim();
  const conPrefijo = /^([A-Za-z]-)(\d+)$/.exec(valor);
  if (conPrefijo) {
    const digitos = conPrefijo[2];
    return digitos.length <= 4
      ? `${conPrefijo[1]}***`
      : `${conPrefijo[1]}${digitos.slice(0, 2)}***${digitos.slice(-2)}`;
  }
  return valor.length <= 4 ? "***" : `${valor.slice(0, 2)}***${valor.slice(-2)}`;
}

function hora(valor?: string): string | null {
  if (!valor) return null;
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime())
    ? null
    : fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}

async function pedirAccion(
  code: string,
  accion: Accion,
  taquillaId: string,
): Promise<RespuestaAccion> {
  const respuesta = await fetch(
    `/api/turnos/${encodeURIComponent(code)}/${RUTA_ACCION[accion]}`,
    {
      method: "POST",
      headers: accion === "llamar" ? { "Content-Type": "application/json" } : undefined,
      body: accion === "llamar" ? JSON.stringify({ taquillaId }) : undefined,
      cache: "no-store",
    },
  );
  const datos = (await respuesta.json().catch(() => ({}))) as RespuestaAccion;
  if (!respuesta.ok) {
    throw new Error(datos.error ?? `No se pudo completar la acción (HTTP ${respuesta.status}).`);
  }
  return datos;
}

export default function OperatorPanel({
  snapshot,
  connected,
  connectionError,
  taquillaId,
  onSeleccionarTaquilla,
}: OperatorPanelProps) {
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [accionEnCurso, setAccionEnCurso] = useState<Accion | null>(null);
  /** Respuesta de la mutación: vista inmediata sólo mientras no llega un SSE más reciente. */
  const [snapshotAccion, setSnapshotAccion] = useState<{
    base: SnapshotPara | null;
    taquillaId: string;
    snapshot: SnapshotPara;
  } | null>(null);
  const ocupado = useRef(false);

  const vista =
    snapshotAccion &&
    snapshotAccion.base === snapshot &&
    snapshotAccion.taquillaId === taquillaId
      ? snapshotAccion.snapshot
      : snapshot;
  const taquilla = vista?.taquillas.find((item) => item.id === taquillaId) ?? null;
  const servicio = vista?.servicios.find((item) => item.id === taquilla?.serviceId);
  const enAtencion = taquilla
    ? (vista?.enCursoPorTaquilla[taquilla.id] ?? null)
    : null;
  const siguiente = (vista?.turnos ?? [])
    .filter((turno) => turno.serviceId === taquilla?.serviceId && turno.status === "en_espera")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.code.localeCompare(b.code))[0];

  async function ejecutar(accion: Accion): Promise<void> {
    const code = accion === "llamar" ? siguiente?.code : enAtencion?.code;
    if (!code || !taquilla || ocupado.current) return;

    // El ref se bloquea antes del primer await: los clics rápidos no duplican la POST.
    ocupado.current = true;
    setAccionEnCurso(accion);
    setErrorAccion(null);
    try {
      const respuesta = await pedirAccion(code, accion, taquilla.id);
      if (respuesta.snapshot) {
        setSnapshotAccion({ base: snapshot, taquillaId, snapshot: respuesta.snapshot });
      }
    } catch (error) {
      setErrorAccion(error instanceof Error ? error.message : "No se pudo completar la acción.");
    } finally {
      ocupado.current = false;
      setAccionEnCurso(null);
    }
  }

  return (
    <section aria-labelledby="operador-titulo" aria-busy={accionEnCurso !== null}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-blue-700">
            Atención ciudadana
          </p>
          <h1 id="operador-titulo" className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
            Panel del operador
          </h1>
          <p className="mt-2 text-lg text-slate-700">
            Elige tu taquilla, llama al siguiente turno y gestiona la atención.
          </p>
        </div>
        <ConnectionBadge connected={connected} error={connectionError} />
      </div>

      {errorAccion ? (
        <div
          role="alert"
          aria-live="assertive"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-red-800 bg-red-100 p-4 text-red-950"
        >
          <p className="font-bold">{errorAccion}</p>
          <button
            type="button"
            onClick={() => setErrorAccion(null)}
            className="min-h-11 rounded-lg border-2 border-red-800 px-4 py-1 font-bold hover:bg-red-200 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-red-900"
          >
            Cerrar
          </button>
        </div>
      ) : null}

      <section
        aria-labelledby="taquillas-titulo"
        className="mt-8 rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-6"
      >
        <h2 id="taquillas-titulo" className="text-xl font-black text-slate-900">
          1. Selecciona tu taquilla
        </h2>
        <div role="group" aria-label="Taquillas disponibles" className="mt-4 grid gap-3 sm:grid-cols-2">
          {vista?.taquillas.map((item) => {
            const seleccionada = item.id === taquillaId;
            const nombreServicio = vista.servicios.find((serv) => serv.id === item.serviceId);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={seleccionada}
                onClick={() => onSeleccionarTaquilla(item.id)}
                className={`min-h-20 rounded-xl border-2 p-4 text-left transition-colors focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-800 ${
                  seleccionada
                    ? "border-blue-800 bg-blue-100 ring-4 ring-blue-200"
                    : "border-slate-400 bg-slate-50 hover:border-blue-700 hover:bg-blue-50"
                }`}
              >
                <span className="block text-xl font-black text-slate-950">
                  {item.id} → {item.serviceId}
                </span>
                <span className="mt-1 block text-base font-semibold text-slate-800">
                  {item.nombre} · {nombreServicio?.nombre ?? item.serviceId}
                </span>
                <span className="mt-1 block text-sm font-bold text-slate-700">
                  {item.estado === "libre" ? "Libre" : "Ocupada"}
                </span>
              </button>
            );
          })}
        </div>
        {!taquilla ? (
          <p className="mt-3 font-semibold text-slate-700">
            Selecciona una taquilla para ver su turno y las acciones disponibles.
          </p>
        ) : null}
      </section>

      <section
        aria-labelledby="turno-actual-titulo"
        className="mt-6 rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-6"
      >
        <h2 id="turno-actual-titulo" className="text-xl font-black text-slate-900">
          2. Turno en atención
        </h2>
        {enAtencion ? (
          <div className="mt-4 rounded-xl border-2 border-blue-800 bg-blue-50 p-5 sm:p-6">
            <p className="text-sm font-bold uppercase tracking-wide text-blue-900">
              {servicio?.nombre ?? enAtencion.serviceId} · {taquilla?.id}
            </p>
            <p className="mt-2 text-5xl font-black tabular-nums tracking-tight text-blue-950 sm:text-6xl">
              {enAtencion.code}
            </p>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-sm font-semibold text-slate-700">Ciudadano</dt>
                <dd className="text-lg font-bold text-slate-950">{enAtencion.nombre}</dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-slate-700">Cédula</dt>
                <dd className="text-lg font-bold tabular-nums text-slate-950">
                  {mascaraCedula(enAtencion.cedula)}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-slate-700">Llamado</dt>
                <dd className="text-lg font-bold text-slate-950">
                  {hora(enAtencion.calledAt) ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-semibold text-slate-700">Canal</dt>
                <dd className="text-lg font-bold text-slate-950">{enAtencion.canal}</dd>
              </div>
            </dl>
          </div>
        ) : (
          <p role="status" className="mt-3 font-semibold text-slate-700">
            {taquilla
              ? `No hay ningún turno en atención en ${taquilla.id}.`
              : "Selecciona una taquilla para consultar su turno."}
          </p>
        )}
      </section>

      <section
        aria-label="Acciones del operador"
        className="mt-6 rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-6"
      >
        <h2 className="text-xl font-black text-slate-900">3. Acciones</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <button
              type="button"
              disabled={!taquilla || !siguiente || accionEnCurso !== null}
              onClick={() => void ejecutar("llamar")}
              className={`${CLASE_BOTON} border-blue-900 bg-blue-700 text-white hover:bg-blue-800`}
            >
              Llamar siguiente
            </button>
            <p aria-live="polite" className="mt-2 text-sm font-semibold text-slate-700">
              {siguiente
                ? `Siguiente: ${siguiente.code} · ${servicio?.nombre ?? servicio?.id ?? taquilla?.serviceId}`
                : "No hay turnos pendientes"}
            </p>
          </div>
          <button
            type="button"
            disabled={!enAtencion || accionEnCurso !== null}
            onClick={() => void ejecutar("rellamar")}
            className={`${CLASE_BOTON} border-indigo-900 bg-indigo-700 text-white hover:bg-indigo-800`}
          >
            Re-llamar
          </button>
          <button
            type="button"
            disabled={!enAtencion || accionEnCurso !== null}
            onClick={() => void ejecutar("atender")}
            className={`${CLASE_BOTON} border-emerald-900 bg-emerald-700 text-white hover:bg-emerald-800`}
          >
            Atendido
          </button>
          <ConfirmButton
            label="Ausente"
            pregunta={`¿Marcar el turno ${enAtencion?.code ?? ""} como ausente?`}
            confirmLabel="Sí, ausente"
            disabled={!enAtencion}
            busy={accionEnCurso !== null}
            onConfirm={() => ejecutar("ausente")}
          />
        </div>
        <p className="mt-4 text-sm text-slate-700">
          La vista se actualiza sola cuando el servidor emite un nuevo estado.
        </p>
      </section>

      <p className="mt-6 text-sm text-slate-700">
        <Link
          href="/"
          className="font-bold text-blue-800 underline-offset-4 hover:underline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-800"
        >
          ← Volver al inicio
        </Link>
      </p>
    </section>
  );
}
