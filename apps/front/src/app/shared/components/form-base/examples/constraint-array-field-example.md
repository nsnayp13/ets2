# Пример использования constraint-array поля

Тип поля `constraint-array` позволяет выбирать несколько значений из справочника (multiselect). Компонент использует `p-multiselect` от PrimeNG и поддерживает динамическую загрузку данных из Hasura.

## Основные характеристики

- **Value type:** `number[]` - массив ID выбранных элементов
- **Компонент:** `p-multiselect` (PrimeNG)
- **Поддержка:** поиск, динамическая загрузка, фильтрация
- **Источник данных:** Hasura (через callback функции)

## Простой пример с предзагрузкой данных

```typescript
import { FormFieldConfig } from '@shared/components/form-base/form-builder.interface';

interface MyFormData {
  id: number | null;
  name: string;
  category_ids: number[]; // Массив ID категорий
}

const formConfig: TypedFormConfig<MyFormData> = {
  id: {
    datatype: 'number',
    hidden: true,
  },
  name: {
    datatype: 'string',
    label: 'Название',
    required: true,
  },
  category_ids: {
    datatype: 'constraint-array',
    label: 'Категории',
    placeholder: 'Выберите категории',
    required: true,
    dynamicData: {
      type: 'callback',
      search: false, // Предзагрузка всех данных
      callbackConfig: {
        searchCallback: async (searchTerm: string) => {
          // Запрос к Hasura для получения всех категорий
          const result = await apolloClient.query({
            query: gql\`
              query GetCategories {
                categories {
                  id
                  name
                }
              }
            \`,
          });

          return result.data.categories.map(cat => ({
            value: cat.id,
            label: cat.name,
          }));
        },
        getByIdCallback: async (ids: number | number[]) => {
          // Запрос для получения конкретных категорий по ID
          const idArray = Array.isArray(ids) ? ids : [ids];

          const result = await apolloClient.query({
            query: gql\`
              query GetCategoriesByIds($ids: [Int!]!) {
                categories(where: { id: { _in: $ids } }) {
                  id
                  name
                }
              }
            \`,
            variables: { ids: idArray },
          });

          return result.data.categories.map(cat => ({
            value: cat.id,
            label: cat.name,
          }));
        },
      },
    },
  },
};
```

## Пример с поиском на сервере

```typescript
const formConfigWithSearch: TypedFormConfig<MyFormData> = {
  category_ids: {
    datatype: 'constraint-array',
    label: 'Категории',
    placeholder: 'Начните вводить для поиска...',
    required: false,
    dynamicData: {
      type: 'callback',
      search: true, // Включить режим поиска
      minSearchLength: 2, // Минимум 2 символа для поиска
      loadingText: 'Поиск категорий...',
      emptyText: 'Категории не найдены',
      cache: true, // Кэшировать результаты
      cacheKey: 'categories',
      callbackConfig: {
        searchCallback: async (searchTerm: string) => {
          if (searchTerm.length < 2) return [];

          // Поиск с фильтром по имени
          const result = await apolloClient.query({
            query: gql\`
              query SearchCategories($search: String!) {
                categories(
                  where: { name: { _ilike: $search } }
                  limit: 50
                ) {
                  id
                  name
                }
              }
            \`,
            variables: { search: \`%\${searchTerm}%\` },
          });

          return result.data.categories.map(cat => ({
            value: cat.id,
            label: cat.name,
          }));
        },
        getByIdCallback: async (ids: number | number[]) => {
          const idArray = Array.isArray(ids) ? ids : [ids];

          const result = await apolloClient.query({
            query: gql\`
              query GetCategoriesByIds($ids: [Int!]!) {
                categories(where: { id: { _in: $ids } }) {
                  id
                  name
                }
              }
            \`,
            variables: { ids: idArray },
          });

          return result.data.categories.map(cat => ({
            value: cat.id,
            label: cat.name,
          }));
        },
        minSearchLength: 2,
        loadingText: 'Поиск категорий...',
        emptyText: 'Категории не найдены',
      },
    },
  },
};
```

## Использование с Hasura хелперами

