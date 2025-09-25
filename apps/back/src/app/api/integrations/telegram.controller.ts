import { Body, Controller, Post, Logger, UseGuards } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { BULL_JOBS_TELEGRAM, BULL_QUEUES } from '@ets/config';
import { SendTelegramMessageDto } from './dto/send-telegram-message.dto';
import { AuthGuard } from '../../guards/auth.guard';
import { TelegramSwagger } from './swagger/telegram.swagger';

export interface TelegramMessage {
	userId: number;
	content: string;
}

@TelegramSwagger.controller()
@Controller('telegram')
@UseGuards(AuthGuard)
export class TelegramController {
	private readonly logger = new Logger(TelegramController.name);

	constructor(
		@InjectQueue(BULL_QUEUES.TELEGRAM)
		private readonly telegramQueue: Queue,
	) {}

	@Post('send-message')
	@TelegramSwagger.sendMessage()
	async sendMessage(@Body() sendMessageDto: SendTelegramMessageDto): Promise<{
		message: string;
		queuedJobs: number;
	}> {
		const { userIds, content } = sendMessageDto;

		this.logger.log(`Adding ${userIds.length} jobs to telegram queue`);

		try {
			// Создаем отдельную задачу для каждого userId
			const jobs = await Promise.all(
				userIds.map(userId => {
					const telegramMessage: TelegramMessage = {
						userId,
						content,
					};

					return this.telegramQueue.add(
						BULL_JOBS_TELEGRAM.USER_NOTIFICATION,
						telegramMessage,
						{
							removeOnComplete: 100,
							removeOnFail: 50,
						},
					);
				}),
			);

			this.logger.log(`Successfully queued ${jobs.length} jobs`);

			return {
				message: `Successfully queued ${jobs.length} messages`,
				queuedJobs: jobs.length,
			};
		} catch (error) {
			this.logger.error('Error adding jobs to queue:', error);
			throw error;
		}
	}
}
