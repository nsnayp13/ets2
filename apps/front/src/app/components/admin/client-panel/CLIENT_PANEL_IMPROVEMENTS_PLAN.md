# План доработок Client Panel

Краткий план по каждому выявленному пункту на основе анализа кода.



## 3. В регистрации email нужно валидировать на занятость

**Текущее состояние:** В `account-form` для `email` есть только `Validators.required` и `Validators.email`. Проверки на уникальность/занятость email нет.

**План:**
- Бэкенд: query/метод проверки занятости email (например, `isEmailTaken(email: String!, excludeAccountId?: Int)`).
- В `account-form` для контроля `email` добавить асинхронный валидатор, вызывающий эту проверку; при редактировании передавать текущий `id` в exclude.
- Показывать сообщение об ошибке в шаблоне (через существующий `fieldErrors('email')` / `getFieldErrors`).

**Файлы:** `account-form/`, GraphQL query для проверки email, бэкенд.



## 5. Единый компонент выбора ответственного: поиск, фото, подпись «активен — подразделение»

**Текущее состояние:** Ответственный выбирается по-разному: в `client-form` — `p-select` с `userOptions` (список без поиска, без фото); в `department-form` — `p-select` с `responsibles`; в `client-create-wizard` — свой список. Единого компонента с поиском, аватаром и подписью «подразделение» нет.

**План:**
- Вынести общий компонент, например `responsible-selector` (или использовать существующий из ui-lib, если есть): входы — `clientId`/`companyId` (опционально), `formControl` или `ngModel`, `disabled`; выход — выбранный пользователь.
- В компоненте: поиск по ФИО/email (автокомплит или фильтрация списка), отображение аватара (фото или placeholder, см. п. 11), подпись вида «Активен — &lt;подразделение&gt;» (данные подтягивать из API пользователей/подразделений).
- Заменить во всех формах использование текущих селектов ответственного на этот компонент: `client-form`, `department-form`, `client-create-wizard` и др., где есть выбор ответственного.
- Сохранить логику прав (например, в client-form: только при `changeResponsible` или для isFake можно менять ответственного) внутри форм или передавать в селектор через `@Input() canEdit`.

**Файлы:** новый компонент (например, `shared/` или `client-panel/responsible-selector/`), `client-form`, `department-form`, `client-create-wizard`, общий API пользователей/подразделений.

---

## 6. У регистрации (account) — кнопка «Сбросить пароль» в контекстном меню

**Текущее состояние:** В `tree-company.component.ts` для узла типа `account` в контекстном меню только одно действие: «Открыть регистрацию» (`NODE_TYPE_CONTEXT_MENU_CONFIG.account`).

**План:**
- В `client-panel.types.ts`: добавить в enum `PANEL_COMPONENT_NAME` значение, например `ACCOUNT_RESET_PASSWORD` (или обрабатывать как отдельное действие без смены панели).
- В `tree-company.component.ts`: добавить в конфиг для `account` пункт «Сбросить пароль» с действием `ACCOUNT_RESET_PASSWORD` (или строковым action для обработки в panel).
- В `client-panel.component.ts` в `onTreeMenuAction`: при выборе «Сбросить пароль» вызвать мутацию сброса пароля (бэкенд должен предоставить, например `resetAccountPassword(accountId: Int!)`) и показать уведомление об успехе/ошибке; при необходимости открыть форму аккаунта с сообщением «Пароль сброшен».
- Бэкенд: реализовать сброс пароля для аккаунта (отправка письма или выдача временного пароля по политике безопасности).

**Файлы:** `client-panel.types.ts`, `tree-company.component.ts`, `client-panel.component.ts`, account-form или отдельный сервис, бэкенд.



## 9. В формах явно показывать обязательные поля

**Текущее состояние:** Обязательность полей задаётся через `Validators.required` и конфиги полей (например, в contact-form — `required: true/false` в конфиге), но в шаблонах не везде есть единообразная визуальная пометка (звёздочка, подпись «обязательное поле»).

**План:**
- Определить единый способ обозначения обязательных полей: например, звёздочка у label или подпись «обязательное поле» под полем (как уже есть в move-contractor-form для подразделения).
- Пройти по формам: `account-form`, `contact-form`, `contractor-form` (create/view), `address-form` (create), `client-form`, `department-form`, `client-create-wizard` и добавить к каждому обязательному полю выбранную пометку (например, `*` в label и/или класс для стиля).
- По возможности использовать общий компонент обёртки поля (`lib-control-wrap` и т.д.), который по `required` сам добавляет звёздочку к label.

**Файлы:** все формы в `client-panel` (html + при необходимости конфиги полей).

---

## 10. Вкладка «Оценка» не нужна

**Текущее состояние:** В `client-panel.component.html` в табах клиента есть вкладка «Оценка» (`TAB_CLIENT_RATING`), открывающая `client-rating`. В контекстном меню клиента есть пункт «Оценка клиента» (`tree-company.component.ts`).

