## Линтер в ETS: как настроен и как с ним работать

Этот файл отвечает на два вопроса:

- **как у нас устроен линтинг (ESLint, Stylelint, Prettier, Nx, husky);**
- **какие команды запускать в разных сценариях (локальная разработка, перед пушем, на CI).**

---

## 1. Что у нас линтится

- **TypeScript / JavaScript код**
    - фронт (`apps/front`) — Angular + правила `@angular-eslint` + базовый конфиг `eslint.base.config.cjs`;
    - бэк (`apps/back`) — NestJS + общий базовый конфиг;
    - воркеры (`apps/workers`) и bull-board (`apps/bull-board`);
    - доменная логика (`lib/service`, `lib/shared`, `lib/ui-lib`, `lib/config`, `lib/types` и т.д.).

- **Стили**
    - отдельный линтинг стилей через `stylelint` по маске `{apps,libs}/**/*.{css,less,sass,scss,sss}`.

- **Форматирование**
    - за форматирование отвечает `prettier`;
    - часть правил prettier интегрирована в ESLint (`prettier/prettier: 'error'` в конфигурациях back/service/workers/bull-board).

---

## 2. Основные инструменты

- **Nx + ESLint**
    - Nx даёт команды `nx lint <project>` и объединённые таргеты;
    - `@nx/eslint` настроен в `nx.json` как дефолтный исполнитель для `lint`.

- **ESLint конфиги по приложениям/библиотекам**
    - `apps/front/eslint.config.cjs` — фронт (Angular, шаблоны HTML, сигналы и т.п.);
    - `apps/back/eslint.config.cjs` — NestJS, основной бэк;
    - `lib/service/eslint.config.cjs` — доменная логика;
    - `apps/workers/eslint.config.cjs` — воркеры;
    - `apps/bull-board/eslint.config.cjs` — bull dashboard.

- **Husky + lint-staged**
    - в `package.json` настроен `lint-staged`, который на pre-commit прогоняет eslint только по изменённым файлам;
    - используется **конкретный конфиг** под каждый кусок репо (`--config apps/front/eslint.config.cjs` и т.д.), сразу с `--fix` и с `--max-warnings=0`.

---

## 3. Команды для линтинга (из `package.json`)

- **Линтинг фронта**
    - **запуск**: `yarn lint:f`
        - под капотом: `nx lint front` (использует `apps/front/eslint.config.cjs`);
    - **с автоисправлением**: `yarn lint:fix:f`
        - `nx lint front --fix`.

- **Линтинг бэка**
    - **запуск**: `yarn lint:b`
        - `nx lint back`;
    - **с автоисправлением**: `yarn lint:fix:b`
        - `nx lint back --fix`.

- **Линтинг всех проектов разом**
    - **запуск с автоисправлением**: `yarn lint:fix:all`
        - `nx lint --fix` — пройдётся по всем проектам, у которых есть таргет `lint`.

- **Линтинг стилей**
    - **запуск**: `yarn lint-styles`
        - `npx stylelint "{apps,libs}/**/*.{css,less,sass,scss,sss}"`.

- **Prettier**
    - **переформатировать всё репо**: `yarn prettier:fix:all`
    - **переформатировать конкретные файлы/директорию**: `yarn prettier:fix <путь>`.

- **Комплексная проверка фронта перед CI**
    - **команда**: `yarn front-check`
        - под капотом: `yarn lint:f && yarn test:u:f && yarn build:f`.

---

## 4. Как работает pre-commit (husky + lint-staged)

- При `git commit`:
    - Husky запускает `lint-staged`;
    - `lint-staged` берёт только **изменённые файлы** и гоняет по ним eslint (и частично jest на фронте).

- Для фронта (`apps/front/**/*.{js,ts,tsx}`):
    - `eslint --config apps/front/eslint.config.cjs --fix`;
    - `eslint --config apps/front/eslint.config.cjs --max-warnings=0 --no-warn-ignored`;
    - `jest --findRelatedTests --passWithNoTests`.

- Для бэка (`apps/back/**/*.{js,ts}`), домена (`lib/service/**/*.{js,ts}`), воркеров (`apps/workers/**/*.{js,ts}`), bull-board:
    - всегда сначала `eslint --config ... --fix`, потом строгий прогон `eslint ... --max-warnings=0 --no-warn-ignored`.

**Вывод:** если линтер/тесты падают — коммит не проходит. Нужно сначала починить замечания.

---

## 5. Как правильно работать с линтером в повседневной разработке

- **Во время написания кода**
    - держать включенный ESLint в IDE (VS Code / WebStorm) с использованием тех же конфигов (`eslint.config.cjs`);
    - сразу исправлять подсказки, особенно по `prettier/prettier` и по импорту/unused‑импортам.

- **Перед коммитом**
    - если меняется только фронт:
        - `yarn lint:f` (или `yarn lint:fix:f`), по необходимости `yarn test:u:f`;
    - если затронут backend / service / workers — дополнительно `yarn lint:b` или `yarn lint:fix:all`.

- **При массовых рефакторингах**
    - после серии изменений запустить:
        - `yarn lint:fix:all` — попытаться автоматически починить максимально возможное;
        - затем выборочно пройтись по ошибкам, которые не чинятся автоматически;
    - при необходимости — `yarn prettier:fix:all`.

- **Если падает pre-commit**
    - внимательно посмотреть вывод `lint-staged` (eslint/jest);
    - локально повторить те же команды, но уже напрямую (например, `yarn lint:f`, `yarn lint:b`);
    - починить ошибки, закоммитить ещё раз.

---

## 6. Особенности конфигов ESLint у нас

- **Фронт (`apps/front/eslint.config.cjs`)**
    - используется `@nx/eslint-plugin` с пресетами `flat/angular` и `flat/angular-template`;
    - применяется `@angular-eslint` для проверки Angular‑кода и HTML‑шаблонов;
    - настроены собственные правила селекторов компонентов/директив (`prefix: 'ets'` для элементов и атрибутов);
    - `no-console` = `warn`, кроме `logger.service.ts`, где он отключен;
    - e2e‑тесты (`**/e2e/**`) и статика (`assets`, `dxgrid` и т.п.) игнорируются.

- **Back / service / workers / bull-board**
    - общий паттерн:
        - подключается общий `eslint.base.config.cjs`;
        - на все `*.ts` действует правило `prettier/prettier: 'error'`;
        - `@typescript-eslint/no-explicit-any` выключен (допускаем `any`, но можно точечно ужесточать);
        - тесты (`**/*.spec.ts`, `test/**/*` и др.) и некоторый сгенерированный/устаревший код игнорируются.

---

## 7. Мини‑чек‑лист по линтеру

- **Новый код/фича**
    - не оставлять `any` без необходимости, даже если правило не жёсткое;
    - избегать `console.log` в продакшен‑коде (кроме логгеров);
    - следить за импортами: неиспользуемые — удалять.

- **Перед пушем в основную ветку**
    - `yarn front-check` если затронут фронт;
    - `yarn lint:fix:all` при крупных изменениях по репо;
    - убедиться, что pre-commit проходит без ошибок.

Такой режим работы с линтером позволяет держать кодовую базу ETS ровной, единообразной и предсказуемой, не тратя много времени на ручное форматирование и мелкие правки в ревью.


