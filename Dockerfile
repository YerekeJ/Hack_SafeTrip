# Сборка фронта
FROM node:22-alpine AS web
WORKDIR /app/web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

# Запуск: Python без внешних библиотек, работает с --network none
FROM python:3.12-slim
WORKDIR /app
COPY engine/ engine/
COPY data/ data/
COPY bin/ bin/
COPY --from=web /app/web/dist web/dist
ENV PYTHONPATH=/app/engine PYTHONUNBUFFERED=1 PORT=8080
RUN ln -s /app/bin/safetrip /usr/local/bin/safetrip
EXPOSE 8080
CMD ["python", "-m", "safetrip.server"]
