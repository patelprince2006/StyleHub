FROM node:22-alpine AS base
WORKDIR /app

# Install workspace manifests
COPY package.json ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api/package.json ./apps/api/package.json

RUN npm install --workspaces --include-workspace-root

COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

RUN npm run build -w @stylehub/shared
RUN npm run prisma:generate -w @stylehub/api
RUN npm run build -w @stylehub/api

EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy --schema=apps/api/prisma/schema.prisma && node apps/api/dist/src/main.js"]
