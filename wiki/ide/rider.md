# Rider - Основные функции и горячие клавиши

## Навигация и поиск

### Быстрая навигация

`Ctrl + Click` / `Cmd + Click` - перейти к определению
`F12` - перейти к определению
`Ctrl + B` / `Cmd + B` - перейти к объявлению
`Ctrl + Alt + B` / `Cmd + Alt + B` - перейти к реализации
`Alt + F7` / `Option + F7` - найти все использования
`Ctrl + Shift + F` / `Cmd + Shift + F` - поиск по всему проекту
`Ctrl + F` / `Cmd + F` - поиск в файле
`Ctrl + Shift + N` / `Cmd + Shift + O` - найти файл по имени
`Ctrl + E` / `Cmd + E` - недавние файлы
`Ctrl + Shift + E` / `Cmd + Shift + E` - недавно измененные файлы
`Alt + ←/→` / `Ctrl + -/=` - навигация назад/вперед по истории
`Ctrl + ,` / `Cmd + ,` - недавние локации

### Умный поиск

`Double Shift` - поиск везде (файлы, классы, действия)
`Ctrl + Shift + A` / `Cmd + Shift + A` - найти действие (action)
`Ctrl + N` / `Cmd + O` - найти класс
`Ctrl + Shift + Alt + N` / `Cmd + Option + O` - найти символ
`Ctrl + T` / `Cmd + T` - найти тип
`Ctrl + Shift + T` / `Cmd + Shift + T` - найти тип по имени файла

## Рефакторинг

### Основные рефакторинги

`Shift + F6` - переименовать (переименует все использования)
`Ctrl + R` / `Cmd + R` - заменить в файле
`Ctrl + Shift + R` / `Cmd + Shift + R` - заменить в проекте
`Ctrl + Alt + M` / `Cmd + Option + M` - извлечь метод
`Ctrl + Alt + V` / `Cmd + Option + V` - извлечь переменную
`Ctrl + Alt + C` / `Cmd + Option + C` - извлечь константу
`Ctrl + Alt + P` / `Cmd + Option + P` - извлечь параметр
`Ctrl + Alt + F` / `Cmd + Option + F` - извлечь поле
`F6` - переместить файл/класс
`Alt + Delete` - безопасное удаление (проверяет использования)
`Ctrl + Alt + Shift + T` / `Cmd + Option + Shift + T` - меню рефакторинга

### Внутренние рефакторинги

`Ctrl + Alt + L` / `Cmd + Option + L` - форматировать код
`Ctrl + Alt + O` / `Cmd + Option + O` - оптимизировать импорты/using
`Ctrl + /` / `Cmd + /` - закомментировать/раскомментировать строку
`Ctrl + Shift + /` / `Cmd + Shift + /` - блочный комментарий
`Ctrl + Alt + I` / `Cmd + Option + I` - автоотступы
`Tab` / `Shift + Tab` - отступ/убрать отступ

## Редактирование

### Умное редактирование

`Ctrl + Space` / `Ctrl + Space` - автодополнение
`Ctrl + Shift + Space` / `Cmd + Shift + Space` - умное автодополнение (показывает типы)
`Ctrl + P` / `Cmd + P` - параметры метода (в вызове функции)
`Ctrl + Q` / `F1` - быстрая документация (XML комментарии)
`Ctrl + Shift + I` / `F2` - показать определение в попапе
`Alt + Enter` / `Option + Enter` - показать намерения (intentions)
`Ctrl + Alt + T` / `Cmd + Option + T` - окружить код (if/else, try/catch, using и т.д.)
`Ctrl + W` / `Option + Up` - расширить выделение
`Ctrl + Shift + W` / `Option + Down` - сузить выделение
`Ctrl + D` / `Cmd + D` - дублировать строку/блок
`Ctrl + Y` / `Cmd + Backspace` - удалить строку
`Ctrl + Shift + Up/Down` / `Cmd + Shift + Up/Down` - переместить строку/блок
`Alt + Shift + Up/Down` / `Option + Shift + Up/Down` - переместить строку
`Ctrl + X` / `Cmd + X` - вырезать строку (без выделения)
`Ctrl + Shift + V` / `Cmd + Shift + V` - история буфера обмена
`Ctrl + J` / `Cmd + J` - живые шаблоны (live templates)

### Множественный курсор

`Alt + Click` / `Option + Click` - добавить курсор
`Ctrl + Alt + Shift + Click` / `Cmd + Option + Shift + Click` - прямоугольное выделение
`Alt + Shift + Insert` / `Option + Shift + Insert` - режим колонки
`Ctrl + G` / `Cmd + G` - найти следующее вхождение (для множественного редактирования)
`Alt + J` / `Ctrl + G` - выбрать следующее вхождение
`Alt + Shift + J` / `Ctrl + Shift + G` - отменить последнее выделение

