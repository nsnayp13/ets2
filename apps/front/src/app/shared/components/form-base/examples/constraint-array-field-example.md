# Пример использования `constraint-array`

`constraint-array` позволяет выбирать несколько значений в `p-multiselect`.

## Минимальный пример

```typescript
const formConfig: TypedFormConfig<MyFormData> = {
  category_ids: {
    datatype: 'constraint-array',
    label: 'Категории',
    placeholder: 'Выберите категории',
    dynamicData: {
      type: 'callback',
      search: true,
      callbackConfig: {
        searchCallback: searchCategories,
        getByIdCallback: getCategoriesByIds,
        minSearchLength: 2,
        loadingText: 'Загрузка...',
        emptyText: 'Нет данных',
      },
    },
  },
};
```

## Ожидаемый формат данных

- значение поля: `number[]`
- опции: `{ value: number | string; label: string }[]`

