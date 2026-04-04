import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserCreateType, UserUpdateType, UserID, UserFilterType } from './user.interface';
import { UserEntity } from './user.entity';
import { ClientRepository } from '../client/client.repository';
import { AccountEntity } from '../account/account.entity';
import { AccountRepository } from '../account/account.repository';
import { SectionEntity } from '../section/section.entity';
import { DepartmentEntity } from '../department/department.entity';
import { UserRepository } from './user.repository';
import { UserExtRepository } from '../user-ext/user-ext.repository';
import { UserExtEntity } from '../user-ext/user-ext.entity';
import { CallProviderRepository } from '../call-provider/call-provider.repository';
import { CallProviderEntity } from '../call-provider/call-provider.entity';
import { RoleEntity } from '../rights/role.entity';
import { UserRoleEntity } from '../rights/user-role.entity';
import { UserAccessDepartmentEntity } from './user-access-department.entity';
import { ClientAccountEntity } from '../entity/client-account.entity';
import { FileEntity } from '../file/file.entity';

/** ID модуля для ролей, которые можно обновлять через syncRoles */
const ROLE_MODULE_ID = 5;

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

	/** Выборка пользователей через UserRepository (роли модуля 5, active, ids и т.д.). */
	async filterUsers(filter: UserFilterType): Promise<UserEntity[]> {
		return this.userRepo.filter(filter);
	}

	async findUserResponsibleByAccount(account: AccountEntity): Promise<UserEntity> {
		const client = await this.clientRepo.findClientByAccount(account);
		if (client) {
			return client.responsible;
		}
	}

	/**
	 * Создает Account и связывает с существующим Client для пользователя
	 * @param user - Пользователь для которого создается Account
	 * @param email - Email для аккаунта
	 * @param active - Статус активности аккаунта (берется из user.active)
	 * @returns Promise<AccountEntity> - Созданный Account
	 */
	private async createAccountForUser(
		user: UserEntity,
		email: string | null | undefined,
		active: boolean,
	): Promise<AccountEntity> {
		// Создаем Account
		const account = this.accountRepo.create({
			active: active,
			email: email || null,
			maxHitCount: 100,
		});

		await this.em.persist(account);

		// Находим существующий Client по company.id = 39402 и department из user
		// Используем явный ID department для надежности поиска
		const departmentId = user.department?.id;
		if (!departmentId) {
			throw new Error('User department is required to create account');
		}

		const client = await this.clientRepo.findOne(
			{
				company: { id: 39402 },
				department: { id: departmentId },
			},
			{ populate: ['company'] },
		);

		if (!client) {
			throw new Error(
				`Client not found for company.id=39402 and department.id=${departmentId}`,
			);
		}

		// Заполняем company_id из client.company.id
		if (client.company?.id) {
			account.companyId = client.company.id;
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
		const {
			sectionId,
			departmentId,
			accountId,
			photoFileId,
			userExts,
			roles,
			accessDepartments,
			...simpleFields
		} = dto;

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
			const account = await this.createAccountForUser(user, dto.email, user.active);
			user.account = account;
		} else if (accountId) {
			user.account = this.em.getReference(AccountEntity, accountId);
		}

		// Устанавливаем связь с файлом фото
		if (photoFileId) {
			user.photoFile = this.em.getReference(FileEntity, photoFileId);
		}

		await this.em.persistAndFlush(user);

		if (userExts !== undefined) {
			await this.syncUserExts(user, userExts);
		}

		if (roles !== undefined) {
			await this.syncRoles(user, roles);
		}

		if (accessDepartments !== undefined) {
			await this.syncAccessDepartments(user, accessDepartments);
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

		const {
			sectionId,
			departmentId,
			accountId,
			photoFileId,
			userExts,
			roles,
			accessDepartments,
			...simpleFields
		} = dto;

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
		if (photoFileId !== undefined) {
			userEntity.photoFile = photoFileId
				? this.em.getReference(FileEntity, photoFileId)
				: null;
		}

		if (userEntity.account) {
			await this.updateAccountActiveStatus(userEntity.account, userEntity.active);
		}

		if (userExts !== undefined) {
			this.logger.log(`Updating user ${id} with userExts: ${JSON.stringify(userExts)}`);
			await this.syncUserExts(userEntity, userExts);
			// Убеждаемся, что userEntity помечен для сохранения после изменений в коллекции
			this.em.persist(userEntity);
		}

		if (roles !== undefined) {
			await this.syncRoles(userEntity, roles);
		}

		if (accessDepartments !== undefined) {
			await this.syncAccessDepartments(userEntity, accessDepartments);
		}

		await this.em.persistAndFlush(userEntity);

		return userEntity;
	}

	/**
	 * Умная синхронизация ролей пользователя с модулем 5
	 * - Всегда передается полный массив ID ролей с модулем 5 (roleEntity.id)
	 * - Проверяет, что все переданные роли имеют модуль 5
	 * - Определяем какие роли модуля 5 нужно добавить (новые)
	 * - Определяем какие роли модуля 5 нужно удалить (отсутствующие в новом массиве)
	 * - Роли других модулей не трогаются
	 */
	private async syncRoles(user: UserEntity, roleIds: number[]): Promise<void> {
		// Проверяем, что все переданные роли имеют модуль 5
		if (roleIds.length > 0) {
			const roles = await this.em.find(
				RoleEntity,
				{ id: { $in: roleIds } },
				{ populate: ['module'] },
			);
			const invalidRoles = roles.filter(role => role.module.id !== ROLE_MODULE_ID);
			if (invalidRoles.length > 0) {
				const invalidRoleIds = invalidRoles.map(r => r.id);
				throw new Error(
					`Роли с ID [${invalidRoleIds.join(', ')}] не принадлежат модулю ${ROLE_MODULE_ID}`,
				);
			}
		}

		// Загружаем существующие связи user_role для данного пользователя с populate модуля
		const existingUserRoles = await this.em.find(
			UserRoleEntity,
			{ user: user.id },
			{ populate: ['role.module'] },
		);

		// Разделяем существующие связи: роли модуля 5 и роли других модулей
		const existingModule5Roles = existingUserRoles.filter(
			ur => ur.role.module.id === ROLE_MODULE_ID,
		);
		const _existingOtherModuleRoles = existingUserRoles.filter(
			ur => ur.role.module.id !== ROLE_MODULE_ID,
		);

		// Работаем только с ролями модуля 5
		const existingModule5RoleIds = existingModule5Roles.map(ur => ur.role.id);

		// Определяем какие роли модуля 5 нужно добавить (есть в новом массиве, но нет в существующих)
		const rolesToAdd = roleIds.filter(roleId => !existingModule5RoleIds.includes(roleId));

		// Определяем какие роли модуля 5 нужно удалить (есть в существующих, но нет в новом массиве)
		const rolesToRemove = existingModule5Roles.filter(ur => !roleIds.includes(ur.role.id));

		// Удаляем только ненужные связи с ролями модуля 5
		for (const userRole of rolesToRemove) {
			this.em.remove(userRole);
		}

		// Создаем только новые связи с ролями модуля 5
		for (const roleId of rolesToAdd) {
			const userRole = this.em.create(UserRoleEntity, {
				user: this.em.getReference(UserEntity, user.id),
				role: this.em.getReference(RoleEntity, roleId),
			});
			this.em.persist(userRole);
		}

		// Роли других модулей (_existingOtherModuleRoles) не трогаются - они остаются как есть

		// Flush будет выполнен в вызывающем методе (create/update)
	}

	/**
	 * Умная синхронизация подразделений доступа пользователя
	 * - Всегда передается полный массив ID подразделений
	 * - Определяем какие подразделения нужно добавить (новые)
	 * - Определяем какие подразделения нужно удалить (отсутствующие в новом массиве)
	 */
	private async syncAccessDepartments(user: UserEntity, departmentIds: number[]): Promise<void> {
		// Проверяем, что все переданные подразделения существуют
		if (departmentIds.length > 0) {
			const departments = await this.em.find(DepartmentEntity, {
				id: { $in: departmentIds },
			});
			if (departments.length !== departmentIds.length) {
				const foundIds = departments.map(d => d.id);
				const missingIds = departmentIds.filter(id => !foundIds.includes(id));
				throw new Error(`Подразделения с ID [${missingIds.join(', ')}] не найдены`);
			}
		}

		// Загружаем существующие связи user_access_department для данного пользователя
		const existingUserDepartments = await this.em.find(
			UserAccessDepartmentEntity,
			{
				user: user.id,
			},
			{ populate: ['department'] },
		);

		// Работаем с подразделениями
		const existingDepartmentIds = existingUserDepartments.map(ud => ud.department.id);

		// Определяем какие подразделения нужно добавить (есть в новом массиве, но нет в существующих)
		const departmentsToAdd = departmentIds.filter(
			departmentId => !existingDepartmentIds.includes(departmentId),
		);

		// Определяем какие подразделения нужно удалить (есть в существующих, но нет в новом массиве)
		const departmentsToRemove = existingUserDepartments.filter(
			ud => !departmentIds.includes(ud.department.id),
		);

		// Удаляем ненужные связи
		for (const userDepartment of departmentsToRemove) {
			this.em.remove(userDepartment);
		}

		// Создаем новые связи
		for (const departmentId of departmentsToAdd) {
			const userDepartment = this.em.create(UserAccessDepartmentEntity, {
				user: this.em.getReference(UserEntity, user.id),
				department: this.em.getReference(DepartmentEntity, departmentId),
			});
			this.em.persist(userDepartment);
		}

		// Flush будет выполнен в вызывающем методе (create/update)
	}

	/**
	 * Умная синхронизация user_exts
	 * - С id - обновить существующий
	 * - Без id - создать новый
	 * - Отсутствующие в новом массиве - удалить
	 */
	private async syncUserExts(
		user: UserEntity,
		newExts: Array<{ id?: number; ext: string; providerId: number }>,
	): Promise<void> {
		this.logger.log(`syncUserExts called for user ${user.id} with ${newExts.length} exts`);

		// Популируем userExts только если user уже сохранен в БД (имеет id)
		// Для нового user коллекция будет пустой, populate не нужен
		// Важно: populate только если коллекция еще не загружена
		if (user.id && !user.userExts.isInitialized()) {
			await this.em.populate(user, ['userExts', 'userExts.provider']);
		}

		// Создаем Map существующих ext'ов по id для быстрого поиска
		const existingExts = new Map<number, UserExtEntity>();
		for (const ext of user.userExts.getItems()) {
			if (ext.id) {
				existingExts.set(ext.id, ext);
			}
		}

		// Создаем Set id'ов из нового массива для проверки удаления
		const incomingIds = new Set<number>(
			newExts.filter(ext => typeof ext.id === 'number').map(ext => ext.id as number),
		);

		// ШАГ 1: Удаляем ext'ы, которые отсутствуют в новом массиве
		// Важно: делаем это первым, чтобы избежать коллизий
		for (const ext of [...user.userExts.getItems()]) {
			if (ext.id && !incomingIds.has(ext.id)) {
				this.logger.log(`Removing ext ${ext.id} (not in new array)`);
				user.userExts.remove(ext);
				this.em.remove(ext);
			}
		}

		const getProviderReference = (providerId: number) =>
			this.em.getReference(CallProviderEntity, providerId);

		// ШАГ 2: Обрабатываем каждый элемент нового массива
		for (const extData of newExts) {
			if (extData.id) {
				// Есть id - проверяем, существует ли такой ext
				const existing = existingExts.get(extData.id);
				if (existing) {
					// Обновляем существующий ext
					// Убеждаемся, что provider загружен
					if (!existing.provider) {
						await this.em.populate(existing, ['provider']);
					}
					const providerChanged = existing.provider.id !== extData.providerId;
					existing.ext = extData.ext;
					if (providerChanged) {
						existing.provider = getProviderReference(extData.providerId);
					}
					this.em.persist(existing);
					this.logger.log(
						`Updated ext ${existing.id}: ext=${extData.ext}, providerId=${extData.providerId}`,
					);
				} else {
					// Id передан, но ext не найден - создаем новый (игнорируя переданный id)
					this.logger.log(`Ext with id ${extData.id} not found, creating new one`);
					const newExt = this.em.create(UserExtEntity, {
						user,
						provider: getProviderReference(extData.providerId),
						ext: extData.ext,
					});
					user.userExts.add(newExt);
					this.em.persist(newExt);
					this.logger.log(
						`Created new ext: ext=${extData.ext}, providerId=${extData.providerId}`,
					);
				}
			} else {
				// Нет id - создаем новый ext
				const newExt = this.em.create(UserExtEntity, {
					user,
					provider: getProviderReference(extData.providerId),
					ext: extData.ext,
				});
				user.userExts.add(newExt);
				this.em.persist(newExt);
				this.logger.log(
					`Created new ext (no id): ext=${extData.ext}, providerId=${extData.providerId}`,
				);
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
