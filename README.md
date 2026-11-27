# Fila Cero

Sistema digital de gestión de turnos para atención ciudadana: el ciudadano pide un turno desde el móvil, lo sigue en tiempo real, el operador lo llama desde su taquilla y una pantalla compartida muestra los últimos llamados.

## Arquitectura

- **Next.js 16 con App Router**: páginas en `app/` y Route Handlers en `app/api/`.
- **Estado en un único proceso**: `lib/store.ts` mantiene la cola en `globalThis` (sobrevive al HMR) y la persiste de forma atómica en `data/store.json`. No hay base de datos.
- **Reglas de negocio puras**: `lib/queue.ts` calcula posición, ETA, estados visuales y la proyección `ultimosLlamados` (sin datos personales); `lib/transitions.ts` aplica las acciones del operador dentro de una mutación.
- **Tiempo real**: `GET /api/stream` emite snapshots completos por SSE con un *heartbeat* de 20 s. El hook `useQueueSnapshot()` (`lib/use-queue.ts`) reconecta solo y, si SSE falla, consulta `/api/state` cada 5 s.
- **Con `cacheComponents: true`**, los handlers que leen estado en vivo usan `await connection()` de `next/server` (no `export const dynamic = "force-dynamic"`).

Vistas: `/` (accesos), `/solicitar` (alta), `/mi-turno` (monitor ciudadano), `/operador` (taquilla) y `/pantalla` (sala de espera).

## Stack

| Tecnología | Versión |
|------------|---------|
| Next.js (App Router) | 16.4.6 |
| React | 19.3.0 |
| TypeScript | 5.x |
| Tailwind CSS (loader de Turbopack) | 4.3.3 |
| bun | 1.4.5 |

## Puesta en marcha

Requisito: bun 1.4.5 o compatible.

```bash
bun install
bun dev
```

