/**
 * Периоды времени (чистый TS, без зависимостей от NestJS)
 */
export enum Period {
    // Существующие значения из бэкенда (НЕ ИЗМЕНЯТЬ!)
    LAST_24H = 'LAST_24H',
    TODAY = 'TODAY',
    YESTERDAY = 'YESTERDAY',
    THIS_MONTH = 'THIS_MONTH',
    PREV_MONTH = 'PREV_MONTH',
    THIS_YEAR = 'THIS_YEAR',

    // Новые значения для фронтенда
    THIS_WEEK = 'THIS_WEEK',
    PREV_WEEK = 'PREV_WEEK',
    PREV_YEAR = 'PREV_YEAR',
}

export interface PeriodOption {
    type: Period;
    label: string;
}

export const PERIOD_OPTIONS: PeriodOption[] = [
    { type: Period.TODAY, label: 'Сегодня' },
    { type: Period.YESTERDAY, label: 'Вчера' },
    { type: Period.THIS_WEEK, label: 'Эта неделя' },
    { type: Period.PREV_WEEK, label: 'Прошлая неделя' },
    { type: Period.THIS_MONTH, label: 'Этот месяц' },
    { type: Period.PREV_MONTH, label: 'Прошлый месяц' },
    { type: Period.THIS_YEAR, label: 'Этот год' },
    { type: Period.PREV_YEAR, label: 'Прошлый год' },
];
