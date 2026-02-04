### Локально поднять базу postgres

docker-compose up -d

### Миграции

yarn nx create migrations
yarn nx up migrations

## Оптимизация запросов PostgreSQL

### Анализ медленных запросов

# Включить логирование медленных запросов (в postgresql.conf)

log_min_duration_statement = 1000 # логировать запросы > 1 секунды
log_line_prefix = '%t [%p]: [%l-1] user=%u,db=%d,app=%a,client=%h '

# Посмотреть активные запросы

SELECT pid, now() - pg_stat_activity.query_start AS duration, query, state
FROM pg_stat_activity
WHERE (now() - pg_stat_activity.query_start) > interval '5 minutes';

# Завершить зависший запрос

SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE pid = <PID>;

# Посмотреть статистику по запросам

SELECT query, calls, total_time, mean_time, max_time
FROM pg_stat_statements
ORDER BY total_time DESC
LIMIT 10;

### EXPLAIN и EXPLAIN ANALYZE

# Базовый анализ плана выполнения

EXPLAIN SELECT \* FROM users WHERE email = 'test@example.com';

# Детальный анализ с реальным выполнением

EXPLAIN ANALYZE SELECT \* FROM users WHERE email = 'test@example.com';

# С форматированием (BUFFERS показывает I/O)

EXPLAIN (ANALYZE, BUFFERS, VERBOSE) SELECT \* FROM users WHERE email = 'test@example.com';

# JSON формат для программной обработки

EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT \* FROM users WHERE email = 'test@example.com';

### Индексы

# Создать индекс

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_created_at ON users(created_at DESC);

# Составной индекс (для запросов с несколькими условиями)

CREATE INDEX idx_users_company_status ON users(company_id, status);

# Частичный индекс (только для определенных строк)

CREATE INDEX idx_active_users ON users(email) WHERE status = 'active';

# Уникальный индекс

CREATE UNIQUE INDEX idx_users_email_unique ON users(email);

# Посмотреть все индексы таблицы

SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'users';

# Посмотреть использование индексов

SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
WHERE schemaname = 'public'
ORDER BY idx_scan DESC;

# Удалить неиспользуемые индексы

DROP INDEX IF EXISTS idx_unused_index;

### Статистика и вакуум

# Обновить статистику для оптимизатора

ANALYZE users;
ANALYZE; # все таблицы

# Полная очистка и обновление статистики

VACUUM ANALYZE users;
VACUUM FULL users; # ⚠️ блокирует таблицу, использовать осторожно

# Автоматический VACUUM (настроить в postgresql.conf)

autovacuum = on
autovacuum_vacuum_scale_factor = 0.2
autovacuum_analyze_scale_factor = 0.1

# Проверить размер таблиц и индексов

SELECT
schemaname,
tablename,
pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
pg_size_pretty(pg_relation_size(schemaname||'.'||tablename)) AS table_size,
pg_size_pretty(pg_indexes_size(schemaname||'.'||tablename)) AS indexes_size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

### Оптимизация JOIN

# Использовать INNER JOIN вместо WHERE для явности

SELECT u.\*, c.name
FROM users u
INNER JOIN companies c ON u.company_id = c.id
WHERE u.status = 'active';

# Избегать подзапросов в SELECT (использовать JOIN)

-- Плохо:
SELECT id, (SELECT name FROM companies WHERE id = users.company_id) as company_name
FROM users;

-- Хорошо:
SELECT u.id, c.name as company_name
FROM users u
LEFT JOIN companies c ON u.company_id = c.id;

### Ограничение результатов

# Всегда использовать LIMIT для больших выборок

SELECT \* FROM users WHERE status = 'active' LIMIT 100;

# Пагинация через OFFSET/LIMIT (для больших offset - использовать курсоры)

SELECT _ FROM users ORDER BY id LIMIT 20 OFFSET 0;
SELECT _ FROM users WHERE id > last_id ORDER BY id LIMIT 20; # лучше для больших offset

### Оптимизация WHERE

# Использовать индексированные колонки в WHERE

-- Хорошо (если есть индекс на email):
SELECT \* FROM users WHERE email = 'test@example.com';

-- Плохо (функция блокирует использование индекса):
SELECT \* FROM users WHERE LOWER(email) = 'test@example.com';

# Избегать LIKE с начальным %

-- Плохо (не может использовать индекс):
SELECT \* FROM users WHERE name LIKE '%test%';

-- Лучше (может использовать индекс):
SELECT \* FROM users WHERE name LIKE 'test%';

-- Для полнотекстового поиска использовать:
CREATE INDEX idx_users_name_trgm ON users USING gin (name gin_trgm_ops);
SELECT \* FROM users WHERE name % 'test'; # триграмный поиск

### Подзапросы vs JOIN

# Избегать коррелированных подзапросов

-- Плохо:
SELECT id, (SELECT COUNT(\*) FROM orders WHERE user_id = users.id) as order_count
FROM users;

