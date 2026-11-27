# FC-04 · Tiempo real: SSE + hook cliente con fallback

- **Estado:** activas
- **Dependencias:** FC-01, FC-03
- **Cubre:** requisitos 2, 3 y 5 (actualización y reconexión)

## Objetivo

Mantener ciudadano, operador y pantalla pública sincronizados mediante Server-Sent Events, con reconexión automática y polling de respaldo.

## Criterios de aceptación

- [x] **DADO** un cliente conectado a `GET /api/stream?servicioId=A`, **CUANDO** se crea o mueve un turno, **ENTONCES** recibe un evento `snapshot` con el estado nuevo en menos de 1 s.
- [x] **DADO** una conexión inactiva, **CUANDO** pasan 20 s, **ENTONCES** el servidor envía un comentario `:keep-alive` para evitar timeouts.
- [x] **DADO** que `EventSource` falla, **CUANDO** pasan 5 s, **ENTONCES** el cliente consulta `/api/state` por polling y muestra el indicador "Reconectando…".
- [x] **DADO** que vuelve la conexión, **CUANDO** EventSource se reconecta, **ENTONCES** el indicador vuelve a "En vivo" sin recargar la página.

## Implementación

- `app/api/stream/route.ts`: `GET` dinámico vía `await connection()`, `ReadableStream` con `TextEncoder`; `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `Connection: keep-alive`, `X-Accel-Buffering: no`.
  - Al conectar enviar `event: snapshot\ndata: {...}\n\n` con `snapshotPara(servicioId)`, suscribirse a `subscribe()` y reenviar un snapshot completo tras cada mutación.
  - Heartbeat `:keep-alive` cada 20 s; limpieza de listener, intervalo y controller en `abort` y en `cancel()`.
- `lib/use-queue.ts` (`'use client'`):
  - `useQueueSnapshot(servicioId?)`: estado inicial vía `fetch('/api/state')`, luego `EventSource` a `/api/stream`.
  - En `error`: cerrar `EventSource`, activar polling de `/api/state` cada 5 s y programar reconexión; en `open`: `connected = true` y detener el polling.
  - Exponer `{ snapshot, connected, error }`.

## Notas técnicas

- SSE no funciona en serverless con timeout corto: el proyecto se ejecuta con `bun dev` / `bun start` en un único proceso.
- Los eventos son snapshots completos (idempotentes), no diffs: simplifica la reconexión. `snapshotPara()` reutiliza `detalleTurno()` y filtra por `servicioId`.
- Cada `mutate()` del store emite a todos los suscriptores (FC-01); el listener vuelve a proyectar el snapshot para no enviar referencias internas.
- Next 16 con `cacheComponents: true` rechaza `export const dynamic = 'force-dynamic'`; el handler usa `await connection()` de `next/server`.
- El hook es cliente puro: el tipo `SnapshotPara` se importa con `import type`, por lo que no arrastra `node:fs` al bundle del navegador.

## Prueba manual

```bash
curl -N 'localhost:3000/api/stream?servicioId=A'
# En otra terminal: POST /api/turnos ... y ver llegar el evento
```

## Done

- [x] Evento inicial y eventos tras mutación (verificados con `curl -N`).
- [x] Heartbeat y cleanup sin fugas de listeners (intervalo y suscripción cancelados en `abort`/`cancel`).
- [x] Hook con reconexión y fallback implementado; indicador `Reconectando…` en `onerror` y `En vivo` al volver a abrir. La comprobación visual de la UI se completa en FC-05/FC-06.
