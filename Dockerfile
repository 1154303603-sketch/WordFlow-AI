FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --legacy-peer-deps
COPY frontend ./frontend
COPY backend ./backend
COPY tsconfig.json .
RUN npm run build && npm prune --omit=dev --legacy-peer-deps
FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/backend ./backend
COPY --from=build /app/frontend/dist ./frontend/dist
COPY --from=build /app/node_modules ./node_modules
COPY package.json .
RUN mkdir -p data/private && chown -R node:node data
USER node
ENV HOST=0.0.0.0
EXPOSE 4173
CMD ["node","backend/server.js"]
