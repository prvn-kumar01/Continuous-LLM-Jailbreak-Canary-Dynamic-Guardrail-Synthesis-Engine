FROM python:3.11-slim AS backend

WORKDIR /app/backend
COPY backend/pyproject.toml .
RUN pip install --no-cache-dir .
COPY backend/ .

# Create data and logs directories for SQLite and loguru
RUN mkdir -p /app/backend/data /app/backend/logs

# ── Frontend build stage ─────────────────────────────────────
FROM node:20-alpine AS frontend-build

WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ .
RUN npm run build

# ── Production stage ─────────────────────────────────────────
FROM backend AS production

# Copy built frontend into the backend static directory
COPY --from=frontend-build /app/frontend/dist /app/backend/static

# Run as non-root user with writable data and logs directories
RUN useradd --create-home --shell /bin/bash appuser \
    && mkdir -p /app/backend/data /app/backend/logs \
    && chown -R appuser:appuser /app/backend/data /app/backend/logs /app/backend/static

USER appuser

# Environment
ENV HOST=0.0.0.0
ENV PORT=8000

EXPOSE 8000

WORKDIR /app/backend
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
