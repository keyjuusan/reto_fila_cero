# FC-12 · Documentación, API y entrega

- **Estado:** activa (implementada)
- **Dependencias:** FC-01…FC-11
- **Cubre:** todos los entregables (README, API, diagrama, ejecución y Git)

## Objetivo

Dejar el proyecto listo para evaluar: arranque en un comando, datos de prueba, documentación de endpoints y diagrama de flujo de estados.

## Criterios de aceptación

- [x] **DADO** un clon limpio, **CUANDO** se sigue el README, **ENTONCES** `bun install && bun dev` levanta la app sin pasos ocultos.
- [x] **DADO** el README, **CUANDO** se busca, **ENTONCES** contiene arquitectura breve, stack, instrucciones, credenciales/datos de prueba y tabla de endpoints.
- [x] **DADO** el diagrama Mermaid, **CUANDO** se renderiza, **ENTONCES** muestra las transiciones `en_espera → (proximo) → en_atencion → atendido/ausente`.
- [x] **DADO** el repo, **CUANDO** se revisa el historial, **ENTONCES** hay commits por historia FC-XX con el movimiento `backlog → aprovadas → activas`.
- [x] **DADO** `bun run build`, **CUANDO** se ejecuta, **ENTONCES** compila sin errores de tipos ni lint.

## Implementación

- `README.md` reemplazado por documentación en español: arquitectura, stack, puesta en marcha, datos de prueba, tabla de los 9 endpoints, variables de entorno, diagramas Mermaid de estados y arquitectura, estructura y limitaciones.
- `sdd/RESUMEN.md` con el estado real de las 12 unidades.
- Historial Git con un commit de aprobación por FC (backlog → aprovadas) y un commit de implementación por FC (aprovadas → activas).

## Notas técnicas

- No se incluyen secretos: las variables de entorno son opcionales y `.env*` está ignorado.
- El bloque `<!-- BEGIN:nextjs-agent-rules -->` de `AGENTS.md` se conserva tal cual.
- La semilla se regenera sola si no existe `data/store.json`; el reinicio requiere detener el servidor antes de borrar el archivo porque el store vive en `globalThis`.
- Se documenta la ausencia de autenticación y de coherencia entre procesos como limitaciones explícitas.

## Prueba manual

1. `rm -rf node_modules && bun install && bun run build && bun dev` (en este entorno se reutilizó `node_modules` existente; `bun run build` se ejecutó en verde).
2. Recorrido completo: solicitar → operador llama → alerta de proximidad → atención.
3. `git log --oneline` con historial por FC y movimientos entre carpetas SDD.

## Done

- [x] README completo y preciso.
- [x] Diagrama y endpoints documentados.
- [x] Build y lint en verde; checklist al día.
- [x] Historial Git con FC-01…FC-12 y fases aprovadas/activas.
