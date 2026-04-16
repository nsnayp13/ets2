-- Сопоставление заявок на возврат со строками ordr.realization по номеру документа и дате.
-- Перед UPDATE проверьте SELECT ниже и при необходимости ослабьте условие по period (см. комментарии).

-- ---------------------------------------------------------------------------
-- 1) Пример: найти реализацию (вместо LIKE по timestamp — сравнение даты / to_char)
-- ---------------------------------------------------------------------------
-- Вариант A: дата документа совпадает с календарной датой period
SELECT *
FROM ordr.realization r
WHERE r.doc_name LIKE '%РНД0000967%'
  AND r.period::date = DATE '2026-03-24';

-- Вариант B: period хранится «как в строке» — поиск по текстовому представлению
SELECT *
FROM ordr.realization r
WHERE r.doc_name LIKE '%РНД0000967%'
  AND to_char(r.period, 'YYYY-MM-DD') LIKE '%2026-03-24%';

-- Вариант C: только «месяц period» совпадает с месяцем даты заявки (если period — начало месяца)
SELECT *
FROM ordr.realization r
WHERE r.doc_name LIKE '%РНД0000967%'
  AND date_trunc('month', r.period) = date_trunc('month', TIMESTAMP '2026-03-24');


-- ---------------------------------------------------------------------------
-- 2) Предпросмотр: какие пары (refund_request.id, realization.id) получатся
--    Условие: realization_id ещё не заполнен, номер заявки входит в doc_name, даты совпадают.
-- ---------------------------------------------------------------------------
SELECT
  rr.id AS refund_request_id,
  rr.document_number,
  rr.document_date,
  r.id AS realization_id,
  r.doc_name,
  r.period
FROM public.refund_request rr
INNER JOIN ordr.realization r
  ON r.doc_name IS NOT NULL
 AND TRIM(rr.document_number) <> ''
 AND r.doc_name LIKE '%' || TRIM(rr.document_number) || '%'
 AND r.period::date = rr.document_date::date
WHERE rr.realization_id IS NULL;

-- Если совпадений 0 из‑за того, что period — только первое число месяца, попробуйте вместо
--   AND r.period::date = rr.document_date::date
-- такое:
--   AND date_trunc('month', r.period) = date_trunc('month', rr.document_date::timestamp)


-- ---------------------------------------------------------------------------
-- 3) Обновление (запускать после проверки предпросмотра выше)
-- ---------------------------------------------------------------------------
UPDATE public.refund_request rr
SET realization_id = r.id
FROM ordr.realization r
WHERE rr.realization_id IS NULL
  AND r.doc_name IS NOT NULL
  AND TRIM(rr.document_number) <> ''
  AND r.doc_name LIKE '%' || TRIM(rr.document_number) || '%'
  AND r.period::date = rr.document_date::date;

-- Если нужно обновить и уже заполненные realization_id (осторожно!):
--   уберите "rr.realization_id IS NULL" и/или добавьте rr.id IN (...).
