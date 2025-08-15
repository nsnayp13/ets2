# Prometheus HTTP Metrics для ETS Backend

## Описание

Модуль для сбора HTTP метрик в формате Prometheus для приложения `apps/back`.

## Собранные метрики

### HTTP метрики

- `http_requests_total` - общее количество HTTP запросов
    - Лейблы: `method`, `path`, `status`
- `http_request_duration_seconds` - время выполнения HTTP запросов
    - Лейблы: `method`, `path`, `status`
    - Бакеты: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10] секунд

### Системные метрики (автоматически)

- `ets_process_cpu_seconds_total` - использование CPU
- `ets_process_resident_memory_bytes` - использование памяти
- `ets_nodejs_eventloop_lag_seconds` - задержка event loop
- И другие стандартные Node.js метрики

## Использование

### Эндпоинт метрик

```
GET /metrics
```

### Пример ответа

```
# HELP http_requests_total Total number of HTTP requests
# TYPE http_requests_total counter
http_requests_total{method="GET",path="/api/users",status="200"} 42

# HELP http_request_duration_seconds HTTP request duration in seconds
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{method="GET",path="/api/users",status="200",le="0.1"} 35
http_request_duration_seconds_bucket{method="GET",path="/api/users",status="200",le="0.3"} 40
http_request_duration_seconds_bucket{method="GET",path="/api/users",status="200",le="0.5"} 42
```

## Интеграция с Kubernetes

### Аннотации для Deployment

```yaml
metadata:
    annotations:
        prometheus.io/scrape: 'true'
        prometheus.io/port: '3000'
        prometheus.io/path: '/metrics'
        prometheus.io/scheme: 'http'
```

### Prometheus конфигурация

```yaml
scrape_configs:
    - job_name: 'ets-backend'
      kubernetes_sd_configs:
          - role: pod
      relabel_configs:
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
            action: keep
            regex: true
          - source_labels: [__address__]
            target_label: __metrics_path__
            regex: (.+)
            replacement: ${1}/metrics
```

## Нормализация путей

Middleware автоматически нормализует пути для группировки похожих эндпоинтов:

- `/api/users/123` → `/api/users/:id`
- `/api/products/uuid-here` → `/api/products/:uuid`
- `/api/orders/507f1f77bcf86cd799439011` → `/api/orders/:objectId`
