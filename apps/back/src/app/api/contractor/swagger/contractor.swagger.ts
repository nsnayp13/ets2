import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

export const ContractorSwagger = {
	controller: () => applyDecorators(ApiTags('Contractor')),

	filter: () =>
		applyDecorators(
			ApiOperation({ summary: 'Фильтрация контрагентов' }),
			ApiResponse({
				status: 200,
				description: 'Отфильтрованный список контрагентов',
				schema: {
					type: 'object',
					additionalProperties: true,
				},
			}),
		),
};
