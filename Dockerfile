# Etapa 1: compilación de la aplicación Vite + React
FROM node:22-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
# Valores públicos de Supabase: Vite los necesita al compilar (nunca service_role).
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
RUN npm run build

# Etapa 2: ejecución de producción con Express y tsx
FROM node:22-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY server.ts ./
COPY tsconfig.json ./

EXPOSE 8080

CMD ["npm", "run", "start"]
