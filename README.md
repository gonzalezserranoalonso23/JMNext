# JM-Control

Aplicación unificada de JM-Control con Next.js, TypeScript y Pages Router. El frontend y el backend se despliegan juntos; la API conserva las rutas existentes bajo `/api` y está separada por dominio en `pages/api/*/[[...route]].ts`.

## Desarrollo

1. Copia `.env.example` a `.env.local` y completa `MONGODB_URI` y `SECURITY_JM`.
2. Instala dependencias con `pnpm install`.
3. Inicia la aplicación con `pnpm dev`.

La aplicación queda disponible en `http://localhost:3000` (o en el puerto definido por `PORT`). La API de comprobación es `GET /api/health`; responde `503` si MongoDB o las claves VAPID no están listas.

## Producción

```bash
pnpm build
pnpm start
```

El despliegue requiere un proceso Node persistente porque `server.mjs` atiende Next y el WebSocket `/ws`. El proxy debe conservar el encabezado `Upgrade` y reenviar el mismo origen; no es compatible con un runtime serverless que cierre el proceso después de cada request.

Las notificaciones push se usan exclusivamente para pendientes asignados y
mensajes privados del chat. El navegador debe tener permiso de notificaciones y
una suscripción push activa.

### Cambio del modelo de caja

El modelo nuevo guarda `openAt`, `closeAt`, denominaciones y cantidades de
apertura/cierre, `OpenAmount` y `ClosedAmount` calculados desde los conteos,
`YompRegisterOpened` y `YompRegisterClosed` capturados por separado, `isOpen` y
los usuarios que abrieron y cerraron. Los valores Yomp pueden ser iguales o
diferentes a los importes contados. La aplicación conserva una sola caja
abierta globalmente.
“Legacy” se refiere a los registros guardados con el modelo anterior. No se
eliminan al desplegar.

Si quieres retirar el historial anterior, haz primero un respaldo y ejecuta
manualmente este comando, con `MONGODB_URI` de la base correcta en `.env.local`:

```bash
CONFIRM_LEGACY_CASH_DELETE=DELETE_LEGACY_CASH_REGISTERS pnpm cash:clear-legacy
```

El script solo borra documentos del esquema anterior que tengan `status: open`
o `status: closed`; no se ejecuta durante el build ni al iniciar la aplicación.
