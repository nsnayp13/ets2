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

# Установка только source и back workspaces (включая devDependencies для сборки)
RUN yarn workspaces focus @ets/source @ets/back

# Сборка приложения back через NX
RUN yarn nx build back --configuration=production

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
COPY --from=builder /app/apps/back/package.json ./apps/back/

# Смена владельца файлов ПЕРЕД установкой зависимостей
RUN chown -R nestjs:nodejs /app

# Переключение на непривилегированного пользователя
USER nestjs

# Установка только production зависимостей для runtime
RUN yarn workspaces focus @ets/source @ets/back --production && \
    yarn cache clean

# Копирование собранного приложения
COPY --from=builder /app/dist/apps/back ./dist

# Копирование конфигурационных файлов (если нужны в runtime)
COPY --from=builder /app/.prod.env ./

# Установка переменной окружения для production
ENV NODE_ENV=production

# Открытие порта
EXPOSE 3000

# Команда запуска
CMD ["node", "dist/main.js"]
# Команды на сборку, теггирование lastest и публикацию на registry.gitlab
# docker build -f apps/back/Dockerfile -t ets-back:latest .
# docker tag ets-back:latest registry.gitlab.com/nikaglichev/ets/ets-back:latest
# docker push registry.gitlab.com/nikaglichev/ets/ets-back:latest
