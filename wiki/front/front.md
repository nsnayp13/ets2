# Правила для приложения front (Angular)

## 1. Стилизация
- Все стили пишем только на Tailwind CSS.
- Для кастомных классов используем директиву @apply в SCSS-файлах компонентов.
- Не используем обычный CSS вне Tailwind-утилит.
- **Все иконки создаём только с помощью FontAwesome через тег `<i class="fa fa-{имя-иконки}"></i>`. Не используем Angular FontAwesome (`fa-icon`) или сторонние SVG-иконки.**
- Названия классов должны быть переиспользуемыми и по БЭМ, если это возможно для Tailwind.
- **НЕ добавлять в новые SCSS файлы строки `@tailwind base;`, `@tailwind components;`, `@tailwind utilities;` — они уже есть в общем файле.**
- **Верстку делать адаптивной через классы и сетку Tailwind (grid, flex, responsive prefixes: sm:, md:, lg:, xl:).**
- **Классы для цветов брать только из файла `tailwind.config.js` (например: `bg-ets-color`, `text-red-500`, `border-blue-100`).**
- при создании со скриншота делай подробно описание и переводи в промт и из промта делай верстку. Делай поблочно делай все ровными отрезками и расстоянием. Внешние и внутренне отступы по 8px
- используй золотое сечение в размерах
- используй нейтральные, холодные цвета
- для карточек используй компонет lib-card
- ui компонеты бери из папки lib/ui-lib/src/lib/components
- для сверстанных компонентов создавай и выводи mock data

## 2. Архитектура
- Бизнес-логика страниц реализуется через use-case подход.
  - Все use-case файлы размещаются в shared/use-cases/.
- Для управления состоянием используем только signal-store (@ngrx/signals).
  - Все store размещаются в shared/signal-store/ или shared/store/ (только signal-store).
- Для синхронных операций используем Angular Signals.
- Для асинхронных операций используем RxJS, при необходимости конвертируем signal в RxJS через toObservable.
- Для работы с Apollo (GraphQL):
  - Каждый запрос/мутацию выносим в отдельный файл (например, в shared/graphql/).
  - Не пишем запросы прямо в компонентах.
- Все компоненты и сервисы должны соответствовать паттернам SOLID, KISS, DRY.
- Используй основные архитектурные паттерны: фасад, фабрика, одиночка и другие, если это уместно.
- Используй принципы Clean Architecture для разделения слоёв приложения: UI, Application, Domain, Infrastructure.
- Для бизнес-логики и взаимодействия с данными используйте Service Layer Pattern: вся бизнес-логика и работа с данными должны быть инкапсулированы в сервисах (service layer), а компоненты должны быть максимально «тонкими» и отвечать только за отображение.
- Используй паттерн Facade: фасад скрывает сложную реализацию стора, сервисов, сигналов и эффектов. Компоненты общаются только с фасадом (например, AuthFacade, UserFacade).
- Используй паттерн Adapter: адаптер преобразует данные из API в формат, подходящий для UI (например, UserDto → User).
- Используй паттерн Proxy: прокси-обёртка над API-сервисами (например, для кэширования, авторизации, логирования).
- Используй паттерн Composite: объединяйте компоненты или структуры в иерархию (например, вложенные меню или формы).
- Используй паттерн Decorator: добавляйте логику обёртками — @Input(), @Directive(), @Pipe(). Также используй декораторы в RxJS (map, tap и др.).
- При работе с RxJS обязательно используй takeUntil() для предотвращения утечек памяти, либо take(1) для одноразовых подписок.
- Всегда делай проверки на типы, undefined и null (используй '??' для дефолтных значений).
- Обрабатывай исключения (try/catch, catchError).
- В *ngFor всегда используй trackBy.
- Учитывайте SSR при использовании браузерных методов (window, document и др.).
- Используй современный синтаксис ES6+.
- Всегда добавляйте модификаторы доступа (public, private, protected).
- Всегда явно типизируйте переменные, параметры и методы.
- Используй максимально понятные и осмысленные названия переменных и методов.
- Делай через standalone компоненты
- Типизируй переменные и методы создавай интерфейсы
- Заменяй any на интерфейсы и типы

