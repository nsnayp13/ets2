## Основные паттерны в Nest (и как мы их используем)

### 1. Layered Architecture (Controller/Resolver → Service → Repository → Entity)

- **Идея**: чёткое разделение ответственности по слоям.
- **У нас**:
    - GraphQL‑слой: `Resolver`ы (`*.resolver.ts`) принимают запросы, валидируют input, оркестрируют сервисы и мапперы.
    - Сервисный слой: `Service` (`*.service.ts`) содержит бизнес‑логику, работает только с Entity и типами из `lib/service`.
    - Доступ к данным: `Repository` (`*.repository.ts`) инкапсулирует работу с MikroORM/QueryBuilder, возвращает Entity **без populate** (populate делает вызывающий код).
    - Сущности: `Entity` (`*.entity.ts`) — отображение таблиц БД (MikroORM).

### 2. Dependency Injection (DI)

- **Идея**: зависимости передаются через конструктор, управляются контейнером Nest.
- **У нас**:
    - Везде используем DI Nest (`constructor(private readonly service: XService)`).
    - Для MikroORM репозиториев — регистрация через декоратор в Entity (`@Entity({ repository: () => ClientRepository })`) и последующее внедрение репозитория в сервисы/лоадеры.

### 3. Repository Pattern (MikroORM)

- **Идея**: слой между БД и бизнес‑логикой, обеспечивающий единый API для запросов.
- **У нас**:
    - Каждый агрегат имеет свой `*.repository.ts` в `lib/service/src/lib/...`.
    - Обязательный метод `filter(FilterType): Promise<Entity[]>` для типобезопасных выборок.
    - **Запрещено** делать `populate` внутри репозитория — это делает сервис, DataLoader или резолвер.

### 4. DTO / Input / Output + Validation

- **Идея**: разделение доменной модели и моделей API + валидация на границе.
- **У нас**:
    - В GraphQL:
        - `*.input.ts` — `@InputType()` + `class-validator` (`@IsString`, `@IsInt`, `@IsOptional` и т.д.). Имплементируют типы из `lib/service` (`*Type`).
        - `*.output.ts` — `@ObjectType()` с только примитивами и FK‑ID (без вложенных сущностей).
    - Валидация: происходит автоматически через `ValidationPipe` Nest + декораторы `class-validator`.

### 5. Mapper Pattern (Entity → Output / DTO)

- **Идея**: вынос трансформации данных в отдельный слой, без побочных эффектов.
- **У нас**:
    - `*.mapper.ts` в API‑слое: маппят Entity → GraphQL Output (FK → ID, без доп. запросов).
    - Мапперы **синхронные**, не ходят в БД, работают только с уже загруженными Entity.

### 6. DataLoader Pattern (борьба с N+1 в GraphQL)

- **Идея**: батчинг и кэширование запросов в рамках одного GraphQL‑запроса.
- **У нас**:
    - Отдельные классы `*DataLoader` (`ClientDataLoader`, `ClientInfoDataLoader`, `Company...DataLoader` и т.д.).
    - Используем npm‑библиотеку `dataloader`, оборачиваем её в Nest‑сервисы.
    - В `CompanyResolver.clients` используется `ClientDataLoader.clientsByCompany()` для загрузки всех клиентов компании без N+1.
    - Кэш DataLoader очищается явно после операций, которые меняют множество (например, создание клиента для компании).

### 7. Guards / Interceptors / Pipes

- **Идея**: cross‑cutting‑concerns выносятся в отдельные слои Nest.
- **У нас**:
    - `AuthGuard` — защита GraphQL‑резолверов, проверка авторизации и контекста пользователя.
    - Pipes (глобальные/локальные) — преобразуют и валидируют входные данные (ValidationPipe).
    - Interceptors (при необходимости) — логирование, метрики, трансформация ответов.

### 8. Конфигурация через модули (Module Pattern)

- **Идея**: логическое объединение функционала (резолверы, сервисы, провайдеры) в модули Nest.
- **У нас**:
    - Каждая крупная область (client, company, department, accounts и т.д.) оформлена в свой модуль (`*.module.ts`).
    - Общие зависимости (MikroORM, Config, Auth) подключаются в `AppModule` и расшариваются между модулями.

### 9. CQRS / Event‑Driven (по мере необходимости)

- **Идея**: отделение команд (изменение состояния) от запросов (чтение) + события для реакций системы.
- **У нас** (по ситуации):
    - Для сложных сценариев (отчёты, агрегации, фоновые задачи) можно применять:
        - отдельные query‑сервисы только для чтения;
        - события (Domain Events / Integration Events) для фоновых реакций (BullMQ, workers).

### 10. Конфигурируемость и инфраструктурные паттерны

- **Конфигурация**: `lib/config` и Nest ConfigModule для централизованной настройки Redis, БД, очередей.
- **Background workers**: `apps/workers` + BullMQ — обработчики очередей вынесены в отдельное приложение.
- **Разделение apps/lib**:
    - `apps/back` — только API‑слой (Nest, GraphQL, Swagger).
    - `lib/service` — доменная логика и доступ к данным, переиспользуемый между приложениями.
    - `lib/types` — общие TS‑типы для строгой типизации между слоями.

### 11. Архитектурные конвенции проекта

1. **Resolver → Service → Repository** — строгий поток:
    - Resolver не ходит напрямую в БД;
    - Repository не знает о GraphQL/DTO;
    - Service не знает о GraphQL‑декораторах.
2. **FK только через ID в Output** — связи всегда через `id`, вложенные объекты — через `@ResolveField` + DataLoader.
3. **Populate только по месту использования** — контролируем производительность и избегаем лишних join‑ов.
4. **Input имплементирует Type из lib/service** — единый контракт между API‑слоем и доменной логикой.


