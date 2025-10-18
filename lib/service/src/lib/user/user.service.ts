import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserCreateType, UserUpdateType, UserID } from './user.interface';
import { UserEntity } from './user.entity';
import { ClientRepository } from '../client/client.repository';
import { AccountEntity } from '../account/account.entity';
import { AccountRepository } from '../account/account.repository';
import { SectionEntity } from '../section/section.entity';
import { DepartmentEntity } from '../department/department.entity';
import { UserRepository } from './user.repository';
import { UserExtRepository } from '../user-ext/user-ext.repository';
import { CallProviderRepository } from '../call-provider/call-provider.repository';
import { RoleEntity } from '../rights/role.entity';
import { UserRoleEntity } from '../rights/user-role.entity';
import { ClientAccountEntity } from '../entity/client-account.entity';

@Injectable()
export class UserService {
	private readonly logger = new Logger(UserService.name);

	constructor(
		private readonly em: EntityManager,
		private userRepo: UserRepository,
		private userExtRepo: UserExtRepository,
		private providerRepo: CallProviderRepository,
		private readonly clientRepo: ClientRepository,
		private readonly accountRepo: AccountRepository,
	) {}

	async findUserResponsibleByAccount(account: AccountEntity): Promise<UserEntity> {
		const client = await this.clientRepo.findClientByAccount(account);
		if (client) {
			return client.responsible;
		}
	}

	/**
	 * Создает Account и связывает с существующим Client для пользователя
	 * @param user - Пользователь для которого создается Account
	 * @returns Promise<AccountEntity> - Созданный Account
	 */
	private async createAccountForUser(user: UserEntity): Promise<AccountEntity> {
		// Создаем Account
		const account = this.accountRepo.create({
			active: true,
			email: user.email,
			maxHitCount: 100,
		});

		await this.em.persist(account);

		// Находим существующий Client по company.id = 39402 и department из user
		const client = await this.clientRepo.findOne({
			company: { id: 39402 },
			department: user.department,
		});

		if (!client) {
			throw new Error(
				`Client not found for company.id=39402 and department.id=${user?.department?.id}`,
			);
		}

		// Создаем связь между Account и существующим Client
		const clientAccount = this.em.create(ClientAccountEntity, {
			client: client,
			account: account,
		});

		await this.em.persist(clientAccount);

		return account;
	}

	/**
	 * Обновляет статус активности Account
	 * @param account - Account для обновления
	 * @param active - Новый статус активности
	 */
	private async updateAccountActiveStatus(
		account: AccountEntity,
		active: boolean,
	): Promise<void> {
		// Загружаем account с populate для получения актуальных данных
		const accountEntity = await this.accountRepo.findOne(account.id);
		if (accountEntity) {
			accountEntity.active = active;
			await this.em.persist(accountEntity);
		}
	}

	async create(dto: UserCreateType): Promise<UserEntity> {
		// Извлекаем простые поля (без связей)
		const { sectionId, departmentId, accountId, userExts, roles, ...simpleFields } = dto;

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

		// Если accountId не передан, создаем новый Account и Client автоматически
		if (!accountId && user.department) {
			const account = await this.createAccountForUser(user);
			user.account = account;
		} else if (accountId) {
			user.account = this.em.getReference(AccountEntity, accountId);
		}

		await this.em.persistAndFlush(user);

		if (userExts !== undefined) {
			await this.syncUserExts(user, userExts);
		}

		if (roles !== undefined) {
			await this.syncRoles(user, roles);
		}

		await this.em.flush();

		return user;
	}

	async update(id: UserID, dto: UserUpdateType): Promise<UserEntity> {
		const userEntity = await this.userRepo.findOne(id, {
			populate: ['section', 'department', 'userExts.provider', 'account'],
		});

		if (!userEntity) {
			throw new NotFoundException(`user with id ${id} not found`);
		}

		const { sectionId, departmentId, accountId, userExts, roles, ...simpleFields } = dto;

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

		await this.updateAccountActiveStatus(userEntity.account, userEntity.active);

		if (userExts !== undefined) {
			this.logger.log(`Updating user ${id} with userExts: ${JSON.stringify(userExts)}`);
			await this.syncUserExts(userEntity, userExts);
		}

		if (roles !== undefined) {
			await this.syncRoles(userEntity, roles);
		}

		await this.em.persistAndFlush(userEntity);
		return userEntity;
	}

	/**
	 * Умная синхронизация ролей пользователя
	 * - Всегда передается полный массив ID ролей (roleEntity.id)
	 * - Определяем какие роли нужно добавить (новые)
	 * - Определяем какие роли нужно удалить (отсутствующие в новом массиве)
	 * - Не трогаем те, которые уже существуют
	 */
	private async syncRoles(user: UserEntity, roleIds: number[]): Promise<void> {
		// Загружаем существующие связи user_role для данного пользователя
		const existingUserRoles = await this.em.find(UserRoleEntity, { user: user.id });
		const existingRoleIds = existingUserRoles.map(ur => ur.role.id);

		// Определяем какие роли нужно добавить (есть в новом массиве, но нет в существующих)
		const rolesToAdd = roleIds.filter(roleId => !existingRoleIds.includes(roleId));

		// Определяем какие роли нужно удалить (есть в существующих, но нет в новом массиве)
		const rolesToRemove = existingUserRoles.filter(ur => !roleIds.includes(ur.role.id));

		// Удаляем только ненужные связи
		for (const userRole of rolesToRemove) {
			this.em.remove(userRole);
		}

		// Создаем только новые связи
		for (const roleId of rolesToAdd) {
			const userRole = this.em.create(UserRoleEntity, {
				user: this.em.getReference(UserEntity, user.id),
				role: this.em.getReference(RoleEntity, roleId),
			});
			this.em.persist(userRole);
		}

		// Flush будет выполнен в вызывающем методе (create/update)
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
		this.logger.log(`syncUserExts called for user ${user.id} with ${newExts.length} exts`);

		// Загружаем текущие user_exts
		await this.em.populate(user, ['userExts']);

		// Получаем ID существующих exts

		const newIds = newExts.filter(ext => ext.id).map(ext => ext.id);

		// 1. СНАЧАЛА УДАЛЯЕМ те, которых нет в новом массиве
		const toRemove = user.userExts.getItems().filter(ext => ext.id && !newIds.includes(ext.id));
		toRemove.forEach(ext => {
			this.logger.log(`Removing ext ${ext.id} (not in new array)`);
			user.userExts.remove(ext);
		});

		// 2. ПОТОМ обновляем или создаем новые
		for (const extData of newExts) {
			if (extData.id) {
				// ЕСТЬ ID - ОБНОВЛЯЕМ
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
