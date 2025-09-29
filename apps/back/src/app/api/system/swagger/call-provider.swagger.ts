import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

export const CallProviderSwagger = {
	controller: () => applyDecorators(ApiTags('call-provider')),

	findAll: () =>
		applyDecorators(
			ApiOperation({ summary: 'Получить всех провайдеров звонков' }),
			ApiResponse({
				status: 200,
				description: 'Список провайдеров звонков',
				schema: {
					type: 'array',
					items: {
						type: 'object',
						properties: {
							id: { type: 'number' },
							name: { type: 'string' },
						},
					},
				},
			}),
		),
};
