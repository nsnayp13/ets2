import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags, ApiBearerAuth } from '@nestjs/swagger';

export const TelegramSwagger = {
	controller: () => applyDecorators(ApiTags('telegram'), ApiBearerAuth()),

	sendMessage: () =>
		applyDecorators(
			ApiOperation({
				summary: 'Отправить сообщения пользователям',
				description:
					'Добавляет задачи в Bull очередь для отправки сообщений через Telegram',
			}),
			ApiResponse({
				status: 201,
				description: 'Сообщения успешно добавлены в очередь',
				schema: {
					type: 'object',
					properties: {
						message: {
							type: 'string',
							example: 'Successfully queued 3 messages',
						},
						queuedJobs: {
							type: 'number',
							example: 3,
						},
					},
				},
			}),
		),
};
