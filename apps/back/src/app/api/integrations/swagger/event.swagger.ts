import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

export const EventSwagger = {
	controller: () => applyDecorators(ApiTags('events')),

	catch: () =>
		applyDecorators(
			ApiOperation({ summary: 'Обработать событие' }),
			ApiResponse({
				status: 201,
				description: 'Событие успешно обработано',
			}),
			ApiResponse({
				status: 400,
				description: 'Ошибка валидации данных',
			}),
		),

	megafon: () =>
		applyDecorators(
			ApiOperation({ summary: 'Обработать событие от Мегафон' }),
			ApiResponse({
				status: 200,
				description: 'Событие обработано',
			}),
			ApiResponse({
				status: 204,
				description: 'Событие проигнорировано',
			}),
		),

	asterisk: () =>
		applyDecorators(
			ApiOperation({ summary: 'Обработать событие от Asterisk' }),
			ApiResponse({
				status: 200,
				description: 'Событие обработано',
			}),
		),
};
