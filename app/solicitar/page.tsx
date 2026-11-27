"use client";

/** Flujo de 3 pasos para solicitar un turno (FC-05). */

import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import ServicePicker from "@/components/ServicePicker";
import TicketForm, { type ErrorCampo } from "@/components/TicketForm";
import type { Canal, Service } from "@/lib/types";
import { validarCreacionTurno } from "@/lib/validation";

type Paso = 1 | 2 | 3;
type Errores = Partial<Record<ErrorCampo, string>>;

interface TurnoServidor {
  code: string;
  cedula: string;
  error?: string;
  turnoExistente?: { code: string; cedula: string };
}

const ETAPAS = ["Elegir servicio", "Tus datos", "Confirmar"] as const;

function rutaMiTurno(cedula: string): Route {
  return `/mi-turno?cedula=${encodeURIComponent(cedula)}` as Route;
}

/** La API devuelve mensajes en español; de ahí deducimos qué campo resaltar. */
function campoDelError(mensaje: string): ErrorCampo {
  const texto = mensaje.toLowerCase();
  if (texto.includes("cédula")) return "cedula";
  if (texto.includes("nombre")) return "nombre";
  if (texto.includes("servicio")) return "servicioId";
  if (texto.includes("canal")) return "canal";
  return "general";
}

function guardarTurno(code: string, cedula: string) {
  try {
    window.localStorage.setItem("filaCero", JSON.stringify({ code, cedula }));
  } catch {
    // Algunos navegadores bloquean localStorage; no debe impedir el flujo.
  }
}

