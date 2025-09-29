import { applyDecorators } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

export const LoyaltySwagger = {
	controller: () => applyDecorators(ApiTags('Loyalty')),

	reportStat: () =>
		applyDecorators(
			ApiOperation({
				summary: 'Статистика по остаткам и заказам сувенирки за последние полгода',
			}),
			ApiResponse({
				status: 200,
				description: 'Статистика получена',
				schema: {
					type: 'array',
					items: {
						type: 'object',
						properties: {
							period: { type: 'string' },
							totalOrders: { type: 'number' },
							totalAmount: { type: 'number' },
							remainingStock: { type: 'number' },
						},
					},
				},
			}),
		),

	productWirksam: () =>
		applyDecorators(
			ApiBearerAuth(),
			ApiOperation({ summary: 'Получение продуктов Wirksam для клиента' }),
			ApiResponse({
				status: 200,
				description: 'Продукты Wirksam получены',
				schema: {
					type: 'array',
					items: {
						type: 'object',
						properties: {
							id: { type: 'number' },
							name: { type: 'string' },
							price: { type: 'number' },
							available: { type: 'boolean' },
						},
					},
				},
			}),
		),
};
