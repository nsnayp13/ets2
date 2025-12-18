import {
	Args,
	Int,
	Mutation,
	Parent,
	Query,
	ResolveField,
	Resolver,
	Subscription,
} from '@nestjs/graphql';
import { UseGuards, Logger, BadRequestException, Inject } from '@nestjs/common';
import { PubSub } from 'graphql-subscriptions';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountCtx, UserCtx } from '../../decorators/context.decorator';
import {
	AccountEntity,
	UserEntity,
	OfferRequestService,
	OfferRequestAIService,
	ProductEntity,
	OfferRequestItemRepository,
} from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { PUB_SUB } from '../../pubsub/pubsub.provider';
import { OfferRequestOutput } from './model/offer-request.output';
import { OfferRequestItemOutput } from './model/offer-request-item.output';
import { OfferRequestMessageOutput } from './model/offer-request-message.output';
import { CreateOfferRequestInput } from './model/offer-request-create.input';
import { UpdateOfferRequestInput } from './model/offer-request-update.input';
import { OfferRequestFilterInput } from './model/offer-request-filter.input';
import { CreateOfferRequestItemInput } from './model/offer-request-item-create.input';
import { UpdateOfferRequestItemInput } from './model/offer-request-item-update.input';
import { SendOfferRequestMessageInput } from './model/send-message.input';
import { OfferRequestOutputMapper } from './mappers/offer-request-output.mapper';
import { OfferRequestItemOutputMapper } from './mappers/offer-request-item-output.mapper';
import { OfferRequestMessageOutputMapper } from './mappers/offer-request-message-output.mapper';
import { OfferRequestItemChangedOutput } from './model/offer-request-item-changed.output';
import { OfferRequestEventOutput } from './model/offer-request-event.output';
import { BasketModel } from '../basket/model/basket.model';
import { ProductOutput } from '../products/model/product.output';
import { ProductOutputMapper } from '../products/mappers/product-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';

/**
 * OfferRequest Resolver
 *
 * @description GraphQL API для работы с проценками (offer requests).
 * Обрабатывает Query, Mutation и ResolveField с использованием DataLoaders.
 */
@Resolver(() => OfferRequestOutput)
export class OfferRequestResolver {
	private readonly logger = new Logger(OfferRequestResolver.name);

	constructor(
		private readonly offerRequestService: OfferRequestService,
		private readonly offerRequestAIService: OfferRequestAIService,
		private readonly fkDataLoader: FKDataLoader,
		private readonly productOutputMapper: ProductOutputMapper,
		private readonly offerRequestItemRepo: OfferRequestItemRepository,
		private readonly em: EntityManager,
		@Inject(PUB_SUB) private readonly pubSub: PubSub,
	) {}

	// ============================================
	// QUERIES
	// ============================================

	/**
	 * Получить одну проценку по ID
	 */
	@Query(() => OfferRequestOutput, { nullable: true })
	@UseGuards(AuthGuard)
	async offerRequest(
		@Args('id', { type: () => Int }) id: number,
		@AccountCtx() account: AccountEntity,
	): Promise<OfferRequestOutput | null> {
		const entity = await this.offerRequestService.getById(id);

		if (!entity) {
			return null;
		}

		// Проверка прав доступа: только владелец может видеть проценку
		if (entity.account.id !== account.id) {
			throw new BadRequestException('Access denied');
		}

		return OfferRequestOutputMapper.map(entity);
	}

	/**
	 * Получить список проценок по фильтру
	 */
	@Query(() => [OfferRequestOutput])
	@UseGuards(AuthGuard)
	async offerRequests(
		@Args('filter', { type: () => OfferRequestFilterInput, nullable: true })
		filter: OfferRequestFilterInput,
		@AccountCtx() account: AccountEntity,
	): Promise<OfferRequestOutput[]> {
		// Фильтруем только по текущему аккаунту
		const filterWithAccount = { ...filter, accountId: account.id };

		const entities = await this.offerRequestService.filter(filterWithAccount);
		return OfferRequestOutputMapper.mapMany(entities);
	}

	// ============================================
	// MUTATIONS
	// ============================================

	/**
	 * Создать новую проценку
	 */
	@Mutation(() => OfferRequestOutput)
	@UseGuards(AuthGuard)
	async createOfferRequest(
		@Args('input') input: CreateOfferRequestInput,
		@UserCtx() user: UserEntity,
	): Promise<OfferRequestOutput> {
		// Устанавливаем userId из контекста
		input.userId = user.id;

		const entity = await this.offerRequestService.create(input);
		this.logger.log(
			`Created offer request ${entity.id} for account ${input.accountId} by user ${user.id}`,
		);

		return OfferRequestOutputMapper.map(entity);
	}

