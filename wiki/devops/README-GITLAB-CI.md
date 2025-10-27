# GitLab CI/CD - Быстрый старт

## 📋 Два варианта Pipeline

### 1. Стандартный (.gitlab-ci.yml) ✅ Рекомендуется

Этапы выполняются последовательно с артефактами:

- Stage 1: Prepare (установка зависимостей)
- Stage 2: Lint (линтинг)
- Stage 3: Test (unit тесты)
- Stage 4: Build (сборка)

**Время**: ~8-13 минут

### 2. Упрощенный (.gitlab-ci-simple.yml) ⚡ Максимальная скорость

Все в одном этапе:

- Установка зависимостей
- Линтинг
- Тесты
- Сборка

**Время**: ~5-8 минут

## 🚀 Активация

### Вариант 1 (стандартный) - уже активен:

Ничего делать не нужно. Файл `.gitlab-ci.yml` уже настроен.

### Вариант 2 (упрощенный):

```bash
# Переименуйте файлы
mv .gitlab-ci.yml .gitlab-ci-backup.yml
mv .gitlab-ci-simple.yml .gitlab-ci.yml

# Закоммитьте изменения
git add .gitlab-ci.yml .gitlab-ci-backup.yml
git commit -m "chore: switch to simple CI pipeline"
git push
```

## 📊 Что делает Pipeline?

1. **Линтинг** - Проверяет код на ошибки
2. **Тесты** - Запускает unit тесты
3. **Сборка** - Собирает production build

## 🎯 Где работает?

Pipeline запускается автоматически:

### Вариант 1: По изменению файлов (текущий)

- ✅ При изменениях в `apps/front/**`
- ✅ При изменении `package.json`, `yarn.lock`
- ✅ Все ветки кроме `dev` и `main`

### Вариант 2: По коммитам (в файле `.gitlab-ci-changes.yml`)

- ✅ Коммит с `front:` в сообщении (например: `front: fix bug`)
- ✅ При изменениях в `apps/front/**`
- ✅ Можно запустить вручную в GitLab UI

## 📝 Вывод результатов

Pipeline показывает четкие результаты:

```
🔍 Линтинг...
✅ Линтинг прошел успешно!

🧪 Тесты...
✅ Тесты прошли успешно!

🏗️ Сборка...
✅ Сборка прошла успешно!
```

Или при ошибке:

```
❌ Линтинг провалился!
```

## 💡 Примеры коммитов

### Pipeline запустится если:

1. **Изменения в front:**

```bash
# Изменили файл в apps/front/
git commit -m "update component"
```

2. **С "front:" в коммите:**

```bash
# Если используете .gitlab-ci-changes.yml
git commit -m "front: fix bug in header"
git commit -m "feat(front): add new feature"
```

### Pipeline НЕ запустится если:

```bash
# Изменили только back
git commit -m "fix: back service"

# Изменили только README
git commit -m "docs: update readme"
```

## 🔧 Локальная проверка

Проверьте команды перед push:

```bash
# Линтинг
yarn lint:f

# Тесты
yarn nx test front --coverage=false

# Сборка
yarn build:f
```

## 📚 Документация

Подробная документация: `wiki/devops/gitlab-ci.md`

## ⚙️ Настройка

Все параметры в файле `.gitlab-ci.yml`:

- Изменить образ Docker: `image: node:20-alpine`
- Добавить/убрать ветки: `except: - dev - main`
- Изменить артефакты: секция `artifacts`

## 🆘 Помощь

Если pipeline не запускается:

1. Проверьте что ветка не `dev` или `main`
2. Проверьте наличие `.gitlab-ci.yml` в корне
3. Посмотрите логи в GitLab → CI/CD → Pipelines
4. Убедитесь что изменены файлы в `apps/front/`

## 📋 Резюме

**Три файла GitLab CI:**

1. **`.gitlab-ci.yml`** (активен) - Запуск при изменении `apps/front/`
2. **`.gitlab-ci-simple.yml`** - Все в одном этапе (быстрее)
3. **`.gitlab-ci-changes.yml`** - Запуск при коммите с `front:` или изменении файлов

**Текущий режим**: Pipeline запускается только при изменениях в проекте front
