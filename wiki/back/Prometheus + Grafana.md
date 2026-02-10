# Prometheus + Grafana для мониторинга бэкенда

## Обзор

Prometheus и Grafana используются для мониторинга производительности, сбора метрик и визуализации данных о работе бэкенд приложения.

**Prometheus** - система мониторинга и сбора метрик (time-series database)

**Grafana** - платформа для визуализации и анализа метрик

## Архитектура

```
┌─────────────┐
│   NestJS    │
│   Backend   │
│             │
│  /metrics   │ ────┐
└─────────────┘     │
                    │ HTTP Scrape
                    ▼
            ┌───────────────┐
            │  Prometheus   │
            │   (сбор и     │
            │   хранение)   │
            └───────────────┘
                    │
                    │ Query
                    ▼
            ┌───────────────┐
            │   Grafana    │
            │ (визуализация)│
            └───────────────┘
```

## Установка и настройка

### 1. Prometheus в NestJS

**Уже настроено в проекте:**

Модуль находится в `apps/back/src/app/prometheus/`

**Структура:**

```
prometheus/
├── prometheus.module.ts      # Модуль Prometheus
├── prometheus.middleware.ts   # Middleware для сбора метрик
├── metrics.controller.ts      # Контроллер для /metrics
├── metrics.definition.ts      # Определение метрик
├── system-metrics.ts          # Системные метрики Node.js
└── README.md                  # Документация модуля
```

**Используемые библиотеки:**

- `@willsoto/nestjs-prometheus` - интеграция Prometheus с NestJS
- `prom-client` - клиент для Prometheus метрик

### 2. Эндпоинт метрик

**URL:** `http://localhost:3000/metrics`

**Пример ответа:**

```
# HELP http_requests_total Total number of HTTP requests
# TYPE http_requests_total counter
http_requests_total{method="GET",path="/api/users",status="200"} 42

# HELP http_request_duration_seconds HTTP request duration in seconds
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{method="GET",path="/api/users",status="200",le="0.1"} 35
http_request_duration_seconds_bucket{method="GET",path="/api/users",status="200",le="0.3"} 40
http_request_duration_seconds_bucket{method="GET",path="/api/users",status="200",le="0.5"} 42
http_request_duration_seconds_sum{method="GET",path="/api/users",status="200"} 12.5
http_request_duration_seconds_count{method="GET",path="/api/users",status="200"} 42
```

## Собираемые метрики

### 1. HTTP метрики

**Собираются автоматически через PrometheusMiddleware:**

#### `http_requests_total` (Counter)

**Описание:** Общее количество HTTP запросов

**Лейблы:**

- `method` - HTTP метод (GET, POST, PUT, DELETE и т.д.)
- `path` - нормализованный путь (например, `/api/users/:id`)
- `status` - HTTP статус код (200, 404, 500 и т.д.)

**Пример:**

```
http_requests_total{method="GET",path="/api/users",status="200"} 150
http_requests_total{method="POST",path="/api/orders",status="201"} 25
http_requests_total{method="GET",path="/api/users/:id",status="404"} 3
```

#### `http_request_duration_seconds` (Histogram)

**Описание:** Время выполнения HTTP запросов в секундах

**Лейблы:**

- `method` - HTTP метод
- `path` - нормализованный путь
- `status` - HTTP статус код

**Бакеты (buckets):**

- 0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10 секунд

**Пример:**

```
http_request_duration_seconds_bucket{method="GET",path="/api/users",status="200",le="0.1"} 120
http_request_duration_seconds_bucket{method="GET",path="/api/users",status="200",le="0.3"} 145
http_request_duration_seconds_bucket{method="GET",path="/api/users",status="200",le="0.5"} 150
http_request_duration_seconds_sum{method="GET",path="/api/users",status="200"} 25.5
http_request_duration_seconds_count{method="GET",path="/api/users",status="200"} 150
```

### 2. Системные метрики Node.js

**Собираются автоматически через `prom-client`:**

#### `ets_process_cpu_seconds_total` (Counter)

**Описание:** Общее время использования CPU процессом

#### `ets_process_resident_memory_bytes` (Gauge)

**Описание:** Использование резидентной памяти в байтах