	/**
	 * Обновить проценку
	 */
	@Mutation(() => OfferRequestOutput)
	@UseGuards(AuthGuard)
	async updateOfferRequest(
		@Args('id', { type: () => Int }) id: number,
		@Args('input') input: UpdateOfferRequestInput,
		@AccountCtx() account: AccountEntity,
	): Promise<OfferRequestOutput> {
		// Проверяем права доступа
		const existing = await this.offerRequestService.getById(id);
		if (!existing || existing.account.id !== account.id) {
			throw new BadRequestException('Offer request not found or access denied');
		}

		const entity = await this.offerRequestService.update(id, input);
		this.logger.log(`Updated offer request ${id}`);

		return OfferRequestOutputMapper.map(entity);
	}

	/**
	 * Удалить проценку
	 */
	@Mutation(() => Boolean)
	@UseGuards(AuthGuard)
	async deleteOfferRequest(
		@Args('id', { type: () => Int }) id: number,
		@AccountCtx() account: AccountEntity,
	): Promise<boolean> {
		// Проверяем права доступа
		const existing = await this.offerRequestService.getById(id);
		if (!existing || existing.account.id !== account.id) {
			throw new BadRequestException('Offer request not found or access denied');
		}

		const success = await this.offerRequestService.delete(id);
		this.logger.log(`Deleted offer request ${id}: ${success}`);

		return success;
	}

	/**
	 * Добавить товар в проценку
	 */
	@Mutation(() => OfferRequestItemOutput)
	@UseGuards(AuthGuard)
	async addOfferRequestItem(
		@Args('input') input: CreateOfferRequestItemInput,
		@AccountCtx() account: AccountEntity,
	): Promise<OfferRequestItemOutput> {
		// Проверяем права доступа
		const offerRequest = await this.offerRequestService.getById(input.offerRequestId);
		if (!offerRequest || offerRequest.account.id !== account.id) {
			throw new BadRequestException('Offer request not found or access denied');
		}

		const entity = await this.offerRequestService.addItem(input);
		this.logger.log(`Added item ${entity.id} to offer request ${input.offerRequestId}`);

		// Популируем связи для публикации
		await this.em.populate(entity, ['product', 'product.brand', 'hit']);

		const output = OfferRequestItemOutputMapper.map(entity);

		// Публикуем событие для подписчиков
		if (this.pubSub) {
			const itemChangedPayload = {
				...output,
				action: 'added' as const,
				offerRequestId: input.offerRequestId,
			};

			// Публикуем в старую подписку для обратной совместимости
			await this.pubSub.publish('offerRequestItemChanged', {
				offerRequestItemChanged: itemChangedPayload,
			});

			// Публикуем в объединенную подписку
			await this.pubSub.publish('offerRequestEvent', {
				offerRequestEvent: {
					type: 'item',
					offerRequestId: input.offerRequestId,
					item: itemChangedPayload,
				},
			});

			this.logger.log(`Published item added event for item ${entity.id}`);
		}

		return output;
	}

	/**
	 * Обновить товар в проценке
	 */
	@Mutation(() => OfferRequestItemOutput)
	@UseGuards(AuthGuard)
	async updateOfferRequestItem(
		@Args('id', { type: () => Int }) id: number,
		@Args('input') input: UpdateOfferRequestItemInput,
		@AccountCtx() _account: AccountEntity,
	): Promise<OfferRequestItemOutput> {
		// TODO: Добавить проверку прав доступа через получение item и проверку offerRequest

		const entity = await this.offerRequestService.updateItem(id, input);
		this.logger.log(`Updated item ${id}`);

		// Популируем связи для публикации
		await this.em.populate(entity, ['product', 'product.brand', 'hit', 'offerRequest']);

		const output = OfferRequestItemOutputMapper.map(entity);

		// Публикуем событие для подписчиков
		if (this.pubSub) {
			const itemChangedPayload = {
				...output,
				action: 'updated' as const,
				offerRequestId: entity.offerRequest.id,
			};

			// Публикуем в старую подписку для обратной совместимости
			await this.pubSub.publish('offerRequestItemChanged', {
				offerRequestItemChanged: itemChangedPayload,
			});

			// Публикуем в объединенную подписку
			await this.pubSub.publish('offerRequestEvent', {
				offerRequestEvent: {
					type: 'item',
					offerRequestId: entity.offerRequest.id,
					item: itemChangedPayload,
				},
			});

			this.logger.log(`Published item updated event for item ${id}`);
		}

		return output;
	}

