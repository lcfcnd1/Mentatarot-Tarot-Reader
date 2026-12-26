# MentaTarot

Lecturas de tarot Rider-Waite en español rioplatense. Stack: **Cloudflare Workers** + **D1** + SPA **React**, pagos **Mercado Pago**, interpretación vía API xAI (solo servidor).

## Arquitectura

| Capa | Ubicación | Rol |
|------|-----------|-----|
| API Worker (Hono) | `worker/` | Auth, órdenes, webhook MP, tirada, xAI, admin |
| SPA React | `src/` | UI M3 «Menta Nocturna», flujos de lectura |
| Shared | `shared/` | Mazo 78 cartas, validación de formularios |
| D1 | `migrations/` | Esquema y catálogo inicial de cinco lecturas |

## Local

```bash
npm install
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev
```

`MERCADOPAGO_MOCK=true` en `.dev.vars` habilita `/pago/mock` para probar pagos sin credenciales.

## Tests y build

```bash
npm run typecheck
npm test          # unit + integración Workers/D1
npm run build
```

## Variables (`/.dev.vars.example`)

`APP_URL`, `SESSION_SECRET`, `ADMIN_EMAILS`, `GOOGLE_CLIENT_*` (opcional), `MERCADOPAGO_*`, `XAI_API_KEY`, `XAI_MODEL`.

## Producción — `https://tarot.mentatarot.top`

1. Crear D1 y actualizar `database_id` en `wrangler.jsonc`.
2. `wrangler secret put` para secretos; `APP_URL=https://tarot.mentatarot.top` en vars.
3. Aplicar `wrangler d1 migrations apply mentatarot-db --remote` antes del despliegue. La migración 0002 conserva la configuración actual para pedidos anteriores. La migración 0003 reemplaza el catálogo y archiva los tipos vinculados a pedidos anteriores.
4. Webhook MP → `${APP_URL}/api/webhooks/mercadopago`.
5. Google OAuth redirect → `${APP_URL}/api/auth/google/callback`.
6. Mantener `MERCADOPAGO_MOCK=false` en producción.

## Recuperación de pedidos

Historial muestra los pedidos pendientes y permite retomar compras pagadas. Una generación tiene un límite de 90 segundos para el servicio externo. A los dos minutos, un intento interrumpido queda disponible para reintentar desde el historial. Las lecturas finalizadas se pueden marcar como favoritas y descargar en PDF. Las estadísticas muestran ventas e ingresos brutos acumulados sin descontar devoluciones.

## Licencia y uso de marca

El autor cuenta con permisos para usar el nombre **MentaTarot** en este proyecto y su código fuente. © MentaTarot.