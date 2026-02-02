# 🚀 Самые частые и полезные команды Git

## Ежедневная работа

# Статус и информация

git status # что изменилось
git log --oneline -10 # последние 10 коммитов
git log --oneline --graph # красивая история с графом
git branch # список локальных веток
git branch -a # все ветки (локальные + удаленные)
git remote -v # список удаленных репозиториев

# Работа с ветками

git checkout branch-name # переключиться на ветку
git checkout -b new-branch # создать и переключиться на новую ветку
git branch -d branch-name # удалить локальную ветку
git branch -D branch-name # принудительно удалить ветку
git push origin --delete branch-name # удалить удаленную ветку

# Синхронизация с удаленным репозиторием

git fetch origin # получить изменения (без слияния)
git pull origin branch-name # получить и слить изменения
git push origin branch-name # отправить изменения
git push -u origin branch-name # отправить и установить upstream

# Работа с изменениями

git add . # добавить все изменения
git add path/to/file # добавить конкретный файл
git commit -m "сообщение" # закоммитить изменения
git commit -am "сообщение" # добавить и закоммитить (только отслеживаемые файлы)
git diff # показать unstaged изменения
git diff --staged # показать staged изменения

# Отмена изменений

git restore file.txt # откатить файл к последнему коммиту
git restore --staged file.txt # убрать файл из staging
git reset HEAD~1 # отменить последний коммит (изменения остаются)
git reset --soft HEAD~1 # отменить коммит, изменения staged
git reset --hard HEAD~1 # ⚠️ отменить коммит и удалить изменения

# Просмотр различий

git diff # изменения в рабочей директории
git diff HEAD # все изменения относительно последнего коммита
git diff origin/develop # различия с удаленной веткой
git diff commit1 commit2 # различия между коммитами
git diff --stat # статистика изменений

# История

git log # полная история
git log --oneline # краткая история
git log --graph --all # визуальный граф всех веток
git log --author="имя" # коммиты конкретного автора
git log --since="2 weeks ago" # коммиты за период
git log -p file.txt # история изменений файла

# Stash (временное сохранение)

git stash # сохранить изменения во временное хранилище
git stash list # список сохраненных stash
git stash pop # применить и удалить последний stash
git stash apply # применить stash (не удаляя)
git stash drop # удалить последний stash
git stash clear # удалить все stash

# Поиск

git grep "текст" # поиск текста в файлах
git log --grep="текст" # поиск в сообщениях коммитов
git log -S "текст" # поиск коммитов, где изменился текст

# Полезные алиасы (добавить в ~/.gitconfig)

git config --global alias.st status
git config --global alias.co checkout
git config --global alias.br branch
git config --global alias.ci commit
git config --global alias.unstage 'reset HEAD --'
git config --global alias.last 'log -1 HEAD'
git config --global alias.visual '!gitk'

## Быстрые команды для частых задач

# Обновить feature-ветку

git fetch origin
git rebase origin/develop

# Посмотреть что изменилось перед push

git log origin/branch-name..HEAD

# Отменить последний коммит (сохранив изменения)

git reset --soft HEAD~1

# Переименовать последний коммит

git commit --amend -m "новое сообщение"

# Добавить изменения в последний коммит

git add .
git commit --amend --no-edit

# Посмотреть кто и когда изменил строку

git blame file.txt

# Найти коммит, где что-то сломалось

git bisect start
git bisect bad # текущий коммит плохой
git bisect good commit-hash # этот коммит хороший

# git будет искать между ними

git bisect reset # закончить поиск

## GIT FLOW

main/master (production)
│
├── develop (staging/integration)
│ │
│ ├── feature/_ (новые функции)
│ ├── bugfix/_ (исправления багов)
│ └── hotfix/_ (срочные правки в production)
│
└── release/_ (подготовка релизов)

# Вместо одного большого ПРа делайте несколько маленьких

