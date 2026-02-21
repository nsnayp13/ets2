# Шаблоны документов возврата

Скопируйте сюда шаблон Word с старого бэкенда (siteapi):

- **refund_template.docx** — из `siteapi/public/refund_template.docx`

В старом бэкенде используется PhpWord с плейсхолдерами вида `${имя}`. Новый бэкенд (docxtemplater) поддерживает тот же формат.

## Таблица позиций

В siteapi одна строка таблицы клонируется через `cloneRowAndSetValues('counter', array)`. В docxtemplater нужен цикл:

- В **первой ячейке** строки таблицы с позициями вставьте: **`${#items}`**
- В остальных ячейках этой же строки: **`${counter}`**, **`${number}`**, **`${name}`**, **`${declaration}`**, **`${qty}`**, **`${price}`**
- В **последней ячейке** этой строки: **`${/items}`**

Тогда строка будет повторяться для каждой позиции.

## Остальные плейсхолдеры (как в siteapi)

- `current_date`, `contact_person_position_inclined`, `contractor_name`, `contact_person_inclined`
- `items_received_date`, `document_number`, `document_date`
- `items_plural`, `on_positions_plural`
- `total_whole`, `total_decimal`, `tax_whole`, `tax_part`, `vat_rate`
- `contact_person_position`, `contact_person`

Опционально: для варианта с номером исходного УПД можно добавить `refund_template_2.docx` и доработать код выбора шаблона.