export default function SolicitarPage() {
  const router = useRouter();

  const [paso, setPaso] = useState<Paso>(1);
  const [servicios, setServicios] = useState<Service[]>([]);
  const [cargandoServicios, setCargandoServicios] = useState(true);
  const [errorServicios, setErrorServicios] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const [servicioId, setServicioId] = useState("");
  const [cedula, setCedula] = useState("");
  const [nombre, setNombre] = useState("");
  const [canal, setCanal] = useState<Canal>("web");

  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [duplicado, setDuplicado] = useState<{
    code: string;
    cedula: string;
  } | null>(null);

  useEffect(() => {
    const controlador = new AbortController();

    async function cargarServicios() {
      setCargandoServicios(true);
      setErrorServicios(null);
      try {
        const respuesta = await fetch("/api/state", {
          cache: "no-store",
          signal: controlador.signal,
        });
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
        const datos = (await respuesta.json()) as { servicios: Service[] };
        if (!controlador.signal.aborted) {
          setServicios(datos.servicios.filter((servicio) => servicio.activo));
        }
      } catch {
        if (!controlador.signal.aborted) {
          setErrorServicios("No se pudieron cargar los servicios. Inténtelo de nuevo.");
        }
      } finally {
        if (!controlador.signal.aborted) setCargandoServicios(false);
      }
    }

    void cargarServicios();
    return () => controlador.abort();
  }, [intento]);

  const servicioElegido = servicios.find((servicio) => servicio.id === servicioId);

  function elegirServicio(id: string) {
    setServicioId(id);
    setErrores((anteriores) => ({ ...anteriores, servicioId: undefined }));
  }

  function continuar() {
    if (!servicioElegido) {
      setErrores({ servicioId: "Seleccione un servicio para continuar." });
      return;
    }
    setErrores({});
    setPaso(2);
  }

  function cambiarCampo(campo: "cedula" | "nombre" | "canal", valor: string) {
    if (campo === "canal") setCanal(valor as Canal);
    if (campo === "cedula") setCedula(valor);
    if (campo === "nombre") setNombre(valor);
    setErrores((anteriores) => ({ ...anteriores, [campo]: undefined }));
  }

  function revisar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const validacion = validarCreacionTurno(
      { cedula, nombre, servicioId, canal },
      servicios,
    );
    if (!validacion.ok) {
      const campo = campoDelError(validacion.error);
      setErrores({ [campo]: validacion.error });
      if (campo === "servicioId") setPaso(1);
      return;
    }
    setErrores({});
    setPaso(3);
  }

  async function enviar() {
    setEnviando(true);
    setErrores({});
    setDuplicado(null);

    try {
      const respuesta = await fetch("/api/turnos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ cedula, nombre, servicioId, canal }),
      });
      const datos = (await respuesta.json()) as TurnoServidor;

      if (respuesta.status === 409 && datos.turnoExistente) {
        const existente = datos.turnoExistente;
        guardarTurno(existente.code, existente.cedula);
        setDuplicado({ code: existente.code, cedula: existente.cedula });
        return;
      }

      if (!respuesta.ok) {
        const mensaje = datos.error ?? "No se pudo crear el turno. Inténtelo de nuevo.";
        const campo = campoDelError(mensaje);
        setErrores({ [campo]: mensaje });
        if (campo === "servicioId") setPaso(1);
        else if (campo !== "general") setPaso(2);
        return;
      }

      guardarTurno(datos.code, datos.cedula);
      router.push(rutaMiTurno(datos.cedula));
    } catch {
      setErrores({
        general: "No se pudo conectar con el servidor. Inténtelo de nuevo.",
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 px-5 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto w-full max-w-3xl">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center font-semibold text-slate-800 underline-offset-4 hover:underline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          ← Volver al inicio
        </Link>

        <h1 className="mt-5 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
          Solicitar turno
        </h1>
        <p className="mt-2 text-lg text-slate-700">
          Tres pasos rápidos: elegir el servicio, escribir tus datos y confirmar.
        </p>

        <ol aria-label="Pasos de la solicitud" className="mt-6 flex flex-wrap gap-2">
          {ETAPAS.map((etapa, indice) => {
            const numero = (indice + 1) as Paso;
            return (
              <li
                key={etapa}
                aria-current={paso === numero ? "step" : undefined}
                className={`rounded-full border-2 px-4 py-2 text-sm font-bold ${
                  paso === numero
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                {numero}. {etapa}
              </li>
            );
          })}
        </ol>

        {duplicado ? (
          <section
            aria-live="polite"
            className="mt-6 rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-5 text-slate-900"
          >
            <h2 className="text-xl font-bold">Ya tienes un turno activo</h2>
            <p className="mt-2 text-base">
              Tu código existente es{" "}
              <strong className="text-2xl">{duplicado.code}</strong>. No se creó un turno
              nuevo.
            </p>
            <Link
              href={rutaMiTurno(duplicado.cedula)}
              prefetch={false}
              className="mt-4 inline-flex min-h-12 items-center rounded-lg bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              Consultar mi turno
            </Link>
          </section>
        ) : null}

        <div className="mt-6 space-y-6">
          {paso === 1 ? (
            <>
              {cargandoServicios ? (
                <p role="status" aria-live="polite" className="font-semibold text-slate-800">
                  Cargando servicios…
                </p>
              ) : null}
              {errorServicios ? (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="rounded-xl border-2 border-red-600 bg-red-50 p-4 text-slate-900"
                >
                  <p className="font-semibold text-red-800">{errorServicios}</p>
                  <button
                    type="button"
                    onClick={() => setIntento((valor) => valor + 1)}
                    className="mt-3 min-h-12 rounded-lg bg-slate-900 px-5 py-3 font-bold text-white focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    Reintentar
                  </button>
                </div>
              ) : null}
              {!cargandoServicios && !errorServicios ? (
                <>
                  <ServicePicker
                    servicios={servicios}
                    seleccionado={servicioId}
                    alSeleccionar={elegirServicio}
                    error={errores.servicioId}
                  />
                  <button
                    type="button"
                    onClick={continuar}
                    className="min-h-12 rounded-lg bg-slate-900 px-6 py-3 text-base font-bold text-white hover:bg-slate-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    Continuar →
                  </button>
                </>
              ) : null}
            </>
          ) : null}

          {paso === 2 ? (
            <TicketForm
              cedula={cedula}
              nombre={nombre}
              canal={canal}
              errores={errores}
              alCambiar={cambiarCampo}
              alEnviar={revisar}
              alVolver={() => setPaso(1)}
            />
          ) : null}

          {paso === 3 ? (
            <section className="rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-7">
              <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                Paso 3 · Confirma tu solicitud
              </h2>
              <dl className="mt-5 grid gap-3 text-base text-slate-900 sm:grid-cols-2">
                <div>
                  <dt className="font-semibold text-slate-700">Servicio</dt>
                  <dd className="text-lg font-bold">{servicioElegido?.nombre}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">Cédula</dt>
                  <dd className="text-lg font-bold">{cedula}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">Nombre</dt>
                  <dd className="text-lg font-bold">{nombre}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">Canal</dt>
                  <dd className="text-lg font-bold">{canal}</dd>
                </div>
              </dl>
              {errores.general ? (
                <p
                  role="alert"
                  aria-live="assertive"
                  className="mt-5 rounded-lg border-2 border-red-600 bg-red-50 p-3 font-semibold text-red-800"
                >
                  {errores.general}
                </p>
              ) : null}
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void enviar()}
                  disabled={enviando}
                  className="min-h-12 rounded-lg bg-slate-900 px-6 py-3 font-bold text-white hover:bg-slate-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-wait disabled:opacity-60"
                >
                  {enviando ? "Enviando…" : "Solicitar turno"}
                </button>
                <button
                  type="button"
                  onClick={() => setPaso(2)}
                  disabled={enviando}
                  className="min-h-12 rounded-lg border-2 border-slate-800 px-6 py-3 font-bold text-slate-900 hover:bg-slate-100 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:opacity-60"
                >
                  Editar datos
                </button>
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </div>
  );
}
