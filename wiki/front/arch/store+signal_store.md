
•	Бизнес-логика / глобальные данные в @ngrx/store (DevTools будет работать).
•	Локальные данные компонента (UI state) → используй @ngrx/signals или component-store.

глобальные данные стоит продолжать хранить в @ngrx/store даже если ты используешь Apollo.
Но важно разделять:
•	Кэш запросов → Apollo Client (он сам кэширует данные на основе GraphQL)
•	Глобальное приложение состояние → @ngrx/store (UI state, фильтры, текущий пользователь, сессия и прочее)
________________________________________
 Как это правильно разделять:
Тип данных	Где хранить	Почему
Данные из GraphQL (списки, детали)	Apollo Client (InMemoryCache)	Apollo сам кэширует по id/типу
UI состояние (открыта ли модалка, текущий таб)	@ngrx/component-store или Signals Store	Это локальный state
Глобальный app state (auth, текущий пользователь, выбранный язык)	@ngrx/store	Для глобальности + DevTools + эффекты
Фильтры, сортировка (если глобальные)	@ngrx/store	Чтобы фильтры отражались глобально и были в DevTools
________________________________________
 Рекомендуемая архитектура если:
•	GraphQL (Apollo)
•	ngrx/store
•	Signals (или component-store)
Тогда:
1.	Apollo — это твой data cache слой (данные из GraphQL запросов)
2.	ngrx/store — твой глобальный state (фильтры, сессия, auth, feature-флаги, настройка приложения)
3.	Signals / Component-store — твой локальный / feature state (например, состояние конкретной страницы или компонента)


•	Apollo берёт на себя GraphQL-запросы и кэширование.
•	@ngrx/signals (через withState) берёт на себя локальное или фиче-состояние, а также управление UI и мелкими данными.
•	Вместе это даёт мощный стек: Apollo → данные, Signals → UI state.
________________________________________
 Типичная архитектура Apollo + Signals
•	Данные (списки, детали) → приходят из Apollo и кэшируются там.
•	Фильтры, selected items, UI-состояния → хранятся в Signal Store (withState).
•	Комбинирование (filtered data) → делается через computed() Signals.
________________________________________
 Пример: Apollo + @ngrx/signals


import { withState, computed, inject } from '@ngrx/signals';
import { Apollo } from 'apollo-angular';
import { GET_PRODUCTS } from './queries';
import { Product } from './types';

export const useProductsStore = withState(
  { selectedCategory: 'all', products: [] as Product[] }, 
  {
    loadProducts: ({ set }) => {
      const apollo = inject(Apollo);
      apollo.query<{ products: Product[] }>({
        query: GET_PRODUCTS
      }).subscribe(result => {
        set(state => ({ ...state, products: result.data.products }));
      });
    },
    selectCategory: ({ update }, category: string) => {
      update(state => ({ ...state, selectedCategory: category }));
    }
  }
);

//  Computed signal (реактивный фильтр)
export const filteredProducts = computed(() => {
  const { products, selectedCategory } = useProductsStore.state();
  return selectedCategory === 'all'
    ? products
    : products.filter(p => p.category === selectedCategory);
});
________________________________________
 Что здесь происходит:
•	Apollo делает GraphQL-запрос.
•	Данные приходят и сохраняются в сигнал-сторе.
•	Фильтрация делается реактивно через computed() сигнал.
•	Всё это не требует ngrx/store и работает как лёгкий feature-store.
________________________________________
 Чем полезно сочетание Signals + Apollo:
Apollo	Signals (@ngrx/signals)
Данные с сервера (GraphQL queries/mutations)	Локальное состояние компонента или feature
InMemoryCache (глобальный GraphQL-кэш)	Сигналы (state, computed, effect)
Поддержка pagination, fetchPolicy	Управление фильтрами, selection, UI-состоянием
________________________________________
 Рекомендуемый паттерн:
•	Данные → Apollo
•	Локальный state (UI, фильтры, selected item) → @ngrx/signals withState
•	Глобальный state (auth, settings) → @ngrx/store (если нужно DevTools и global selectors) но можно сделать DevTools и в @ngrx/signals-store через 
  withDevtools('flights'), // <-- add this
  withState({ flights: [] as Flight[] }),
________________________________________
 Часто команды делают так:
•	useProductsStore → Signals-based store (для фильтров, выбора категорий)
•	Apollo → для загрузки/кэширования списка продуктов
•	Сигналы + Apollo данные комбинируются через computed()
________________________________________


NgRx Signal – мощный инструмент для сложно проекта он упрощает работу с синхронным и асинхронным кодом 

Вот простая схема, как работают сигналы и computed()
bash

┌───────────────┐       ┌───────────────┐
│  users Signal │       │ partners Signal│
│  this.users() │       │ this.partners()│
└───────┬───────┘       └───────┬───────┘
        │                       │
        │                       │  (когда любой меняется)
        └──────────┬────────────┘
                   │
                   ▼
        ┌─────────────────────┐
        │ computed() Signal   │
        │ usersWithPartners() │
        │ (пересчёт данных)   │
        └─────────┬───────────┘
                  │
                  │ (вызываешь в компоненте)
                  ▼
        ┌─────────────────────┐
        │ Angular Template    │
        │ *ngFor="let u of    │
        │ usersWithPartners()"│
        └─────────────────────┘
________________________________________
 Как это работает по шагам:
1.	Ты загружаешь пользователей и партнёров:

this.users.set([...]);
this.partners.set([...]);

1. Автоматически срабатывает computed():
readonly usersWithPartners = computed(() => { ... });
Он пересчитывается каждый раз, когда this.users() или this.partners() меняются.

1. В компоненте ты вызываешь usersWithPartners():

<div *ngFor="let u of usersWithPartners()">
  {{ u.name }} - {{ u.partner?.name }}
</div>

И данные появляются в UI
________________________________________
 Сигналы — это как поток данных:
•	users и partners — это источники данных.
•	computed() — это как реактивная формула, которая пересчитывается, когда источники меняются.
•	В шаблоне usersWithPartners() всегда отдаёт актуальные данные.


interface ContactsState {
  users: User[];
  partners: Partner[];
  loading: boolean;
}

export const ContactsStore = signalStore(
  { providedIn: 'root' },
  // === 1. State ===
  withState<ContactsState>({
   users: [],
   partners: [],
   loading: false,
  }),

  // === 2. Computed ===
  withComputed(({ users, partners }) => ({
   usersWithPartners: computed(() => {
    console.log('выполняется');

    const partnersMap = new Map(partners().map(p => [p.id, p]));

    console.log('partnersMap', partnersMap);
    return users().map(user => ({
     ...user,
     partner: user.partnerId ? partnersMap.get(user.partnerId.toString()) : undefined,
    }));
   }),
  })),

  // === 3. Methods ===
  withMethods(store => {
   console.log('withMethods', withMethods);

   const partnerGraphqlService = inject(PartnerGraphqlService);
   const contactsUseCase = inject(ContactsUseCase);

   return {
    loadUsers() {
     console.log('loadUsers called');

     patchState(store, { loading: true });

     partnerGraphqlService.getUsers().subscribe({
      next: (result: any) => {
       console.log('Users:', result.data?.users);
       patchState(store, { users: result.data?.users ?? [], loading: false });
      },
      error: () => {
       patchState(store, { users: [], loading: false });
      },
     });
    },

    loadPartners() {
     console.log('loadPartners called');

     patchState(store, { loading: true });

     contactsUseCase.execute().subscribe({
      next: (partners: Partner[]) => {
       console.log('Users:', partners);
       patchState(store, { partners, loading: false });
      },
      error: () => {
       patchState(store, { partners: [], loading: false });
      },
     });
    },

    loadAll() {
     console.log('loadAll called');

     this.loadUsers();
     this.loadPartners();
    },
   };
  }),
);


