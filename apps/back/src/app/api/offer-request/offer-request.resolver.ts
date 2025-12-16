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
} from '@ets/service';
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
@UseGuards(AuthGuard)
export class OfferRequestResolver {
	private readonly logger = new Logger(OfferRequestResolver.name);

	constructor(
		private readonly offerRequestService: OfferRequestService,
		private readonly offerRequestAIService: OfferRequestAIService,
		private readonly fkDataLoader: FKDataLoader,
		private readonly productOutputMapper: ProductOutputMapper,
		@Inject(PUB_SUB) private readonly pubSub: PubSub,
	) {}

	// ============================================
	// QUERIES
	// ============================================

	/**
	 * Получить одну проценку по ID
	 */
	@Query(() => OfferRequestOutput, { nullable: true })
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

		return OfferRequestItemOutputMapper.map(entity);
	}

	/**
	 * Обновить товар в проценке
	 */
	@Mutation(() => OfferRequestItemOutput)
	async updateOfferRequestItem(
		@Args('id', { type: () => Int }) id: number,
		@Args('input') input: UpdateOfferRequestItemInput,
		@AccountCtx() _account: AccountEntity,
	): Promise<OfferRequestItemOutput> {
		// TODO: Добавить проверку прав доступа через получение item и проверку offerRequest

		const entity = await this.offerRequestService.updateItem(id, input);
		this.logger.log(`Updated item ${id}`);

		return OfferRequestItemOutputMapper.map(entity);
	}

	/**
	 * Удалить товар из проценки
	 */
	@Mutation(() => Boolean)
	async removeOfferRequestItem(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
		// TODO: Добавить проверку прав доступа через получение item и проверку offerRequest

		const success = await this.offerRequestService.removeItem(id);
		this.logger.log(`Removed item ${id}: ${success}`);

		return success;
	}

	/**
	 * Отправить сообщение в чат проценки (с поддержкой AI)
	 */
	@Mutation(() => String)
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
		@Args('limit', { type: () => Int, nullable: true, defaultValue: 100 }) limit: number,
	): Promise<OfferRequestMessageOutput[]> {
		const messages = await this.offerRequestService.getMessages(parent.id, limit);
		return OfferRequestMessageOutputMapper.mapMany(messages);
	}

	// ============================================
	// SUBSCRIPTIONS
	// ============================================

	/**
	 * Подписка на новые сообщения в чате проценки
	 */
	@Subscription(() => OfferRequestMessageOutput, {
		filter: (payload, variables) => {
			// Фильтруем события только для запрошенной проценки
			return payload.offerRequestMessageAdded.offerRequestId === variables.offerRequestId;
		},
		resolve: payload => payload.offerRequestMessageAdded,
	})
	offerRequestMessageAdded(
		@Args('offerRequestId', { type: () => Int }) offerRequestId: number,
	): AsyncIterator<any> {
		this.logger.debug(`Subscription created for offer request ${offerRequestId}`);
		// @ts-expect-error - graphql-subscriptions types are not perfect
		return this.pubSub.asyncIterator('offerRequestMessageAdded');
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
