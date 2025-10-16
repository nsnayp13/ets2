import { EntityRepository } from '@mikro-orm/postgresql';
import { CallEntity } from './call.entity';

export class CallRepository extends EntityRepository<CallEntity> {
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
