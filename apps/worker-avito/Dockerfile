# Используем только один этап - production
FROM node:22-alpine AS production

# Включение corepack и установка Yarn Berry
RUN corepack enable && corepack prepare yarn@4.9.2 --activate

# Установка рабочей директории
WORKDIR /app

# Создание пользователя для безопасности
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

# Копирование файлов зависимостей и yarn конфигурации
COPY package*.json ./
COPY yarn.lock ./
COPY .yarnrc.yml ./
COPY .yarn ./.yarn
COPY apps/worker-avito/package.json ./apps/worker-avito/
COPY apps/back/package.json ./apps/back/

# Смена владельца файлов ПЕРЕД установкой зависимостей
RUN chown -R nestjs:nodejs /app

# Переключение на непривилегированного пользователя
USER nestjs

# Установка только production зависимостей для runtime
RUN yarn workspaces focus @ets/source @ets/worker-avito @ets/back --production && \
    yarn cache clean

# Копирование уже собранного приложения из локальной папки dist
COPY dist/apps/worker-avito/ ./dist/

# Копирование конфигурационных файлов (если нужны в runtime)
COPY .env.production ./

# Установка переменной окружения для production
ENV NODE_ENV=production

# Открытие порта
EXPOSE 3023

# Команда запуска
CMD ["node","--max-old-space-size=2048", "dist/main.js"]

# Команды на сборку, теггирование latest и публикацию на registry.gitlab
# 1. Сначала соберите приложение локально: yarn nx build worker-avito --configuration=production
# 2. Затем соберите Docker образ: docker build -f apps/worker-avito/Dockerfile -t ets-worker-avito:latest .
# 3. Теггирование: docker tag ets-worker-avito:latest registry.gitlab.com/nikaglichev/ets/ets-worker-avito:latest
# 4. Публикация: docker push registry.gitlab.com/nikaglichev/ets/ets-worker-avito:latest

