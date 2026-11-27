# FC-12 · Documentación, API y entrega

- **Estado:** aprobada
- **Dependencias:** FC-01…FC-11
- **Cubre:** todos los entregables (README, API, diagrama, ejecución y Git)

## Objetivo

Dejar el proyecto listo para evaluar: arranque en un comando, datos de prueba, documentación de endpoints y diagrama de flujo de estados.

## Criterios de aceptación

- [ ] **DADO** un clon limpio, **CUANDO** se sigue el README, **ENTONCES** `bun install && bun dev` levanta la app sin pasos ocultos.
- [ ] **DADO** el README, **CUANDO** se busca, **ENTONCES** contiene arquitectura breve, stack, instrucciones, credenciales/datos de prueba y tabla de endpoints.
- [ ] **DADO** el diagrama Mermaid, **CUANDO** se renderiza, **ENTONCES** muestra las transiciones `en_espera → (proximo) → en_atencion → atendido/ausente`.
- [ ] **DADO** el repo, **CUANDO** se revisa el historial, **ENTONCES** hay commits por historia FC-XX con el movimiento `backlog → aprovadas → activas`.
- [ ] **DADO** `bun run build`, **CUANDO** se ejecuta, **ENTONCES** compila sin errores de tipos ni lint.

## Implementación

- Reemplazar `README.md` por:
  - Arquitectura (Next 16 App Router, store JSON, SSE).
  - Stack (Next 16.4.6, React 19, TS, Tailwind 4, bun).
  - Puesta en marcha: `bun install`, `bun dev`, URL `http://localhost:3000`.
  - Datos de prueba: servicios A/B, taquillas T1/T2, cédulas sugeridas (`V-12345678`, `E-87654321`), reset con `rm data/store.json`.
  - Tabla de endpoints con método, ruta, body y respuesta.
  - Variables de entorno: `NOTIFY_AHEAD_N`, `NOTIFY_WEBHOOK_URL`.
  - Diagrama Mermaid de estados y de arquitectura.
  - Limitaciones conocidas (sin auth, un solo proceso, webhook opcional).
- `sdd/RESUMEN.md`: checklist actualizado con el estado real de cada FC.
- `git init` + commits atómicos (si el evaluador lo requiere, además de GitLab).

## Notas técnicas

- No incluir secretos en el README; el webhook es opcional.
- El bloque `<!-- BEGIN:nextjs-agent-rules -->` de `AGENTS.md` debe conservarse tal cual.

## Prueba manual

1. `rm -rf node_modules && bun install && bun run build && bun dev`.
2. Recorrido completo: solicitar → operador llama → alerta de proximidad → atención.
3. `git log --oneline` con historial por FC.

## Done

- [ ] README completo y preciso.
- [ ] Diagrama y endpoints documentados.
- [ ] Build y lint en verde; checklist al día.
