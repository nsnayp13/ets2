import { Query, Resolver, Args, Mutation, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards, ForbiddenException } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCtx, ComponentRightsCtx } from '../../decorators/context.decorator';
import {
	MeetingRepository,
	MeetingService,
	ClientEntity,
	AddressEntity,
	UserEntity,
	FileEntity,
} from '@ets/service';
import { MeetingOutput } from './model/meeting.output';
import { MeetingFilterInput } from './model/meeting-filter.input';
import { MeetingCreateInput } from './model/meeting-create.input';
import { MeetingUpdateInput } from './model/meeting-update.input';
import { MeetingOutputMapper } from './mappers/meeting-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { ClientOutput } from '../client/model/client.output';
import { ClientOutputMapper } from '../client/mappers/client-output.mapper';
import { AddressOutput } from '../address/model/address.output';
import { AddressOutputMapper } from '../address/mappers/address-output.mapper';
import { UserOutput } from '../users/model/user.output';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';
import { FileOutput } from '../file/model/file.output';
import { FileOutputMapper } from '../file/mappers/file-output.mapper';

/**
 * Meeting Resolver - Резолвер для работы с Meeting
 *
 * @description GraphQL резолвер для управления Meeting. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => MeetingOutput)
@UseGuards(AuthGuard)
export class MeetingResolver {
	constructor(
		private readonly meetingService: MeetingService,
		private readonly meetingRepo: MeetingRepository,
		private readonly meetingOutputMapper: MeetingOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly clientOutputMapper: ClientOutputMapper,
		private readonly addressOutputMapper: AddressOutputMapper,
		private readonly userOutputMapper: UserOutputMapper,
		private readonly fileOutputMapper: FileOutputMapper,
	) {}

	/**
	 * Получение списка Meeting с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа MeetingFilterInput
	 * @returns Promise<MeetingOutput[]> - Массив Output моделей
	 */
	@Query(() => [MeetingOutput])
	async meetings(
		@Args('filter', { type: () => MeetingFilterInput, nullable: true })
		filter?: MeetingFilterInput,
	): Promise<MeetingOutput[]> {
		const entities = await this.meetingService.filter(filter ?? {});
		return entities.map(entity => this.meetingOutputMapper.entityToOutput(entity));
	}

	/**
	 * Получение одной встречи по ID
	 *
	 * @param id - ID встречи
	 * @returns Promise<MeetingOutput | null> - Output модель или null
	 */
	@Query(() => MeetingOutput, { nullable: true })
	async meeting(@Args('id', { type: () => Number }) id: number): Promise<MeetingOutput | null> {
		const entity = await this.meetingRepo.findById(id);
		return entity ? this.meetingOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Создание новой встречи
	 *
	 * @param input - Input модель для создания встречи
	 * @param user - Пользователь из контекста
	 * @returns Promise<MeetingOutput> - Созданная Output модель
	 */
	@Mutation(() => MeetingOutput)
	async createMeeting(
		@Args('input') input: MeetingCreateInput,
		@UserCtx() user: UserEntity,
		@ComponentRightsCtx() componentRightsKeys: string[] = [],
	): Promise<MeetingOutput> {
		this.assertClientsAccess(componentRightsKeys);

		// Передаем userId из контекста
		const entity = await this.meetingService.create({ ...input, userId: user.id });
		return this.meetingOutputMapper.entityToOutput(entity);
	}

	/**
	 * Обновление встречи
	 *
	 * @param input - Input модель для обновления встречи
	 * @param user - Пользователь из контекста
	 * @returns Promise<MeetingOutput> - Обновленная Output модель
	 */
	@Mutation(() => MeetingOutput)
	async updateMeeting(
		@Args('input') input: MeetingUpdateInput,
		@UserCtx() user: UserEntity,
		@ComponentRightsCtx() componentRightsKeys: string[] = [],
	): Promise<MeetingOutput> {
		this.assertClientsAccess(componentRightsKeys);

		// Передаем userId из контекста для безопасности
		const entity = await this.meetingService.update({ ...input, userId: user.id });
		return this.meetingOutputMapper.entityToOutput(entity);
	}

	/**
	 * Удаление встречи
	 *
	 * @param id - ID встречи
	 * @returns Promise<boolean> - true если удалено успешно
	 */
	@Mutation(() => Boolean)
	async deleteMeeting(@Args('id', { type: () => Number }) id: number): Promise<boolean> {
		await this.meetingService.delete(id);
		return true;
	}

	@ResolveField(() => ClientOutput, { nullable: true })
	async client(@Parent() parent: MeetingOutput): Promise<ClientOutput | null> {
		if (!parent.clientId) return null;
		const loader = this.fkDataLoader.create<ClientEntity>(ClientEntity);
		const entity = await loader.load(parent.clientId as any);
		return entity ? this.clientOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => AddressOutput, { nullable: true })
	async address(@Parent() parent: MeetingOutput): Promise<AddressOutput | null> {
		if (!parent.addressId) return null;
		const loader = this.fkDataLoader.create<AddressEntity>(AddressEntity);
		const entity = await loader.load(parent.addressId as any);
		return entity ? this.addressOutputMapper.entityToOutput(entity) : null;
	}

	@ResolveField(() => UserOutput, { nullable: true })
	async user(@Parent() parent: MeetingOutput): Promise<UserOutput | null> {
		if (!parent.userId) return null;
		const loader = this.fkDataLoader.create<UserEntity>(UserEntity);
		const entity = await loader.load(parent.userId as any);
		return entity ? this.userOutputMapper.entityToOutput(entity) : null;
	}

	/**
	 * Разрешение связи с файлами встречи
	 *
	 * @description ResolveField для получения связанных файлов встречи. Parent всегда имеет тип основной модели Output (MeetingOutput).
	 * Использует FKDataLoader для батчинга запросов и оптимизации производительности (избегает N+1 проблему).
	 *
	 * @param meeting - Parent объект типа MeetingOutput (основная модель)
	 * @returns Promise<FileOutput[]> - Массив связанных Output типов файлов
	 *
	 * @example
	 * ```graphql
	 * query {
	 *   meetings {
	 *     id
	 *     fileIds
	 *     files {
	 *       id
	 *       filename
	 *       filepath
	 *       mimeType
	 *       saved
	 *     }
	 *   }
	 * }
	 * ```
	 */
	@ResolveField(() => [FileOutput], { nullable: true })
	async files(@Parent() meeting: MeetingOutput): Promise<FileOutput[]> {
		if (!meeting.fileIds || meeting.fileIds.length === 0) {
			return [];
		}

		const loader = this.fkDataLoader.create<FileEntity>(FileEntity);
		const fileEntities = await Promise.all(meeting.fileIds.map(fileId => loader.load(fileId)));

		return fileEntities
			.filter((entity): entity is FileEntity => entity !== null)
			.map(entity => this.fileOutputMapper.entityToOutput(entity));
	}

	private assertClientsAccess(componentRightsKeys: string[]): void {
		if (!componentRightsKeys.includes('clients')) {
			throw new ForbiddenException('Нет права доступа к разделу клиентов (clients)');
		}
	}
}
