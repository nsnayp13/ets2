# DEVELOPMENT

### Локально поднять базу postgres

docker-compose up -d

### Миграции

yarn nx create migrations
yarn nx up migrations

### Запуск на проде

Каждый билд в зависимости от того где он размещен рядом должен иметь файл .env

/lib/types хранит чистые используемы всеми apps
/lib/dto декорируемые сваггером dto наследованные от /lib/types

### Структура проекта

apps/\* - приложения
apps/front - angular сайта
apps/back - nestjs + swagger
apps/workers - воркеры заданий (bullmq, rabbitmq)

lib/\* - подключаемые библиотеки конфигов, типов, все что может шариться между apps
lib/types - общие интерфейсы для подключения в apps (response types)
lib/dto - классы dto наследуемые от типов из lib/types для swagger

# Guide

Общие типы именуются как название модели например User. Если имеют id всегда составной тип type User = UserFields & UserId
Если модель отражает сущность в бд, то всегда вытаскивать первичный ключ ввиде отдельного типа, например UserId
Entity, DTO наследуются от базовых типов lib/types, например UserEntity extends lib/types/User

## Кастомная генерация файлов и кода (аналог schematics)

### Создание нового генератора

nx generate @nx/plugin:generator name-generator --project=my-plugin

выбираем 2 пункт рабочий

### Пример шаблона для build файлов и папок

nx g name_generator --name=name_componet --nameEndpoint=name_endpoint
nx g component-graphql-signals --name=partner-test --nameQuery=partners --nameType=Partner

### Angular DataGrid API

https://js.devexpress.com/Angular/Documentation/ApiReference/UI_Components/dxDataGrid/

### Tailwind-kit

https://www.tailwind-kit.com/started

### Дока по работе с состояниями в devtools для SignalStore(s)

https://ngrx-toolkit.angulararchitects.io/docs/with-devtools
Расширения не активируются во время инициализации приложения (как это происходит с @ngrx/store).
Нужно открыть Devtools и выбрать вкладку "NgRx Signal Store", чтобы активировать их.

# Сборка

Сбор образа приложения
docker build -f Dockerfile.back -t ets-back:latest . (--no-cache если пересобрать все внутри контейнера)
Запуск тесовый
docker run -p 3000:3000 -e NODE_ENV=production ets-back:latest

# Тегирование

docker tag ets-back:latest registry.gitlab.com/nikaglichev/ets/ets-back:latest
docker tag ets-back:latest registry.gitlab.com/nikaglichev/ets/ets-back:v1.0.0

# Отправка

docker push registry.gitlab.com/nikaglichev/ets/ets-back:latest
docker push registry.gitlab.com/nikaglichev/ets/ets-back:v1.0.0

установка k3s в качестве worker машины

curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="agent --server https://10.0.20.150:6443 --token K10496e1bd3fc73b193fdd1d4dae9df88fa7de28e230a738b3bed03fe8b4183ae3e::server:c4f392b9f566154dfc3a3a98eee5aa4d" sh -

kubectl create secret docker-registry gitlab-registry-secret \
 --docker-server=registry.gitlab.com \
 --docker-username=nikaglichev \
 --docker-password=glpat-YICR0snbjSM1nbKZFChyQW86MQp1Ojhoc29hCw.01.121642ooa \
 --docker-email=nikaglichev@gmail.com



Генератор для создани gql resolver и всей структуры entity repo service crud filter, output итд
yarn nx generate @ets/my-plugin:graphql-entity testbnameclass --intercative
