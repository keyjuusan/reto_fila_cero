# FC-01 · Modelo de datos, store JSON y seed

- **Estado:** activas
- **Dependencias:** ninguna
- **Cubre:** requisito 1 (datos base) y entregable de datos semilla

## Objetivo

Definir los tipos del dominio y un almacén único, persistente y concurrente-safe para toda la cola, con semilla automática de 2 servicios y 2 taquillas.

## Criterios de aceptación

- [ ] **DADO** que no existe `data/store.json`, **CUANDO** arranca la app, **ENTONCES** se crea con 2 servicios activos (`A` Información General, 5 min; `B` Recepción de Documentos, 8 min), 2 taquillas (`T1`→A, `T2`→B) y correlativos iniciales `A: 13`, `B: 2` (siguientes turnos: `A-014`, `B-003`).
- [ ] **DADO** un turno en espera con 3 o menos por delante, **CUANDO** se consulta su estado, **ENTONCES** su `estadoVisual` es `proximo` sin mutar el estado persistido.
- [ ] **DADO** un reinicio del servidor (o HMR de `next dev`), **CUANDO** se consulta el estado, **ENTONCES** se conservan los turnos existentes (singleton vía `globalThis`).
- [ ] **DADO** una escritura, **CUANDO** se persiste, **ENTONCES** se usa archivo temporal + `rename` para evitar JSON corrupto.

## Implementación

- `lib/types.ts`: `Service`, `Counter`, `Ticket`, `Notification`, `TicketStatus`, `QueueSnapshot`.
  - `TicketStatus = 'en_espera' | 'en_atencion' | 'atendido' | 'ausente' | 'cancelado'`.
  - `Ticket`: `code`, `serviceId`, `cedula`, `nombre`, `canal`, `status`, `createdAt`, `calledAt?`, `servedAt?`, `counterId?`, `notificaciones: Notification[]`.
- `lib/store.ts`:
  - `getStore(): StoreState` (cache en `globalThis.__filaCeroStore`, `fs.readFileSync` la primera vez, seed si falta).
  - `mutate(fn: (state) => void): QueueSnapshot` (clona, aplica, persiste, notifica a suscriptores).
  - `subscribe(fn: (snapshot) => void): () => void` (base del SSE de FC-04).
  - `seed()` y `resetStore()` para datos de prueba.
- `data/store.json`: generado en runtime (añadir a `.gitignore`).

## Notas técnicas

- Next 16 con `cacheComponents: true`: cualquier handler que lea el store debe marcarse `export const dynamic = 'force-dynamic'` (o `await connection()`).
- Un solo proceso Node: no usar este store en serverless.
- Sin dependencias externas: `node:fs` + `node:path`, rutas relativas a `process.cwd()`.

## Prueba manual

1. Borrar `data/store.json`, ejecutar `bun dev` y `curl -s localhost:3000/api/state` (una vez exista FC-03).
2. Verificar que aparecen A-014/B-003 como siguientes códigos.
3. Reiniciar el servidor y comprobar que los datos no se pierden.

## Done

- [x] Tipos creados y sin `any` (`lib/types.ts`).
- [x] Seed con 2 servicios y 2 taquillas (`lib/store.ts`).
- [x] Persistencia atómica y singleton verificado (`data/store.json` ignorado por Git).
- [x] Suscriptores y `resetStore()` probados con `bun /tmp/opencode/fc01-test.ts`.
- [ ] Cálculo de `estadoVisual` (depende de FC-02: `lib/queue.ts` y del endpoint de FC-03).

> Nota: el tipo `EstadoVisual` ya está definido aquí; su cálculo queda para FC-02 según lo planificado.
