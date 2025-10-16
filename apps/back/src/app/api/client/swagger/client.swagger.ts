import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

export const ClientSwagger = {
	controller: () => applyDecorators(ApiTags('Client')),

	reportResponsible: () =>
		applyDecorators(
			ApiOperation({ summary: 'Отчет по ответственным менеджерам' }),
			ApiQuery({
				name: 'period',
				example: '2025-02-01',
				required: false,
				type: Date,
				description: 'Первое число месяца',
			}),
			ApiResponse({
				status: 200,
				description:
					'Основные показатели менеджеров помесячно. В ответе клиенты: "Новые" (New) - клиенты за которых сотрудник стал ответственнен с 1 числа текущего месяца на текущий момент. "Старые" (FDM) - клиенты за которых сотрудник был ответственнен на 1 число текущего месяца. "Текущие" (Now) - клиенты за которых сотрудник ответственнен на текущий момент. Данные закешированы на 1 час',
				schema: {
					type: 'array',
					items: {
						type: 'object',
						properties: {
							userId: { type: 'number' },
							userName: { type: 'string' },
							newClients: { type: 'number' },
							oldClients: { type: 'number' },
							currentClients: { type: 'number' },
						},
					},
				},
			}),
		),

	updateClientReport: () =>
		applyDecorators(
			ApiOperation({ summary: 'Обновить плановые показатели' }),
			ApiResponse({
				status: 200,
				description: 'Плановые показатели успешно обновлены',
				schema: {
					type: 'object',
					properties: {
						id: { type: 'number' },
						plannedNew: { type: 'number' },
						plannedOld: { type: 'number' },
					},
				},
			}),
		),

	filter: () =>
		applyDecorators(
			ApiOperation({ summary: 'Фильтрация клиентов' }),
			ApiResponse({
				status: 200,
				description: 'Отфильтрованный список клиентов',
				schema: {
					type: 'object',
					additionalProperties: true,
				},
			}),
		),
};
