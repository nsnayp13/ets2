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

# Установка только source и front workspaces (включая devDependencies для сборки)
RUN yarn workspaces focus @ets/source @ets/front 

# Сборка приложения front через NX
RUN yarn nx build front --configuration=production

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
    adduser -S angular -u 1001

# Копирование файлов зависимостей и yarn конфигурации
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/yarn.lock ./
COPY --from=builder /app/.yarnrc.yml ./
COPY --from=builder /app/.yarn ./.yarn
COPY --from=builder /app/apps/front/package.json ./apps/front/
COPY --from=builder /app/apps/web-components/ ./apps/web-components/
COPY --from=builder /app/apps/common/ ./apps/common/
# Смена владельца файлов ПЕРЕД установкой зависимостей
RUN chown -R angular:nodejs /app

# Переключение на непривилегированного пользователя
USER angular

# Установка только production зависимостей для runtime
RUN yarn workspaces focus @ets/source @ets/front --production && \
    yarn cache clean

# Копирование собранного приложения (и browser, и server части)
COPY --from=builder /app/dist/apps/front ./dist/apps/front

# Копирование конфигурационных файлов (если нужны в runtime)
COPY --from=builder /app/.prod.env ./

# Установка переменной окружения для production
ENV NODE_ENV=production
ENV PORT=4000

# Открытие порта
EXPOSE 4000

# Команда запуска SSR сервера
CMD ["node", "dist/apps/front/server/server.mjs"]

# Команды на сборку, теггирование lastest и публикацию на registry.gitlab
# docker build -f Dockerfile -t ets-front:latest .
# docker tag ets-front:latest registry.gitlab.com/nikaglichev/ets/ets-front:latest
# docker push registry.gitlab.com/nikaglichev/ets/ets-front:latest