-- Хорошо:
SELECT u.id, COUNT(o.id) as order_count
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
GROUP BY u.id;

### Материализованные представления

# Создать материализованное представление для сложных запросов

CREATE MATERIALIZED VIEW user_stats AS
SELECT
u.id,
u.email,
COUNT(o.id) as order_count,
SUM(o.total) as total_spent
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
GROUP BY u.id, u.email;

# Обновить данные

REFRESH MATERIALIZED VIEW user_stats;

# Создать индекс на материализованном представлении

CREATE INDEX idx_user_stats_id ON user_stats(id);

### Мониторинг производительности

# Включить расширение для статистики запросов

CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

# Топ самых медленных запросов

SELECT
query,
calls,
total_exec_time,
mean_exec_time,
max_exec_time,
rows
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 20;

# Запросы с наибольшим количеством вызовов

SELECT
query,
calls,
total_exec_time,
mean_exec_time
FROM pg_stat_statements
ORDER BY calls DESC
LIMIT 20;

# Статистика по таблицам

SELECT
schemaname,
tablename,
seq_scan, # последовательные сканирования
seq_tup_read, # строк прочитано последовательно
idx_scan, # сканирований по индексу
idx_tup_fetch, # строк получено по индексу
n_tup_ins, # вставок
n_tup_upd, # обновлений
n_tup_del # удалений
FROM pg_stat_user_tables
ORDER BY seq_scan DESC;

### Настройки производительности (postgresql.conf)

# Память

shared_buffers = 256MB # 25% от RAM для небольших серверов
effective_cache_size = 1GB # оценка доступной памяти для кеша
work_mem = 4MB # память для сортировки и хеш-таблиц
maintenance_work_mem = 64MB # память для VACUUM, CREATE INDEX

# Параллелизм

max_parallel_workers_per_gather = 2
max_parallel_workers = 4

# WAL (Write-Ahead Logging)

wal_buffers = 16MB
checkpoint_completion_target = 0.9

# После изменения настроек:

# SELECT pg_reload_conf(); # перезагрузить конфигурацию

### Полезные запросы для диагностики

# Найти таблицы без индексов

SELECT
t.tablename,
pg_size_pretty(pg_total_relation_size('"' || t.schemaname || '"."' || t.tablename || '"')) AS size
FROM pg_tables t
LEFT JOIN pg_indexes i ON i.tablename = t.tablename
WHERE t.schemaname = 'public'
AND i.indexname IS NULL
ORDER BY pg_total_relation_size('"' || t.schemaname || '"."' || t.tablename || '"') DESC;

# Найти дубликаты индексов

SELECT
pg_size_pretty(SUM(pg_relation_size(idx))::BIGINT) AS size,
(array_agg(idx))[1] AS idx1, (array_agg(idx))[2] AS idx2
FROM (
SELECT
indexrelid::regclass AS idx,
(indrelid::text ||E'\n'|| indclass::text ||E'\n'|| indkey::text ||E'\n'||
COALESCE(indexprs::text,'')||E'\n' || COALESCE(indpred::text,'')) AS KEY
FROM pg_index
) sub
GROUP BY KEY HAVING COUNT(\*) > 1
ORDER BY SUM(pg_relation_size(idx)) DESC;

# Проверить блокировки

SELECT
blocked_locks.pid AS blocked_pid,
blocked_activity.usename AS blocked_user,
blocking_locks.pid AS blocking_pid,
blocking_activity.usename AS blocking_user,
blocked_activity.query AS blocked_statement,
blocking_activity.query AS blocking_statement
FROM pg_catalog.pg_locks blocked_locks
JOIN pg_catalog.pg_stat_activity blocked_activity ON blocked_activity.pid = blocked_locks.pid
JOIN pg_catalog.pg_locks blocking_locks
ON blocking_locks.locktype = blocked_locks.locktype
AND blocking_locks.database IS NOT DISTINCT FROM blocked_locks.database
AND blocking_locks.relation IS NOT DISTINCT FROM blocked_locks.relation
AND blocking_locks.page IS NOT DISTINCT FROM blocked_locks.page
AND blocking_locks.tuple IS NOT DISTINCT FROM blocked_locks.tuple
AND blocking_locks.virtualxid IS NOT DISTINCT FROM blocked_locks.virtualxid
AND blocking_locks.transactionid IS NOT DISTINCT FROM blocked_locks.transactionid
AND blocking_locks.classid IS NOT DISTINCT FROM blocked_locks.classid
AND blocking_locks.objid IS NOT DISTINCT FROM blocked_locks.objid
AND blocking_locks.objsubid IS NOT DISTINCT FROM blocked_locks.objsubid
AND blocking_locks.pid != blocked_locks.pid
JOIN pg_catalog.pg_stat_activity blocking_activity ON blocking_activity.pid = blocking_locks.pid
WHERE NOT blocked_locks.granted;