## Структура и навигация

### Структура файла

`Alt + 7` / `Cmd + 7` - структура файла (File Structure)
`Ctrl + F12` / `Cmd + F12` - структура класса
`Ctrl + H` / `Ctrl + H` - иерархия классов
`Ctrl + Shift + H` / `Ctrl + Shift + H` - иерархия методов
`Alt + Home` / `Option + Home` - показать навигационную панель
`Ctrl + Shift + F12` / `Cmd + Shift + F12` - максимизировать редактор

### Окна и панели

`Alt + 1` / `Cmd + 1` - показать/скрыть Solution Explorer
`Alt + 2` / `Cmd + 2` - показать/скрыть Favorites
`Alt + 4` / `Cmd + 4` - показать/скрыть Run
`Alt + 5` / `Cmd + 5` - показать/скрыть Debug
`Alt + 6` / `Cmd + 6` - показать/скрыть TODO
`Alt + 9` / `Cmd + 9` - показать/скрыть Version Control
`Alt + 0` / `Cmd + 0` - показать/скрыть Build
`Esc` - вернуть фокус в редактор
`Shift + Esc` - скрыть активную панель
`F12` - перейти к следующему окну

## Отладка и выполнение

### Запуск и отладка

`Shift + F10` / `Ctrl + R` - запустить
`Shift + F9` / `Ctrl + D` - запустить с отладкой
`F8` - шаг через (Step Over)
`F7` - шаг внутрь (Step Into)
`Shift + F8` - шаг наружу (Step Out)
`F9` - продолжить выполнение (Resume)
`Ctrl + F8` / `Cmd + F8` - поставить/убрать точку останова
`Ctrl + Shift + F8` / `Cmd + Shift + F8` - просмотр точек останова
`Alt + F9` - выполнить до курсора
`Alt + F10` - показать выполнение точки
`Ctrl + Alt + F5` / `Cmd + Option + F5` - прикрепиться к процессу

## Git интеграция

### Основные операции

`Ctrl + K` / `Cmd + K` - commit
`Ctrl + Shift + K` / `Cmd + Shift + K` - push
`Alt + ` (backtick) / `Ctrl + V` - VCS меню
`Ctrl + T` / `Cmd + T` - update project (pull)
`Ctrl + Alt + Z` / `Cmd + Option + Z` - откатить изменения
`Alt + Shift + C` / `Option + Shift + C` - просмотреть историю изменений
`Ctrl + Alt + Shift + D` / `Cmd + Option + Shift + D` - показать diff

## Полезные фишки

### Live Templates (Шаблоны)

`Ctrl + J` / `Cmd + J` - показать доступные шаблоны
`ctor` - конструктор
`prop` - свойство с backing field
`propfull` - полное свойство
`for` - for цикл
`foreach` - foreach цикл
`if` - if условие
`try` - try-catch блок
`using` - using блок
`test` - unit test метод
`Ctrl + Alt + J` / `Cmd + Option + J` - окружить выделение шаблоном

### Code Generation

`Alt + Insert` / `Cmd + N` - генератор кода (конструктор, свойства, методы и т.д.)
`Ctrl + O` / `Cmd + O` - переопределить методы
`Ctrl + I` / `Cmd + I` - реализовать методы интерфейса
`Ctrl + Shift + Insert` / `Cmd + Shift + N` - переопределить члены

### Анализ кода

`Alt + Enter` / `Option + Enter` - быстрые исправления
`Ctrl + Alt + S` / `Cmd + ,` - настройки
`Ctrl + Alt + Shift + S` / `Cmd + ;` - структура проекта
`Ctrl + Shift + Alt + I` / `Cmd + Option + I` - инспекция кода
`Ctrl + Alt + F7` / `Cmd + Option + F7` - найти использования символа

## .NET специфичные функции

### Работа с проектами

`Ctrl + Shift + B` / `Cmd + Shift + B` - собрать решение
`Ctrl + F5` / `Ctrl + F5` - запустить без отладки
`Ctrl + Alt + P` / `Cmd + Option + P` - прикрепиться к процессу
`Alt + Enter` на проекте - восстановить NuGet пакеты

### Работа с NuGet

`Alt + Enter` на using - добавить NuGet пакет
`Ctrl + Shift + N` / `Cmd + Shift + N` - управление NuGet пакетами
`Ctrl + Alt + N` / `Cmd + Option + N` - NuGet консоль

