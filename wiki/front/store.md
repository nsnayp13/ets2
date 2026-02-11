

### Дока по работе с состояниями в devtools для SignalStore(s)

https://ngrx-toolkit.angulararchitects.io/docs/with-devtools
Расширения не активируются во время инициализации приложения (как это происходит с @ngrx/store).
Нужно открыть Devtools и выбрать вкладку "NgRx Signal Store", чтобы активировать их.


## Методы сигнал стора

import { 
  signalStore, 
  withState, 
  withMethods, 
  withComputed,
  withHooks,
  patchState,
  getState,
  setState,
  rxMethod
} from '@ngrx/signals';
import { computed, effect, inject, DestroyRef } from '@angular/core';
import { pipe, tap, switchMap, catchError, of } from 'rxjs';

// 1️⃣ withState - начальное состояние
export const MyStore = signalStore(
  { providedIn: 'root' },
  withState<CompanyState>({
    items: [],           // Массив компаний
    loading: false,      // Флаг загрузки
    error: null,         // Ошибка
    selectedId: null,    // Выбранный ID
    filter: '',          // Фильтр для поиска
    pagination: {        // Пагинация
      page: 1,
      pageSize: 10,
      total: 0
    }
  }),
  
  // 2️⃣ withMethods - методы для изменения состояния
  withMethods((store) => {
    // Можно инжектить зависимости
    const http = inject(HttpClient);
    const router = inject(Router);
    
    return {
      // 🔹 БАЗОВЫЕ МЕТОДЫ:
      
      // Простое обновление состояния
      setData(items: CompanyOutput[]) {
        console.log('Устанавливаем данные:', items);
        patchState(store, { items, loading: false, error: null });
      },
      
      // Установка флага загрузки
      setLoading(loading: boolean) {
        patchState(store, { loading });
      },
      
      // Установка ошибки
      setError(error: string | null) {
        patchState(store, { error });
      },
      
      // Выбор элемента
      selectItem(id: number) {
        patchState(store, { selectedId: id });
      },
      
      // Обновление фильтра
      updateFilter(filter: string) {
        patchState(store, { filter });
      },
      
      // 🔹 CRUD ОПЕРАЦИИ:
      
      // Добавление элемента
      addItem(item: CompanyOutput) {
        patchState(store, (state) => ({
          items: [...state.items, item]
        }));
      },
      
      // Обновление элемента
      updateItem(updatedItem: CompanyOutput) {
        patchState(store, (state) => ({
          items: state.items.map(item => 
            item.id === updatedItem.id ? updatedItem : item
          )
        }));
      },
      
      // Удаление элемента
      deleteItem(id: number) {
        patchState(store, (state) => ({
          items: state.items.filter(item => item.id !== id)
        }));
      },
      
      // 🔹 ПАГИНАЦИЯ:
      
      // Переход на страницу
      goToPage(page: number) {
        patchState(store, (state) => ({
          pagination: { ...state.pagination, page }
        }));
        this.loadPage(); // Загружаем данные для страницы
      },
      
      // Изменение размера страницы
      changePageSize(pageSize: number) {
        patchState(store, (state) => ({
          pagination: { ...state.pagination, pageSize, page: 1 }
        }));
        this.loadPage();
      },
      
      // 🔹 API ВЗАИМОДЕЙСТВИЕ:
      
      // Загрузка всех данных
      loadAll() {
        patchState(store, { loading: true, error: null });
        
        http.get<CompanyOutput[]>('/api/companies').subscribe({
          next: (data) => this.setData(data),
          error: (err) => patchState(store, { 
            error: err.message, 
            loading: false 
          })
        });
      },
      
      // Загрузка с пагинацией
      loadPage() {
        const { page, pageSize } = store.pagination();
        patchState(store, { loading: true });
        
        http.get(`/api/companies?page=${page}&size=${pageSize}`)
          .subscribe({
            next: (response: any) => {
              patchState(store, {
                items: response.data,
                pagination: { ...store.pagination(), total: response.total },
                loading: false
              });
            },
            error: (err) => {
              patchState(store, { error: err.message, loading: false });
            }
          });
      },
      
      // 🔹 КОМБИНИРОВАННЫЕ ОПЕРАЦИИ:
      
      // Сброс фильтров и загрузка
      refresh() {
        // Сбрасываем состояние
        patchState(store, {
          filter: '',
          selectedId: null,
          error: null
        });
        
        // Загружаем заново
        this.loadAll();
      },
      
      // Сброс всего состояния
      reset() {
        // Полный сброс к начальному состоянию
        patchState(store, {
          items: [],
          loading: false,
          error: null,
          selectedId: null,
          filter: '',
          pagination: { page: 1, pageSize: 10, total: 0 }
        });
      },
      
      // 🔹 УТИЛИТЫ:
      
      // Получение текущего состояния (редко нужно)
      getCurrentState() {
        return getState(store); // Альтернатива: store.items() и т.д.
      },
      
      // Экспорт данных
      exportData(format: 'json' | 'csv') {
        const data = store.items();
        if (format === 'json') {
          return JSON.stringify(data, null, 2);
        }
        // ... CSV конвертация
      },
      
      // Импорт данных
      importData(jsonData: string) {
        try {
          const data = JSON.parse(jsonData);
          this.setData(data);
        } catch (err) {
          patchState(store, { error: 'Invalid JSON format' });
        }
      }
    };
  }),
  
  // 3️⃣ withComputed - вычисляемые свойства
  withComputed(({ items, filter, selectedId, pagination }) => ({
    // Фильтрованные элементы
    filteredItems: computed(() => {
      const search = filter().toLowerCase();
      return items().filter(item => 
        item.name.toLowerCase().includes(search)
      );
    }),
    
    // Выбранный элемент
    selectedItem: computed(() => {
      const id = selectedId();
      return items().find(item => item.id === id) || null;
    }),
    
    // Статистика
    stats: computed(() => {
      const allItems = items();
      return {
        total: allItems.length,
        active: allItems.filter(i => i.active).length,
        inactive: allItems.filter(i => !i.active).length
      };
    }),
    
    // Пагинированные элементы
    paginatedItems: computed(() => {
      const { page, pageSize } = pagination();
      const start = (page - 1) * pageSize;
      const end = start + pageSize;
      return items().slice(start, end);
    }),
    
    // Есть ли данные
    hasData: computed(() => items().length > 0),
    
    // Есть ли следующая страница
    hasNextPage: computed(() => {
      const { page, pageSize, total } = pagination();
      return page * pageSize < total;
    })
  })),
  
  // 4️⃣ rxMethod - реактивные методы (для RxJS)
  withMethods((store) => {
    const http = inject(HttpClient);
    
    return {
      // Реактивная загрузка с отменой при уничтожении компонента
      loadItemsRx: rxMethod<string>(
        pipe(
          tap(() => patchState(store, { loading: true })),
          switchMap((filter) => 
            http.get<CompanyOutput[]>(`/api/companies?filter=${filter}`).pipe(
              tap({
                next: (data) => patchState(store, { 
                  items: data, 
                  loading: false 
                }),
                error: (err) => patchState(store, { 
                  error: err.message, 
                  loading: false 
                })
              }),
              catchError(() => of([]))
            )
          )
        )
      ),
      
      // Автосохранение при изменении
      autoSave: rxMethod<CompanyOutput>(
        pipe(
          debounceTime(1000), // Ждем 1 секунду
          switchMap((item) => 
            http.put(`/api/companies/${item.id}`, item).pipe(
              tap(() => console.log('Автосохранено:', item)),
              catchError((err) => {
                console.error('Ошибка автосохранения:', err);
                return of(null);
              })
            )
          )
        )
      )
    };
  }),
  
  // 5️⃣ withHooks - хуки жизненного цикла
  withHooks({
    // Инициализация Store
    onInit(store) {
      console.log('Store инициализирован');
      
      // Можно инжектить зависимости
      const destroyRef = inject(DestroyRef);
      const router = inject(Router);
      
      // Автоматическая загрузка при старте
      store.loadAll();
      
      // Реакция на изменение роута
      const sub = router.events.subscribe(event => {
        if (event instanceof NavigationEnd) {
          console.log('Route changed, refreshing data');
          store.refresh();
        }
      });
      
      // Автоматическая отписка при уничтожении
      destroyRef.onDestroy(() => {
        console.log('Store уничтожается');
        sub.unsubscribe();
      });
    },
    
    // При уничтожении Store
    onDestroy(store) {
      console.log('Store будет уничтожен');
      // Очистка ресурсов
    }
  })
);


