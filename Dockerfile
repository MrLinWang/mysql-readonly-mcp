FROM node:24-bookworm-slim

LABEL org.opencontainers.image.source="https://github.com/MrLinWang/mysql-readonly-mcp" \
      io.modelcontextprotocol.server.name="io.github.MrLinWang/mysql-readonly-mcp"

WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY src/ ./src/
USER node
ENTRYPOINT ["node", "/app/src/index.js"]
