import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { MeetingEntity } from './meeting.entity';
import { MeetingRepository } from './meeting.repository';
import { MeetingCreateType, MeetingFilterType, MeetingUpdateType } from './meeting.types';
import { ClientEntity } from '../entity/client.entity';
import { AddressEntity } from '../entity/address.entity';
import { UserEntity } from '../user/user.entity';
import { ClientPotentialQueryEntity } from '../client-potential-query/client-potential-query.entity';

/**
 * Meeting Service
 *
 * @description Оркестратор бизнес-логики для Meeting.
 * Использует Repository для запросов к БД.
 * НЕ знает о GraphQL (Input/Output типах).
 * Работает ТОЛЬКО с Entity и Types из lib/service.
 */
@Injectable()
export class MeetingService {
	constructor(
		private readonly em: EntityManager,
		private readonly meetingRepo: MeetingRepository,
	) {}

	/** Фильтрация встреч (делегирование в репозиторий). */
	async filter(filter: MeetingFilterType = {}): Promise<MeetingEntity[]> {
		return this.meetingRepo.filter(filter);
	}

	/**
	 * Создание новой встречи
	 *
	 * @param data - Данные для создания встречи
	 * @returns Promise<MeetingEntity> - Созданная встреча
	 */
	async create(data: MeetingCreateType): Promise<MeetingEntity> {
		return this.em.transactional(async em => {
			const client = await em.findOneOrFail(ClientEntity, { id: data.clientId });
			const address = await em.findOneOrFail(AddressEntity, { id: data.addressId });
			const user = await em.findOneOrFail(UserEntity, { id: data.userId });

			const meeting = new MeetingEntity();
			meeting.client = client;
			meeting.address = address;
			meeting.user = user;
			meeting.text1 = data.text1 ?? null;
			meeting.text2 = data.text2 ?? null;
			meeting.text3 = data.text3 ?? null;
			meeting.date = data.date;
			meeting.description = data.description ?? null;
			meeting.dateCreate = data.dateCreate;
			meeting.potential = data.potential ?? null;
			meeting.wirksam = data.wirksam ?? null;
			meeting.aggregateId = data.aggregateId ?? null;
			meeting.aggregate = data.aggregate ?? null;
			meeting.fileIds = data.fileIds ?? null;

			await this.applyMeetingPotentialPolicy(em, {
				client,
				user,
				meetingPotential: data.potential,
			});

			await em.persistAndFlush(meeting);
			return meeting;
		});
	}

	/**
	 * Обновление встречи
	 *
	 * @param data - Данные для обновления встречи
	 * @returns Promise<MeetingEntity> - Обновленная встреча
	 */
	async update(data: MeetingUpdateType): Promise<MeetingEntity> {
		const meeting = await this.meetingRepo.findById(data.id);
		if (!meeting) {
			throw new Error(`Meeting with id ${data.id} not found`);
		}

		if (data.clientId !== undefined) {
			meeting.client = await this.em.findOneOrFail(ClientEntity, { id: data.clientId });
		}

		if (data.addressId !== undefined) {
			meeting.address = await this.em.findOneOrFail(AddressEntity, { id: data.addressId });
		}

		if (data.userId !== undefined) {
			meeting.user = await this.em.findOneOrFail(UserEntity, { id: data.userId });
		}

		if (data.text1 !== undefined) {
			meeting.text1 = data.text1;
		}

		if (data.text2 !== undefined) {
			meeting.text2 = data.text2;
		}

		if (data.text3 !== undefined) {
			meeting.text3 = data.text3;
		}

		if (data.date !== undefined) {
			meeting.date = data.date;
		}

		if (data.description !== undefined) {
			meeting.description = data.description;
		}

		if (data.dateCreate !== undefined) {
			meeting.dateCreate = data.dateCreate;
		}

		if (data.potential !== undefined) {
			meeting.potential = data.potential;
		}

		if (data.wirksam !== undefined) {
			meeting.wirksam = data.wirksam;
		}

		if (data.aggregateId !== undefined) {
			meeting.aggregateId = data.aggregateId;
		}

		if (data.aggregate !== undefined) {
			meeting.aggregate = data.aggregate;
		}

		if (data.fileIds !== undefined) {
			meeting.fileIds = data.fileIds;
		}

		await this.em.persistAndFlush(meeting);
		return meeting;
	}

	/**
	 * Удаление встречи
	 *
	 * @param id - ID встречи
	 * @returns Promise<void>
	 */
	async delete(id: number): Promise<void> {
		const meeting = await this.meetingRepo.findById(id);
		if (!meeting) {
			throw new Error(`Meeting with id ${id} not found`);
		}

		await this.em.removeAndFlush(meeting);
	}

	private async applyMeetingPotentialPolicy(
		em: EntityManager,
		params: {
			client: ClientEntity;
			user: UserEntity;
			meetingPotential?: number | null;
		},
	): Promise<void> {
		const meetingPotential = params.meetingPotential;
		if (meetingPotential == null || !Number.isFinite(meetingPotential)) {
			return;
		}

		const clientPotential = params.client.potential ?? 0;

		if (meetingPotential > clientPotential) {
			params.client.potential = meetingPotential;
			return;
		}

		if (meetingPotential < clientPotential) {
			const query = new ClientPotentialQueryEntity();
			query.companyDepartment = params.client;
			query.value = meetingPotential;
			query.user = params.user;
			query.accepted = null;
			query.dateCreate = new Date();
			em.persist(query);
		}
	}
}
