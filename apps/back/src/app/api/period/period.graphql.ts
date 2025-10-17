import { registerEnumType } from '@nestjs/graphql';
import { Period } from '@ets/types/period';

// Регистрируем enum для GraphQL (только для бэкенда)
registerEnumType(Period, {
	name: 'Period',
	description: 'Периоды времени для фильтрации данных',
	valuesMap: {
		LAST_24H: { description: 'Последние 24 часа' },
		TODAY: { description: 'Сегодня' },
		YESTERDAY: { description: 'Вчера' },
		THIS_MONTH: { description: 'Этот месяц' },
		PREV_MONTH: { description: 'Прошлый месяц' },
		THIS_YEAR: { description: 'Этот год' },
		THIS_WEEK: { description: 'Эта неделя' },
		PREV_WEEK: { description: 'Прошлая неделя' },
		PREV_YEAR: { description: 'Прошлый год' },
	},
});
