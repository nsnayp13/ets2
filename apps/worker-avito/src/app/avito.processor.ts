import { InjectQueue, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import { AvitoService } from '@ets/service';
import { Cron, CronExpression } from '@nestjs/schedule';

@Processor(BULL_QUEUES.AVITO)
export class AvitoProcessor extends WorkerHost {
	private logger = new Logger(AvitoProcessor.name);

	constructor(
		private em: EntityManager,
		private avitoService: AvitoService,
		@InjectQueue(BULL_QUEUES.AVITO) private avitoQ: Queue,
	) {
		super();
	}

	@Cron(CronExpression.EVERY_DAY_AT_9AM)
	addJob() {
		//this.avitoQ.add('makeFile', {});
	}

	@CreateRequestContext()
	async process(_job: Job): Promise<any> {
		//	try {
		this.logger.log('Начинаем обработку Avito файла');

		// Очищаем EntityManager перед началом работы
		this.em.clear();

		const result = await this.avitoService.makeFile();
		this.logger.log(`Файл создан. `);
		this.logger.log('Просим Avito загрузить файл');
		await this.avitoService.loadFile();

		this.logger.log(`Обработка завершена. `);

		return result;
		// } catch (error) {
		// 	this.logger.error('Ошибка при обработке Avito файла:', error);
		// 	throw error;
		// } finally {
		// 	// Очищаем EntityManager после завершения
		// 	this.em.clear();
		// }
	}
}
