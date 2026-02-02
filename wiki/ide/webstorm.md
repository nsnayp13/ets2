# WebStorm - Основные фишки и горячие клавиши

## Навигация и поиск

### Быстрая навигация

`Ctrl + Click` / `Cmd + Click` - перейти к определению
`Ctrl + B` / `Cmd + B` - перейти к объявлению
`Ctrl + Alt + B` / `Cmd + Alt + B` - перейти к реализации
`Alt + F7` / `Option + F7` - найти все использования
`Ctrl + Shift + F` / `Cmd + Shift + F` - поиск по всему проекту
`Ctrl + F` / `Cmd + F` - поиск в файле
`Ctrl + Shift + N` / `Cmd + Shift + O` - найти файл по имени
`Ctrl + E` / `Cmd + E` - недавние файлы
`Ctrl + Shift + E` / `Cmd + Shift + E` - недавно измененные файлы
`Alt + ←/→` / `Ctrl + -/=` - навигация назад/вперед по истории

### Умный поиск

`Double Shift` - поиск везде (файлы, классы, действия)
`Ctrl + Shift + A` / `Cmd + Shift + A` - найти действие (action)
`Ctrl + N` / `Cmd + O` - найти класс
`Ctrl + Shift + Alt + N` / `Cmd + Option + O` - найти символ

## Рефакторинг

### Основные рефакторинги

`Shift + F6` - переименовать (переименует все использования)
`Ctrl + Alt + M` / `Cmd + Option + M` - извлечь метод
`Ctrl + Alt + V` / `Cmd + Option + V` - извлечь переменную
`Ctrl + Alt + C` / `Cmd + Option + C` - извлечь константу
`Ctrl + Alt + P` / `Cmd + Option + P` - извлечь параметр
`Ctrl + Alt + F` / `Cmd + Option + F` - извлечь поле
`F6` - переместить файл/класс
`Alt + Delete` - безопасное удаление (проверяет использования)

### Внутренние рефакторинги

`Ctrl + Alt + L` / `Cmd + Option + L` - форматировать код
`Ctrl + Alt + O` / `Cmd + Option + O` - оптимизировать импорты
`Ctrl + /` / `Cmd + /` - закомментировать/раскомментировать строку
`Ctrl + Shift + /` / `Cmd + Shift + /` - блочный комментарий
`Ctrl + Alt + I` / `Cmd + Option + I` - автоотступы
`Tab` / `Shift + Tab` - отступ/убрать отступ

## Редактирование

### Умное редактирование

`Ctrl + Space` / `Ctrl + Space` - автодополнение
`Ctrl + Shift + Space` / `Cmd + Shift + Space` - умное автодополнение (показывает типы)
`Ctrl + P` / `Cmd + P` - параметры метода (в вызове функции)
`Ctrl + Q` / `F1` - быстрая документация
`Ctrl + Shift + I` / `F2` - показать определение в попапе
`Alt + Enter` / `Option + Enter` - показать намерения (intentions)
`Ctrl + Alt + T` / `Cmd + Option + T` - окружить код (if/else, try/catch и т.д.)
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

## Структура и навигация

### Структура файла

`Alt + 7` / `Cmd + 7` - структура файла (File Structure)
`Ctrl + F12` / `Cmd + F12` - структура класса
`Ctrl + H` / `Ctrl + H` - иерархия классов
`Ctrl + Shift + H` / `Ctrl + Shift + H` - иерархия методов
`Alt + Home` / `Option + Home` - показать навигационную панель

### Окна и панели

`Alt + 1` / `Cmd + 1` - показать/скрыть Project
`Alt + 2` / `Cmd + 2` - показать/скрыть Favorites
`Alt + 4` / `Cmd + 4` - показать/скрыть Run
`Alt + 5` / `Cmd + 5` - показать/скрыть Debug
`Alt + 6` / `Cmd + 6` - показать/скрыть TODO
`Alt + 9` / `Cmd + 9` - показать/скрыть Version Control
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

## Git интеграция

### Основные операции

`Ctrl + K` / `Cmd + K` - commit
`Ctrl + Shift + K` / `Cmd + Shift + K` - push
`Alt + ` (backtick) / `Ctrl + V` - VCS меню
`Ctrl + T` / `Cmd + T` - update project (pull)
`Ctrl + Alt + Z` / `Cmd + Option + Z` - откатить изменения
`Alt + Shift + C` / `Option + Shift + C` - просмотреть историю изменений

## Полезные фишки

### Live Templates (Шаблоны)

