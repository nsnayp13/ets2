export interface TableColumn {
	key: string; // Ключ поля в данных
	header: string; // Заголовок колонки
  width?: string; // Ширина колонки (например, '100px', '20%', 'auto')
  format?: (value: any) => string; // Функция для форматирования значения (опционально)
}
