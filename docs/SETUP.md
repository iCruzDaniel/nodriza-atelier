# Guía de instalación y despliegue

Nodriza Atelier se ejecuta como un monolito Next.js y usa LibSQL/Turso como base de datos. La vía recomendada es Docker Compose porque levanta la app y la base de datos juntas.

## Requisitos

- Docker y Docker Compose para la vía recomendada.
- Node.js 20 o superior y pnpm 9 o superior para desarrollo local.
- JDK 21 y Android Studio solo si vas a compilar la app Android.

## 1. Variables de entorno

Copia el archivo de ejemplo:

```bash
cp .env.example .env
```

| Variable | Obligatoria | Uso |
|----------|-------------|-----|
| `TURSO_DATABASE_URL` | Sí | `file:./data/atelier.db` en local, `http://turso:8080` en Docker o `libsql://...` en Turso Cloud. |
| `TURSO_AUTH_TOKEN` | Solo Turso Cloud | Token de la base remota. |
| `AUTH_SECRET` | Sí | Firma de la sesión. Debe tener al menos 32 bytes. |
| `ADMIN_PASSWORD_HASH` | Sí | Hash scrypt de la contraseña de `admin`. |
| `MOBILE_APP_ORIGINS` | Android | Origen autorizado para la app; por defecto `https://localhost`. |
| `VITE_API_URL` | Android | URL HTTPS pública del servidor al compilar el APK. |
| `PORT` | No | Puerto de Next.js; por defecto `3000`. |

Genera `AUTH_SECRET`:

```bash
openssl rand -base64 32
```

Genera el hash de la contraseña de administración:

```bash
node scripts/generate-admin-password-hash.mjs
```

El comando pide la contraseña sin mostrarla y devuelve una línea como esta:

```text
ADMIN_PASSWORD_HASH='scrypt$sal$hash'
```

Copia la línea completa en `.env` conservando las comillas simples. La contraseña debe tener al menos 12 caracteres.

## 2. Ejecutar con Docker Compose

```bash
docker compose up --build -d
```

Abre `http://localhost:3000` e inicia sesión con el usuario `admin` y la contraseña que definiste.

La base de datos queda en el volumen `turso_data`. Para detener sin borrar datos:

```bash
docker compose down
```

Para detener y borrar también los datos:

```bash
docker compose down -v
```

Esta última orden es destructiva: elimina clientes, pedidos y movimientos.

## 3. Desarrollo local con pnpm

```bash
pnpm install
pnpm dev
```

La base local se crea en `./data/atelier.db` cuando `TURSO_DATABASE_URL` apunta a ese archivo. Si la base está vacía, el arranque carga datos de ejemplo: 4 clientes y 5 pedidos.

Para desarrollo local, cambia en `.env` el valor de Docker por el archivo local:

```dotenv
TURSO_DATABASE_URL=file:./data/atelier.db
```

Si prefieres usar el contenedor de Turso desde fuera de Docker, levanta solo la base y apunta a `http://localhost:8080`:

```bash
docker compose up -d turso
```

### Cuidado con los `$` del hash en desarrollo local

Next.js expande las variables de `.env` y trata cada `$` como una referencia. Si dejas `ADMIN_PASSWORD_HASH='scrypt$sal$hash'` en `.env`, la app recibe solo `scrypt` y el acceso falla con "Usuario o contraseña incorrectos".

Para `pnpm dev`, comenta esa línea en `.env` y exporta el hash completo en la terminal:

```bash
export ADMIN_PASSWORD_HASH='scrypt$sal$hash'
pnpm dev
```

Docker Compose no tiene ese problema: lee el valor entre comillas simples y lo pasa completo al contenedor. No agregues barras invertidas al hash que usa Docker.

Para comprobar que la contraseña coincide con el hash guardado:

```bash
node --env-file=.env scripts/verify-admin-password.mjs
```

## 4. App Android con Capacitor

La app reutiliza las pantallas del panel, guarda respuestas en SQLite cifrado y encola altas, ediciones y eliminaciones cuando no hay conexión. Al recuperar internet sincroniza contra las APIs autenticadas de Next.js. Si el servidor ya cambió el mismo registro, el cambio se pausa para elegir qué versión conservar.

1. Publica el servidor Next.js con HTTPS y define `MOBILE_APP_ORIGINS=https://localhost` (origen local de Capacitor para Android).
2. Define `VITE_API_URL` con la URL pública del servidor antes de compilar. Esa URL queda dentro del APK y no es un secreto.
3. Sincroniza y abre el proyecto nativo:

```bash
pnpm mobile:sync
pnpm exec cap open android
```

4. Compila o ejecuta desde Android Studio con JDK 21.

La primera autenticación y la primera sincronización necesitan conexión. Después, los datos ya descargados quedan disponibles offline. La clave de SQLCipher y el token de sesión se guardan en el almacenamiento seguro de Android.

El directorio `android/` ya está versionado. Solo si trabajas desde un clon sin esa carpeta necesitas ejecutar una vez:

```bash
pnpm mobile:build
pnpm exec cap add android
```

### Compilar el APK en GitHub Actions

1. Abre **Actions → Compilar APK Android → Run workflow**.
2. Indica la URL HTTPS pública del servidor.
3. Descarga el artefacto `nodriza-apk` y instala `app-debug.apk`.

El workflow genera un APK debug. Para publicar en una tienda hace falta una compilación release firmada.

## 5. Producción

- Publica el panel solo detrás de HTTPS.
- Usa un `AUTH_SECRET` distinto al de desarrollo y de al menos 32 bytes.
- Configura `MOBILE_APP_ORIGINS` con el origen exacto de la app si usas Android.
- Mantén `NODE_ENV=production` para que las cookies usen el prefijo `__Host-` y la marca `Secure`.
- Haz copia de seguridad del volumen `turso_data` o de la base LibSQL remota.

## 6. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---------|----------------|----------|
| "Usuario o contraseña incorrectos" | Hash mal copiado o `$` expandidos por Next.js | Regenera el hash y, en local, expórtalo fuera de `.env`. |
| "El acceso de administración aún no está configurado" | Falta `AUTH_SECRET` o `ADMIN_PASSWORD_HASH`, o el secreto tiene menos de 32 bytes | Revisa `.env` y reinicia la app. |
| La API responde "No autenticado" | Sesión vencida (12 horas) o cookie ausente | Vuelve a iniciar sesión. |
| La app Android no sincroniza | `VITE_API_URL` incorrecta o `MOBILE_APP_ORIGINS` no coincide | Recompila el APK con la URL pública y revisa el origen del servidor. |
| El puerto 3000 u 8080 está ocupado | Otro proceso los usa | Libera el puerto o cambia el mapeo en `docker-compose.yml`. |

## 7. Dónde seguir

- Módulos, modelo de datos y rutas de la API: [ARQUITECTURA.md](ARQUITECTURA.md).
- Contexto de producto: [../PRODUCT.md](../PRODUCT.md).