## 3. Документирование
- Всегда документируйте код через JSDoc.
- Все методы и функции в папке shared документируем через JSDoc.
- Все сервисы, guards, interceptors, facades, entity в папке core обязательно документируем через JSDoc.
- Для каждого сервиса, guard, interceptor, facade, entity в папке core создаём unit-тест (файл с окончанием .spec.ts).

## 4. Примеры структуры
```
apps/front/src/app/
  shared/
    use-cases/
      profile.use-case.ts
    signal-store/
      profile.signal-store.ts
    graphql/
      get-user.query.ts
  core/
    services/
      authentication.service.ts
      authentication.service.spec.ts
    guards/
      auth.guard.ts
      auth.guard.spec.ts
    interceptors/
      jwt.interceptor.ts
      jwt.interceptor.spec.ts
    facades/
      users-facade.service.ts
      users-facade.service.spec.ts
    entity/
      entity-metadata.ts
      entity-metadata.spec.ts
```

## 5. Конвенции
- Все новые store — только signal-store.
- Для асинхронных операций всегда используем RxJS, для синхронных — Signals.
- Все публичные методы и функции должны быть покрыты JSDoc.
- Все бизнес-операции реализуем через use-case (shared/use-cases).
- Все обращения к GraphQL/Apollo — только через отдельные файлы-запросы.
- Все тесты располагаются рядом с исходным файлом и имеют окончание .spec.ts.

## 6. Общие best practices и ограничения

- Каждый компонент должен быть максимально атомарным и standalone, если это возможно.
- Все @Input/@Output должны быть явно типизированы.
- Не использовать инлайн-стили в шаблонах — только Tailwind CSS.
- Не использовать глобальные переменные, всё через DI или @Input.
- Не использовать относительные импорты между слоями (shared, core, pages и т.д.), только через алиасы или относительные внутри слоя.
- Не дублировать бизнес-логику: бизнес-логика только в use-case, состояние только в store.
- Не обращаться к GraphQL/Apollo напрямую из компонента — только через отдельные файлы-запросы.
- Не смешивать RxJS и Signals в одном потоке данных — всегда делать явное преобразование через toObservable или computed.
- Не использовать сторонние UI-библиотеки для иконок, только FontAwesome.
- Не использовать "магические" числа и строки — выносить их в константы или параметры.
- Все компоненты и сервисы должны быть покрыты unit-тестами.
- Все публичные методы и свойства должны быть документированы через JSDoc.
- Не использовать ngClass/ngStyle для динамических стилей, если это можно выразить через Tailwind.
- Не использовать ng-template/ng-container без необходимости — только для структурных директив или кастомных шаблонов.
- Названия файлов должны быть в kebab-case (через дефис), например: user-profile.ts. Для компонента используй одно и то же имя файла для TypeScript, шаблона и стилей.
- Одна концепция на файл: один файл — одна сущность, компонент, сервис и т.д.
- Предпочитай функцию inject вместо внедрения параметров конструктора. inject обычно более удобочитаем, проще комментировать, обеспечивает лучший вывод типов и позволяет избежать разделения объявления полей и инициализации.
- Группируй специфичные для Angular свойства (внедрения, входы, выходы, запросы) перед методами класса, обычно в верхней части объявления класса.
- Компоненты и директивы должны быть сфокусированы на UI. Весь код, не связанный с UI, выносить в отдельные функции или классы.
- Избегать сложной логики в шаблонах. Если логика становится сложной — выносить её в TypeScript (например, через computed).
- Используй protected для членов класса, которые используются только в шаблоне компонента.
- Используй readonly для свойств, инициализируемых Angular (input, model, output, queries).
- Предпочитай class и style биндинги вместо ngClass и ngStyle.
- Именуйте обработчики событий по действию, а не по событию (например, onSave вместо onClick).
- Держите методы жизненного цикла простыми и реализуйте интерфейсы хуков (OnInit, OnDestroy и т.д.) для типобезопасности.
- Строки делай в формате LF

