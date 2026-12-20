# ptf-asistente-general

Asistente personal / dashboard web. Next.js 16 (App Router) + React 19, NextAuth v5 (credenciales + Google OAuth),
Prisma 7 sobre MySQL 8 (adapter mariadb), Zustand, Tailwind 4, PWA con Serwist.
Se despliega con Docker Compose detrás de un túnel de Cloudflare.

## Estructura

- `app/` — rutas, `app/actions/` (server actions), `app/components/`, `app/login/`, `app/manifest.ts` (manifest PWA), `app/sw.ts` (fuente del service worker).
- `lib/` — `auth.ts` / `auth.config.ts`, `prisma.ts` (PrismaClient cacheado también en prod, para no agotar el pool), `services/` (Google Calendar, OAuth, users, notas, clima, gmail).
- `prisma/` — `schema.prisma`, `migrations/`; config en `prisma.config.ts` (lee `DATABASE_URL` vía dotenv).
- `proxy.ts` — middleware (Next 16 lo llama "proxy").
- `scripts/create-user.ts` — crea usuario con contraseña.
- `public/icons/` — íconos de la PWA.

## Comandos

```bash
npm run dev                     # dev con Turbopack (SW desactivado en dev)
npm run build                   # next build --webpack (necesario: ver abajo)
npm run lint
npx prisma migrate deploy       # aplicar migraciones
npx tsx scripts/create-user.ts <email> <password> ["Nombre Apellido"]
docker compose up -d mysql      # solo la DB para desarrollo local
```

## Decisiones / gotchas

- **Build con `--webpack`**: `@serwist/next` es un plugin de webpack; con Turbopack (default de `next build` en Next 16) no se genera `public/sw.js`. `next dev` puede seguir con Turbopack.
- **MySQL `wait_timeout=180`** en `docker-compose.yml` para que no se acumulen conexiones huérfanas tras muchos rebuilds.
- El servicio `migrate` del compose usa la etapa `builder` del Dockerfile porque el `runner` no tiene el CLI de Prisma.
- En `docker-compose.yml` el servicio `mysql` **no publica puertos** (solo red interna) y `app` usa `expose`, no `ports`. Para desarrollo local hace falta publicar `3306` con un `docker-compose.override.yml`.
- `allowedDevOrigins` incluye `192.168.100.2` (pruebas desde la LAN).
- Login: el `callbackUrl` se valida (solo rutas relativas internas) para evitar open redirects.
- Textos, comentarios y commits en español.

## Variables de entorno (`.env`)

`DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `APP_BASE_URL`,
`MYSQL_ROOT_PASSWORD`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`, `DOMAIN`, `CLOUDFLARE_TUNNEL_TOKEN`.
Dentro de Docker, `DATABASE_URL` apunta al host `mysql`; corriendo la app en local (`npm run dev`) tiene que apuntar a `localhost:3306`.

## Estado actual (rama `mejoras`, dic 2026)

Parche aplicado (`mejoras-login-pwa-gmail.patch`): login con `callbackUrl` seguro, manifest PWA + íconos,
build con `--webpack` para que Serwist genere `sw.js`, y se sacó la lectura de Gmail (se borró `GmailWidget.tsx`).

Entorno local funcionando (19/12/2026): `docker compose up -d mysql` + `npx prisma migrate deploy` + `npm run dev`.

## Desarrollo local — notas

- `docker-compose.override.yml` (solo dev) publica MySQL en `127.0.0.1:3306`. Compose lo lee automáticamente.
- `MYSQL_DATABASE` / `MYSQL_USER` / `MYSQL_PASSWORD` tienen que coincidir con `DATABASE_URL`. MySQL los aplica **solo la primera vez**
  que se crea el volumen: si se cambian después, hay que recrear el volumen (`docker compose rm -sf mysql && docker volume rm ptf-asistente-general_mysql_data`) — borra los datos.
- Con un volumen nuevo, el healthcheck marca *healthy* contra el servidor temporal de init y Prisma da P1017. Esperar a
  `ready for connections ... port: 3306` en `docker compose logs mysql` antes de migrar.
- El warning `CLOUDFLARE_TUNNEL_TOKEN is not set` es inofensivo en local.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
