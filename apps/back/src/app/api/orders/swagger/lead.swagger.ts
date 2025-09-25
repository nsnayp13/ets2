import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

export const LeadSwagger = {
	controller: () => applyDecorators(ApiTags('Lead')),

	create: () => applyDecorators(ApiOperation({ summary: 'Создать лид' })),

	findAll: () => applyDecorators(ApiOperation({ summary: 'Получить все лиды' })),

	findOne: () => applyDecorators(ApiOperation({ summary: 'Получить лид по ID' })),

	update: () => applyDecorators(ApiOperation({ summary: 'Обновить лид' })),

	remove: () => applyDecorators(ApiOperation({ summary: 'Удалить лид' })),
};
