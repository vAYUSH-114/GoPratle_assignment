# Stage 1: Build React production bundle
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .

# Vite embeds VITE_* variables at build time.
# Local Docker Compose uses /api (proxied by Nginx to the backend service).
# Render standalone deployment passes https://<your-backend>.onrender.com/api as build arg.
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# Stage 2: Serve static assets with Nginx
FROM nginx:1.27-alpine

# Remove default site config and copy GP-MEET configs
RUN rm -f /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/gp-meet/nginx.compose.conf
COPY nginx.render.conf /etc/nginx/gp-meet/nginx.render.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY docker-entrypoint-select.sh /docker-entrypoint.d/15-select-nginx-conf.sh

# Normalize line endings and make entrypoint hook executable
RUN sed -i 's/\r$//' /docker-entrypoint.d/15-select-nginx-conf.sh && chmod +x /docker-entrypoint.d/15-select-nginx-conf.sh

COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1/nginx-health" >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
