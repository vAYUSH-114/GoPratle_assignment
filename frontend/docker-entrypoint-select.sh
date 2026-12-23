#!/bin/sh
set -e

# Use standalone SPA config when deployed without a Compose `backend` service (e.g. Render)
if [ "${NGINX_STANDALONE:-false}" = "true" ]; then
  echo "NGINX_STANDALONE=true -> using standalone SPA config (nginx.render.conf)"
  cp /etc/nginx/gp-meet/nginx.render.conf /etc/nginx/conf.d/default.conf
else
  echo "Using Docker Compose reverse-proxy config (nginx.conf)"
  cp /etc/nginx/gp-meet/nginx.compose.conf /etc/nginx/conf.d/default.conf
fi
