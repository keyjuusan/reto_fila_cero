<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Convenciones del proyecto — Fila Cero

- Idioma: español en UI, especificaciones y README; identificadores de código en TypeScript estándar.
- Flujo SDD: las unidades de trabajo se escriben en `sdd/backlog/`. Solo tras aprobación se mueven a `sdd/aprovadas/`; al terminar su implementación se mueven a `sdd/activas/`. No implementar una unidad que no esté aprobada.
- Cada unidad es un Markdown con: estado, dependencias, criterios Given/When/Then, archivos a tocar, notas técnicas, prueba manual y checklist `Done`.
- Después de completar una unidad, actualizar `sdd/RESUMEN.md` y hacer un commit atómico `FC-XX: <título>`.
- Stack: Next.js 16 App Router, React 19, TypeScript, Tailwind 4 (loader de turbopack) y bun. Consultar `node_modules/next/dist/docs/01-app/` antes de usar APIs sensibles a versión (params async, Route Handlers, caché).
- Con `cacheComponents: true`, todo Route Handler o componente que lea estado en vivo debe usar `export const dynamic = 'force-dynamic'` o `await connection()`.
- Estado de la cola en `data/store.json` con singleton vía `globalThis` y seed de 2 servicios y 2 taquillas; diseño de un único proceso servidor (no serverless).
- Tiempo real: SSE `GET /api/stream` con snapshots completos y heartbeat; cliente con `EventSource` y fallback a polling de 5 s.
- Evitar dependencias nuevas sin justificación; validación de entrada en TypeScript plano.
- No eliminar ni editar el bloque `nextjs-agent-rules`: `next dev` lo regenera automáticamente.
