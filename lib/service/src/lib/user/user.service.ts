import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserCreateType, UserUpdateType, UserID } from './user.interface';
import { UserEntity } from './user.entity';
import { ClientRepository } from '../client/client.repository';
import { AccountEntity } from '../account/account.entity';
import { SectionEntity } from '../section/section.entity';
import { DepartmentEntity } from '../department/department.entity';
import { UserRepository } from './user.repository';
import { UserExtRepository } from '../user-ext/user-ext.repository';
import { CallProviderRepository } from '../call-provider/call-provider.repository';

@Injectable()
export class UserService {
	constructor(
		private readonly em: EntityManager,
		private userRepo: UserRepository,
		private userExtRepo: UserExtRepository,
		private providerRepo: CallProviderRepository,
		private readonly clientRepo: ClientRepository,
	) {}

	async findUserResponsibleByAccount(account: AccountEntity): Promise<UserEntity> {
		const client = await this.clientRepo.findClientByAccount(account);
		if (client) {
			return client.responsible;
		}
	}

	async create(dto: UserCreateType): Promise<UserEntity> {
		// Извлекаем простые поля (без связей)
		const { sectionId, departmentId, accountId, userExts, ...simpleFields } = dto;

		const user = this.userRepo.create({
			...simpleFields,
			active: simpleFields.active ?? true,
			showInListManager: simpleFields.showInListManager ?? false,
			showInMonitor: simpleFields.showInMonitor ?? false,
			isFake: simpleFields.isFake ?? false,
		});

		// Устанавливаем связи
		if (sectionId) {
			user.section = this.em.getReference(SectionEntity, sectionId);
		}
		if (departmentId) {
			user.department = this.em.getReference(DepartmentEntity, departmentId);
		}
		if (accountId) {
			user.account = this.em.getReference(AccountEntity, accountId);
		}

		await this.em.persistAndFlush(user);

		if (userExts !== undefined) {
			await this.syncUserExts(user, userExts);
		}
		return user;
	}

	async update(id: UserID, dto: UserUpdateType): Promise<UserEntity> {
		const userEntity = await this.userRepo.findOne(id, {
			populate: ['section', 'department', 'userExts.provider'],
		});

		if (!userEntity) {
			throw new NotFoundException(`user with id ${id} not found`);
		}

		const { sectionId, departmentId, accountId, userExts, ...simpleFields } = dto;
		Object.assign(userEntity, simpleFields);

		// Обновляем связи
		if (sectionId !== undefined) {
			userEntity.section = sectionId ? this.em.getReference(SectionEntity, sectionId) : null;
		}
		if (accountId !== undefined) {
			userEntity.account = accountId ? this.em.getReference(AccountEntity, accountId) : null;
		}
		if (departmentId !== undefined) {
			userEntity.department = departmentId
				? this.em.getReference(DepartmentEntity, departmentId)
				: null;
		}
		if (userExts !== undefined) {
			await this.syncUserExts(userEntity, userExts);
		}
		await this.em.persistAndFlush(userEntity);
		return userEntity;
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

	async delete(id: UserID): Promise<boolean> {
		const user = await this.userRepo.findOne(id);
		if (!user) {
			throw new NotFoundException(`user with id ${id} not found`);
		}
		await this.em.removeAndFlush(user);
		return true;
	}
}