## 7. Signal Store: шаблон и соглашения
- Все новые signal-store создаём по шаблону ниже, файл должен называться по паттерну: `@имя.signal-store.ts` (например, `@profile.signal-store.ts`).
- Используй этот шаблон, заменяя имена сущностей и переменных на соответствующие вашей задаче (например, Profile → Entity, profile → entity и т.д.).

```typescript
import { inject } from '@angular/core';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { updateState, withDevtools } from '@angular-architects/ngrx-toolkit';
import { EntityUseCase } from '../use-cases/entity.use-case';
import { EntityModel } from '@common/back-gql/graphql';
import { ApolloQueryResult } from '@apollo/client/core';

interface EntityState {
  entity: EntityModel[];
  loading: boolean;
}

export const EntityStore = signalStore(
  { providedIn: 'root' },

  withState<EntityState>({
    entity: [],
    loading: false,
  }),

  withDevtools('EntityStore'),

  withMethods(store => {
    const entityUseCase = inject(EntityUseCase);

    return {
      loadEntity() {
        patchState(store, { loading: true });

        entityUseCase.execute().subscribe({
          next: (result: ApolloQueryResult<{ entity: EntityModel }>) => {
            updateState(store, '[Entity] Name', {
              entity: result.data?.entity ? [result.data.entity] : [],
              loading: false,
            });
          },
          error: () => {
            updateState(store, '[Entity] Name Ошибка', {
              entity: [],
              loading: false,
            });
          },
        });
      },

      loadAll() {
        this.loadEntity();
      },
    };
  }),

  withHooks(store => ({
    onInit: () => {
      store.loadAll();
    },
  })),
);
```

## 8. Use-case сервис: шаблон и соглашения
- Все новые use-case сервисы создаём по шаблону ниже, файл должен называться по паттерну: `@имя.use-case.ts` (например, `@profile.use-case.ts`).
- Используй этот шаблон, заменяя имена сущностей и переменных на соответствующие вашей задаче (например, Profile → Entity, profile → entity и т.д.).

```typescript
import { Injectable } from '@angular/core';
import { EntityGraphqlService } from '../graphql/entity/entity.graphql';

@Injectable({ providedIn: 'root' })
export class EntityUseCase {
  constructor(private service: EntityGraphqlService) {}

  public execute() {
    return this.service.getEntity();
  }
}
```

## 9. GraphQL сервисы и запросы: шаблон и соглашения
- Все новые GraphQL сервисы и query-файлы создаём по шаблонам ниже, файлы должны называться по паттерну: `@имя.graphql.ts` и `@имя.query.ts` (например, `@users.graphql.ts`, `@users.query.ts`).
- Используй эти шаблоны, заменяя имена сущностей и переменных на соответствующие вашей задаче (например, User → Entity, users → entities и т.д.).

**Пример запроса:**
```typescript
import { gql } from 'apollo-angular';

export const GET_ENTITIES = gql`
  query GetEntities {
    entities {
      id
      name
      // ... другие поля
    }
  }
`;
```

**Пример GraphQL-сервиса:**
```typescript
import { Apollo } from 'apollo-angular';
import { Injectable } from '@angular/core';
import { GET_ENTITIES } from './entities.query';
import { Entity } from '@common/back-gql/graphql';

@Injectable({ providedIn: 'root' })
export class EntitiesGraphqlService {
  constructor(private apollo: Apollo) {}

  getEntities() {
    return this.apollo.watchQuery<{ entities: Entity[] }>({ query: GET_ENTITIES }).valueChanges;
  }
}
```

