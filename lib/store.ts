/**
 * Almacén único de la cola (FC-01).
 *
 * - Persiste en `data/store.json` con escritura atómica (tmp + rename).
 * - Vive en `globalThis` para sobrevivir al HMR de `next dev`.
 * - Emite un snapshot completo a cada suscriptor tras cualquier mutación.
 */

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { sincronizarProximos } from "./notifications";
import type { QueueSnapshot, StoreState } from "./types";

export const STORE_PATH = join(process.cwd(), "data", "store.json");

type Listener = (snapshot: QueueSnapshot) => void;

type StoreCache = {
  state: StoreState;
  listeners: Set<Listener>;
};

const globalForStore = globalThis as typeof globalThis & {
  __filaCeroStore?: StoreCache;
};

export function createSeedState(): StoreState {
  return {
    version: 1,
    servicios: [
      {
        id: "A",
        nombre: "Información General",
        prefix: "A",
        avgMinutes: 5,
        activo: true,
      },
      {
        id: "B",
        nombre: "Recepción de Documentos",
        prefix: "B",
        avgMinutes: 8,
        activo: true,
      },
    ],
    taquillas: [
      { id: "T1", nombre: "Taquilla 1", serviceId: "A", estado: "libre" },
      { id: "T2", nombre: "Taquilla 2", serviceId: "B", estado: "libre" },
    ],
    turnos: [],
    correlativos: { A: 13, B: 2 },
  };
}

function persist(state: StoreState): void {
  mkdirSync(dirname(STORE_PATH), { recursive: true });
  const tempPath = `${STORE_PATH}.${process.pid}.tmp`;
  writeFileSync(tempPath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  renameSync(tempPath, STORE_PATH);
}

function isStoreState(value: unknown): value is StoreState {
  if (typeof value !== "object" || value === null) return false;
  const state = value as Partial<StoreState>;
  return (
    state.version === 1 &&
    Array.isArray(state.servicios) &&
    Array.isArray(state.taquillas) &&
    Array.isArray(state.turnos) &&
    typeof state.correlativos === "object" &&
    state.correlativos !== null
  );
}

function readState(): StoreState {
  try {
    const parsed: unknown = JSON.parse(readFileSync(STORE_PATH, "utf8"));
    if (isStoreState(parsed)) return parsed;
  } catch {
    // Archivo inexistente o corrupto: se regenera la semilla.
  }

  const seeded = createSeedState();
  persist(seeded);
  return seeded;
}

function getCache(): StoreCache {
  if (!globalForStore.__filaCeroStore) {
    globalForStore.__filaCeroStore = {
      state: readState(),
      listeners: new Set<Listener>(),
    };
  }
  return globalForStore.__filaCeroStore;
}

function notify(listeners: Set<Listener>, snapshot: QueueSnapshot): void {
  for (const listener of listeners) {
    try {
      listener(snapshot);
    } catch (error) {
      console.error("[fila-cero] falló un suscriptor del store", error);
    }
  }
}

/** Lectura aislada: el estado interno nunca se expone por referencia. */
export function getStore(): StoreState {
  return structuredClone(getCache().state);
}

export function getSnapshot(): QueueSnapshot {
  const state = getCache().state;
  return {
    servicios: structuredClone(state.servicios),
    taquillas: structuredClone(state.taquillas),
    turnos: structuredClone(state.turnos),
    correlativos: { ...state.correlativos },
    serverTime: new Date().toISOString(),
  };
}

/** Aplica una mutación, persiste el resultado y emite un snapshot a los suscriptores. */
export function mutate(mutation: (state: StoreState) => void): QueueSnapshot {
  const cache = getCache();
  const next = structuredClone(cache.state);
  mutation(next);
  sincronizarProximos(next);
  persist(next);
  cache.state = next;

  const snapshot = getSnapshot();
  notify(cache.listeners, snapshot);
  return snapshot;
}

export function subscribe(listener: Listener): () => void {
  const cache = getCache();
  cache.listeners.add(listener);
  return () => {
    cache.listeners.delete(listener);
  };
}

/** Asegura que existe un estado sembrado y devuelve su snapshot. */
export function seed(): QueueSnapshot {
  getCache();
  return getSnapshot();
}

/** Reinicia la cola a los datos de prueba (2 servicios, 2 taquillas). */
export function resetStore(): QueueSnapshot {
  const cache = getCache();
  const seeded = createSeedState();
  persist(seeded);
  cache.state = seeded;

  const snapshot = getSnapshot();
  notify(cache.listeners, snapshot);
  return snapshot;
}