#### `ets_nodejs_eventloop_lag_seconds` (Gauge)

**Описание:** Задержка event loop в секундах

#### `ets_nodejs_eventloop_lag_max_seconds` (Gauge)

**Описание:** Максимальная задержка event loop

#### `ets_nodejs_active_handles` (Gauge)

**Описание:** Количество активных handles

#### `ets_nodejs_active_requests` (Gauge)

**Описание:** Количество активных запросов

#### `ets_nodejs_heap_size_total_bytes` (Gauge)

**Описание:** Общий размер heap в байтах

#### `ets_nodejs_heap_size_used_bytes` (Gauge)

**Описание:** Используемый размер heap в байтах

#### `ets_nodejs_external_memory_bytes` (Gauge)

**Описание:** Внешняя память в байтах

## Установка Prometheus

### 1. Docker Compose

**Создайте `docker-compose.monitoring.yml`:**

```yaml
version: '3.8'

services:
    prometheus:
        image: prom/prometheus:latest
        container_name: ets-prometheus
        ports:
            - '9090:9090'
        volumes:
            - ./prometheus/prometheus.yml:/etc/prometheus/prometheus.yml
            - ./prometheus/rules:/etc/prometheus/rules
            - prometheus-data:/prometheus
        command:
            - '--config.file=/etc/prometheus/prometheus.yml'
            - '--storage.tsdb.path=/prometheus'
            - '--storage.tsdb.retention.time=30d'
            - '--web.console.libraries=/usr/share/prometheus/console_libraries'
            - '--web.console.templates=/usr/share/prometheus/consoles'
        networks:
            - monitoring

    grafana:
        image: grafana/grafana:latest
        container_name: ets-grafana
        ports:
            - '3001:3000'
        environment:
            - GF_SECURITY_ADMIN_USER=admin
            - GF_SECURITY_ADMIN_PASSWORD=admin
            - GF_USERS_ALLOW_SIGN_UP=false
        volumes:
            - grafana-data:/var/lib/grafana
            - ./grafana/provisioning:/etc/grafana/provisioning
            - ./grafana/dashboards:/var/lib/grafana/dashboards
        networks:
            - monitoring
        depends_on:
            - prometheus

volumes:
    prometheus-data:
    grafana-data:

networks:
    monitoring:
        driver: bridge
```

### 2. Конфигурация Prometheus

**Создайте `prometheus/prometheus.yml`:**

```yaml
global:
    scrape_interval: 15s # Интервал сбора метрик
    evaluation_interval: 15s # Интервал оценки правил
    external_labels:
        cluster: 'ets-production'
        environment: 'production'

# Правила алертов
rule_files:
    - 'rules/*.yml'

# Конфигурация сбора метрик
scrape_configs:
    # Бэкенд приложение
    - job_name: 'ets-backend'
      scrape_interval: 15s
      metrics_path: '/metrics'
      static_configs:
          - targets: ['host.docker.internal:3000'] # Для Docker
            # или 'localhost:3000' для локальной разработки
            labels:
                service: 'backend'
                environment: 'production'

    # Несколько инстансов бэкенда (при балансировании)
    - job_name: 'ets-backend-cluster'
      scrape_interval: 15s
      metrics_path: '/metrics'
      static_configs:
          - targets:
                - 'host.docker.internal:3000'
                - 'host.docker.internal:3001'
                - 'host.docker.internal:3002'
                - 'host.docker.internal:3003'
            labels:
                service: 'backend'
                environment: 'production'

    # Prometheus сам себя
    - job_name: 'prometheus'
      static_configs:
          - targets: ['localhost:9090']
```

### 3. Запуск

```bash
# Запуск Prometheus и Grafana
docker-compose -f docker-compose.monitoring.yml up -d

# Проверка статуса
docker-compose -f docker-compose.monitoring.yml ps

# Просмотр логов
docker-compose -f docker-compose.monitoring.yml logs -f prometheus
docker-compose -f docker-compose.monitoring.yml logs -f grafana
```

## Установка Grafana

### 1. Доступ к Grafana

**URL:** `http://localhost:3001`

**Учетные данные по умолчанию:**

