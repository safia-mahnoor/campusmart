# syntax=docker/dockerfile:1.7
FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_SITE_URL=https://campusmart.example
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL DOCKER_BUILD=1 NEXT_TELEMETRY_DISABLED=1
# Supply a reachable production PostgreSQL URL as a BuildKit secret, not a build argument.
RUN --mount=type=secret,id=database_url,required=true DATABASE_URL="$(cat /run/secrets/database_url)" npm run build
FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
RUN groupadd --gid 1001 campus && useradd --uid 1001 --gid campus --create-home campus
COPY --from=build --chown=campus:campus /app/.next/standalone ./
COPY --from=build --chown=campus:campus /app/.next/static ./.next/static
COPY --from=build --chown=campus:campus /app/public ./public
RUN mkdir -p data/uploads && chown -R campus:campus data
USER campus
EXPOSE 3000
CMD ["node","server.js"]
