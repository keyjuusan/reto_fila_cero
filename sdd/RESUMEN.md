# Fila Cero · Resumen y checklist

>Estado actual: **proyecto completo y entregado (FC-01…FC-12)**.
>Esta checklist es la fuente de verdad del progreso: actualízala cada vez que se complete una unidad FC.

## Lo que ya se ha hecho

- [x] Verificado el scaffold existente: Next.js 16.4.6, React 19.3, Tailwind 4, bun 1.4.5, `cacheComponents: true`.
- [x] Consultadas las guías locales de Next 16 (`node_modules/next/dist/docs/01-app/`) para Route Handlers, `connection()`, Server Actions y caché.
- [x] Creada la estructura SDD: `sdd/backlog/`, `sdd/aprovadas/`, `sdd/activas/`.
- [x] Definida la plantilla de unidad atómica: objetivo, criterios Given/When/Then, archivos, notas técnicas, prueba manual y Done.
- [x] Generadas **12 unidades atómicas** en `sdd/backlog/` (FC-01…FC-12), cubriendo los 5 requisitos funcionales y los entregables.
- [x] Actualizado `AGENTS.md` con el flujo SDD y las convenciones técnicas (sin modificar el bloque regenerado por `next dev`).
- [x] Creado este resumen con checklist.
- [x] **FC-01 implementada**: `lib/types.ts` y `lib/store.ts` (seed 2 servicios/2 taquillas, persistencia atómica, singleton en `globalThis`, suscriptores y reset). Verificada con `bunx tsc --noEmit` y prueba funcional de store.
- [x] `data/store.json` añadido a `.gitignore`; spec de FC-01 movida a `sdd/activas/`.
- [x] **FC-02 implementada**: `lib/validation.ts`, `lib/queue.ts` y `POST /api/turnos` (códigos correlativos, posición, ETA, `estadoVisual` y anti-duplicados). Verificada con `bunx tsc --noEmit`, `bun run lint`, prueba funcional aislada y `curl` contra `next dev` (201/409/400). Spec movida a `sdd/activas/`.
- [x] **FC-03 implementada**: `GET /api/state`, `GET /api/turnos?cedula=...` y `GET /api/turnos/[code]`, con proyecciones en `lib/queue.ts` (`snapshotPara`, `turnoPorCedula`, `turnoPorCode`) y `validarCedula()` compartida. Snapshot con `turnosActivos`, `enCursoPorTaquilla` y `ultimosLlamados` sin PII. Spec movida a `sdd/activas/`.
- [x] **FC-04 implementada**: `GET /api/stream` con SSE de snapshots completos, heartbeat de 20 s y cleanup en `abort`/`cancel`, más `useQueueSnapshot()` en `lib/use-queue.ts` con polling de 5 s y reconexión automática. Spec movida a `sdd/activas/`.
- [x] **FC-05 implementada**: portada con 4 accesos y flujo de 3 pasos en `/solicitar` (`ServicePicker` + `TicketForm`), servicios desde `GET /api/state`, alta vía `POST /api/turnos`, `localStorage.filaCero` y navegación a `/mi-turno`; errores `400` por campo y `409` con código existente y enlace. Verificada con `tsc`, `lint` y prueba end-to-end en Chromium (incluye móvil 375 px). Spec movida a `sdd/activas/`.
- [x] **FC-06 implementada**: `/mi-turno` con `<Suspense>` y `useSearchParams()`, recuperación por URL/`localStorage`/cédula, `TicketCard` con posición/ETA/estado/taquilla y panel de cierre, `ConnectionBadge` con tres estados y `lib/local-session.ts` compartido con FC-05. El hook de FC-04 distingue ahora reconexión de polling activo. Verificada con `tsc`, `lint`, `build` y prueba end-to-end en Chromium (SSE caído y turno atendido incluidos). Spec movida a `sdd/activas/`.
- [x] **FC-07 implementada**: `lib/notifications.ts` con `sincronizarProximos()` y notificaciones persistidas dentro del turno, disparadas desde `mutate()` con ID estable para evitar duplicados; umbral `NOTIFY_AHEAD_N`, webhook opcional fire-and-forget, `AlertBanner` en `/mi-turno` e historial de los últimos tres avisos en `TicketCard`. Verificada con `tsc`, `lint` y prueba funcional de deduplicación y umbral. Spec movida a `sdd/activas/`.
- [x] **FC-08 implementada**: `notificarTurno()` y `notificarRellamada()` en `lib/notifications.ts`; el llamado registra `tu_turno` con taquilla y `calledAt` en la misma mutación, la re-llamada sólo añade `rellamada`. `AlertBanner` muestra la taquilla en grande y el texto de re-llamada; `TicketCard` muestra los últimos tres avisos con hora. Webhook `NOTIFY_WEBHOOK_URL` en segundo plano con fallo silencioso. Verificada con `tsc`, `lint` y prueba funcional de notificaciones y webhook. Spec movida a `sdd/activas/`.
- [x] **FC-09 implementada**: `lib/transitions.ts` con `llamar`, `rellamar`, `atender` y `marcarAusente`, validación de estado/servicio/taquilla, liberación de taquilla y respuesta `{ turno, snapshot }`; cuatro Route Handlers `POST` con `await connection()` y `params` async. Verificada con `tsc`, `lint`, `build` y prueba end-to-end (201/400/409/404, SSE con la re-llamada, liberación de T1). Spec movida a `sdd/activas/`.
- [x] **FC-10 implementada**: `/operador` con `useQueueSnapshot()`, selector T1→A / T2→B, tarjeta del turno con cédula enmascarada y 4 acciones (`OperatorPanel`), confirmación inline de "Ausente" (`ConfirmButton`), toast de errores 400/409 y guard `useRef` contra dobles clics. Verificada con `tsc`, `lint`, `build` y prueba end-to-end en Chromium (4 acciones, anti-doble-clic, actualización por SSE y toast 409). Spec movida a `sdd/activas/`.
- [x] **FC-11 implementada**: `/pantalla` con `useQueueSnapshot()` sin filtro y `PublicBoard` de alto contraste; últimos 6 llamados desde `ultimosLlamados` (sin PII), estados finales en verde/rojo, reloj local calculado en cliente, estado de taquillas, Fullscreen API y `ConnectionBadge` con fallback a polling. Verificada con `tsc` y `lint`. Spec movida a `sdd/activas/`.
- [x] **FC-12 implementada**: `README.md` completo (arquitectura, stack, arranque, datos de prueba, 9 endpoints, variables de entorno, diagramas Mermaid y limitaciones), checklist final e historial Git con las fases `backlog → aprovadas → activas`. Verificada con `build`, `lint` y `tsc`. Spec movida a `sdd/activas/`.
- [x] Creada `sdd/PRUEBAS.md` con todas las formas de probar el sistema: instalación limpia, API por `curl`, recorridos de UI, SSE/polling, webhook, matriz de errores y checklist por FC. Enlazada desde el README.

