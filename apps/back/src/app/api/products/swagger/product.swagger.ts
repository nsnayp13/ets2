import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

export const ProductSwagger = {
	controller: () => applyDecorators(ApiTags('product')),

	findUnsaled: () =>
		applyDecorators(
			ApiOperation({ summary: 'Найти непроданные товары' }),
			ApiResponse({
				status: 200,
				description: 'Список непроданных товаров с аналитикой',
				schema: {
					type: 'array',
					items: {
						type: 'object',
						properties: {
							userId: { type: 'number' },
							fullName: { type: 'string' },
							calls: {
								type: 'array',
								items: {
									type: 'object',
									properties: {
										id: { type: 'number' },
										dateCreate: { type: 'string', format: 'date-time' },
										client: { type: 'number' },
										company: { type: 'number' },
										incoming: { type: 'boolean' },
									},
								},
							},
							reals: {
								type: 'array',
								items: {
									type: 'object',
									properties: {
										id: { type: 'number' },
										dateCreate: { type: 'string', format: 'date-time' },
										sum: { type: 'number' },
										client: { type: 'number' },
										company: { type: 'number' },
									},
								},
							},
							clientsSaleTotal: { type: 'number' },
							clientCalledTotal: { type: 'number' },
							clientCalledOutgoingTotal: { type: 'number' },
							clientCalledOutgoingToSaleTotal: { type: 'number' },
							clientsCallToSaleTotal: { type: 'number' },
							clientsSaleWithoutCalls: { type: 'number' },
						},
					},
				},
			}),
		),

	findByArticle: () =>
		applyDecorators(
			ApiOperation({ summary: 'Поиск товаров по артикулу' }),
			ApiParam({
				name: 'article',
				type: String,
				description: 'Артикул товара (oem)',
			}),
			ApiResponse({
				status: 200,
				description: 'Список товаров с ценами и остатками',
				schema: {
					type: 'array',
					items: {
						type: 'object',
						properties: {
							id: { type: 'number' },
							productId: { type: 'number' },
							name: { type: 'string' },
							brand: { type: 'string' },
							crossGroupId: { type: 'number' },
							price: { type: 'number' },
							priceCalculated: { type: 'number' },
							srok: { type: 'number' },
							rest: { type: 'number' },
							priceListId: { type: 'number' },
						},
					},
				},
			}),
		),
};