safeItems - это computed свойство (вычисляемое свойство) в Store, которое гарантированно возвращает массив, даже если исходные данные имеют другой формат.

## Apollo кэш vs Signal Store для lookup компонентов

### Когда использовать Apollo кэш:
- ✅ Элементы по ID (cache-first) - Apollo автоматически кэширует
- ✅ Стабильные запросы без фильтров
- ✅ Данные, которые редко меняются

### Когда использовать Signal Store:
- ✅ Поисковые запросы с разными фильтрами (слишком вариативно для Apollo)
- ✅ Преобразованные данные (LookupOption: label, value) - не сырые GraphQL данные
- ✅ Нужен контроль над кэшем (очистка, TTL, ручное управление)
- ✅ Быстрый доступ без GraphQL запросов

### Пример из проекта: UniSelectLookupStore

**Структура стора для кэширования lookup:**
```typescript
// apps/front/src/app/shared/components/uni-select-lookup/uni-select-lookup.store.ts
interface LookupCacheState {
  cacheById: Record<string, Record<number, LookupOption>>;
  cacheBySearch: Record<string, Record<string, LookupOption[]>>;
}

export const UniSelectLookupStore = signalStore(
  { providedIn: 'root' },
  withState<LookupCacheState>({
    cacheById: {},
    cacheBySearch: {},
  }),
  withMethods(store => ({
    getCachedOption(entityType: string, id: number): LookupOption | null {
      return store.cacheById()[entityType]?.[id] ?? null;
    },
    setCachedOption(entityType: string, id: number, option: LookupOption): void {
      patchState(store, {
        cacheById: {
          ...store.cacheById(),
          [entityType]: {
            ...(store.cacheById()[entityType] ?? {}),
            [id]: option,
          },
        },
      });
    },
    // Аналогично для поиска
    getCachedSearch(entityType: string, searchKey: string): LookupOption[] | null {
      return store.cacheBySearch()[entityType]?.[searchKey] ?? null;
    },
  }))
);
```