## Unidades de implementación

| ID | Unidad | Estado | Especificación |
|----|--------|--------|----------------|
| FC-01 | Modelo de datos, store JSON y seed | **activas** | [FC-01-modelo-y-store-con-seed.md](activas/FC-01-modelo-y-store-con-seed.md) |
| FC-02 | Crear turno: código, posición, ETA y anti-duplicados | **activas** | [FC-02-crear-turno-y-antiduplicados.md](activas/FC-02-crear-turno-y-antiduplicados.md) |
| FC-03 | Consulta de estado y recuperación por cédula/código | **activas** | [FC-03-consulta-de-estado-y-recuperacion.md](activas/FC-03-consulta-de-estado-y-recuperacion.md) |
| FC-04 | Tiempo real: SSE + hook con fallback | **activas** | [FC-04-tiempo-real-sse-y-cliente.md](activas/FC-04-tiempo-real-sse-y-cliente.md) |
| FC-05 | Portada y formulario de solicitud | **activas** | [FC-05-portada-y-formulario-de-solicitud.md](activas/FC-05-portada-y-formulario-de-solicitud.md) |
| FC-06 | Monitor ciudadano y resiliencia | **activas** | [FC-06-monitor-ciudadano-y-resiliencia.md](activas/FC-06-monitor-ciudadano-y-resiliencia.md) |
| FC-07 | Notificación de proximidad (faltan N) | **activas** | [FC-07-notificacion-de-proximidad.md](activas/FC-07-notificacion-de-proximidad.md) |
| FC-08 | Notificación de turno y taquilla + re-llamada | **activas** | [FC-08-notificacion-de-turno-y-taquilla.md](activas/FC-08-notificacion-de-turno-y-taquilla.md) |
| FC-09 | API de acciones del operador | **activas** | [FC-09-api-acciones-del-operador.md](activas/FC-09-api-acciones-del-operador.md) |
| FC-10 | Panel del operador | **activas** | [FC-10-panel-del-operador.md](activas/FC-10-panel-del-operador.md) |
| FC-11 | Pantalla pública | **activas** | [FC-11-pantalla-publica.md](activas/FC-11-pantalla-publica.md) |
| FC-12 | Documentación, API y entrega | **activas** | [FC-12-documentacion-y-entrega.md](activas/FC-12-documentacion-y-entrega.md) |

Progreso: **12 / 12 implementadas**. Cola, consultas, tiempo real, solicitud, monitor ciudadano, avisos, operador, pantalla pública y documentación listos.

> Nota técnica: con `cacheComponents: true`, Next 16.4.6 rechaza `export const dynamic = 'force-dynamic'`. Los handlers que leen estado en vivo usan `await connection()` de `next/server`, según `node_modules/next/dist/docs/01-app/02-guides/migrating-to-cache-components.md`.

## Flujo de trabajo

1. Elegir una FC de `backlog/` y mover su archivo a `aprovadas/` cuando se apruebe.
2. Implementar exactamente lo descrito en sus criterios de aceptación.
3. Mover el archivo a `activas/`, marcar su checklist interna y actualizar la tabla de arriba.
4. Hacer un commit atómico con mensaje `FC-XX: <título>`.

## Estado de entrega

Sin unidades pendientes. Verificación de entrega: `bunx tsc --noEmit`, `bun run lint` y `bun run build` en verde; historial con los movimientos `backlog → aprovadas → activas` para FC-11 y FC-12.
