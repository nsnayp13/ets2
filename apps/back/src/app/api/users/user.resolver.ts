import { Query, Resolver, Args, Int, ResolveField, Parent, Mutation } from '@nestjs/graphql';
import {
	AccountEntity,
	SectionEntity,
	DepartmentEntity,
	UserID,
	UserRepository,
	UserService,
} from '@ets/service';
import { DepartmentOutput } from '../department/department.output';
import { SectionOutput } from '../section/section-output';
import { UserOutput } from './model/user.output';
import { UserBaseOutput } from './model/user-base.output';
import { UserExtOutput } from './model/user-ext.output';
import { UserFilterInput } from './model/user-filter.input';
import { UserExtDataLoader } from './loaders/user-ext.loader';
import { UserRolesDataLoader } from './loaders/user-roles.loader';
import { UserDepartmentsDataLoader } from './loaders/user-departments.loader';
import { HeadUserDataLoader } from './loaders/head-user.loader';
import { DepartmentOutputMapper } from '../department/department-output.mapper';
import { SectionOutputMapper } from '../section/section-output.mapper';
import { AccountBaseOutputMapper } from '../accounts/mappers/account-base-output.mapper';
import { UserExtOutputMapper } from './mappers/user-ext-output.mapper';
import { UserOutputMapper } from './mappers/user-output.mapper';
import { UserBaseOutputMapper } from './mappers/user-base-output.mapper';
import { RoleOutputMapper } from '../roles/mappers/role-output.mapper';
import { AccountOutput } from '../accounts/account.output';
import { RoleOutput } from '../roles/model/role.output';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCreateInput } from './model/user-create.input';
import { UserUpdateInput } from './model/user-update.input';
import { FKDataLoader } from '../loaders/universal.loader';
import { EntityManager } from '@mikro-orm/postgresql';
import { FileEntity } from '@ets/service';
import { FileOutput } from '../file/model/file.output';
import { FileOutputMapper } from '../file/mappers/file-output.mapper';

