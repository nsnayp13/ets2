import { Injectable, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserEntity, UserExtEntity, CallProviderEntity, BitrixService } from '@ets/service';
import { CreateRequestContext } from '@mikro-orm/core';
import { BitrixPhoneUtils } from '../utils/bitrix-phone.utils';

/**
 * Сервис для синхронизации пользователей с Bitrix24
 */
@Injectable()
export class BitrixUserSyncService {
	private readonly logger = new Logger(BitrixUserSyncService.name);

	constructor(
		private readonly em: EntityManager,
		private readonly bitrixService: BitrixService,
		private readonly phoneUtils: BitrixPhoneUtils,
	) {}

	/**
	 * Синхронизирует всех пользователей с Bitrix24
	 * Обновляет phoneWork и перепривязывает ext
	 */
	@CreateRequestContext()
	async syncUsers(_data: any): Promise<void> {
		try {
			this.logger.log('Starting Bitrix24 users sync...');

			const users = await this.em.getRepository(UserEntity).find({
				email: { $ne: null },
				active: true,
			});

			this.logger.log(`Found ${users.length} users to sync`);

			if (users.length === 0) {
				return;
			}

			const provider3 = await this.em.getRepository(CallProviderEntity).findOne(3);
			if (!provider3) {
				this.logger.error('Provider with id=3 not found');
				return;
			}

			let syncedCount = 0;
			let skippedCount = 0;
			let errorCount = 0;
			let phoneUpdatedCount = 0;
			let extReassignedCount = 0;

			for (const user of users) {
				try {
					let bitrixUser;
					if (user.bitrixId) {
						bitrixUser = await this.bitrixService.getUserById(String(user.bitrixId));
					} else {
						bitrixUser = await this.bitrixService.getUserByEmail(user.email);
						if (bitrixUser) {
							user.bitrixId = Number(bitrixUser.id);
						}
					}

					if (!bitrixUser) {
						this.logger.log(`User ${user.email} not found in Bitrix24`);
						skippedCount++;
						continue;
					}

					// Обновляем phoneWork
					if (bitrixUser.phoneWork) {
						const formattedPhone = this.phoneUtils.formatPhoneNumber(
							bitrixUser.phoneWork,
						);
						user.phoneWork = formattedPhone;
						phoneUpdatedCount++;
					}

					// Перепривязываем ext
					if (bitrixUser.phoneInner) {
						const phoneInner = bitrixUser.phoneInner.trim();
						const existingExt = await this.em
							.getRepository(UserExtEntity)
							.findOne(
								{ ext: phoneInner, provider: provider3 },
								{ populate: ['user'] },
							);

						if (existingExt && existingExt.user.id !== user.id) {
							existingExt.user = user;
							await this.em.persist(existingExt);
							extReassignedCount++;
						} else if (!existingExt) {
							const newExt = this.em.create(UserExtEntity, {
								user: user,
								provider: provider3,
								ext: phoneInner,
							});
							await this.em.persist(newExt);
						}
					}

					await this.em.persistAndFlush(user);
					syncedCount++;
				} catch (error) {
					this.logger.error(`Error syncing user ${user.email}:`, error);
					errorCount++;
				}
			}

			this.logger.log(
				`Sync completed. Synced: ${syncedCount}, Skipped: ${skippedCount}, Errors: ${errorCount}, Phones updated: ${phoneUpdatedCount}, Exts reassigned: ${extReassignedCount}`,
			);
		} catch (error) {
			this.logger.error('Error in syncUsers:', error);
			throw error;
		}
	}

	/**
	 * Обрабатывает webhook события от Bitrix24
	 */
	@CreateRequestContext()
	async handleWebhookEvent(eventData: any): Promise<void> {
		try {
			this.logger.log('Processing webhook event:', JSON.stringify(eventData, null, 2));

			const event = eventData.event;
			const data = eventData.data;

			if (event === 'ONUSERADD' || event === 'ONUSERUPDATE') {
				const userId = data?.FIELDS?.ID || data?.ID;
				const email = data?.FIELDS?.EMAIL;

				if (!email) {
					this.logger.warn(`No email in webhook for user ${userId}`);
					return;
				}

				const user = await this.em.getRepository(UserEntity).findOne({ email });
				if (!user) {
					this.logger.log(`User ${email} not found in database`);
					return;
				}

				if (!user.bitrixId || user.bitrixId !== userId) {
					user.bitrixId = userId;
					await this.em.persistAndFlush(user);
					this.logger.log(`Updated bitrixId for user ${user.id} to ${userId}`);
				}
			}
		} catch (error) {
			this.logger.error('Error handling webhook event:', error);
			throw error;
		}
	}
}