git checkout develop
git pull origin develop # ← ВАЖНО: всегда обновляйте develop!
git checkout -b feature/новый-компонент

# Часто делайте rebase на свежий develop:

git fetch origin
git rebase origin/develop # лучше, чем merge для feature-веток

# Cтратегия слияния

Для feature-веток → develop: rebase + merge commit или squash merge
Для develop → release: merge commit
Для hotfix → main и main → develop: merge commit

# Идеальный процесс для feature-ветки:

git checkout feature/my-feature
git rebase develop # перебазируем на актуальный develop

# решаем конфликты ПОСЛЕДОВАТЕЛЬНО в каждом коммите

git push --force-with-lease # осторожно с force push!

# Слияние через пулл-реквест с squash:

git checkout develop
git merge --squash feature/my-feature

# Именование веток

feature/user-auth-v2 # вместо просто "feature/auth"
bugfix/login-error-422 # с кодом ошибки
hotfix/security-patch-2024
release/v1.2.3

Каждое утро перед началом работы: git fetch && git rebase origin/develop
После каждого коммита коллеги в develop: обновить свою feature-ветку
Перед каждым push: проверить актуальность ветки

День 1-5: Разработка фичи

# 1. Начать с чистого develop

git checkout develop
git pull origin develop

# 2. Создать feature-ветку

git checkout -b feature/task-123

# 3. Работать мелкими коммитами

git add .
git commit -m "feat: добавить валидацию email"

# 4. Ежедневно синхронизироваться

git fetch origin
git rebase origin/develop

# День 6: Подготовка к мержу

# 1. Обновить ветку

git checkout feature/task-123
git fetch origin
git rebase origin/develop

# 2. Проверить историю

git log --oneline --graph

# 3. Запустить тесты

npm test

# 4. Создать чистый ПР с:

# - Описанием изменений

# - Скриншотами (если UI)

# - Чеклистом тестов

# День 7: Мерж и деплой

# Через GitHub/GitLab интерфейс:

# 1. Выбрать "Squash and merge"

# 2. Написать понятное сообщение коммита

# 3. Удалить ветку после мержа

# ИЛИ через консоль (если нет ПР):

git checkout develop
git pull origin develop
git merge --squash feature/task-123
git commit -m "feat: добавить валидацию email (closes #123)"
git push origin develop

# Что делать при конфликте

# Спокойно! Конфликты — это нормально

git status # смотрим конфликтующие файлы
git diff # анализируем различия

# Решаем конфликты вручную в IDE

# Затем:

git add . # добавляем разрешённые файлы
git rebase --continue # если в процессе rebase

# ИЛИ если обычный merge:

git commit -m "resolve: конфликт в UserController"

# Золотые правила

Rebase ТОЛЬКО свои ветки, которые ещё не отправили на сервер
Merge ВСЕГДА для общих веток (develop, main, release)

Не rebase публичную историю — сломаете жизнь коллегам

Используйте --force-with-lease вместо --force

git log --oneline --graph — это команда для красивого визуального отображения истории коммитов в виде ASCII-графа с деревом ветвлений.

# Просмотр различий с удаленной версией

# Сравнить локальную ветку с удаленной

git diff origin/develop # различия между текущей веткой и origin/develop
git diff HEAD origin/develop # явно указать HEAD
git diff develop origin/develop # сравнить локальный develop с удаленным

# Сравнить конкретные коммиты

git diff commit1 commit2 # различия между двумя коммитами
git diff HEAD~1 HEAD # текущий коммит vs предыдущий
git diff origin/develop...HEAD # изменения в текущей ветке относительно develop

# Сравнить файлы

git diff origin/develop -- path/to/file # конкретный файл
git diff origin/develop --name-only # только имена измененных файлов
git diff origin/develop --stat # статистика изменений

# Сравнить ветки

git diff branch1..branch2 # различия между ветками
git diff branch1...branch2 # только общие изменения (от общего предка)

# Смотреть что изменилось в удаленной ветке

