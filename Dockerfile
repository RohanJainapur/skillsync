FROM node:26-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:26-bookworm-slim
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/api.js backend/server.js ./
COPY frontend/src/skills.js frontend/src/journal.js frontend/src/career.js ../frontend/src/
COPY frontend/package.json ../frontend/
COPY --from=frontend /app/frontend/dist ../frontend/dist
ENV NODE_ENV=production
USER node
EXPOSE 3001
CMD ["node", "server.js"]
