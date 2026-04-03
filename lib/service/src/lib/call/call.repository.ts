import { EntityRepository } from '@mikro-orm/postgresql';
import { CallEntity } from './call.entity';
import { CallFilterType } from './call.types';

export class CallRepository extends EntityRepository<CallEntity> {
	/**
	 * Фильтрация звонков
	 *
	 * @param filter - CallFilterType с опциональными полями ids, userIds, clientIds
	 */
	async filter(filter?: CallFilterType): Promise<CallEntity[]> {
		const where: any = {};

		if (filter?.ids?.length) {
			where.id = { $in: filter.ids };
		}

		if (filter?.userIds?.length) {
			where.user = { id: { $in: filter.userIds } };
		}

		if (filter?.clientIds?.length) {
			where.client = { id: { $in: filter.clientIds } };
		} else if (filter?.clientIdNull === true) {
			where.client = { $eq: null };
		} else if (filter?.clientRequired === true) {
			where.client = { $ne: null };
		}

		// Период: фильтруем по dc (дата звонка) или date_create; в БД старые записи часто только в dc
		let periodCondition: any = undefined;
		if (filter?.period && filter.period.length === 2) {
			const [from, to] = filter.period;
			if (from && to) {
				periodCondition = {
					$or: [
						{ dc: { $gte: from, $lte: to } },
						{ dateCreate: { $gte: from, $lte: to } },
					],
				};
			} else if (from) {
				periodCondition = {
					$or: [
						{ dc: { $gte: from } },
						{ dateCreate: { $gte: from } },
					],
				};
			} else if (to) {
				periodCondition = {
					$or: [
						{ dc: { $lte: to } },
						{ dateCreate: { $lte: to } },
					],
				};
			}
		}

		const minDurationSec = filter?.minDuration ?? filter?.durationMin;
		if (minDurationSec !== undefined) {
			where.duration = { $gte: minDurationSec };
		}

		let phoneCondition: any = undefined;
		if (filter?.phoneNumber != null && String(filter.phoneNumber).trim() !== '') {
			const normalized = String(filter.phoneNumber).replace(/\D/g, '');
			const withSeven = normalized.startsWith('8') && normalized.length >= 10
				? '7' + normalized.slice(1, 11)
				: normalized.length === 10
					? '7' + normalized
					: normalized.startsWith('7') && normalized.length === 11
						? normalized.slice(0, 11)
						: normalized;
			phoneCondition = {
				$or: [
					{ phoneNumber: withSeven },
					{ phoneNumber: normalized },
					{ phoneNumber: filter.phoneNumber.trim() },
				],
			};
		}

		const andParts: any[] = [];
		if (periodCondition) andParts.push(periodCondition);
		if (phoneCondition) andParts.push(phoneCondition);
		if (andParts.length > 0) {
			where.$and = andParts;
		}

		const options: any = {
			// Сортировка: сначала по dc (дата звонка), при отсутствии — по date_create
			orderBy: { dc: 'DESC', dateCreate: 'DESC' },
		};

		// Если нужен лимит (например, последние 10)
		if (filter?.limit) {
			options.limit = filter.limit;
		}

		if (filter?.populateUser) {
			options.populate = ['user'];
		}

		return this.find(where, options);
	}
	/**
	 * Поиск звонка по ID
	 *
	 * @param id - ID звонка
	 * @returns Promise<CallEntity | null> - Найденный звонок или null
	 */
	async findById(id: string): Promise<CallEntity | null> {
		return this.findOne({ id });
	}

	/**
	 * Поиск звонков по пользователю
	 *
	 * @param userId - ID пользователя
	 * @returns Promise<CallEntity[]> - Список звонков
	 */
	async findByUser(userId: number): Promise<CallEntity[]> {
		return this.find({ user: { id: userId } });
	}

	/**
	 * Поиск звонков по клиенту
	 *
	 * @param clientId - ID клиента
	 * @returns Promise<CallEntity[]> - Список звонков
	 */
	async findByClient(clientId: number): Promise<CallEntity[]> {
		return this.find({ client: { id: clientId } });
	}

	/**
	 * Поиск звонков по номеру телефона
	 *
	 * @param phoneNumber - Номер телефона
	 * @returns Promise<CallEntity[]> - Список звонков
	 */
	async findByPhoneNumber(phoneNumber: string): Promise<CallEntity[]> {
		return this.find({ phoneNumber });
	}

	/**
	 * Поиск звонков по статусу
	 *
	 * @param status - Статус звонка
	 * @returns Promise<CallEntity[]> - Список звонков
	 */
	async findByStatus(status: number): Promise<CallEntity[]> {
		return this.find({ status });
	}

	/**
	 * Поиск звонков по провайдеру
	 *
	 * @param providerId - ID провайдера
	 * @returns Promise<CallEntity[]> - Список звонков
	 */
	async findByProvider(providerId: number): Promise<CallEntity[]> {
		return this.find({ providerId });
	}

	/**
	 * Поиск входящих звонков
	 *
	 * @returns Promise<CallEntity[]> - Список входящих звонков
	 */
	async findIncoming(): Promise<CallEntity[]> {
		return this.find({ incoming: true });
	}

	/**
	 * Поиск исходящих звонков
	 *
	 * @returns Promise<CallEntity[]> - Список исходящих звонков
	 */
	async findOutgoing(): Promise<CallEntity[]> {
		return this.find({ incoming: false });
	}
}
