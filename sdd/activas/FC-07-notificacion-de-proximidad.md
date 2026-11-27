# FC-07 · Notificación automática de proximidad (faltan N turnos)

- **Estado:** activa (implementada)
- **Dependencias:** FC-01, FC-02, FC-04, FC-06
- **Cubre:** requisito 3 (alerta de proximidad)

## Objetivo

Avisar automáticamente cuando falten N turnos (por defecto 3) para que el ciudadano se acerque sin esperar en sitio.

## Criterios de aceptación

- [x] **DADO** N=3 y un turno en posición 3, **CUANDO** se recalcula la cola tras una mutación, **ENTONCES** se registra una notificación `proximo` una sola vez.
- [x] **DADO** un aviso ya registrado, **CUANDO** vuelve a calcularse la posición, **ENTONCES** no se duplica.
- [x] **DADO** una notificación nueva, **CUANDO** el ciudadano está en `/mi-turno`, **ENTONCES** aparece un banner/alerta con el texto "Faltan 3 turnos para su llamado".
- [x] **DADO** que el ciudadano estaba desconectado, **CUANDO** vuelve a abrir su turno, **ENTONCES** ve el aviso persistido en el historial de notificaciones.
- [x] **DADO** `NOTIFY_AHEAD_N=2`, **CUANDO** se configura, **ENTONCES** el umbral cambia a 2.

## Implementación

- `lib/notifications.ts`:
  - `sincronizarProximos(state)` → para cada turno `en_espera` con `posicion <= N` sin notificación `proximo`, añadir `{ id, tipo: 'proximo', mensaje, createdAt, leida: false }`.
  - Llamarla dentro de `mutate()` (FC-01) para que el snapshot SSE incluya el aviso.
  - `N = Number(process.env.NOTIFY_AHEAD_N ?? 3)`.
- `components/AlertBanner.tsx`: muestra la notificación más reciente no leída; botón "Entendido" marca `leida` vía endpoint o estado local.
- Opcional: `NOTIFY_WEBHOOK_URL` → `fetch` fire-and-forget con `{ code, tipo, mensaje }` (sin bloquear la respuesta).

## Notas técnicas

- El estado `proximo` sigue siendo derivado; la notificación es el dato persistido.
- Usar IDs estables (`${code}-proximo`) para deduplicar en cliente y servidor.
- Los avisos se guardan dentro del turno para sobrevivir a reinicios.

## Prueba manual

1. Crear 5 turnos en A, llamar 2 desde el panel (FC-11).
2. El tercero debe mostrar "Faltan 3 turnos…" (o el umbral configurado).
3. Recargar y comprobar que el aviso sigue en el historial.

## Done

- [x] Aviso disparado una sola vez por turno.
- [x] Umbral configurable por env.
- [x] Persistencia y visualización tras reconexión.
