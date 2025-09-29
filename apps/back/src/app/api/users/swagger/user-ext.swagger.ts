import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

export const UserExtSwagger = {
	controller: () => applyDecorators(ApiTags('UserExt')),

	create: () =>
		applyDecorators(
			ApiOperation({ summary: 'Создать ext сотрудника' }),
			ApiResponse({
				status: 201,
				description: 'Ext сотрудник успешно создан',
				schema: {
					type: 'object',
					properties: {
						id: { type: 'number' },
						userId: { type: 'number' },
						extData: { type: 'object' },
					},
				},
			}),
		),

	findAll: () =>
		applyDecorators(
			ApiOperation({ summary: 'Получить всех ext сотрудников' }),
			ApiResponse({
				status: 200,
				description: 'Список ext сотрудников',
				schema: {
					type: 'array',
					items: {
						type: 'object',
						properties: {
							id: { type: 'number' },
							userId: { type: 'number' },
							extData: { type: 'object' },
						},
					},
				},
			}),
		),

	findOne: () =>
		applyDecorators(
			ApiOperation({ summary: 'Получить ext сотрудника по ID' }),
			ApiParam({
				name: 'id',
				type: Number,
				description: 'ID пользователя',
			}),
			ApiResponse({
				status: 200,
				description: 'Данные ext сотрудника',
				schema: {
					type: 'object',
					properties: {
						id: { type: 'number' },
						userId: { type: 'number' },
						extData: { type: 'object' },
					},
				},
			}),
		),

	update: () =>
		applyDecorators(
			ApiOperation({ summary: 'Обновить ext сотрудника' }),
			ApiParam({
				name: 'id',
				type: Number,
				description: 'ID пользователя',
			}),
			ApiResponse({
				status: 201,
				description: 'Ext сотрудник успешно обновлен',
				schema: {
					type: 'object',
					properties: {
						id: { type: 'number' },
						userId: { type: 'number' },
						extData: { type: 'object' },
					},
				},
			}),
		),

	delete: () =>
		applyDecorators(
			ApiOperation({ summary: 'Удалить ext сотрудника' }),
			ApiParam({
				name: 'id',
				type: Number,
				description: 'ID пользователя',
			}),
			ApiResponse({
				status: 201,
				description: 'Ext сотрудник успешно удален',
				schema: {
					type: 'boolean',
				},
			}),
		),
};