**Использование в компоненте:**
```typescript
// apps/front/src/app/shared/components/uni-select-lookup/uni-select-lookup.component.ts

// Загрузка элемента по ID - проверяем стор, затем Apollo
private loadItemById(id: number): void {
  // 1. Проверяем Signal Store (быстро, без запроса)
  const cached = this.store.getCachedOption(this.entityType, id);
  if (cached) {
    this.options.set([cached]);
    return;
  }

  // 2. Если нет в сторе - запрашиваем через Apollo
  this.facade.getById(query).subscribe({
    next: item => {
      const option: LookupOption = { 
        label: this.config.labelFn(item), 
        value: id 
      };
      // 3. Сохраняем в стор для следующего раза
      this.store.setCachedOption(this.entityType, id, option);
    }
  });
}

// Поиск - используем только Signal Store (Apollo не подходит)
private searchItems(searchText: string): void {
  const searchKey = this.getSearchKey(trimmed);
  
  // 1. Проверяем Signal Store
  const cached = this.store.getCachedSearch(this.entityType, searchKey);
  if (cached) {
    this.options.set(cached);
    return;
  }

  // 2. Запрашиваем через Apollo
  this.facade.search(query).subscribe({
    next: items => {
      const options = items.map(item => ({
        label: this.config.labelFn(item),
        value: this.config.idFn(item),
      }));
      // 3. Сохраняем в стор
      this.store.setCachedSearch(this.entityType, searchKey, options);
    }
  });
}
```

**Фасад с Apollo (network-only для поиска):**
```typescript
// apps/front/src/app/shared/components/uni-select-lookup/uni-select-lookup.facade.ts

// Элементы по ID - можно использовать cache-first
getById(query: GetItemQuery<TItem>): Observable<TItem | null> {
  return this.apollo.query({
    query: query.query,
    variables: query.variables,
    fetchPolicy: 'network-only', // Можно заменить на 'cache-first'
  });
}

// Поиск - всегда network-only (слишком вариативно)
search(query: GetItemsQuery<TItem, TFilter>): Observable<TItem[]> {
  return this.apollo.query({
    query: query.query,
    variables: query.variables,
    fetchPolicy: 'network-only', // ✅ Всегда свежие данные
  });
}
```

### Гибридный подход для lookup:
```typescript
// ✅ Элементы по ID - можно использовать Apollo кэш
getById() {
  fetchPolicy: 'cache-first' // Apollo кэширует автоматически
}

// ✅ Поиск - используем Signal Store
search() {
  // Проверяем стор для поисковых запросов
  // Apollo кэш не подходит для вариативных фильтров
  fetchPolicy: 'network-only' // Всегда свежие данные
}
```

### Вывод:
Для lookup компонентов **стоит использовать Signal Store** для поиска, так как:
- Поисковые запросы слишком вариативны для Apollo кэша (разные фильтры = разные ключи)
- Нужны преобразованные данные (LookupOption: `{ label, value }`), а не сырые GraphQL данные
- Нужен контроль над жизненным циклом кэша (очистка, TTL)
- Быстрый доступ без GraphQL запросов

**Apollo кэш лучше для элементов по ID** - можно использовать `cache-first` вместо стора для элементов по ID, но стор все равно полезен для преобразованных данных (LookupOption).