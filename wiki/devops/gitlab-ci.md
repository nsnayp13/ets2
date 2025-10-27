# GitLab CI/CD Pipeline

Простой и быстрый CI/CD pipeline для ETS проекта.

## Структура Pipeline

Pipeline состоит из 4 этапов:

```
prepare → lint → test → build
```

### Этапы

1. **prepare** - Установка зависимостей (yarn install)
2. **lint** - Линтинг кода для front
3. **test** - Unit тесты для front
4. **build** - Сборка front проекта

## Конфигурация

Файл `.gitlab-ci.yml` в корне проекта.

### Особенности

- ✅ Работает только для веток (кроме dev и main)
- ✅ Кэширование node_modules для ускорения
- ✅ Четкие сообщения о результатах (✅/❌)
- ✅ Автоматическая отмена при ошибках
- ✅ Быстрое выполнение (~5-10 минут)

## Запуск Pipeline

Pipeline запускается автоматически при:

1. Push в любую ветку (кроме dev и main)
2. Merge Request

### Пример запуска:

```bash
# Создаете новую ветку
git checkout -b feature/my-feature

# Делаете изменения и пушите
git add .
git commit -m "feat: my feature"
git push origin feature/my-feature
```

Pipeline запустится автоматически!

## Результаты

После выполнения вы увидите:

```
✅ или ❌ для каждого этапа:
- 🔍 Линтинг: ✅ успешно / ❌ прогорел
- 🧪 Тесты: ✅ успешно / ❌ прогорели
- 🏗️ Сборка: ✅ успешно / ❌ провалилась
```

## Что происходит при ошибке?

1. **Lint ошибка** - Pipeline останавливается, нужно исправить
2. **Test ошибка** - Pipeline останавливается, нужно исправить тесты
3. **Build ошибка** - Pipeline останавливается, нужно исправить сборку

## Кэш

- `node_modules/` кэшируются между запусками
- Ускоряет повторные запуски до 50%
- Кэш очищается при изменении ветки

## Исключенные ветки

Pipeline **НЕ** запускается для:

- `dev` - ветка разработки
- `main` - продакшн ветка

Для этих веток должен быть отдельный pipeline (можно добавить).

## Локальная проверка

Вы можете локально проверить команды pipeline:

```bash
# Линтинг
yarn lint:f

# Тесты
yarn nx test front --coverage=false

# Сборка
yarn build:f
```

## Время выполнения

Типичное время выполнения:

- prepare: ~2-3 минуты (или ~30 сек с кэшем)
- lint: ~1-2 минуты
- test: ~2-3 минуты
- build: ~3-5 минут

**Итого**: ~8-13 минут (или ~5-8 минут с кэшем)

## Расширение Pipeline

Если нужно добавить:

### E2E тесты:

```yaml
e2e:front:
    stage: test
    script:
        - yarn playwright:install
        - yarn test:e2e:chromium
```

### Деплой в K8s:

```yaml
deploy:k8s:
    stage: deploy
    script:
        - kubectl apply -f k8s/
```

## Troubleshooting

### Pipeline не запускается

Проверьте:

1. Файл `.gitlab-ci.yml` в корне проекта
2. Ветка не `dev` или `main`
3. GitLab Runner доступен

### Yarn install медленный

Используется `--frozen-lockfile` для стабильности, но можно заменить на `yarn install` для ускорения.

### Кэш не работает

Очистите кэш в GitLab: Settings → CI/CD → Caches → Clear runner caches
