# GP-MEET Backend Dockerfile
FROM node:20-alpine

WORKDIR /app

# Install production dependencies first for better layer caching
COPY package*.json ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi && npm cache clean --force

# Copy application source
COPY src ./src

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

# Run as the built-in non-root node user
USER node

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT:-5000}/api/health" >/dev/null 2>&1 || exit 1

CMD ["node", "src/server.js"]
