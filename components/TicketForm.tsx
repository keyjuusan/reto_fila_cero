"use client";

/** Datos personales del paso 2 (FC-05): etiquetas asociadas y errores accesibles. */

import type { FormEvent } from "react";

import type { Canal } from "@/lib/types";

export type CampoFormulario = "cedula" | "nombre" | "canal";
export type ErrorCampo = "cedula" | "nombre" | "canal" | "servicioId" | "general";

interface TicketFormProps {
  cedula: string;
  nombre: string;
  canal: Canal;
  errores: Partial<Record<ErrorCampo, string>>;
  alCambiar: (campo: CampoFormulario, valor: string) => void;
  alEnviar: (evento: FormEvent<HTMLFormElement>) => void;
  alVolver?: () => void;
  textoBoton?: string;
}

const CANALES: ReadonlyArray<{ valor: Canal; etiqueta: string }> = [
  { valor: "web", etiqueta: "Web" },
  { valor: "telegram", etiqueta: "Telegram" },
  { valor: "presencial", etiqueta: "Presencial" },
];

const CLASE_INPUT =
  "min-h-12 w-full rounded-lg border-2 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-500 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700";

export default function TicketForm({
  cedula,
  nombre,
  canal,
  errores,
  alCambiar,
  alEnviar,
  alVolver,
  textoBoton = "Revisar solicitud",
}: TicketFormProps) {
  const borde = (campo: ErrorCampo) =>
    errores[campo] ? "border-red-600 ring-2 ring-red-600" : "border-slate-400";

  return (
    <form
      onSubmit={alEnviar}
      noValidate
      className="rounded-2xl border-2 border-slate-300 bg-white p-5 sm:p-7"
    >
      <h2 className="mb-5 text-xl font-bold text-slate-900 sm:text-2xl">
        Paso 2 · Tus datos
      </h2>

      {errores.general ? (
        <p
          role="alert"
          aria-live="assertive"
          className="mb-5 rounded-lg border-2 border-red-600 bg-red-50 p-3 font-semibold text-red-800"
        >
          {errores.general}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="cedula" className="mb-1 block font-bold text-slate-900">
            Cédula de identidad
          </label>
          <p id="ayuda-cedula" className="mb-2 text-sm text-slate-700">
            Formato: V-12345678 o E-12345678.
          </p>
          <input
            id="cedula"
            name="cedula"
            type="text"
            value={cedula}
            onChange={(evento) => alCambiar("cedula", evento.target.value)}
            placeholder="V-12345678"
            autoComplete="off"
            required
            aria-invalid={Boolean(errores.cedula)}
            aria-describedby={
              errores.cedula ? "ayuda-cedula error-cedula" : "ayuda-cedula"
            }
            className={`${CLASE_INPUT} ${borde("cedula")}`}
          />
          {errores.cedula ? (
            <p
              id="error-cedula"
              role="alert"
              aria-live="assertive"
              className="mt-2 font-semibold text-red-800"
            >
              {errores.cedula}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="nombre" className="mb-1 block font-bold text-slate-900">
            Nombre y apellido
          </label>
          <p id="ayuda-nombre" className="mb-2 text-sm text-slate-700">
            Entre 2 y 80 caracteres.
          </p>
          <input
            id="nombre"
            name="nombre"
            type="text"
            value={nombre}
            onChange={(evento) => alCambiar("nombre", evento.target.value)}
            placeholder="Ana Pérez"
            autoComplete="name"
            maxLength={80}
            required
            aria-invalid={Boolean(errores.nombre)}
            aria-describedby={
              errores.nombre ? "ayuda-nombre error-nombre" : "ayuda-nombre"
            }
            className={`${CLASE_INPUT} ${borde("nombre")}`}
          />
          {errores.nombre ? (
            <p
              id="error-nombre"
              role="alert"
              aria-live="assertive"
              className="mt-2 font-semibold text-red-800"
            >
              {errores.nombre}
            </p>
          ) : null}
        </div>
      </div>

      <fieldset className="mt-6">
        <legend className="mb-2 font-bold text-slate-900">Canal de atención</legend>
        <div className="flex flex-wrap gap-3">
          {CANALES.map(({ valor, etiqueta }) => (
            <label
              key={valor}
              htmlFor={`canal-${valor}`}
              className={`inline-flex min-h-12 items-center gap-2 rounded-lg border-2 px-4 py-2 font-semibold text-slate-900 has-checked:border-slate-900 has-checked:bg-slate-900 has-checked:text-white ${
                errores.canal ? "border-red-600 ring-2 ring-red-600" : "border-slate-400"
              }`}
            >
              <input
                id={`canal-${valor}`}
                type="radio"
                name="canal"
                value={valor}
                checked={canal === valor}
                onChange={() => alCambiar("canal", valor)}
                className="h-5 w-5 accent-slate-900"
              />
              {etiqueta}
            </label>
          ))}
        </div>
        {errores.canal ? (
          <p
            id="error-canal"
            role="alert"
            aria-live="assertive"
            className="mt-2 font-semibold text-red-800"
          >
            {errores.canal}
          </p>
        ) : null}
      </fieldset>

      <div className="mt-7 flex flex-wrap gap-3">
        <button
          type="submit"
          className="min-h-12 rounded-lg bg-slate-900 px-6 py-3 font-bold text-white hover:bg-slate-700 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          {textoBoton}
        </button>
        {alVolver ? (
          <button
            type="button"
            onClick={alVolver}
            className="min-h-12 rounded-lg border-2 border-slate-800 px-6 py-3 font-bold text-slate-900 hover:bg-slate-100 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Volver
          </button>
        ) : null}
      </div>
    </form>
  );
}