Abrir [http://localhost:3000](http://localhost:3000). No hay variables obligatorias ni pasos ocultos: si `data/store.json` no existe, se crea solo con los datos de prueba.

Verificación antes de entregar:

```bash
bun run lint
bunx tsc --noEmit
bun run build
```

Para levantar la compilación de producción: `bun run start`.

## Datos de prueba

La semilla (`lib/store.ts`) contiene:

| Servicio | Id | Prefijo | Duración media | Taquilla |
|----------|----|---------|----------------|----------|
| Información General | `A` | `A` | 5 min | `T1` |
| Recepción de Documentos | `B` | `B` | 8 min | `T2` |

- Correlativos iniciales: `A: 13` (siguiente turno `A-014`) y `B: 2` (siguiente `B-003`).
- Cédulas sugeridas: `V-12345678` y `E-87654321` (formato `V|E-` más 6 a 9 dígitos).
- Canales aceptados: `web`, `telegram`, `presencial`.
- **No hay credenciales de acceso**: la aplicación no implementa autenticación.
- Reinicio: detener el servidor, eliminar el archivo generado (`rm data/store.json`) y volver a arrancar. Borrar el archivo con el servidor en marcha no reinicia la copia en memoria.

Recorrido manual completo: crear un turno en `/solicitar` → seguirlo en `/mi-turno` → llamarlo desde `/operador` → comprobar el aviso de proximidad (faltan `NOTIFY_AHEAD_N` turnos) → marcarlo `atendido` → ver el cierre en el monitor y en `/pantalla`.

## Endpoints

Todas las respuestas son JSON con `Cache-Control: no-store`, salvo `/api/stream`. Los errores devuelven `{ "error": "..." }`.

| Método | Ruta | Body / parámetros | Respuesta |
|--------|------|-------------------|-----------|
| `GET` | `/api/state` | `?servicioId=A` (opcional) | `200` · `SnapshotPara` completo: servicios, taquillas, turnos, proyecciones y `serverTime` |
| `GET` | `/api/stream` | `?servicioId=A` (opcional) | `200` · `text/event-stream`; evento `snapshot` con un `SnapshotPara` en cada cambio y `:keep-alive` cada 20 s |
| `GET` | `/api/turnos` | `?cedula=V-12345678&servicioId=A` | `200` · detalle del turno activo (o del último cerrado); `400` cédula inválida; `404` sin turnos |
| `POST` | `/api/turnos` | `{ "cedula": "V-12345678", "nombre": "Ana", "servicioId": "A", "canal": "web" }` | `201` · detalle con `code`, `posicion`, `etaMinutos`, `estadoVisual`; `400` validación; `409` turno activo duplicado (incluye `turnoExistente`) |
| `GET` | `/api/turnos/{code}` | `code` en la ruta, p. ej. `A-014` | `200` · detalle del turno; `404` si no existe |
| `POST` | `/api/turnos/{code}/llamar` | `{ "taquillaId": "T1" }` | `200` · `{ "turno", "snapshot" }`; `400` estado/cuerpo/taquilla inválida; `404` turno inexistente; `409` taquilla ocupada |
| `POST` | `/api/turnos/{code}/relamar` | sin body | `200` · `{ "turno", "snapshot" }` (añade aviso `rellamada` sin cambiar el estado); `400` si no está en atención; `404` si no existe |
| `POST` | `/api/turnos/{code}/atender` | sin body | `200` · `{ "turno", "snapshot" }` (`atendido`, `servedAt` y taquilla libre); `400` estado inválido; `404` si no existe |
| `POST` | `/api/turnos/{code}/ausente` | sin body | `200` · `{ "turno", "snapshot" }` (`ausente` y taquilla libre si estaba en atención); `400` estado inválido; `404` si no existe |

`SnapshotPara` añade a los campos del store `turnosActivos`, `enCursoPorTaquilla` y `ultimosLlamados` (máximo 6, ordenados por `calledAt` descendente y sin cédula ni nombre). La pantalla pública consume únicamente esa proyección.

## Variables de entorno

Ambas son opcionales; se pueden definir en `.env.local` (ignorado por Git).

| Variable | Por defecto | Uso |
|----------|-------------|-----|
| `NOTIFY_AHEAD_N` | `3` | Número de turnos pendientes a partir del cual se avisa de proximidad (`proximo`). |
| `NOTIFY_WEBHOOK_URL` | sin valor | Si se define, se envía un `POST` JSON con `code`, `tipo`, `mensaje`, `taquillaId` y `createdAt` por cada notificación. Es fire-and-forget: timeout de 3 s y fallo silencioso. No incluye secretos. |

## Diagramas

### Transiciones de estado

```mermaid
stateDiagram-v2
    [*] --> en_espera: solicitar turno
    en_espera --> proximo: faltan N turnos (sólo visual)
    proximo --> en_atencion: llamar
    en_espera --> en_atencion: llamar
    en_atencion --> atendido: atender
    en_atencion --> ausente: marcar ausente
    en_espera --> ausente: marcar ausente
    atendido --> [*]
    ausente --> [*]
    note right of proximo
        Estado derivado, nunca persistido
    end note
```

### Arquitectura

```mermaid
flowchart LR
    C["Ciudadano: /solicitar, /mi-turno"] --> API["Route Handlers"]
    O["Operador: /operador"] --> API
    P["Pantalla pública: /pantalla"] --> API
    API --> R["lib/queue + lib/transitions"]
    R --> S["Store en globalThis"]
    S --> J[("data/store.json")]
    S --> SSE["GET /api/stream"]
    SSE --> C
    SSE --> O
    SSE --> P
```

## Limitaciones conocidas

- **Sin autenticación**: cualquier cliente puede consultar la API; `/api/state` incluye cédulas y nombres. No exponer la aplicación a Internet sin una capa de acceso.
- **Un solo proceso**: el singleton en `globalThis` y el archivo JSON no son coherentes entre varias instancias o réplicas; no apto para serverless ni despliegue multiproceso.
- **Sin base de datos**: la persistencia es un JSON local con escritura atómica; no hay transacciones entre procesos.
- **Webhook opcional**: no garantiza entrega ni reintentos; el canal obligatorio es la web.
- **Telegram es un dato declarado** (`canal`), no una integración real de mensajería.
- El reloj de `/pantalla` se calcula en el navegador; depende de la hora local del equipo que la muestra.

## Estructura

```text
app/                 páginas y Route Handlers (App Router)
components/          formulario, tarjetas, panel, pantalla pública
lib/                 tipos, store, reglas de cola, transiciones, notificaciones y hook SSE
data/store.json      estado generado en tiempo de ejecución (ignorado por Git)
sdd/                 backlog, aprovadas, activas y RESUMEN.md (flujo SDD)
```