- Username: `admin`
- Password: `admin`

### 2. Настройка источника данных

**Шаги:**

1. Перейдите в **Configuration → Data Sources**
2. Нажмите **Add data source**
3. Выберите **Prometheus**
4. Заполните:
    - **URL:** `http://prometheus:9090` (для Docker) или `http://localhost:9090`
    - **Access:** Server (default)
5. Нажмите **Save & Test**

### 3. Создание Dashboard

**Ручное создание:**

1. Перейдите в **Dashboards → New Dashboard**
2. Нажмите **Add visualization**
3. Выберите источник данных **Prometheus**
4. Введите PromQL запрос
5. Настройте визуализацию

**Импорт готового Dashboard:**

1. Перейдите в **Dashboards → Import**
2. Введите ID dashboard или загрузите JSON
3. Выберите источник данных
4. Нажмите **Import**

## PromQL запросы

### 1. Базовые запросы

#### Общее количество запросов

```promql
sum(http_requests_total)
```

#### Запросы по методу

```promql
sum by (method) (http_requests_total)
```

#### Запросы по статусу

```promql
sum by (status) (http_requests_total)
```

#### Запросы по пути

```promql
sum by (path) (http_requests_total)
```

### 2. Rate запросы

#### Rate запросов в секунду

```promql
rate(http_requests_total[5m])
```

#### Rate по методу

```promql
sum by (method) (rate(http_requests_total[5m]))
```

### 3. Время отклика

#### Среднее время отклика

```promql
rate(http_request_duration_seconds_sum[5m]) / rate(http_request_duration_seconds_count[5m])
```

#### 95-й перцентиль времени отклика

```promql
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```

#### 99-й перцентиль времени отклика

```promql
histogram_quantile(0.99, rate(http_request_duration_seconds_bucket[5m]))
```

### 4. Ошибки

#### Количество ошибок (4xx, 5xx)

```promql
sum(rate(http_requests_total{status=~"4..|5.."}[5m]))
```

#### Процент ошибок

```promql
sum(rate(http_requests_total{status=~"4..|5.."}[5m])) / sum(rate(http_requests_total[5m])) * 100
```

### 5. Системные метрики

#### Использование памяти

```promql
ets_process_resident_memory_bytes
```

#### Использование CPU

```promql
rate(ets_process_cpu_seconds_total[5m])
```

#### Задержка event loop

```promql
ets_nodejs_eventloop_lag_seconds
```

#### Использование heap

```promql
ets_nodejs_heap_size_used_bytes / ets_nodejs_heap_size_total_bytes * 100
```

## Примеры Dashboard

### 1. HTTP метрики

**Панели:**

1. **Total Requests (Graph)**

    ```promql
    sum(rate(http_requests_total[5m]))
    ```

2. **Requests by Method (Pie Chart)**

    ```promql
    sum by (method) (rate(http_requests_total[5m]))
    ```

3. **Requests by Status (Bar Chart)**

    ```promql
    sum by (status) (rate(http_requests_total[5m]))
    ```

4. **Average Response Time (Graph)**

    ```promql
    rate(http_request_duration_seconds_sum[5m]) / rate(http_request_duration_seconds_count[5m])
    ```

5. **95th Percentile Response Time (Graph)**

    ```promql
    histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
    ```

6. **Error Rate (Graph)**

    ```promql
    sum(rate(http_requests_total{status=~"4..|5.."}[5m]))
    ```

7. **Top 10 Endpoints by Requests (Table)**
    ```promql
    topk(10, sum by (path) (rate(http_requests_total[5m])))
    ```

### 2. Системные метрики

**Панели:**

1. **Memory Usage (Graph)**

    ```promql
    ets_process_resident_memory_bytes / 1024 / 1024
    ```

2. **CPU Usage (Graph)**

    ```promql
    rate(ets_process_cpu_seconds_total[5m]) * 100
    ```

3. **Event Loop Lag (Graph)**

    ```promql
    ets_nodejs_eventloop_lag_seconds
    ```

4. **Heap Usage (Graph)**

    ```promql
    ets_nodejs_heap_size_used_bytes / 1024 / 1024
    ```

