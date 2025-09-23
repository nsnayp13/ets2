import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

export const RealizationSwagger = {
	controller: () => applyDecorators(ApiTags('Realization')),

	filter: () =>
		applyDecorators(
			ApiOperation({ summary: 'Фильтрация реализаций' }),
			ApiResponse({
				status: 200,
				description: 'Отфильтрованный список реализаций',
				schema: {
					type: 'object',
					additionalProperties: true,
				},
			}),
		),

	summary: () =>
		applyDecorators(
			ApiOperation({ summary: 'Сводка по реализациям' }),
			ApiResponse({
				status: 200,
				description: 'Сводная информация по реализациям',
				schema: {
					type: 'object',
					additionalProperties: true,
				},
			}),
		),
};
