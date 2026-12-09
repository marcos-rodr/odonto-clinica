# Frontend layer image: Angular 18 SPA served by nginx, which also proxies /api
# to the backend (same origin, so the browser never needs CORS).

# ---- Build stage ------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app
ENV NG_CLI_ANALYTICS=false

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

COPY . .
RUN npx ng build --configuration production

# ---- Runtime stage ----------------------------------------------------------
FROM nginx:stable-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/odonto-frontend/browser /usr/share/nginx/html

EXPOSE 80