**План:**
- Удалить вкладку «Оценка» из табов клиента: в `client-panel.component.html` убрать `<p-tab [value]="panelNames.TAB_CLIENT_RATING">` и соответствующий `<p-tabpanel>` с `ets-client-rating`.
- В `tree-company.component.ts` убрать из конфига пункт «Оценка клиента» для узла `client`.
- В `client-panel.types.ts` и в `client-panel.component.ts` при необходимости оставить `TAB_CLIENT_RATING` для обратной совместиости (например, редирект на TAB_CLIENT_INFO) или удалить использование enum значения; удалить импорт `ClientRatingComponent`, если он больше нигде не используется.
- Компонент `client-rating` можно оставить в проекте (на будущее) или удалить, по согласованию.

**Файлы:** `client-panel.component.html`, `client-panel.component.ts`, `tree-company.component.ts`, `client-panel.types.ts`, при необходимости `tabs/rating/`.

---

## 11. Placeholder для менеджеров без изображения

**Текущее состояние:** В дереве и формах отображаются ответственные (менеджеры); при отсутствии фото, вероятно, показывается пустое место или иконка по умолчанию. Нужен явный placeholder (инициалы, аватар-заглушка).

**План:**
- Определить единый placeholder: например, круг с инициалами (первые буквы ФИО) или стандартная иконка пользователя (например, `pi-user`). Реализовать в общем компоненте аватара (например, в `lib/ui` уже есть `avatar` — проверить и при необходимости доработать).
- Использовать этот компонент везде, где выводится ответственный/менеджер: дерево (label клиента: «подразделение, ФИО» — при добавлении аватара слева), форма клиента (селект ответственного), новый единый селектор ответственного (п. 5), список в wizard и т.д.
- Логика: если у пользователя есть `avatarUrl`/`photo` — показывать изображение; иначе — placeholder с инициалами или иконкой.

**Файлы:** компонент аватара (lib/ui или client-panel), все места отображения ответственного/менеджера.

---

## 12. При добавлении account, contractor, contact, address всегда передавать clientId; форма передаёт его на бэк и вызывает обновление дерева после сохранения (как в address)

**Текущее состояние:**
- **Address:** `clientId` передаётся в `panelProps()` при открытии создания; в `address-create-form` он берётся из `componentProps()`, подставляется в мутацию `createAddress`, после успешного создания вызывается `companyService.addAddressToClient(clientId, created)` — дерево обновляется без полного refetch.
- **Account:** `clientId` передаётся при создании, форма отправляет его в `createAccount`, после создания вызывается `callback?.()` — в panel callback это `service.refetch()`, то есть дерево обновляется полным refetch (работает, но без локального добавления узла как у address).
- **Contact:** при открытии создания передаётся `clientId` в `panelProps()`, форма получает его в `ngOnInit` и подставляет в `formData`. База обновляется через BaseGqlForm, но **callback не передаётся** — дерево не обновляется без перезагрузки/refetch.
- **Contractor:** при создании контрагента связь с клиентом (clientId) в текущем коде не прослеживается в create-form; нужна привязка контрагента к клиенту при создании из контекста «под клиентом» и обновление дерева.

**План:**
- **Единообразие входа:** При открытии форм создания account, contact, contractor, address всегда передавать `clientId` в `componentProps` (уже делается для account, contact, address из дерева; для contractor — убедиться, что при создании «внутри» клиента передаётся clientId).
- **Account:** Оставить передачу `clientId` и вызов callback; при желании доработать до локального добавления узла в стор (как у address): добавить в CompanyStore метод `addAccountToClient(clientId, account)` и вызывать его из account-form после create вместе с callback/refetch.
- **Contact:** Добавить в контакт-форму вход `callback` (как у account-form). В client-panel при отображении `CONTACT_CREATE`/`CONTACT_FORM` передавать `[callback]="onContactFormCallback()"`. В BaseGqlForm (или в contact-form) после успешного create вызывать callback. Реализовать в CompanyStore `addContactToClient(clientId, contact)` и вызывать после create (либо ограничиться refetch в callback).
- **Contractor:** Уточнить на бэкенде: при создании контрагента из карточки клиента нужна ли привязка к клиенту (clientId). Если да — добавить в create input `clientId`, передавать его из panelProps в форму создания; после create вызывать callback и при необходимости `addContractorToClient(clientId, contractor)` в сторе.
- **Итог:** Все четыре типа сущностей при создании «внутри» клиента получают `clientId`, формы отправляют его на бэк, после сохранения вызывают callback; в panel callback делать refetch и при возможности — локальное добавление в стор (по образцу address) для мгновенного отображения в дереве.

**Файлы:** `client-panel.component.ts` (callbacks, передача clientId), `client-panel.component.html` (callback для contact), `account-form`, `contact-form`, `contractor-form`/contractor-create-form, `company.signal-store.ts` (addAccountToClient, addContactToClient, addContractorToClient), `company.service.ts` (методы-обёртки при необходимости).