Вызов в компоненте
export class ContactsComponent implements OnInit {
  store = inject(ContactsStore);

  //  Получаешь сигнал users (это функция!)
  users = this.store.users;

  //  Computed сигнал usersWithPartners
  usersWithPartners = this.store.usersWithPartners;

  constructor() {
   //  Реактивный эффект (вызывается когда users меняется)
   effect(() => {
    console.log('Users changed:', this.users());
   });
  }

  ngOnInit() {
   console.log('Calling loadAll from ngOnInit');
   this.store.loadAll(); // так срабатывает эффект и данные подтягиваются
  }
}

# @ngrx/signals как работать с RxJS

NgRx Signals и RxJS — это разные реактивные системы, но они отлично комбинируются через специальные утилиты 
________________________________________
 Способы связать @ngrx/signals и RxJS

Сигнал → Observable	toObservable(signal)
Observable → Сигнал	fromObservable(observable, initialValue)
Комбинировать Signals + RxJS	Через эти утилиты + computed()
________________________________________
 Пример: подписка на RxJS-поток внутри Signals-стора

import { fromObservable, toObservable } from '@ngrx/signals';
import { of, timer } from 'rxjs';
import { map } from 'rxjs/operators';
import { withState, computed } from '@ngrx/signals';

//  Signals Store
export const counterStore = withState({ count: 0 }, {
  increment: ({ update }) => update(state => ({ count: state.count + 1 })),
});

//  Превращаем signal в observable
const count$ = toObservable(computed(() => counterStore.state().count));

//  RxJS оператор над observable
const doubledCount$ = count$.pipe(map(count => count * 2));

//  Превращаем обратно в signal
export const doubledCountSignal = fromObservable(doubledCount$, 0);
________________________________________
 Типичные кейсы где это используют:
1.	RxJS стримы данных (например, WebSocket или GraphQL subscription) → превращают в сигнал для UI.
2.	Дебаунсинг или задержка с помощью RxJS → и потом кладут результат в сигнал.
3.	Комбинирование RxJS и Signals в computed-сигналах.
________________________________________

 Пример: использовать debounceTime на сигнале

import { signal, computed } from '@angular/core';
import { debounceTime } from 'rxjs/operators';
import { toObservable, fromObservable } from '@ngrx/signals';

const searchQuery = signal('');

const debouncedQuery = fromObservable(
  toObservable(searchQuery).pipe(debounceTime(300)),
  '' // initial value
);
Теперь debouncedQuery() — это сигнал, который обновляется только после дебаунса 
________________________________________
 Правило для работы с RxJS + Signals:
•	Если нужна реактивность для UI → используй Signals (computed, effect)
•	Если нужна асинхронка или потоки (debounce, delay, switchMap) → подключай RxJS через toObservable / fromObservable
________________________________________
 Реальные паттерны на проектах (2025)
•	Signals → для локального UI state
•	RxJS → для side-effects, стримов, таймеров, GraphQL subscription
•	Комбинируют через fromObservable() / toObservable()
________________________________________
 Итог:
NgRx Signals можно спокойно сочетать с RxJS:
•	RxJS даёт мощные потоки (debounce, switchMap, merge)
•	Signals дают реактивные computed() и effect() внутри компонентов и стора


# Что такое effect() в Signals?
effect() — это механизм для реакции на изменения сигналов.
По сути, это как подписка или слушатель в мире Signals.
Когда значения сигналов или computed() меняются ➔ effect() срабатывает синхронно и сразу.
________________________________________
 Пример (супер базовый)

import { signal, effect } from '@angular/core';

const count = signal(0);

effect(() => {
  console.log('Count изменился:', count());
});

count.set(1); // effect сработает и выведет "Count изменился: 1"
count.set(2); // effect снова сработает
То есть effect() следит за count() и реагирует каждый раз, когда count меняется.
________________________________________
 Как это устроено внутри (механика)
