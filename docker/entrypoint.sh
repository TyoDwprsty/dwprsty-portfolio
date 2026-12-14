#!/bin/sh
# Container start: bring the database schema up to date, then start Next.js.
set -e

echo "Applying database migrations..."
cd /migrate
node node_modules/prisma/build/index.js migrate deploy

cd /app
echo "Starting Next.js on port ${PORT:-3000}..."
exec node server.js
