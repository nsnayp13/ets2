import { applyDecorators } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

export const Ka1cSwagger = {
	controller: () => applyDecorators(ApiTags('1C')),

	address: () =>
		applyDecorators(
			ApiBearerAuth(),
			ApiOperation({ summary: 'Поиск адресов клиентов по коду контрагента' }),
			ApiParam({
				name: 'uid1c',
				type: String,
				description: 'uuid 1c контрагента',
			}),
			ApiResponse({
				status: 200,
				description: 'Список адресов клиента',
				type: String,
				isArray: true,
			}),
		),

	phone: () =>
		applyDecorators(
			ApiBearerAuth(),
			ApiOperation({ summary: 'Поиск номеров телефонов клиентов по коду контрагента' }),
			ApiParam({
				name: 'uid1c',
				type: String,
				description: 'uuid 1c контрагента',
			}),
			ApiResponse({
				status: 200,
				description: 'Список контактов с телефонами',
				type: String,
				isArray: true,
			}),
		),
};
