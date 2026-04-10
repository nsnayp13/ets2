# База не Alpine: на musl не работает типичный 7zip-bin из npm (glibc), а RAR в apk либо без декодера,
# либо без пакета. Debian slim + glibc: системный unrar (non-free) и 7zip-bin из yarn при необходимости.
FROM node:22-bookworm-slim AS production

RUN set -eux; \
	sed -i '/^Components:/ { /non-free/! s/$/ non-free non-free-firmware/ }' /etc/apt/sources.list.d/debian.sources; \
	apt-get update; \
	apt-get install -y --no-install-recommends unrar; \
	rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare yarn@4.9.2 --activate

WORKDIR /app

# -m: домашний каталог — иначе corepack/yarn пишут в /home/nestjs/.cache и получают EACCES
RUN groupadd --gid 1001 nodejs \
	&& useradd --uid 1001 --gid nodejs -m nestjs

# Копирование файлов зависимостей и yarn конфигурации
COPY package*.json ./
COPY yarn.lock ./
COPY .yarnrc.yml ./
COPY .yarn ./.yarn
COPY apps/workers/package.json ./apps/workers/
COPY apps/back/package.json ./apps/back/

# Смена владельца файлов ПЕРЕД установкой зависимостей
RUN chown -R nestjs:nodejs /app

USER nestjs

RUN yarn workspaces focus @ets/source @ets/workers @ets/back --production && \
	yarn cache clean

COPY dist/apps/workers/ ./dist/

COPY .env.production ./

ENV NODE_ENV=production
# UnRAR из Debian non-free; 7z — 7zip-bin из node_modules (SEVEN_ZIP_PATH не задаём).
ENV UNRAR_PATH=/usr/bin/unrar

EXPOSE 3030

CMD ["node", "dist/main.js"]

# Сборка: yarn nx build workers --configuration=production
# Образ: docker build -f apps/workers/Dockerfile -t ets-workers:latest .
