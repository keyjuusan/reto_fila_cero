# FC-04 · Tiempo real: SSE + hook cliente con fallback

- **Estado:** backlog
- **Dependencias:** FC-01, FC-03
- **Cubre:** requisitos 2, 3 y 5 (actualización y reconexión)

## Objetivo

Mantener ciudadano, operador y pantalla pública sincronizados mediante Server-Sent Events, con reconexión automática y polling de respaldo.

## Criterios de aceptación

- [ ] **DADO** un cliente conectado a `GET /api/stream?servicioId=A`, **CUANDO** se crea o mueve un turno, **ENTONCES** recibe un evento `snapshot` con el estado nuevo en menos de 1 s.
- [ ] **DADO** una conexión inactiva, **CUANDO** pasan 20 s, **ENTONCES** el servidor envía un comentario `:keep-alive` para evitar timeouts.
- [ ] **DADO** que `EventSource` falla, **CUANDO** pasan 5 s, **ENTONCES** el cliente consulta `/api/state` por polling y muestra el indicador "Reconectando…".
- [ ] **DADO** que vuelve la conexión, **CUANDO** EventSource se reconecta, **ENTONCES** el indicador vuelve a "En vivo" sin recargar la página.

## Implementación

- `app/api/stream/route.ts`:
  - `export const dynamic = 'force-dynamic'`.
  - `ReadableStream` con `TextEncoder`; `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, `Connection: keep-alive`, `X-Accel-Buffering: no`.
  - Al conectar, enviar `event: snapshot\ndata: {...}\n\n`; suscribirse a `subscribe()`; limpiar en `request.signal.addEventListener('abort', ...)`.
  - Heartbeat con `setInterval` de 20 s (limpiado al cerrar).
- `lib/use-queue.ts` (cliente, `'use client'`):
  - `useQueueSnapshot(servicioId?)`: estado inicial vía `fetch('/api/state')`, luego `EventSource`.
  - En `onerror`: cerrar EventSource, activar polling con `setInterval(..., 5000)`, intentar reconectar.
  - Exponer `{ snapshot, connected, error }`.

## Notas técnicas

- SSE no funciona en serverless con timeout corto: el proyecto se ejecuta con `bun dev` / `bun start` en un único proceso.
- Los eventos son snapshots completos (idempotentes), no diffs: simplifica la reconexión.
- Cada `mutate()` del store emite a todos los suscriptores (FC-01).

## Prueba manual

```bash
curl -N 'localhost:3000/api/stream?servicioId=A'
# En otra terminal: POST /api/turnos ... y ver llegar el evento
```

## Done

- [ ] Evento inicial y eventos tras mutación.
- [ ] Heartbeat y cleanup sin fugas de listeners.
- [ ] Hook con reconexión y fallback verificado en el navegador.
