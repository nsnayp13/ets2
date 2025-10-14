import { Injectable, NotFoundException } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { UserCreateType, UserUpdateType, UserFieldsType } from './user.interface';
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

	/**
	 * Маппинг Entity → Fields (чистый TypeScript тип)
	 */
	private entityToFields(entity: UserEntity): UserFieldsType {
		// Получаем FK ID через wrap().getReference() для ManyToOne без populate
		const departmentId = entity.department ? entity.department.id : null;
		const partnerId = entity.partner ? entity.partner.id : null;

		return {
			id: entity.id,
			name: entity.name ?? null,
			secondName: entity.secondName ?? null,
			lastName: entity.lastName ?? null,
			active: entity.active ?? true,
			departmentId,
			customerId: entity.customerId ?? null,
			partnerId,
			email: entity.email ?? null,
			phoneWork: entity.phoneWork ?? null,
			showInListManager: entity.showInListManager ?? false,
			showInMonitor: entity.showInMonitor ?? false,
			userExts: entity.userExts?.isInitialized()
				? entity.userExts.getItems().map(ext => ({
						id: ext.id,
						ext: ext.ext,
						providerId: ext.provider?.id ?? null,
					}))
				: [],
			partner: entity.partner
				? {
						id: entity.partner.id,
						title: entity.partner.title,
						address: entity.partner.address,
						workTime: entity.partner.workTime,
						telephone: entity.partner.telephone,
						email: entity.partner.email,
						map: entity.partner.map,
						timezone: entity.partner.timezone,
						warehouseCode: entity.partner.warehouseCode,
						shortName: entity.partner.shortName,
						linkYaMap: entity.partner.linkYaMap,
						linkYaNavi: entity.partner.linkYaNavi,
					}
				: null,
			department: entity.department
				? {
						id: entity.department.id,
						title: entity.department.title ?? null,
					}
				: null,
		};
	}

	async findUserResponsibleByAccount(account: AccountEntity): Promise<UserEntity> {
		const client = await this.clientRepo.findClientByAccount(account);
		if (client) {
			return client.responsible;
		}
	}

	async findAll(): Promise<UserFieldsType[]> {
		const entities = await this.userRepo.findAll({
			populate: ['partner', 'department', 'userExts.provider'],
		});
		return entities.map(e => this.entityToFields(e));
	}

	/**
	 * Поиск пользователей по фильтру (без populate связей)
	 * Используется в GraphQL резолвере, где связи загружаются через DataLoader
	 */
	async findMany(filter: Record<string, unknown> = {}): Promise<UserFieldsType[]> {
		// Загружаем без populate - связи будут загружены через DataLoader в резолвере
		const entities = await this.userRepo.find(filter);
		return entities.map(e => this.entityToFields(e));
	}

	async findOne(id: number): Promise<UserFieldsType | null> {
		// Загружаем все связи для поддержки GraphQL запросов
		// user { partner { id }, department { id }, userExts { provider { id } } }
		const entity = await this.userRepo.findOne(id, {
			populate: ['userExts.provider', 'partner', 'department'],
		});
		return entity ? this.entityToFields(entity) : null;
	}

	async create(dto: UserCreateType): Promise<UserFieldsType> {
		const user = this.userRepo.create({
			name: dto.name,
			secondName: dto.secondName,
			lastName: dto.lastName,
			active: dto.active ?? true,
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

		// Загружаем с populate для корректного маппинга
		const created = await this.userRepo.findOne(user.id, {
			populate: ['partner', 'department', 'userExts.provider'],
		});
		return this.entityToFields(created);
	}

	async update(id: number, dto: UserUpdateType): Promise<UserFieldsType> {
		const userEntity = await this.userRepo.findOne(id, {
			populate: ['partner', 'department', 'userExts.provider'],
		});

		if (!userEntity) {
			throw new NotFoundException(`user with id ${id} not found`);
		}

		// Обновляем основные поля пользователя
		if (dto.name !== undefined) userEntity.name = dto.name;
		if (dto.lastName !== undefined) userEntity.lastName = dto.lastName;
		if (dto.secondName !== undefined) userEntity.secondName = dto.secondName;
		if (dto.active !== undefined) userEntity.active = dto.active;
		if (dto.departmentId !== undefined)
			userEntity.department = dto.departmentId
				? this.em.getReference(DepartmentEntity, dto.departmentId)
				: null;
		if (dto.customerId !== undefined) userEntity.customerId = dto.customerId;
		if (dto.partnerId !== undefined)
			userEntity.partner = dto.partnerId
				? this.em.getReference(PartnerEntity, dto.partnerId)
				: null;
		if (dto.email !== undefined) userEntity.email = dto.email;
		if (dto.phoneWork !== undefined) userEntity.phoneWork = dto.phoneWork;
		if (dto.showInListManager !== undefined)
			userEntity.showInListManager = dto.showInListManager;
		if (dto.showInMonitor !== undefined) userEntity.showInMonitor = dto.showInMonitor;

		// Синхронизируем user_exts если переданы
		if (dto.userExts !== undefined) {
			await this.syncUserExts(userEntity, dto.userExts);
		}

		await this.em.persistAndFlush(userEntity);

		// Перезагружаем с populate для корректного маппинга
		const updated = await this.userRepo.findOne(id, {
			populate: ['partner', 'department', 'userExts.provider'],
		});
		return this.entityToFields(updated);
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