### Entity Framework

`Alt + Enter` на DbContext - добавить миграцию
`Ctrl + Shift + Alt + M` / `Cmd + Shift + Option + M` - Entity Framework инструменты
`Ctrl + Alt + Shift + U` / `Cmd + Option + Shift + U` - обновить базу данных из модели

### Unit Testing

`Ctrl + U, T` / `Ctrl + U, T` - запустить тесты
`Ctrl + U, L` / `Ctrl + U, L` - запустить тесты в текущем контексте
`Ctrl + U, R` / `Ctrl + U, R` - запустить все тесты
`Ctrl + U, D` / `Ctrl + U, D` - запустить тесты с отладкой
`Alt + Enter` на тесте - запустить тест

## Настройки для продуктивности

### Рекомендуемые настройки

1. **Автосохранение**: Settings → Appearance & Behavior → System Settings → Save files automatically
2. **Автоимпорт**: Settings → Editor → General → Auto Import → Add unambiguous imports on the fly
3. **Показывать whitespace**: Settings → Editor → General → Appearance → Show whitespaces
4. **Soft wrap**: Settings → Editor → General → Soft Wraps → Use original line's wrap settings
5. **Code Style**: Settings → Editor → Code Style → C# - настроить форматирование
6. **Live Templates**: Settings → Editor → Live Templates → C# - создать свои шаблоны
7. **File Watchers**: Settings → Tools → File Watchers - автоматический запуск линтеров/форматтеров
8. **ReSharper**: Settings → Editor → Code Style → C# - настройки анализа кода

### Плагины

- **ReSharper** - расширенный анализ кода (встроен в Rider)
- **.NET Core Support** - поддержка .NET Core
- **Docker Support** - интеграция с Docker
- **Database Tools** - работа с базами данных
- **GitToolBox** - расширенная Git интеграция
- **Rainbow Brackets** - цветные скобки
- **Material Theme UI** - темы оформления
- **String Manipulation** - работа со строками
- **Key Promoter X** - обучение горячим клавишам

## Полезные комбинации

### Работа с using/импортами

`Ctrl + Alt + O` / `Cmd + Option + O` - оптимизировать using
`Alt + Enter` на неимпортированном классе - автоматически добавить using
`Ctrl + Space` на неимпортированном классе - автодополнение с using
`Ctrl + .` / `Cmd + .` - быстрые действия (Quick Actions)

### Работа с типами

`Ctrl + Shift + P` / `Cmd + Shift + P` - показать типы параметров
`Ctrl + Q` / `F1` - быстрая документация (XML комментарии)
`Ctrl + P` / `Cmd + P` - параметры метода при вызове
`Ctrl + Shift + Space` / `Cmd + Shift + Space` - умное автодополнение с типами

### Рефакторинг C#

`Shift + F6` - переименовать (работает через весь проект)
`Ctrl + Alt + M` / `Cmd + Option + M` - извлечь метод
`Alt + Enter` - быстрые исправления (добавить async/await, using и т.д.)
`Ctrl + R, R` / `Cmd + R, R` - переименовать в файле
`Ctrl + R, M` / `Cmd + R, M` - заменить в проекте

## Горячие клавиши для Entity Framework

`Alt + Enter` на DbContext - добавить миграцию
`Ctrl + Alt + Shift + M` / `Cmd + Option + Shift + M` - Entity Framework Core инструменты
`Ctrl + Alt + Shift + U` / `Cmd + Option + Shift + U` - обновить базу данных
`Alt + Enter` на миграции - применить/откатить миграцию

## Советы по продуктивности

1. **Используйте Search Everywhere** (`Double Shift`) - самый быстрый способ найти что угодно
2. **Настройте Live Templates** - создайте свои шаблоны для часто используемого кода
3. **Используйте Code Completion** - не печатайте полностью, используйте автодополнение
4. **Рефакторинг через IDE** - не переименовывайте вручную, используйте `Shift + F6`
5. **Множественный курсор** - для массового редактирования используйте `Alt + Click`
6. **Навигация по истории** - `Alt + ←/→` для быстрого перехода между файлами
7. **Быстрые исправления** - `Alt + Enter` решает большинство проблем автоматически
8. **Структура файла** - `Ctrl + F12` для быстрой навигации по большому файлу
9. **Используйте ReSharper** - встроенный анализатор кода с мощными возможностями
10. **Unit Test Runner** - встроенный раннер для быстрого запуска тестов
11. **Database Tools** - встроенные инструменты для работы с БД прямо из IDE
12. **Docker Support** - запуск и отладка контейнеров Docker
