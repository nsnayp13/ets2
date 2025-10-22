import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserEntity, BitrixService } from '@ets/service';

@Processor('BITRIX')
export class BitrixProcessor extends WorkerHost {
	private logger = new Logger(BitrixProcessor.name);

	constructor(
		private em: EntityManager,
		private bitrixService: BitrixService,
	) {
		super();
	}

	async process(job: Job): Promise<any> {
		this.logger.debug(`Processing Bitrix24 job: ${job.name}`);

		switch (job.name) {
			case 'syncUserByEmail':
				return await this.syncUserByEmail(job.data);
			default:
				this.logger.warn(`Unknown job name: ${job.name}`);
				return null;
		}
	}

	/**
	 * Синхронизирует конкретного пользователя по email с Bitrix24
	 */
	private async syncUserByEmail(data: { userId: number; email: string }): Promise<void> {
		const { userId, email } = data;

		try {
			this.logger.log(`Syncing user ${userId} with email ${email}`);

			// Получаем пользователя из локальной БД
			const user = await this.em.getRepository(UserEntity).findOne({ id: userId });
			if (!user) {
				this.logger.warn(`User ${userId} not found in local database`);
				return;
			}

			// Проверяем, есть ли уже bitrixId
			if (user.bitrixId) {
				this.logger.debug(`User ${userId} already has bitrixId ${user.bitrixId}, skipping`);
				return;
			}

			// Ищем пользователя в Bitrix24 по email
			const bitrixUser = await this.bitrixService.getUserByEmail(email);
			if (!bitrixUser) {
				this.logger.log(`User with email ${email} not found in Bitrix24`);
				return;
			}

			// Обновляем bitrixId в локальной БД
			user.bitrixId = bitrixUser.id;
			await this.em.persistAndFlush(user);

			this.logger.log(
				`Successfully synced user ${user.id} (email: ${email}) with Bitrix24 ID ${bitrixUser.id}`,
			);
		} catch (error) {
			this.logger.error(`Error syncing user by email ${email}:`, error);
			throw error;
		}
	}
}