5. **Active Handles (Graph)**

    ```promql
    ets_nodejs_active_handles
    ```

6. **Active Requests (Graph)**
    ```promql
    ets_nodejs_active_requests
    ```

## Алерты (Alerting)

### 1. Создание правил алертов

**Создайте `prometheus/rules/alerts.yml`:**

```yaml
groups:
    - name: ets_backend_alerts
      interval: 30s
      rules:
          # Высокий процент ошибок
          - alert: HighErrorRate
            expr: |
                sum(rate(http_requests_total{status=~"4..|5.."}[5m])) 
                / 
                sum(rate(http_requests_total[5m])) 
                > 0.05
            for: 5m
            labels:
                severity: warning
            annotations:
                summary: 'High error rate detected'
                description: 'Error rate is above 5% for 5 minutes'

          # Высокое время отклика
          - alert: HighResponseTime
            expr: |
                histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) 
                > 1
            for: 5m
            labels:
                severity: warning
            annotations:
                summary: 'High response time detected'
                description: '95th percentile response time is above 1 second'

          # Высокое использование памяти
          - alert: HighMemoryUsage
            expr: |
                ets_process_resident_memory_bytes / 1024 / 1024 / 1024 
                > 2
            for: 5m
            labels:
                severity: warning
            annotations:
                summary: 'High memory usage detected'
                description: 'Memory usage is above 2GB'

          # Высокая задержка event loop
          - alert: HighEventLoopLag
            expr: |
                ets_nodejs_eventloop_lag_seconds 
                > 0.5
            for: 5m
            labels:
                severity: warning
            annotations:
                summary: 'High event loop lag detected'
                description: 'Event loop lag is above 500ms'

          # Нет метрик (приложение упало)
          - alert: NoMetrics
            expr: |
                up{job="ets-backend"} == 0
            for: 1m
            labels:
                severity: critical
            annotations:
                summary: 'Backend is down'
                description: 'No metrics received from backend for 1 minute'
```

### 2. Настройка Alertmanager

**Создайте `docker-compose.monitoring.yml` с Alertmanager:**

```yaml
alertmanager:
    image: prom/alertmanager:latest
    container_name: ets-alertmanager
    ports:
        - '9093:9093'
    volumes:
        - ./alertmanager/alertmanager.yml:/etc/alertmanager/alertmanager.yml
    command:
        - '--config.file=/etc/alertmanager/alertmanager.yml'
    networks:
        - monitoring
```

**Создайте `alertmanager/alertmanager.yml`:**

```yaml
route:
    group_by: ['alertname']
    group_wait: 10s
    group_interval: 10s
    repeat_interval: 1h
    receiver: 'web.hook'

receivers:
    - name: 'web.hook'
      webhook_configs:
          - url: 'http://your-webhook-url/alert'
```

### 3. Настройка в Prometheus

**Обновите `prometheus/prometheus.yml`:**

```yaml
alerting:
    alertmanagers:
        - static_configs:
              - targets:
                    - 'alertmanager:9093'
```

## Интеграция с Kubernetes

### 1. ServiceMonitor (Prometheus Operator)

**Создайте `k8s/prometheus-servicemonitor.yaml`:**

```yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
    name: ets-backend
    labels:
        app: ets-backend
spec:
    selector:
        matchLabels:
            app: ets-backend
    endpoints:
        - port: http
          path: /metrics
          interval: 15s
```

### 2. Аннотации для Deployment

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
    name: ets-backend
spec:
    template:
        metadata:
            annotations:
                prometheus.io/scrape: 'true'
                prometheus.io/port: '3000'
                prometheus.io/path: '/metrics'
                prometheus.io/scheme: 'http'
```

## Использование в коде

### 1. Добавление кастомных метрик

**Создайте метрику:**

```typescript
// apps/back/src/app/prometheus/custom-metrics.ts
import { Counter, Histogram, Gauge, register } from 'prom-client';

// Counter - счетчик
export const ordersCreatedTotal = new Counter({
	name: 'ets_orders_created_total',
	help: 'Total number of orders created',
	labelNames: ['status'],
});

