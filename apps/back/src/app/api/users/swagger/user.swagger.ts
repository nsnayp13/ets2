import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

export const UserSwagger = {
	controller: () => applyDecorators(ApiTags('users')),

	users: () =>
		applyDecorators(
			ApiOperation({ summary: 'Получить всех сотрудников' }),
			ApiResponse({
				status: 200,
				description: 'Список сотрудников',
				schema: {
					type: 'array',
					items: {
						type: 'object',
						properties: {
							id: { type: 'number' },
							name: { type: 'string' },
							lastName: { type: 'string' },
							email: { type: 'string' },
							department: {
								type: 'object',
								properties: {
									id: { type: 'number' },
									name: { type: 'string' },
								},
							},
						},
					},
				},
			}),
		),

	user: () =>
		applyDecorators(
			ApiOperation({ summary: 'Получить сотрудника по ID' }),
			ApiParam({
				name: 'id',
				type: Number,
				description: 'ID пользователя',
			}),
			ApiResponse({
				status: 200,
				description: 'Данные сотрудника',
				schema: {
					type: 'object',
					properties: {
						id: { type: 'number' },
						name: { type: 'string' },
						lastName: { type: 'string' },
						email: { type: 'string' },
						department: {
							type: 'object',
							properties: {
								id: { type: 'number' },
								name: { type: 'string' },
							},
						},
					},
				},
			}),
		),

	userCreate: () =>
		applyDecorators(
			ApiOperation({ summary: 'Создать нового сотрудника' }),
			ApiResponse({
				status: 201,
				description: 'Сотрудник успешно создан',
				schema: {
					type: 'object',
					properties: {
						id: { type: 'number' },
						name: { type: 'string' },
						lastName: { type: 'string' },
						email: { type: 'string' },
					},
				},
			}),
		),
};
