# Цепочка компонентов: AppComponent → ProductPageComponent

## Структура роутинга

```
app.routes.ts
└── product/:brand/:article
    └── LayoutComponent (без guard)
        └── children:
            └── ProductPageComponent (lazy load)
```

## Цепочка компонентов

### 1. AppComponent (ets-root)
**Файл:** `apps/front/src/app/app.component.ts`
**Стратегия детекции:** Default (не указана)
**Источники ререндера:**
- ✅ `loading = signal(false)` - меняется при событиях роутера
- ✅ Подписка на `router.events` в constructor
- ✅ `session.loadSessionFromHash()` - вызывается на клиенте
- ✅ `primarySessionFacade.restorePrimarySessionSilently()` - вызывается на клиенте

**Шаблон:**
```html
<router-outlet></router-outlet>
<lib-notification-toast></lib-notification-toast>
<lib-search-popup></lib-search-popup>
<ets-preload *ngIf="loading()"></ets-preload>
```

---

### 2. LayoutComponent (ets-new-layout)
**Файл:** `apps/front/src/app/shared/layouts/layout/layout.component.ts`
**Стратегия детекции:** OnPush ⚠️
**Источники ререндера:**
- ❌ Нет signals/observables (только статические данные)
- ⚠️ Использует `HeaderComponent` внутри (может вызывать ререндер)

**Шаблон:**
```html
<div class="flex flex-col min-h-screen">
  <ets-header></ets-header>  <!-- ⚠️ HeaderComponent -->
  <main>
    <router-outlet></router-outlet>  <!-- ProductPageComponent здесь -->
  </main>
  <ets-footer></ets-footer>
</div>
```

---

### 3. HeaderComponent (ets-header)
**Файл:** `apps/front/src/app/shared/components/header/header.component.ts`
**Стратегия детекции:** OnPush ⚠️
**Источники ререндера (ПРОБЛЕМНЫЕ):**
- ⚠️ `isAuthenticated = toSignal(authService.user$...)` - может эмитить после SSR
- ⚠️ `session = this.sessionService.sessionSignal` - может меняться после SSR
- ⚠️ `userEmail = this.localStorageSyncService.userEmail` - signal, может меняться
- ⚠️ `price = computed(() => basketSignalStore.sum())` - зависит от store
- ⚠️ `totalCartQuantity = computed(() => cartPageFacade.offers().length)` - зависит от facade
- ⚠️ `currentTheme = this.localStorageSyncService.getThemeSignal()` - signal
- ⚠️ Подписка на `route.fragment` в ngOnInit
- ⚠️ `@HostListener('window:scroll')` - меняет `isScrolled`

**Проблема:** При OnPush стратегии, если любой из этих signals меняется после SSR, HeaderComponent ререндерится, что может вызвать ререндер LayoutComponent (так как он родительский).

---

### 4. ProductPageComponent (ets-product-page)
**Файл:** `apps/front/src/app/pages/site/product-page/product-page.component.ts`
**Стратегия детекции:** Default ✅
**Источники ререндера:**
- ✅ Только статические signals (не меняются после SSR)
- ✅ Нет подписок на Observable
- ✅ Нет побочных эффектов

**Шаблон:** Статический контент, без зависимостей от внешних сервисов

---

## Проблемные места

### 🔴 КРИТИЧНО: HeaderComponent с OnPush

**Проблема:** HeaderComponent использует OnPush, но имеет множество signals, которые могут меняться после SSR:
1. `isAuthenticated` - эмитит после инициализации authService
2. `session` - может меняться при загрузке сессии из hash
3. `userEmail` - может меняться при синхронизации localStorage
4. `price`, `totalCartQuantity` - зависят от stores, которые могут инициализироваться на клиенте

**Решение:** 
- Либо убрать OnPush из HeaderComponent
- Либо убедиться, что все signals инициализируются синхронно до первого рендера
- Либо использовать `effect()` для логирования изменений

### 🟡 СРЕДНЕ: LayoutComponent с OnPush

**Проблема:** LayoutComponent использует OnPush, но содержит HeaderComponent, который может ререндериться.

**Решение:**
- Если HeaderComponent ререндерится, это не должно вызывать ререндер LayoutComponent при OnPush
- Но если HeaderComponent меняет input properties LayoutComponent - будет ререндер

### 🟢 НОРМАЛЬНО: ProductPageComponent

Нет проблем - только статические данные.

---

## Рекомендации

1. **Проверить инициализацию signals в HeaderComponent** - все должны быть инициализированы до первого рендера
2. **Добавить логирование** изменений signals для диагностики
3. **Рассмотреть изменение стратегии** HeaderComponent с OnPush на Default, если ререндеры критичны
4. **Проверить SessionService** - не меняется ли `sessionSignal` после SSR

