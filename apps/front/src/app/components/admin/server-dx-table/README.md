# `ets-server-dx-table`

Универсальный серверный компонент-обертка для `dx` таблиц в админке.

Компонент берет на себя общий pipeline:

- управление периодом (`showCalendar`, `period`, `periodChange`);
- загрузку данных через Apollo GraphQL;
- merge внешнего фильтра (`[filter]`) с периодом;
- отображение данных в `ets-dx-data-grid-extended`;
- проброс общих `dx` опций (`columns`, `dxOptions`, `keyExpr`);
- toolbar действия (`refreshButtonConfig` внутри обертки).

Это позволяет не дублировать в каждой таблице одинаковую логику загрузки/refresh/filter.

---

## Как работает с разными таблицами

Каждая конкретная таблица (например, `realizations`) становится thin-wrapper:

1. передает в `ets-server-dx-table` свой `adapter`;
2. формирует свои `columns`;
3. при необходимости добавляет `dxOptions` (summary, обработчики ячеек и т.п.);
4. снаружи продолжает принимать свой `[filter]`.

Таким образом, общая часть остается в одном месте, а специфичная — в wrapper-компоненте.

---

## Адаптер: контракт

`ServerDxTableAdapter<TFilter, TResult, TRow>`:

- `query` — GraphQL `DocumentNode`;
- `mapResult` — преобразование `result.data` в массив строк таблицы;
- `buildVariables` (optional) — полная сборка `variables` для GraphQL (приоритетный способ);
- `buildFilter` (optional) — кастомная сборка фильтра, если дефолтный merge не подходит.

Приоритет сборки variables:

1. если задан `buildVariables` — используется он;
2. иначе используется legacy-путь `{ filter: buildFilter() }`.

Если `buildVariables` и `buildFilter` не заданы, используется дефолт:

- берется `externalFilter` из `[filter]`;
- добавляется `period` в формате ISO;
- отправляется в GraphQL как `variables: { filter }`.

---

## Базовое использование

```html
<ets-server-dx-table
	[adapter]="adapter"
	[filter]="tableFilter()"
	[tableName]="'my-table'"
	[showCalendar]="true"
	[showStateManager]="true"
	[period]="period"
	[keyExpr]="'id'"
	[columns]="columns"
	[dxOptions]="dxOptions"
></ets-server-dx-table>
```

---

## Пример адаптера (`realizations`)

```ts
readonly adapter: ServerDxTableAdapter<
	RealizationFilterInput,
	GetRealizationsQueryResult,
	RealizationRow
> = {
	query: GET_REALIZATIONS,
	mapResult: data => (data.realizations ?? []).map(mapRealizationToRow),
};
```

С таким адаптером внешний фильтр работает как раньше:

- можно передать `[filter]="{ clientIds: [id] }"`;
- компонент автоматически добавит `period`;
- запрос уйдет в GraphQL с объединенным `filter`.

---

## Когда нужен `buildFilter`

Используйте `buildFilter`, если:

- период должен маппиться в другое поле (не `period`);
- нужно переименовать ключи фильтра;
- нужно добавить/удалить поля перед запросом;
- часть фильтра зависит от бизнес-контекста конкретной таблицы.

Пример:

```ts
buildFilter: ({ externalFilter, period }) => {
	const [from, to] = period ?? [new Date(), new Date()];
	return {
		...(externalFilter ?? {}),
		dateFrom: from.toISOString(),
		dateTo: to.toISOString(),
	};
},
```

---

## Когда нужен `buildVariables`

Используйте `buildVariables`, если запросу нужны не только `filter`, но и другие переменные:

- `userId`, `companyId`, `statPeriod`, `pagination`, `sort` и т.д.;
- запрос вообще не использует переменную `filter`;
- нужно полностью контролировать shape объекта `variables`.

Пример:

```ts
buildVariables: ({ externalFilter, period }) => {
	const [from, to] = period ?? [new Date(), new Date()];
	return {
		userId: 10,
		filter: {
			...(externalFilter ?? {}),
			dateFrom: from.toISOString(),
			dateTo: to.toISOString(),
		},
		limit: 100,
	};
},
```

---

## Рекомендованный подход по проекту

- Оставлять доменные таблицы (`realizations-table`, и т.д.) тонкими.
- В thin-wrapper хранить только:
  - колонки;
  - доменный маппинг;
  - локальные cell templates / outputs.
- Все универсальное (загрузка, refresh, merge filter + period) держать в `ets-server-dx-table`.