Для упрощения работы с Hasura рекомендуется создать хелпер-функцию:

```typescript
import { gql } from '@apollo/client';

export function createHasuraConstraintArrayCallbacks<T extends { id: number; name: string }>(
  apolloClient: ApolloClient,
  tableName: string,
  searchField: string = 'name',
) {
  return {
    searchCallback: async (searchTerm: string) => {
      const result = await apolloClient.query<{ [key: string]: T[] }>({
        query: gql\`
          query Search${tableName}($search: String!) {
            ${tableName}(
              where: { ${searchField}: { _ilike: $search } }
              limit: 50
            ) {
              id
              ${searchField}
            }
          }
        \`,
        variables: { search: \`%\${searchTerm}%\` },
      });

      return result.data[tableName].map(item => ({
        value: item.id,
        label: item[searchField as keyof T] as string,
      }));
    },
    getByIdCallback: async (ids: number | number[]) => {
      const idArray = Array.isArray(ids) ? ids : [ids];

      const result = await apolloClient.query<{ [key: string]: T[] }>({
        query: gql\`
          query Get${tableName}ByIds($ids: [Int!]!) {
            ${tableName}(where: { id: { _in: $ids } }) {
              id
              ${searchField}
            }
          }
        \`,
        variables: { ids: idArray },
      });

      return result.data[tableName].map(item => ({
        value: item.id,
        label: item[searchField as keyof T] as string,
      }));
    },
  };
}

// Использование:
const formConfig: TypedFormConfig<MyFormData> = {
  category_ids: {
    datatype: 'constraint-array',
    label: 'Категории',
    placeholder: 'Выберите категории',
    dynamicData: {
      type: 'callback',
      search: true,
      callbackConfig: createHasuraConstraintArrayCallbacks(
        apolloClient,
        'categories',
        'name'
      ),
    },
  },
};
```

## Отличия от constraint (одиночный выбор)

| Характеристика          | `constraint`  | `constraint-array`        |
| ----------------------- | ------------- | ------------------------- |
| Компонент               | `p-select`    | `p-multiselect`           |
| Value type              | `number`      | `number[]`                |
| Множественный выбор     | ❌            | ✅                        |
| Отображение в view mode | Одно значение | До 3 значений + "и еще N" |
| Chips отображение       | ❌            | ✅                        |

## View режим

В режиме просмотра (не редактирования) компонент отображает:

- **До 3 элементов:** "Элемент 1, Элемент 2, Элемент 3"
- **Больше 3 элементов:** "Элемент 1, Элемент 2, Элемент 3 и еще 5"
- **Нет выбранных:** placeholder текст

## Настройки отображения

Компонент `p-multiselect` настроен со следующими параметрами:

- `display="chip"` - выбранные элементы отображаются как chips
- `maxSelectedLabels="3"` - показывать максимум 3 метки
- `selectedItemsLabel="{0} элемент(ов) выбрано"` - текст для множественного выбора
- `showClear` - кнопка очистки (если поле не обязательное)
- `appendTo="body"` - выпадающий список добавляется к body для корректного z-index

## Валидация

Для массива constraint можно использовать стандартные валидаторы Angular:

```typescript
import { Validators } from '@angular/forms';

const formConfig: TypedFormConfig<MyFormData> = {
	category_ids: {
		datatype: 'constraint-array',
		label: 'Категории',
		required: true,
		validators: [
			Validators.minLength(2), // Минимум 2 элемента
			Validators.maxLength(5), // Максимум 5 элементов
		],
	},
};
```

## Обработка изменений

Можно отслеживать изменения значения поля:

```typescript
const formConfig: TypedFormConfig<MyFormData> = {
	category_ids: {
		datatype: 'constraint-array',
		label: 'Категории',
		onValueChange: ({ value, previousValue, controller }) => {
			// console.log('Выбранные категории:', value);
			// console.log('Предыдущие категории:', previousValue);

			// Можно управлять другими полями
			if (value.length > 3) {
				controller.showField('advanced_options');
			} else {
				controller.hideField('advanced_options');
			}
		},
	},
};
```
