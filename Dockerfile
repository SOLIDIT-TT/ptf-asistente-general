# --- Etapa 1: instalar dependencias y buildear ---
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
# El "postinstall" (prisma generate) corre DURANTE npm ci, y necesita el
# schema + la config ya presentes en ese momento — por eso se copian antes,
# no junto con el resto del código.
COPY prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

COPY . .
RUN npm run build

# --- Etapa 2: imagen final, liviana ---
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

# El output "standalone" ya trae node_modules mínimos empaquetados adentro
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

CMD ["node", "server.js"]