// Histogram - гистограмма
export const orderProcessingDuration = new Histogram({
	name: 'ets_order_processing_duration_seconds',
	help: 'Order processing duration in seconds',
	labelNames: ['order_type'],
	buckets: [0.1, 0.5, 1, 2, 5, 10],
});

// Gauge - значение
export const activeOrders = new Gauge({
	name: 'ets_active_orders',
	help: 'Number of active orders',
});
```

**Использование в сервисе:**

```typescript
// apps/back/src/app/api/orders/order.service.ts
import {
	ordersCreatedTotal,
	orderProcessingDuration,
	activeOrders,
} from '../prometheus/custom-metrics';

@Injectable()
export class OrderService {
	async createOrder(data: CreateOrderData): Promise<Order> {
		const start = Date.now();

		try {
			const order = await this.orderRepository.create(data);

			// Увеличиваем счетчик
			ordersCreatedTotal.labels('success').inc();

			// Увеличиваем gauge
			activeOrders.inc();

			// Записываем время обработки
			const duration = (Date.now() - start) / 1000;
			orderProcessingDuration.labels(data.type).observe(duration);

			return order;
		} catch (error) {
			ordersCreatedTotal.labels('error').inc();
			throw error;
		}
	}
}
```

### 2. Экспорт метрик

**Метрики автоматически экспортируются через `/metrics` endpoint**

**Проверка:**

```bash
curl http://localhost:3000/metrics | grep ets_orders
```

## Best Practices

### 1. Нормализация путей

**Уже реализовано в PrometheusMiddleware:**

```typescript
private normalizePath(path: string): string {
	return path
		.replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '/:uuid')
		.replace(/\/[0-9]+/g, '/:id')
		.replace(/\/[0-9a-f]{24}/gi, '/:objectId');
}
```

**Результат:**

- `/api/users/123` → `/api/users/:id`
- `/api/users/456` → `/api/users/:id`
- Группировка похожих эндпоинтов

### 2. Лейблы

**Хорошие практики:**

- Используйте ограниченное количество лейблов
- Не используйте высококардинальные лейблы (user_id, session_id)
- Группируйте похожие значения

**Плохо:**

```typescript
httpRequestsTotal.labels(method, path, userId, sessionId, ip).inc();
```

**Хорошо:**

```typescript
httpRequestsTotal.labels(method, path, status).inc();
```

### 3. Retention

**Настройка хранения данных:**

```yaml
# prometheus/prometheus.yml
storage:
    tsdb:
        retention.time: 30d # Хранить 30 дней
        retention.size: 50GB # Или до 50GB
```

### 4. Мониторинг Prometheus

**Мониторинг самого Prometheus:**

```yaml
scrape_configs:
    - job_name: 'prometheus'
      static_configs:
          - targets: ['localhost:9090']
```

## Troubleshooting

### 1. Метрики не собираются

**Проверка:**

```bash
# Проверка эндпоинта
curl http://localhost:3000/metrics

# Проверка Prometheus
curl http://localhost:9090/api/v1/targets
```

### 2. Метрики не отображаются в Grafana

**Проверка:**

1. Источник данных настроен правильно
2. Prometheus собирает метрики
3. PromQL запрос правильный
4. Временной диапазон выбран правильно

### 3. Высокое использование памяти

**Решение:**

- Уменьшите retention time
- Уменьшите scrape interval
- Используйте remote storage (Thanos, Cortex)

## Полезные ссылки

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Documentation](https://grafana.com/docs/)
- [PromQL Guide](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [prom-client Documentation](https://github.com/siimon/prom-client)

## Заключение

Prometheus + Grafana обеспечивают:

1. **Мониторинг производительности** - отслеживание метрик в реальном времени
2. **Диагностика проблем** - выявление узких мест и ошибок
3. **Алертинг** - уведомления о проблемах
4. **Анализ трендов** - понимание поведения системы

**Основные компоненты:**

- `/metrics` endpoint - экспорт метрик
- Prometheus - сбор и хранение
- Grafana - визуализация
- Alertmanager - уведомления

**Следующие шаги:**

1. Настройте Prometheus и Grafana
2. Создайте базовые dashboards
3. Настройте алерты
4. Добавьте кастомные метрики для бизнес-логики