## 10. Реактивность через localStorage и signals
- Для реактивного взаимодействия между компонентами через localStorage всегда используйте signal из LocalStorageSyncService, а не прямое чтение localStorage.
- Меняйте значения (например, basketId) только через методы LocalStorageSyncService (например, setProductOffer), а не напрямую через localStorage.setItem.
- Все computed и эффекты должны зависеть только от signals, чтобы гарантировать реактивность и корректную работу Angular signals.
- Не используйте отдельные ключи в localStorage для реактивных данных, если уже есть signal, инкапсулирующий это состояние.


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


## Стратегии обновления UI при работе с данными
Стратегии обновления UI при работе с данными. Это реально важная штука, где UI должен быть отзывчивым, но при этом данные приходят с сервера.

Основные стратегии обновления UI
1. Optimistic UI (оптимистичное обновление / позитивное состояние)
•	Сначала сразу меняем UI, будто операция успешно прошла.
•	Потом отправляем запрос на сервер.
•	Если сервер ответил ошибкой → откатываем состояние назад.
Пример:
Пользователь добавил товар в корзину → мы сразу показываем его в UI (без ожидания ответа). Если сервер сказал "ошибка", убираем.
Плюсы:
•	Мгновенный отклик
•	Пользователь ощущает «мгновенную скорость»
Минусы:
•	Нужно уметь «откатывать» изменения при ошибках
Когда использовать:
•	Действие почти всегда успешно (например, лайки, добавление в избранное, изменение настроек).
•	UX важнее строгой консистентности.


1. Pessimistic UI (пессимистичное обновление)
•	Сначала отправляем запрос на сервер.
•	Ждём ответ.
•	Только потом меняем UI.

Пример:
Пользователь удаляет заказ → UI ждёт ответа от сервера, только потом убирает заказ из списка.

Плюсы:
•	Состояние всегда согласовано с сервером

Минусы:
•	UI ощущается «медленным»
•	Иногда нужно показывать спиннер/загрузку
Когда использовать:
•	Операции с высокой вероятностью ошибки (например, платежи, удаление чего-то важного).
•	Когда ошибка недопустима для UX (лучше подождать, чем потом откатывать).


3. Lazy update / Background refresh
•	UI меняется минимально или вообще не меняется.
•	Запрос уходит на сервер.
•	Когда сервер отвечает — мы обновляем данные в UI.

Пример:
Страница списка товаров: пользователь что-то изменил → UI обновился только после рефреша данных с сервера.
Плюсы:
•	Всегда свежие данные с сервера
Минусы:
•	UI ощущается медленным и «ленивым»
Когда использовать:
•	Когда данные очень чувствительны (например, финансовые транзакции).
•	Когда важно точное состояние сервера, а не предположения.

4. Event-driven / Streaming updates
•	UI получает данные по событиям от сервера (WebSocket, SSE, GraphQL Subscriptions).
•	Обновления в UI приходят «сами», без ручного запроса.
Пример:
В чате новое сообщение появляется автоматически во всех вкладках.
Плюсы:
•	Реальное «live» состояние
Минусы:
•	Сложнее реализовать
•	Требует серверной поддержки
Когда использовать:
•	Чаты, уведомления, онлайн-таблицы, корзины с автосинхронизацией.

🛠 Как это реализовать в Angular
1.	Optimistic:
o	Сначала обновляешь signal или store.
o	Потом делаешь http.post.
o	Если ошибка → откатываешь signal.
2.	Pessimistic:
o	Перед запросом ставишь loading = true.
o	Ждёшь http.post.
o	Если успешно → меняешь signal.
o	Если ошибка → показываешь ошибку.
3.	Hybrid (часто лучше всего):
o	Оптимистичное обновление (сразу UI).
o	Но параллельно идёт бекграунд-синхронизация (через refresh из API).

Итог
•	Optimistic — быстрый UX, хорошо для лайков, корзины, простых действий.
•	Pessimistic — строгая консистентность, хорошо для удалений и денег.
•	Lazy/Background refresh — полезно для сложных таблиц и дашбордов.
•	Event-driven — must-have для real-time UI.


## Отлатка фронта без перезагрузки
nx serve front --hmr
