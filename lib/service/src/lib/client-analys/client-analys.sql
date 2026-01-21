-- SQL запрос для создания таблицы client_analys
-- Схема: public

CREATE TABLE IF NOT EXISTS public.client_analys (
    id BIGSERIAL PRIMARY KEY,
    client_id BIGINT NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending',
    result JSONB NULL,
    scope INTEGER NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NULL,
    
    -- Внешний ключ на таблицу клиентов (company_department в схеме cstmr)
    CONSTRAINT fk_client_analys_client 
        FOREIGN KEY (client_id) 
        REFERENCES cstmr.company_department(id) 
        ON DELETE CASCADE
);

-- Индекс для быстрого поиска по client_id
CREATE INDEX IF NOT EXISTS idx_client_analys_client_id ON public.client_analys(client_id);

-- Индекс для быстрого поиска по status
CREATE INDEX IF NOT EXISTS idx_client_analys_status ON public.client_analys(status);

-- Индекс для сортировки по дате создания (DESC)
CREATE INDEX IF NOT EXISTS idx_client_analys_created_at ON public.client_analys(created_at DESC);

-- Комментарии к таблице и полям
COMMENT ON TABLE public.client_analys IS 'Таблица для хранения анализов взаимодействия с клиентами через ИИ';
COMMENT ON COLUMN public.client_analys.id IS 'Уникальный идентификатор анализа';
COMMENT ON COLUMN public.client_analys.client_id IS 'ID клиента (ссылка на cstmr.company_department)';
COMMENT ON COLUMN public.client_analys.status IS 'Статус анализа: pending, processing, completed, failed';
COMMENT ON COLUMN public.client_analys.result IS 'Результат анализа в формате JSON (анализ, количество событий и т.д.)';
COMMENT ON COLUMN public.client_analys.scope IS 'Оценка по 12-балльной шкале';
COMMENT ON COLUMN public.client_analys.created_at IS 'Дата и время создания записи';
COMMENT ON COLUMN public.client_analys.updated_at IS 'Дата и время последнего обновления записи';