•	Когда ты вызываешь count() внутри effect(), Angular автоматически подписывает этот эффект на изменения count.
•	При любом .set() или .update() — все эффекты срабатывают синхронно.
•	Никаких асинхронных таймеров, всё происходит сразу при вызове .set().
________________________________________
 Когда применять effect()
 Используй effect() для побочных действий:
•	Логирование
•	Вызов методов/функций
•	Сетевые запросы (через RxJS или fetch)
•	Изменение DOM напрямую
•	Интеграции с внешними библиотеками (например, Charts, Maps и т.д.)
________________________________________
 Реальные примеры применения effect()
1.  Логирование изменений (debugging)

effect(() => {
  console.log('Форма изменилась:', formData());
});
________________________________________
1. 🕸️ Сетевой запрос при изменении фильтра

effect(() => {
  const query = searchQuery();

  fetch(`/api/products?search=${query}`)
    .then(response => response.json())
    .then(data => {
      products.set(data);
    });
});
 Тут effect() следит за searchQuery() и автоматически делает fetch, когда строка поиска меняется.
________________________________________
1. 🌐 Интеграция с RxJS

effect(() => {
  searchObservable.next(searchQuery()); // пушим новое значение в поток
});
________________________________________
 Важно понимать: effect() — это как side-effect в NgRx.
•	Signals (signal(), computed()) — это чистая реактивность и данные.
•	effect() — это императивный побочный эффект, срабатывающий при изменении данных.
________________________________________
 Когда НЕ нужно использовать effect()
•	Не надо делать в effect() чисто вычисления для отображения — для этого есть computed()
•	Не надо внутри effect() менять сигналы по цепочке (это может привести к бесконечным циклам).
________________________________________
 Идеальная формула:
•	signal() — данные
•	computed() — для синхронных вычислений новых значений
•	effect() — для действий вовне (запросы, лог, DOM-манипуляции, подписки)
________________________________________
 Краткое правило запомнить:
effect() = «я хочу сделать действие, когда сигнал меняется»
То есть всегда применяй effect() там, где есть побочные эффекты (лог, запрос, вызов функции).
________________________________________
Хочешь — могу сделать тебе прям таблицу-шпаргалку: "Когда использовать signal / computed / effect" с живыми примерами.
Это будет твоим карманным гайдлайном для NgRx Signals 


# Разделение логики: UI vs Бизнес

## withComputed — подходит для UI-логики, потому что:
•	Значения автоматически обновляются при изменении состояния.
•	Идеально для отображения: сумм, фильтрации, сортировки, количества и т. д.
•	Не вызывает побочных эффектов.
•	Не предназначен для выполнения действий или мутаций.
________________________________________
##  Для бизнес-логики используй:

1. withMethods()
Для вызова действий, обработки бизнес-правил, выполнения мутаций:

withMethods((store) => ({
  addToCart(product: Product) {
    const items = store.items();
    const updated = [...items, product];
    const total = updated.reduce((sum, p) => sum + p.price, 0);

    store.patchState({ items: updated, total });
  },
}));

 Здесь логика добавления товара и пересчёта суммы — бизнес-логика.
________________________________________
2. Сервисы (use-case классы / domain-сервисы)
Если логика становится сложной (например: скидки, условия доставки, проверка лимитов), выноси в отдельный сервис:


@Injectable()
export class CartService {
  calculateTotal(items: CartItem[]): number {
    return items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  }
}
А в withMethods просто вызывай сервис:

addToCart(item: CartItem) {
  const items = [...store.items(), item];
  const total = cartService.calculateTotal(items);

  store.patchState({ items, total });
}
________________________________________
 Когда withComputed всё же можно для бизнес-логики?
Только для вычислений, которые:
•	Не имеют побочных эффектов
•	Нужны как значения (например: «можно ли оформить заказ»)

Company
withComputed(({ items }) => ({
  canCheckout: () => items().length > 0,
}));
