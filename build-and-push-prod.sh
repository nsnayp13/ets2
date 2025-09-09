#!/bin/bash

# Скрипт для сборки и публикации всех Docker образов ETS
# Использование: ./build-and-push-prod.sh

set -e

REGISTRY="registry.gitlab.com/nikaglichev/ets"
PROJECT_NAME="ets"

echo "🚀 Сборка и публикация всех Docker образов ETS"

# Проверка Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker не установлен"
    exit 1
fi

# Проверка Yarn
if ! command -v yarn &> /dev/null; then
    echo "❌ Yarn не установлен"
    exit 1
fi

# Проверка NX
if ! command -v npx &> /dev/null; then
    echo "❌ npx не установлен"
    exit 1
fi

# Сборка всех приложений через NX
echo " Сборка всех приложений через NX..."

echo "📦 Сборка back..."
yarn nx build back --configuration=production

echo "📦 Сборка bull-board..."
yarn nx build bull-board --configuration=production

echo "📦 Сборка telegram..."
yarn nx build telegram --configuration=production

echo "📦 Сборка worker-1c..."
yarn nx build worker-1c --configuration=production

echo "📦 Сборка worker-avito..."
yarn nx build worker-avito --configuration=production

echo "📦 Сборка workers..."
yarn nx build workers --configuration=production

echo " Сборка front..."
yarn nx build front --configuration=production

echo "✅ Все приложения собраны"

# Сборка всех Docker образов
echo "🐳 Сборка Docker образов..."

echo "🐳 Сборка back..."
docker build -f apps/back/Dockerfile -t "$PROJECT_NAME-back:latest" .

echo "🐳 Сборка bull-board..."
docker build -f apps/bull-board/Dockerfile -t "$PROJECT_NAME-bull-board:latest" .

echo "🐳 Сборка telegram..."
docker build -f apps/telegram/Dockerfile -t "$PROJECT_NAME-telegram:latest" .

echo "🐳 Сборка worker-1c..."
docker build -f apps/worker-1c/Dockerfile -t "$PROJECT_NAME-worker-1c:latest" .

echo "🐳 Сборка worker-avito..."
docker build -f apps/worker-avito/Dockerfile -t "$PROJECT_NAME-worker-avito:latest" .

echo "🐳 Сборка workers..."
docker build -f apps/workers/Dockerfile -t "$PROJECT_NAME-workers:latest" .

echo "🐳 Сборка front..."
docker build -f apps/front/Dockerfile -t "$PROJECT_NAME-front:latest" .

echo "✅ Все Docker образы собраны"

# Теггирование и публикация
echo "🏷️  Теггирование и публикация..."

docker tag "$PROJECT_NAME-back:latest" "$REGISTRY/$PROJECT_NAME-back:latest"
docker tag "$PROJECT_NAME-bull-board:latest" "$REGISTRY/$PROJECT_NAME-bull-board:latest"
docker tag "$PROJECT_NAME-telegram:latest" "$REGISTRY/$PROJECT_NAME-telegram:latest"
docker tag "$PROJECT_NAME-worker-1c:latest" "$REGISTRY/$PROJECT_NAME-worker-1c:latest"
docker tag "$PROJECT_NAME-worker-avito:latest" "$REGISTRY/$PROJECT_NAME-worker-avito:latest"
docker tag "$PROJECT_NAME-workers:latest" "$REGISTRY/$PROJECT_NAME-workers:latest"
docker tag "$PROJECT_NAME-front:latest" "$REGISTRY/$PROJECT_NAME-front:latest"

docker push "$REGISTRY/$PROJECT_NAME-back:latest"
docker push "$REGISTRY/$PROJECT_NAME-bull-board:latest"
docker push "$REGISTRY/$PROJECT_NAME-telegram:latest"
docker push "$REGISTRY/$PROJECT_NAME-worker-1c:latest"
docker push "$REGISTRY/$PROJECT_NAME-worker-avito:latest"
docker push "$REGISTRY/$PROJECT_NAME-workers:latest"
docker push "$REGISTRY/$PROJECT_NAME-front:latest"

echo " Все образы успешно опубликованы в $REGISTRY"