git fetch origin # обновить информацию о удаленных ветках
git log origin/develop..HEAD # коммиты в текущей ветке, которых нет в develop
git log HEAD..origin/develop # коммиты в develop, которых нет в текущей ветке
git log --oneline origin/develop..HEAD # краткий список

# Смотреть изменения в staged/unstaged файлах

git diff # unstaged изменения
git diff --staged # staged изменения (готовые к коммиту)
git diff --cached # то же что --staged

# Откаты и сбросы (Reset)

# Мягкий сброс (soft) - отменяет коммит, но оставляет изменения в staging

git reset --soft HEAD~1 # отменить последний коммит, изменения остаются staged
git reset --soft HEAD~3 # отменить последние 3 коммита
git reset --soft origin/develop # сбросить до состояния develop, изменения staged

# Смешанный сброс (mixed, по умолчанию) - отменяет коммит и unstage изменения

git reset HEAD~1 # отменить последний коммит, изменения unstaged
git reset HEAD~2 # отменить последние 2 коммита
git reset origin/develop # сбросить до develop, изменения unstaged

# Жесткий сброс (hard) - ОПАСНО! Полностью удаляет изменения

git reset --hard HEAD~1 # отменить последний коммит, удалить все изменения
git reset --hard origin/develop # сбросить до develop, удалить все локальные изменения

# ⚠️ ВНИМАНИЕ: --hard удаляет изменения безвозвратно!

# Откат конкретного файла

git checkout HEAD -- path/to/file # откатить файл к последнему коммиту
git checkout origin/develop -- file # откатить файл к версии из develop
git restore path/to/file # современная команда (Git 2.23+)
git restore --staged path/to/file # убрать из staging

# Отменить последний коммит (но оставить изменения)

git reset --soft HEAD~1 # коммит отменен, изменения staged
git reset HEAD~1 # коммит отменен, изменения unstaged

# Отменить последний коммит полностью

git reset --hard HEAD~1 # ⚠️ удаляет коммит и изменения

# Откатить изменения в рабочей директории

git checkout -- . # откатить все unstaged изменения
git restore . # современная команда
git clean -fd # удалить неотслеживаемые файлы и папки

# Восстановить удаленный файл

git checkout HEAD -- deleted-file.txt
git restore deleted-file.txt

# Откатить merge

git reset --hard HEAD~1 # если merge был последним коммитом
git revert -m 1 HEAD # создать новый коммит, отменяющий merge

# Cherry-pick (перенос конкретных коммитов)

# Перенести один коммит из другой ветки

git checkout target-branch
git cherry-pick commit-hash # применить коммит из другой ветки
git cherry-pick abc1234 # пример с хешем коммита

# Перенести несколько коммитов

git cherry-pick commit1 commit2 # несколько коммитов подряд
git cherry-pick commit1..commit2 # диапазон коммитов (не включая commit1)
git cherry-pick commit1^..commit2 # диапазон включая commit1

# Cherry-pick с изменениями

git cherry-pick -n commit-hash # применить без коммита (--no-commit)
git cherry-pick -e commit-hash # редактировать сообщение коммита
git cherry-pick -x commit-hash # добавить "cherry picked from commit..." в сообщение

# Решить конфликты при cherry-pick

git cherry-pick commit-hash # если конфликт

# разрешить конфликты вручную

git add . # добавить разрешенные файлы
git cherry-pick --continue # продолжить cherry-pick

# ИЛИ отменить:

git cherry-pick --abort # отменить cherry-pick

# Примеры использования cherry-pick

# 1. Перенести hotfix из main в develop

git checkout develop
git cherry-pick hotfix-commit-hash

# 2. Перенести несколько коммитов из feature-ветки

git checkout develop
git cherry-pick feature-commit1 feature-commit2

# 3. Перенести коммит с изменением сообщения

git cherry-pick -e abc1234 # откроется редактор для изменения сообщения