`Ctrl + J` / `Cmd + J` - показать доступные шаблоны
`iter` - for...of цикл
`itar` - for цикл с индексом
`ifn` - if null проверка
`rconst` - React const компонент
`usf` - React функциональный компонент с useState
`clg` - console.log
`Ctrl + Alt + J` / `Cmd + Option + J` - окружить выделение шаблоном

### Code Generation

`Alt + Insert` / `Cmd + N` - генератор кода (конструктор, геттеры, сеттеры и т.д.)
`Ctrl + O` / `Cmd + O` - переопределить методы
`Ctrl + I` / `Cmd + I` - реализовать методы интерфейса

### Анализ кода

`Alt + Enter` / `Option + Enter` - быстрые исправления
`Ctrl + Alt + S` / `Cmd + ,` - настройки
`Ctrl + Alt + Shift + S` / `Cmd + ;` - структура проекта
`Ctrl + Shift + Alt + I` / `Cmd + Option + I` - инспекция кода

### Мультикурсор и выделение

`Ctrl + Shift + A` / `Cmd + Shift + A` - найти действие
`Ctrl + ` (backtick) / `Ctrl + ` - быстрое переключение схемы/темы
`Ctrl + Shift + F12` / `Cmd + Shift + F12` - максимизировать редактор
`Ctrl + E` / `Cmd + E` - недавние файлы
`Ctrl + Shift + E` / `Cmd + Shift + E` - недавно измененные файлы

## Настройки для продуктивности

### Рекомендуемые настройки

1. **Автосохранение**: Settings → Appearance & Behavior → System Settings → Save files automatically
2. **Автоимпорт**: Settings → Editor → General → Auto Import → Add unambiguous imports on the fly
3. **Показывать whitespace**: Settings → Editor → General → Appearance → Show whitespaces
4. **Soft wrap**: Settings → Editor → General → Soft Wraps → Use original line's wrap settings
5. **Code Style**: Settings → Editor → Code Style → TypeScript/JavaScript - настроить форматирование
6. **Live Templates**: Settings → Editor → Live Templates - создать свои шаблоны
7. **File Watchers**: Settings → Tools → File Watchers - автоматический запуск линтеров/форматтеров

### Плагины

- **Angular Language Service** - поддержка Angular
- **Prettier** - форматирование кода
- **ESLint** - линтинг
- **GitToolBox** - расширенная Git интеграция
- **Rainbow Brackets** - цветные скобки
- **Material Theme UI** - темы оформления
- **String Manipulation** - работа со строками
- **Key Promoter X** - обучение горячим клавишам

## Полезные комбинации

### Работа с импортами

`Ctrl + Alt + O` / `Cmd + Option + O` - оптимизировать импорты
`Alt + Enter` на неимпортированном классе - автоматически добавить импорт
`Ctrl + Space` на неимпортированном классе - автодополнение с импортом

### Работа с типами

`Ctrl + Shift + P` / `Cmd + Shift + P` - показать типы параметров
`Ctrl + Q` / `F1` - быстрая документация (JSDoc)
`Ctrl + P` / `Cmd + P` - параметры метода при вызове

### Рефакторинг TypeScript/Angular

`Shift + F6` - переименовать (работает через весь проект)
`Ctrl + Alt + M` / `Cmd + Option + M` - извлечь метод
`Alt + Enter` - быстрые исправления (добавить тип, async/await и т.д.)

## Горячие клавиши для Angular

`Alt + Enter` на компоненте - создать компонент/сервис/модуль
`Ctrl + Click` на селекторе - перейти к компоненту
`Ctrl + B` на сервисе - перейти к определению
`Alt + F7` на сервисе - найти все использования
`Ctrl + Alt + F` / `Cmd + Option + F` - извлечь в поле (для инжектированных сервисов)

## Советы по продуктивности

1. **Используйте Search Everywhere** (`Double Shift`) - самый быстрый способ найти что угодно
2. **Настройте Live Templates** - создайте свои шаблоны для часто используемого кода
3. **Используйте Code Completion** - не печатайте полностью, используйте автодополнение
4. **Рефакторинг через IDE** - не переименовывайте вручную, используйте `Shift + F6`
5. **Множественный курсор** - для массового редактирования используйте `Alt + Click`
6. **Навигация по истории** - `Alt + ←/→` для быстрого перехода между файлами
7. **Быстрые исправления** - `Alt + Enter` решает большинство проблем автоматически
8. **Структура файла** - `Ctrl + F12` для быстрой навигации по большому файлу