	/**
	 * Удалить товар из проценки
	 */
	@Mutation(() => Boolean)
	@UseGuards(AuthGuard)
	async removeOfferRequestItem(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
		// TODO: Добавить проверку прав доступа через получение item и проверку offerRequest

		// Получаем item перед удалением для публикации события
		const item = await this.offerRequestItemRepo.findOne(id, {
			populate: ['offerRequest'],
		});

		const success = await this.offerRequestService.removeItem(id);
		this.logger.log(`Removed item ${id}: ${success}`);

		// Публикуем событие для подписчиков
		if (success && item && this.pubSub) {
			const itemChangedPayload = {
				id,
				action: 'removed' as const,
				offerRequestId: item.offerRequest.id,
			};

			// Публикуем в старую подписку для обратной совместимости
			await this.pubSub.publish('offerRequestItemChanged', {
				offerRequestItemChanged: itemChangedPayload,
			});

			// Публикуем в объединенную подписку
			await this.pubSub.publish('offerRequestEvent', {
				offerRequestEvent: {
					type: 'item',
					offerRequestId: item.offerRequest.id,
					item: itemChangedPayload,
				},
			});

			this.logger.log(`Published item removed event for item ${id}`);
		}

		return success;
	}

	/**
	 * Отправить сообщение в чат проценки (с поддержкой AI)
	 */
	@Mutation(() => String)
	@UseGuards(AuthGuard)
	async sendOfferRequestMessage(
		@Args('input') input: SendOfferRequestMessageInput,
		@AccountCtx() account: AccountEntity,
	): Promise<string> {
		// Проверяем права доступа
		const offerRequest = await this.offerRequestService.getById(input.offerRequestId);
		if (!offerRequest || offerRequest.account.id !== account.id) {
			throw new BadRequestException('Offer request not found or access denied');
		}

		// Обработка файлов
		let audioFile: { buffer: Buffer; mimeType: string } | undefined;
		let imageFile: { buffer: Buffer; mimeType: string } | undefined;

		if (input.audioFile) {
			const upload = await input.audioFile;
			const stream = upload.createReadStream();
			const chunks: Buffer[] = [];
			for await (const chunk of stream) {
				chunks.push(chunk);
			}
			const buffer = Buffer.concat(chunks);
			audioFile = { buffer, mimeType: upload.mimetype };
		}

		if (input.imageFile) {
			const upload = await input.imageFile;
			const stream = upload.createReadStream();
			const chunks: Buffer[] = [];
			for await (const chunk of stream) {
				chunks.push(chunk);
			}
			const buffer = Buffer.concat(chunks);
			imageFile = { buffer, mimeType: upload.mimetype };
		}

		// Обработка через AI сервис
		const response = await this.offerRequestAIService.processUserMessage({
			offerRequestId: input.offerRequestId,
			accountId: account.id,
			text: input.text,
			audioFile,
			imageFile,
		});

		this.logger.log(`Processed AI message for offer request ${input.offerRequestId}`);

		return response;
	}

	// ============================================
	// RESOLVE FIELDS
	// ============================================

	/**
	 * Получить корзину проценки
	 */
	@ResolveField(() => BasketModel, { nullable: true })
	async basket(@Parent() parent: OfferRequestOutput): Promise<BasketModel | null> {
		const entity = await this.offerRequestService.getById(parent.id);
		if (!entity || !entity.basket) {
			return null;
		}

		// BasketEntity и BasketModel совместимы по структуре
		return entity.basket as unknown as BasketModel;
	}

	/**
	 * Получить товары проценки
	 */
	@ResolveField(() => [OfferRequestItemOutput])
	async items(@Parent() parent: OfferRequestOutput): Promise<OfferRequestItemOutput[]> {
		const items = await this.offerRequestService.getItems(parent.id);
		return OfferRequestItemOutputMapper.mapMany(items);
	}

	/**
	 * Получить сообщения чата
	 */
	@ResolveField(() => [OfferRequestMessageOutput])
	async messages(
		@Parent() parent: OfferRequestOutput,
		@Args('limit', { type: () => Int, nullable: true, defaultValue: 1000 }) limit: number,
	): Promise<OfferRequestMessageOutput[]> {
		this.logger.log(
			`[OfferRequestResolver] Loading messages for offer request ${parent.id}, limit: ${limit}`,
		);
		const messages = await this.offerRequestService.getMessages(parent.id, limit);
		this.logger.log(
			`[OfferRequestResolver] Loaded ${messages.length} messages for offer request ${parent.id}`,
		);
		const mapped = OfferRequestMessageOutputMapper.mapMany(messages);
		this.logger.log(
			`[OfferRequestResolver] Mapped ${mapped.length} messages for offer request ${parent.id}`,
		);
		return mapped;
	}

