import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { UserCreateType, UserUpdateType } from './user.interface';
import { UserEntity } from './user.entity';
import { MikroORM } from '@mikro-orm/core';
import { ClientRepository } from '../client/client.repository';
import { AccountEntity } from '../account/account.entity';
import { UserExtEntity } from '../user-ext/user-ext.entity';
import { CallProviderEntity } from '../call-provider/call-provider.entity';
import { DepartmentEntity } from '../entity/department.entity';
import { PartnerEntity } from '../department/partner.entity';

@Injectable()
export class UserService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(UserEntity) private userRepo: EntityRepository<UserEntity>,
		@InjectRepository(UserExtEntity) private userExtRepo: EntityRepository<UserExtEntity>,
		@InjectRepository(CallProviderEntity)
		private providerRepo: EntityRepository<CallProviderEntity>,
		private readonly clientRepo: ClientRepository,
		private readonly orm: MikroORM,
	) {}

	getRepo() {
		return this.userRepo;
	}

	async findUserResponsibleByAccount(account: AccountEntity): Promise<UserEntity> {
		const client = await this.clientRepo.findClientByAccount(account);
		if (client) {
			return client.responsible;
		}
	}

	async findAll(): Promise<UserEntity[]> {
		return this.userRepo.findAll();
	}

	async findOne(id: number): Promise<UserEntity> {
		// Загружаем все связи для поддержки GraphQL запросов
		// user { partner { id }, department { id }, userExts { provider { id } } }
		return this.userRepo.findOne(id, {
			populate: ['userExts.provider', 'partner', 'department'],
		});
	}

	async create(dto: UserCreateType): Promise<UserEntity> {
		const user = this.userRepo.create({
			name: dto.name,
			secondName: dto.secondName,
			lastName: dto.lastName,
			active: dto.active ?? true,
			customerId: dto.customerId,
			email: dto.email,
			phoneWork: dto.phoneWork,
			showInListManager: dto.showInListManager ?? false,
			showInMonitor: dto.showInMonitor ?? false,
		});

		// Устанавливаем связи если переданы
		if (dto.departmentId) {
			user.department = this.em.getReference(DepartmentEntity, dto.departmentId);
		}
		if (dto.partnerId) {
			user.partner = this.em.getReference(PartnerEntity, dto.partnerId);
		}

		await this.em.persistAndFlush(user);
		return user;
	}

	async update(id: number, dto: UserUpdateType): Promise<UserEntity> {
		const user = await this.findOne(id);
		if (!user) {
			throw new NotFoundException(`user with id ${id} not found`);
		}

		// Обновляем основные поля пользователя
		if (dto.name !== undefined) user.name = dto.name;
		if (dto.lastName !== undefined) user.lastName = dto.lastName;
		if (dto.secondName !== undefined) user.secondName = dto.secondName;
		if (dto.active !== undefined) user.active = dto.active;
		if (dto.departmentId !== undefined)
			user.department = dto.departmentId
				? this.em.getReference(DepartmentEntity, dto.departmentId)
				: null;
		if (dto.customerId !== undefined) user.customerId = dto.customerId;
		if (dto.partnerId !== undefined)
			user.partner = dto.partnerId
				? this.em.getReference(PartnerEntity, dto.partnerId)
				: null;
		if (dto.email !== undefined) user.email = dto.email;
		if (dto.phoneWork !== undefined) user.phoneWork = dto.phoneWork;
		if (dto.showInListManager !== undefined) user.showInListManager = dto.showInListManager;
		if (dto.showInMonitor !== undefined) user.showInMonitor = dto.showInMonitor;

		// Синхронизируем user_exts если переданы
		if (dto.userExts !== undefined) {
			await this.syncUserExts(user, dto.userExts);
		}

		await this.em.persistAndFlush(user);
		return user;
	}

	/**
	 * Умная синхронизация user_exts
	 * - С id - обновить существующий
	 * - Без id - создать новый
	 * - Отсутствующие в новом массиве - удалить (orphanRemoval)
	 */
	private async syncUserExts(
		user: UserEntity,
		newExts: Array<{ id?: number; ext: string; providerId: number }>,
	): Promise<void> {
		// Загружаем текущие user_exts
		await this.em.populate(user, ['userExts']);

		// Получаем ID существующих exts
		// const existingIds = user.userExts.getItems().map(ext => ext.id);
		const newIds = newExts.filter(ext => ext.id).map(ext => ext.id);

		// Удаляем те, которых нет в новом массиве (orphanRemoval сработает автоматически)
		const toRemove = user.userExts.getItems().filter(ext => !newIds.includes(ext.id));
		toRemove.forEach(ext => user.userExts.remove(ext));

		// Обновляем или создаем новые
		for (const extData of newExts) {
			// Пропускаем элементы без providerId
			if (!extData.providerId) {
				continue;
			}

			if (extData.id) {
				// Обновляем существующий
				const existing = user.userExts.getItems().find(e => e.id === extData.id);
				if (existing) {
					existing.ext = extData.ext;
					// Обновляем provider если изменился
					if (existing.provider.id !== extData.providerId) {
						const provider = await this.providerRepo.findOne({
							id: extData.providerId,
						});
						if (provider) {
							existing.provider = provider;
						}
					}
				}
			} else {
				// Создаем новый
				const provider = await this.providerRepo.findOne({ id: extData.providerId });
				if (provider) {
					const newExt = this.userExtRepo.create({
						user: user,
						provider: provider,
						ext: extData.ext,
					});
					user.userExts.add(newExt);
				}
			}
		}
	}

	async delete(id: number): Promise<boolean> {
		const user = await this.findOne(id);
		if (!user) {
			throw new NotFoundException(`user with id ${id} not found`);
		}
		await this.em.removeAndFlush(user);
		return true;
	}
}
