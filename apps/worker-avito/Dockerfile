# Этап сборки
FROM node:22-alpine AS builder

# Включение corepack и установка Yarn Berry
RUN corepack enable && corepack prepare yarn@4.9.2 --activate

# Проверка версии Yarn
RUN yarn --version

# Установка рабочей директории
WORKDIR /app

# Копирование всего проекта
COPY . .

# Установка только source и worker-avito workspaces (включая devDependencies для сборки)
RUN yarn workspaces focus @ets/source @ets/worker-avito @ets/back

# Сборка приложения worker-avito через NX
RUN yarn nx build worker-avito --configuration=production

# Этап продакшена
FROM node:22-alpine AS production

# Включение corepack и установка Yarn Berry
RUN corepack enable && corepack prepare yarn@4.9.2 --activate

# Проверка версии Yarn
RUN yarn --version

# Установка рабочей директории
WORKDIR /app

# Создание пользователя для безопасности
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nestjs -u 1001

# Копирование файлов зависимостей и yarn конфигурации
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/yarn.lock ./
COPY --from=builder /app/.yarnrc.yml ./
COPY --from=builder /app/.yarn ./.yarn
COPY --from=builder /app/apps/worker-avito/package.json ./apps/worker-avito/
COPY --from=builder /app/apps/back/package.json ./apps/back/
# Смена владельца файлов ПЕРЕД установкой зависимостей
RUN chown -R nestjs:nodejs /app

# Переключение на непривилегированного пользователя
USER nestjs

# Установка только production зависимостей для runtime
RUN yarn workspaces focus @ets/source @ets/worker-avito @ets/back --production && \
    yarn cache clean

# Копирование собранного приложения
COPY --from=builder /app/dist/apps/worker-avito ./dist

# Копирование конфигурационных файлов (если нужны в runtime)
COPY --from=builder /app/.prod.env ./

# Установка переменной окружения для production
ENV NODE_ENV=production

# Открытие порта
EXPOSE 3023

# Команда запуска
CMD ["node", "dist/main.js"]


# Команды на сборку, теггирование lastest и публикацию на registry.gitlab
# docker build -f Dockerfile.worker-avito -t ets-worker-avito:latest .
# docker tag ets-worker-avito:latest registry.gitlab.com/nikaglichev/ets/ets-worker-avito:latest
# docker push registry.gitlab.com/nikaglichev/ets/ets-worker-avito:latest
