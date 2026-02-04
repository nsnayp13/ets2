# Используем только один этап - production
FROM node:22-alpine AS production

# Включение corepack и установка Yarn Berry
RUN corepack enable && corepack prepare yarn@4.9.4 --activate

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
COPY apps/mcp-gql/package.json ./apps/mcp-gql/

# Смена владельца файлов ПЕРЕД установкой зависимостей
RUN chown -R nestjs:nodejs /app

# Переключение на непривилегированного пользователя
USER nestjs

# Установка только production зависимостей для runtime
# Нам нужны зависимости workspaces
RUN yarn workspaces focus @ets/source @ets/mcp-gql --production && \
    yarn cache clean

# Копирование уже собранного приложения из локальной папки dist
# (Сборка: yarn nx build mcp-gql --configuration=production)
COPY dist/apps/mcp-gql/ ./dist/

# Копирование конфигурационных файлов для runtime (как back/workers)
COPY .env.production ./

# Установка переменной окружения для production
ENV NODE_ENV=production
ENV MCP_PORT=3031

# Открытие порта
EXPOSE 3031

# Команда запуска
CMD ["node", "dist/main.js"]

# Сборка и публикация:
# 1. yarn nx build mcp-gql --configuration=production
# 2. docker build -f apps/mcp-gql/Dockerfile -t ets-mcp-gql:latest .
# 3. docker tag ets-mcp-gql:latest registry.gitlab.com/nikaglichev/ets/ets-mcp-gql:latest
# 4. docker push registry.gitlab.com/nikaglichev/ets/ets-mcp-gql:latest
