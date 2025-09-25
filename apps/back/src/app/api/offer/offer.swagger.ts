import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

export const OfferSwagger = {
	controller: () => applyDecorators(ApiTags('offer')),

	filter: () =>
		applyDecorators(
			ApiOperation({ summary: 'Поиск предложений по фильтру' }),
			ApiResponse({
				status: 201,
				description: 'Список найденных предложений',
				schema: {
					type: 'array',
					items: {
						type: 'object',
						properties: {
							id: { type: 'number' },
							name: { type: 'string' },
							price: { type: 'number' },
							rest: { type: 'number' },
							product: {
								type: 'object',
								properties: {
									id: { type: 'number' },
									oem: { type: 'string' },
									brand: { type: 'string' },
								},
							},
						},
					},
				},
			}),
		),
};