/**
 * User Resolver - Резолвер для работы с пользователями
 *
 * @description GraphQL резолвер для управления пользователями. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - ResolveField всегда возвращает тип связанного Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => UserOutput)
export class UserResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly userService: UserService,
		private readonly userRepo: UserRepository,
		private readonly userExtDataLoader: UserExtDataLoader,
		private readonly userRolesDataLoader: UserRolesDataLoader,
		private readonly userDepartmentsDataLoader: UserDepartmentsDataLoader,
		private readonly headUserDataLoader: HeadUserDataLoader,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
		private readonly sectionOutputMapper: SectionOutputMapper,
		private readonly accountBaseOutputMapper: AccountBaseOutputMapper,
		private readonly userExtOutputMapper: UserExtOutputMapper,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly userBaseOutputMapper: UserBaseOutputMapper,
		private readonly roleOutputMapper: RoleOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly fileOutputMapper: FileOutputMapper,
	) {}

	/**
	 * Получение списка пользователей с фильтрацией
	 *
	 * @description Query для получения массива пользователей. Output модель содержит только простые данные без связей.
	 * Связи (department, partner, account, userExts) разрешаются через ResolveField методы.
	 *
	 * @param filter - Опциональный фильтр типа UserFilterInput с валидаторами
	 * @returns Promise<UserOutput[]> - Массив Output моделей пользователей
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   users(filter: { ids: [1, 2, 3] }) {
	 *     id
	 *     name
	 *     departmentId
	 *     accountId
	 *   }
	 * }
	 * ```
	 */
	@Query(() => [UserOutput])
	async users(
		@Args('filter', { type: () => UserFilterInput, nullable: true }) filter?: UserFilterInput,
	): Promise<UserOutput[]> {
		const entities = await this.userRepo.filter(filter);
		return entities.map(entity => this.userOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение пользователя по ID
	 *
	 * @description Query для получения одного пользователя по идентификатору. Output модель содержит только простые данные.
	 * Связи разрешаются через ResolveField методы.
	 *
	 * @param id - Идентификатор пользователя (типизированный как number)
	 * @returns Promise<UserOutput | null> - Output модель пользователя или null если не найден
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   user(id: 1) {
	 *     id
	 *     name
	 *     email
	 *   }
	 * }
	 * ```
	 */
	@Query(() => UserOutput, { nullable: true })
	async user(@Args('id', { type: () => Int }) id: number): Promise<UserOutput | null> {
		const entities = await this.userRepo.filter({ ids: [id] });
		return entities[0] ? this.userOutputMapper.entityToOutput(entities[0]) : null;
	}

	/**
	 * Разрешение связи с отделом пользователя
	 *
	 * @description ResolveField для получения связанного отдела. Parent всегда имеет тип основной модели Output (UserOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (DepartmentOutput).
	 *
	 * @param user - Parent объект типа UserOutput (основная модель)
	 * @returns Promise<DepartmentOutput | null> - Связанный Output тип отдела или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   users {
	 *     id
	 *     name
	 *     department {
	 *       id
	 *       name
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => SectionOutput, { nullable: true })
	async section(@Parent() user: UserOutput): Promise<SectionOutput | null> {
		const sectionId = user.sectionId;
		if (!sectionId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(SectionEntity).load(sectionId);
		return entity ? this.sectionOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с партнером пользователя
	 *
	 * @description ResolveField для получения связанного партнера. Parent всегда имеет тип основной модели Output (UserOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (DepartmentOutput).
	 *
	 * @param user - Parent объект типа UserOutput (основная модель)
	 * @returns Promise<DepartmentOutput | null> - Связанный Output тип партнера или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   users {
	 *     id
	 *     name
	 *     department {
	 *       id
	 *       title
	 *       address
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => DepartmentOutput, { nullable: true })
	async department(@Parent() user: UserOutput): Promise<DepartmentOutput | null> {
		const departmentId = user.departmentId;
		if (!departmentId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(DepartmentEntity).load(departmentId);
		return entity ? this.departmentOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с аккаунтом пользователя
	 *
	 * @description ResolveField для получения связанного аккаунта. Parent всегда имеет тип основной модели Output (UserOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (AccountOutput).
	 *
	 * @param user - Parent объект типа UserOutput (основная модель)
	 * @returns Promise<AccountOutput | null> - Связанный Output тип аккаунта или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   users {
	 *     id
	 *     name
	 *     account {
	 *       id
	 *       name
	 *       balance
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => AccountOutput, { nullable: true })
	async account(@Parent() user: UserOutput): Promise<AccountOutput | null> {
		const accountId = user.accountId;
		if (!accountId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(AccountEntity).load(accountId);
		return entity ? this.accountBaseOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с расширенными данными пользователя
	 *
	 * @description ResolveField для получения связанных расширенных данных пользователя. Parent всегда имеет тип основной модели Output (UserOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (UserExtOutput[]).
	 *
	 * @param user - Parent объект типа UserOutput (основная модель)
	 * @returns Promise<UserExtOutput[]> - Массив связанных Output типов расширенных данных
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   users {
	 *     id
	 *     name
	 *     userExts {
	 *       id
	 *       field
	 *       value
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => [UserExtOutput], { nullable: true })
	async userExts(@Parent() user: UserOutput): Promise<UserExtOutput[]> {
		this.userExtDataLoader.userExts().clear(user.id);
		const userExtEntities = await this.userExtDataLoader.userExts().load(user.id);
		return userExtEntities.map(entity => this.userExtOutputMapper.entityToOutput(entity));
	}

	/**
	 * Разрешение связи с ролями пользователя
	 *
	 * @description ResolveField для получения связанных ролей пользователя. Parent всегда имеет тип основной модели Output (UserOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (RoleOutput[]).
	 *
	 * @param user - Parent объект типа UserOutput (основная модель)
	 * @returns Promise<RoleOutput[]> - Массив связанных Output типов ролей
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   users {
	 *     id
	 *     name
	 *     roles {
	 *       id
	 *       name
	 *       title
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => [RoleOutput], { nullable: true })
	async roles(@Parent() user: UserOutput): Promise<RoleOutput[]> {
		const roleEntities = await this.userRolesDataLoader.userRoles().load(user.id);
		return roleEntities.map(entity => this.roleOutputMapper.entityToOutput(entity));
	}

	/**
	 * Разрешение связи с подразделениями доступа пользователя
	 *
	 * @description ResolveField для получения связанных подразделений доступа пользователя. Parent всегда имеет тип основной модели Output (UserOutput).
	 * Запрашивает даталоадер, который ищет entity, и обязательно мапит в связанный Output (DepartmentOutput[]).
	 *
	 * @param user - Parent объект типа UserOutput (основная модель)
	 * @returns Promise<DepartmentOutput[]> - Массив связанных Output типов подразделений
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   users {
	 *     id
	 *     name
	 *     accessDepartments {
	 *       id
	 *       title
	 *       address
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => [DepartmentOutput], { nullable: true })
	async accessDepartments(@Parent() user: UserOutput): Promise<DepartmentOutput[]> {
		const departmentEntities = await this.userDepartmentsDataLoader
			.userDepartments()
			.load(user.id);
		return departmentEntities.map(entity => this.departmentOutputMapper.entityToOutput(entity));
	}

	/**
	 * Разрешение связи с ответственным пользователем (headUser)
	 *
	 * @description ResolveField для получения ответственного пользователя. Parent всегда имеет тип основной модели Output (UserOutput).
	 * Использует HeadUserDataLoader для батчинга запросов и оптимизации производительности (избегает N+1 проблему).
	 *
	 * @param user - Parent объект типа UserOutput (основная модель)
	 * @returns Promise<UserBaseOutput | null> - Связанный Output тип ответственного пользователя или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   users {
	 *     id
	 *     name
	 *     headUser {
	 *       id
	 *       name
	 *       lastName
	 *       shortName
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => UserBaseOutput, { nullable: true })
	async headUser(@Parent() user: UserOutput): Promise<UserBaseOutput | null> {
		const headUserEntity = await this.headUserDataLoader.headUser().load(user.id);
		return headUserEntity ? this.userBaseOutputMapper.entityToOutput(headUserEntity) : null;
	}

	/**
	 * Разрешение связи с файлом фото пользователя
	 *
	 * @description ResolveField для получения файла фото пользователя. Parent всегда имеет тип основной модели Output (UserOutput).
	 * Использует FKDataLoader для батчинга запросов и оптимизации производительности (избегает N+1 проблему).
	 *
	 * @param user - Parent объект типа UserOutput (основная модель)
	 * @returns Promise<FileOutput | null> - Связанный Output тип файла или null
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   users {
	 *     id
	 *     name
	 *     photoFile {
	 *       id
	 *       filename
	 *       filepath
	 *       mimeType
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => FileOutput, { nullable: true })
	async photoFile(@Parent() user: UserOutput): Promise<FileOutput | null> {
		const photoFileId = user.photoFileId;
		if (!photoFileId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(FileEntity).load(photoFileId);
		return entity ? this.fileOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Создание нового пользователя
	 *
	 * @description Mutation для создания пользователя. Input имеет валидаторы и соответствующий тип в lib/service.
	 * Функция типизирована и возвращает Output модель с простыми данными.
	 *
	 * @param input - Input модель UserCreateInput с валидаторами
	 * @returns Promise<UserOutput> - Output модель созданного пользователя
	 *
	 * @example
	 * ```graphql
	 * mutation {
	 *   createUser(input: {
	 *     name: "Иван Иванов"
	 *     email: "ivan@example.com"
	 *     departmentId: 1
	 *   }) {
	 *     id
	 *     name
	 *     email
	 *   }
	 * }
	 * ```
	 */
	@Mutation(() => UserOutput)
	@UseGuards(AuthGuard)
	async createUser(@Args('input') input: UserCreateInput): Promise<UserOutput> {
		const entity = await this.userService.create(input);
		return this.userOutputMapper.entityToOutput(entity);
	}

	/**
	 * Обновление существующего пользователя
	 *
	 * @description Mutation для обновления пользователя. Input имеет валидаторы и соответствующий тип в lib/service.
	 * Функция типизирована и возвращает Output модель с простыми данными.
	 *
	 * @param input - Input модель UserUpdateInput с валидаторами (содержит id для обновления)
	 * @returns Promise<UserOutput> - Output модель обновленного пользователя
	 *
	 * @example
	 * ```graphql
	 * mutation {
	 *   updateUser(input: {
	 *     id: 1
	 *     name: "Иван Петров"
	 *     email: "ivan.petrov@example.com"
	 *   }) {
	 *     id
	 *     name
	 *     email
	 *   }
	 * }
	 * ```
	 */
	@Mutation(() => UserOutput)
	@UseGuards(AuthGuard)
	async updateUser(@Args('input') input: UserUpdateInput): Promise<UserOutput> {
		const entity = await this.userService.update(input.id, input);
		return this.userOutputMapper.entityToOutput(entity);
	}

	/**
	 * Удаление пользователя
	 *
	 * @description Mutation для удаления пользователя по ID. Параметр типизирован как UserID.
	 * Функция типизирована и возвращает boolean результат операции.
	 *
	 * @param id - Идентификатор пользователя (типизированный как UserID)
	 * @returns Promise<boolean> - Результат операции удаления
	 *
	 * @example
	 * ```graphql
	 * mutation {
	 *   deleteUser(id: 1)
	 * }
	 * ```
	 */
	@Mutation(() => Boolean)
	@UseGuards(AuthGuard)
	async deleteUser(@Args('id', { type: () => Int }) id: UserID): Promise<boolean> {
		return this.userService.delete(id);
	}
}

/**
 * UserBaseOutput Resolver - Резолвер для базовой модели пользователя
 *
 * @description GraphQL резолвер для UserBaseOutput. Добавляет ResolveField методы для связей.
 * Используется для разрешения полей в UserBaseOutput, который используется в разных местах (например, в PriceListUploadOutput).
 */
@Resolver(() => UserBaseOutput)
export class UserBaseOutputResolver {
	constructor(
		private readonly fkDataLoader: FKDataLoader,
		private readonly fileOutputMapper: FileOutputMapper,
	) {}

	/**
	 * Разрешение связи с файлом фото пользователя для UserBaseOutput
	 *
	 * @description ResolveField для получения файла фото пользователя. Parent имеет тип UserBaseOutput.
	 * Использует FKDataLoader для батчинга запросов и оптимизации производительности (избегает N+1 проблему).
	 *
	 * @param user - Parent объект типа UserBaseOutput
	 * @returns Promise<FileOutput | null> - Связанный Output тип файла или null
	 */
	@ResolveField(() => FileOutput, { nullable: true })
	async photoFile(@Parent() user: UserBaseOutput): Promise<FileOutput | null> {
		const photoFileId = user.photoFileId;
		if (!photoFileId) {
			return null;
		}
		const entity = await this.fkDataLoader.create(FileEntity).load(photoFileId);
		return entity ? this.fileOutputMapper.entityToOutput(entity) : null;
	}
}
