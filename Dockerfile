FROM node:20-slim

LABEL maintainer="cloud-rental"
LABEL description="WindsurfAPI - Windsurf-to-OpenAI compatible API proxy"

WORKDIR /app

# Install runtime dependencies for Language Server binary
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    ca-certificates \
    libglib2.0-0 \
    libnss3 \
    libnspr4 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libdbus-1-3 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    libgbm1 \
    libpango-1.0-0 \
    libcairo2 \
    libasound2 \
    libxshmfence1 && \
    rm -rf /var/lib/apt/lists/*

# Create directories for Language Server
RUN mkdir -p /opt/windsurf/data/db /tmp/windsurf-workspace

# Copy application source
COPY package.json ./
COPY src/ ./src/
COPY docs/ ./docs/

# No npm dependencies needed (zero npm dependency project)

# Environment defaults
ENV PORT=3003
ENV API_KEY=
ENV DEFAULT_MODEL=claude-4.5-sonnet-thinking
ENV MAX_TOKENS=8192
ENV LOG_LEVEL=info
ENV LS_BINARY_PATH=/opt/windsurf/language_server_linux_x64
ENV LS_PORT=42100
ENV CODEIUM_API_URL=https://server.self-serve.windsurf.com
ENV DASHBOARD_PASSWORD=

EXPOSE 3003

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
    CMD node -e "const http = require('http'); const r = http.get('http://localhost:' + (process.env.PORT || '3003') + '/v1/models', (res) => { process.exit(res.statusCode === 200 ? 0 : 1); }); r.on('error', () => process.exit(1));"

CMD ["node", "src/index.js"]
