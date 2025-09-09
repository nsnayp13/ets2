# Используем только один этап - production
FROM node:22-alpine AS production

# Включение corepack и установка Yarn Berry
RUN corepack enable && corepack prepare yarn@4.9.2 --activate

# Установка рабочей директории
WORKDIR /app

# Создание пользователя для безопасности
RUN addgroup -g 1001 -S nodejs && \
    adduser -S angular -u 1001

# Копирование файлов зависимостей и yarn конфигурации
COPY package*.json ./
COPY yarn.lock ./
COPY .yarnrc.yml ./
COPY .yarn ./.yarn
COPY apps/front/package.json ./apps/front/
COPY apps/web-components/ ./apps/web-components/
COPY apps/common/ ./apps/common/

# Смена владельца файлов ПЕРЕД установкой зависимостей
RUN chown -R angular:nodejs /app

# Переключение на непривилегированного пользователя
USER angular

# Установка только production зависимостей для runtime
RUN yarn workspaces focus @ets/source @ets/front --production && \
    yarn cache clean

# Копирование уже собранного приложения из локальной папки dist
COPY dist/apps/front ./dist/apps/front

# Копирование конфигурационных файлов (если нужны в runtime)
COPY .env.production ./

# Установка переменной окружения для production
ENV NODE_ENV=production
ENV PORT=4000

# Открытие порта
EXPOSE 4000

# Команда запуска SSR сервера
CMD ["node", "dist/apps/front/server/server.mjs"]

# Команды на сборку, теггирование latest и публикацию на registry.gitlab
# 1. Сначала соберите приложение локально: yarn nx build front --configuration=production
# 2. Затем соберите Docker образ: docker build -f apps/front/Dockerfile -t ets-front:latest .
# 3. Теггирование: docker tag ets-front:latest registry.gitlab.com/nikaglichev/ets/ets-front:latest
# 4. Публикация: docker push registry.gitlab.com/nikaglichev/ets/ets-front:latest