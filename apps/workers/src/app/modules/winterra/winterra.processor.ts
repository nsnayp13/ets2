import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { WINTERRA_JOBS, BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { CallEntity, WinterraAIService } from '@ets/service';

@Processor(BULL_QUEUES.WINTERRA)
export class WinterraProcessor extends WorkerHost {
	private logger = new Logger(WinterraProcessor.name);

	constructor(
		private em: EntityManager,
		private winterraAIService: WinterraAIService,
	) {
		super();
	}

	@CreateRequestContext()
	async process(job: Job): Promise<any> {
		this.logger.debug('=== WinterraProcessor: job data ===', {
			name: job.name,
			data: job.data,
		});

		// Обработка задачи на получение транскрибации
		if (job.name === WINTERRA_JOBS.FETCH_WINTERRA_TRANSCRIPT) {
			return await this.fetchWinterraTranscript(job.data);
		}
	}

	/**
	 * Получает транскрибацию от WinterraAI и сохраняет в call.transcribe
	 */
	@CreateRequestContext()
	private async fetchWinterraTranscript(data: { callId: string; taskId: string }): Promise<void> {
		const { callId, taskId } = data;

		try {
			this.logger.log(`Получение транскрибации для звонка ${callId}, taskId: ${taskId}`);

			const taskResponse = await this.winterraAIService.getTask(taskId);

			if (!taskResponse.success || !taskResponse.data) {
				this.logger.warn(
					`Неуспешный ответ от WinterraAI для задачи ${taskId}:`,
					taskResponse,
				);
				return;
			}

			const transcript = taskResponse.data.result?.transcript;

			if (!transcript) {
				this.logger.warn(
					`Транскрибация не найдена в ответе для задачи ${taskId}. Статус: ${taskResponse.data.status}`,
				);
				return;
			}

			const call = await this.em.getRepository(CallEntity).findOne({ id: callId });

			if (!call) {
				this.logger.warn(`Звонок ${callId} не найден`);
				return;
			}

			call.transcribe = transcript;
			await this.em.persistAndFlush(call);

			this.logger.log(
				`Транскрибация успешно сохранена для звонка ${callId}, длина: ${transcript.length} символов`,
			);
		} catch (error) {
			this.logger.error(
				`Ошибка получения транскрибации для звонка ${callId}, taskId: ${taskId}:`,
				error,
			);
			throw error;
		}
	}
}
