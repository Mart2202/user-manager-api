# ─────────────────────────────────────────────
# Stage 1: Build
# ─────────────────────────────────────────────
# Uses a separate build stage to keep the final image small.
# Only production dependencies and compiled JS are included in the final image.
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files first for better Docker layer caching.
# Dependencies are only reinstalled when package files change.
COPY package*.json ./
RUN npm ci

# Copy source and build
COPY . .
RUN npm run build

# ─────────────────────────────────────────────
# Stage 2: Production
# ─────────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# Install only production dependencies
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy compiled output from builder stage
COPY --from=builder /app/dist ./dist

# Run as non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001
USER nestjs

EXPOSE 3000

CMD ["node", "dist/main.js"]
