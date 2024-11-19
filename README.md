САМОЕ ВАЖНОЕ ПОМЕНЯТЬ LOCAL_ROOT_PATH в .env

DEVELOPMENT
Для nx executor например который связан с бд нужно указывать envfile

Миграции
yarn nx create migrations
yarn nx up migrations

Запуск на проде
Каждый билд в зависимости от того где он размещен рядом должен иметь файл .env

/lib/types хранит чистые используемы всеми apps
/lib/dto декорируемые сваггером dto наследованные от /lib/types
