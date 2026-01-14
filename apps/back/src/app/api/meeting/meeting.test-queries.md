# Тестовые GraphQL запросы для Meeting Resolver

## 🔍 Основные запросы для проверки

### 1. Получить все встречи с файлами
```graphql
query {
  meetings {
    id
    date
    description
    fileIds
    files {
      id
      filename
      filepath
      mimeType
      saved
    }
  }
}
```

### 2. Получить одну встречу по ID
```graphql
query {
  meeting(id: 1) {
    id
    date
    description
    fileIds
    files {
      id
      filename
      filepath
    }
    client {
      id
    }
    user {
      id
    }
  }
}
```

### 3. Фильтрация по ID файлов
```graphql
query {
  meetings(filter: { fileIds: [1, 2, 3] }) {
    id
    date
    fileIds
    files {
      id
      filename
    }
  }
}
```

### 4. Создать встречу с файлами
```graphql
mutation {
  createMeeting(input: {
    clientId: 1
    addressId: "address-uuid-here"
    userId: 1
    date: "2024-01-15"
    dateCreate: "2024-01-15T10:00:00Z"
    description: "Тестовая встреча с файлами"
    fileIds: [1, 2, 3]
  }) {
    id
    date
    description
    fileIds
    files {
      id
      filename
      filepath
    }
  }
}
```

### 5. Обновить файлы встречи
```graphql
mutation {
  updateMeeting(input: {
    id: "1"
    fileIds: [4, 5, 6]
  }) {
    id
    fileIds
    files {
      id
      filename
    }
  }
}
```

### 6. Удалить все файлы у встречи
```graphql
mutation {
  updateMeeting(input: {
    id: "1"
    fileIds: null
  }) {
    id
    fileIds
    files {
      id
      filename
    }
  }
}
```

### 7. Удалить встречу
```graphql
mutation {
  deleteMeeting(id: 1)
}
```

## ✅ Чек-лист для проверки

- [ ] Запрос списка встреч возвращает `fileIds` и `files`
- [ ] Запрос одной встречи возвращает связанные файлы
- [ ] Фильтрация по `fileIds` работает корректно
- [ ] Создание встречи с `fileIds` сохраняет массив
- [ ] Обновление `fileIds` изменяет список файлов
- [ ] Установка `fileIds: null` очищает список файлов
- [ ] Встречи без файлов возвращают пустой массив `files`
- [ ] ResolveField `files` загружает файлы через DataLoader (проверить в логах SQL)
