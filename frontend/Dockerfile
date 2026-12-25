# syntax=docker/dockerfile:1

# Caddy with the built web app inside (used by docker-compose.prod.yml). The Caddyfile is mounted, not copied.

# Build stage
FROM node:24-slim AS build
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Runtime stage
FROM caddy:2.10-alpine
COPY --from=build /build/dist /srv/app
