#!/bin/bash

# Быстрый скрипт для сборки и публикации всех Docker образов ETS
# Использование: ./build-and-push-quick.sh

set -e

REGISTRY="registry.gitlab.com/nikaglichev/ets"
PROJECT_NAME="ets"

echo "🚀 Быстрая сборка и публикация всех Docker образов ETS"

# Проверка Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker не установлен"
    exit 1
fi

# Сборка всех образов
echo "🔨 Сборка образов..."

docker build -f Dockerfile.back -t "$PROJECT_NAME-back:latest" .
docker build -f Dockerfile.bull-board -t "$PROJECT_NAME-bull-board:latest" .
docker build -f Dockerfile.telegram -t "$PROJECT_NAME-telegram:latest" .
docker build -f Dockerfile.worker-1c -t "$PROJECT_NAME-worker-1c:latest" .
docker build -f Dockerfile.worker-avito -t "$PROJECT_NAME-worker-avito:latest" .
docker build -f Dockerfile.workers -t "$PROJECT_NAME-workers:latest" .

echo "✅ Все образы собраны"

# Теггирование и публикация
echo "🏷️  Теггирование и публикация..."

docker tag "$PROJECT_NAME-back:latest" "$REGISTRY/$PROJECT_NAME-back:latest"
docker tag "$PROJECT_NAME-bull-board:latest" "$REGISTRY/$PROJECT_NAME-bull-board:latest"
docker tag "$PROJECT_NAME-telegram:latest" "$REGISTRY/$PROJECT_NAME-telegram:latest"
docker tag "$PROJECT_NAME-worker-1c:latest" "$REGISTRY/$PROJECT_NAME-worker-1c:latest"
docker tag "$PROJECT_NAME-worker-avito:latest" "$REGISTRY/$PROJECT_NAME-worker-avito:latest"
docker tag "$PROJECT_NAME-workers:latest" "$REGISTRY/$PROJECT_NAME-workers:latest"

docker push "$REGISTRY/$PROJECT_NAME-back:latest"
docker push "$REGISTRY/$PROJECT_NAME-bull-board:latest"
docker push "$REGISTRY/$PROJECT_NAME-telegram:latest"
docker push "$REGISTRY/$PROJECT_NAME-worker-1c:latest"
docker push "$REGISTRY/$PROJECT_NAME-worker-avito:latest"
docker push "$REGISTRY/$PROJECT_NAME-workers:latest"

echo "🎉 Все образы успешно опубликованы в $REGISTRY" 