	// ============================================
	// SUBSCRIPTIONS
	// ============================================

	/**
	 * Подписка на новые сообщения в чате проценки
	 */
	@Subscription(() => OfferRequestMessageOutput, {
		filter: (payload, variables) => {
			// Фильтруем только по ID проценки, без авторизации
			const eventOfferRequestId = payload.offerRequestMessageAdded.offerRequestId;
			const requestedOfferRequestId = variables.offerRequestId;

			return eventOfferRequestId === requestedOfferRequestId;
		},
		resolve: payload => payload.offerRequestMessageAdded,
	})
	offerRequestMessageAdded(
		@Args('offerRequestId', { type: () => Int }) offerRequestId: number,
	): AsyncIterator<any> {
		// Без авторизации - просто подписка по offerRequestId
		this.logger.log(
			`[OfferRequestResolver] Subscription created for offer request ${offerRequestId} (no auth)`,
		);

		// Используем asyncIterableIterator из PubSub (для graphql-subscriptions 3.0.0+)
		return (this.pubSub as any).asyncIterableIterator('offerRequestMessageAdded');
	}

	/**
	 * Подписка на изменения товаров в проценке
	 */
	@Subscription(() => OfferRequestItemChangedOutput, {
		filter: (payload, variables) => {
			// Фильтруем только по ID проценки, без авторизации
			const eventOfferRequestId = payload.offerRequestItemChanged.offerRequestId;
			const requestedOfferRequestId = variables.offerRequestId;

			return eventOfferRequestId === requestedOfferRequestId;
		},
		resolve: payload => payload.offerRequestItemChanged,
	})
	offerRequestItemChanged(
		@Args('offerRequestId', { type: () => Int }) offerRequestId: number,
	): AsyncIterator<any> {
		// Без авторизации - просто подписка по offerRequestId
		this.logger.log(
			`[OfferRequestResolver] Subscription created for items in offer request ${offerRequestId} (no auth)`,
		);

		// Используем asyncIterableIterator из PubSub (для graphql-subscriptions 3.0.0+)
		return (this.pubSub as any).asyncIterableIterator('offerRequestItemChanged');
	}

	/**
	 * Объединенная подписка на события проценки (сообщения и товары)
	 */
	@Subscription(() => OfferRequestEventOutput, {
		filter: (payload, variables) => {
			// Фильтруем только по ID проценки, без авторизации
			const eventOfferRequestId = payload.offerRequestEvent.offerRequestId;
			const requestedOfferRequestId = variables.offerRequestId;

			return eventOfferRequestId === requestedOfferRequestId;
		},
		resolve: payload => payload.offerRequestEvent,
	})
	offerRequestEvent(
		@Args('offerRequestId', { type: () => Int }) offerRequestId: number,
	): AsyncIterator<any> {
		// Без авторизации - просто подписка по offerRequestId
		this.logger.log(
			`[OfferRequestResolver] Unified subscription created for offer request ${offerRequestId} (no auth)`,
		);

		// Используем asyncIterableIterator из PubSub (для graphql-subscriptions 3.0.0+)
		return (this.pubSub as any).asyncIterableIterator('offerRequestEvent');
	}
}

/**
 * OfferRequestItem Resolver для ResolveField
 */
@Resolver(() => OfferRequestItemOutput)
export class OfferRequestItemResolver {
	constructor(
		private readonly fkDataLoader: FKDataLoader,
		private readonly productOutputMapper: ProductOutputMapper,
	) {}

	/**
	 * Получить товар для item
	 *
	 * @description ResolveField для загрузки связанного товара через FKDataLoader
	 * @param item - Parent объект OfferRequestItemOutput
	 * @returns Promise<ProductOutput | null> - Связанный товар
	 */
	@ResolveField(() => ProductOutput, { nullable: true })
	async product(@Parent() item: OfferRequestItemOutput): Promise<ProductOutput | null> {
		const productId = item.productId;
		if (!productId) {
			return null;
		}

		const entity = await this.fkDataLoader.create(ProductEntity).load(productId);
		return entity ? this.productOutputMapper.entityToOutput(entity) : null;
	}
}
