import { Args, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { HttpException, NotFoundException, UseGuards } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductSearch } from './product-search.model';
import { AccountEntity } from '../account/account.entity';
import { OfferService } from '../offer/offer.service';
import { ProductHitHistory } from './product-hit-history.model';
import { HitService } from '../hit/hit.service';
import { OfferQb } from '../offer/offer.qb';
import { HitEntity } from '../hit/hit.entity';
import { ProductQb } from './product.qb';
import { ProductImage, ProductOffer } from './product-offer.model';
import { KitService } from '../kit/kit.service';
import { AlternativeService } from '../alternative/alternative.service';
import { ComplexReplaceService } from '../complex/complex-replace.service';
import { AssociatedService } from '../associated/associated.service';
import { BasketService } from '../order/basket.service';
import { AccountCtx } from '../../decorators/context.decorator';
import { ProductStockService } from './product-stock.service';

@Resolver(() => ProductSearch)
@UseGuards(AuthGuard)
export class ProductResolver {
	constructor(
		private readonly em: EntityManager,
		private productService: ProductService,
		private offerService: OfferService,
		private hitService: HitService,
		private offerQb: OfferQb,
		private productQb: ProductQb,
		private kitService: KitService,
		private alternativeService: AlternativeService,
		private complexService: ComplexReplaceService,
		private associatedService: AssociatedService,
		private basketService: BasketService,
		private productStockService: ProductStockService,
	) {}

	@Query(() => [ProductHitHistory])
	@CreateRequestContext()
	async productHitHistory(@AccountCtx() account: AccountEntity): Promise<ProductHitHistory[]> {
		const hits = await this.hitService.getRepo().find(
			{ account, product: { $ne: null } },
			{
				limit: 10,
				orderBy: { id: 'desc' },
				populate: ['product.brand'],
			},
		);
		return hits.map<ProductHitHistory>(hit => ({
			id: hit.id,
			name: hit.product.name,
			brand: hit.product.brand.code,
			oem: hit.product.oem,
			productId: hit.product.id,
			dateCreate: hit.dateCreate,
		}));
	}

	@Query(() => [ProductHitHistory])
	@CreateRequestContext()
	async productHitHistoryByUser(
		@AccountCtx() account: AccountEntity,
	): Promise<ProductHitHistory[]> {
		const hits = await this.hitService.getRepo().find(
			{ account, product: { $ne: null } },
			{
				limit: 10,
				orderBy: { id: 'desc' },
				populate: ['product.brand'],
			},
		);
		return hits.map<ProductHitHistory>(hit => ({
			id: hit.id,
			name: hit.product.name,
			brand: hit.product.brand.code,
			oem: hit.product.oem,
			productId: hit.product.id,
			dateCreate: hit.dateCreate,
		}));
	}

	@Query(() => [ProductSearch])
	@CreateRequestContext()
	async productSearch(
		@AccountCtx() account: AccountEntity,
		@Args('query') query: string,
	): Promise<ProductSearch[]> {
		const products = await this.productQb
			.create()
			.withStockTypes(account.clientAccount.client.department.id)
			.withBrand()
			.filterOem(query)
			.filterActiveBrand()
			.qb.getResult();

		const hit = new HitEntity();
		hit.account = account;
		hit.text = query;
		hit.dateCreate = new Date();
		await this.em.persistAndFlush(hit);

		const res: ProductSearch[] = [];

		for await (const product of products) {
			res.push({
				brand: product.brand.code,
				hitKey: 'Qwe123',
				hitId: hit.id,
				id: product.id,
				name: product.name,
				oem: product.oem,
				stockType: product.stockType,
				total: await this.offerQb
					.create()
					.filter({
						productIds: [product.id],
						inSale: true,
					})
					.qb.select('id')
					.count(),
			});
		}

		return res;
	}

	/**
	 * Получает полную информацию о продукте, включая связанные данные
	 *
	 * @description
	 * Функция выполняет следующие действия:
	 * 1. Проверяет активность аккаунта
	 * 2. Получает данные о корзине, хите и продукте
	 * 3. Получает изображения продукта
	 * 4. Параллельно получает:
	 *    - Комплекты (kits) через {@link KitService}
	 *    - Альтернативные продукты через {@link AlternativeService}
	 *    - Комплексные замены через {@link ComplexReplaceService}
	 *    - Связанные продукты через {@link AssociatedService}
	 *    - Предложения через {@link OfferService}
	 * 5. Обновляет stockType для всех найденных продуктов через {@link ProductStockService}
	 * 6. Маппит все сущности в соответствующие модели
	 *
	 * @param account - Аккаунт пользователя {@link AccountEntity}
	 * @param productId - ID продукта
	 * @param hitId - ID хита
	 * @param basketId - ID корзины
	 *
	 * @returns {@link ProductOffer} Объект, содержащий:
	 * - Информацию о продукте (id, oem, brand)
	 * - Массив предложений (offers)
	 * - Массив комплектов (kits)
	 * - Массив альтернативных продуктов (alternatives)
	 * - Массив комплексных замен (complexReplaces)
	 * - Массив связанных продуктов (associated)
	 * - Массив изображений (images)
	 *
	 * @throws {HttpException} Если аккаунт неактивен
	 * @throws {NotFoundException} Если не найдены корзина, хит или продукт
	 */
	@Query(() => ProductOffer)
	@CreateRequestContext()
	async productOffer(
		@AccountCtx() account: AccountEntity,
		@Args('productId') productId: number,
		@Args('hitId') hitId: number,
		@Args('basketId') basketId: number,
	): Promise<ProductOffer> {
		if (!account.active) {
			throw new HttpException(`Account has no access`, 405);
		}

		const [basket, hit, product] = await Promise.all([
			this.basketService.getRepo().findOne({ id: basketId, account }),
			this.hitService.getRepo().findOne({ id: hitId, account }),
			this.productService.getRepo().findOne(productId, { populate: ['brand'] }),
		]);

		if (!basket) {
			throw new NotFoundException(`Basket with id ${basketId} not found`);
		}
		if (!hit) {
			throw new NotFoundException(`Hit with id ${hitId} not found`);
		}
		if (!product) {
			throw new NotFoundException(`Product with id ${productId} not found`);
		}

		const canHit = await this.hitService.checkHitLimit(account);
		if (!canHit) {
			throw new HttpException(`Hit limit out of available range`, 405);
		}

		const [kits, alternatives, complexReplaces, associated, offers, imageEntities] =
			await Promise.all([
				this.kitService.getKitsByProduct(product, true),
				this.alternativeService.getByProduct(product),
				this.complexService.getByProduct(product),
				this.associatedService.getByProduct(product),
				this.offerService.getCalculatedOffers(product, account, basket, hit),
				this.productService.getImages(product),
			]);

		// Собираем все продукты для обновления stockType
		const productsToUpdate = [
			...kits.map(kit => kit.product),
			...kits.flatMap(kit => kit.parts.getItems().map(part => part.product)),
			...alternatives.map(alt => alt.product),
			...complexReplaces.flatMap(complex => complex.complexProducts.map(cp => cp.product)),
			...associated.map(assoc => assoc.product),
		];

		// Обновляем stockType для всех продуктов
		await this.productStockService.updateProductsStockType(
			productsToUpdate,
			account.clientAccount.client.department.id,
		);

		const result = {
			product: {
				id: product.id,
				oem: product.oem,
				brand: product.brand.code,
			},
			offers,
			kits: kits.map(kit => this.kitService.mapKitMainToKit(kit)),
			alternatives: alternatives.map(alt =>
				this.alternativeService.mapAlternativeToModel(alt),
			),
			complexReplaces: complexReplaces.map(complex =>
				this.complexService.mapComplexToModel(complex),
			),
			associated: associated.map(assoc =>
				this.associatedService.mapProductToModel(assoc.product),
			),
			images: imageEntities.map<ProductImage>(image => ({
				id: image.id,
				path: image.path,
			})),
		};

		// Асинхронно создаем HitOffer после возврата ответа
		setTimeout(async () => {
			try {
				await this.hitService.createHitOffers(offers, hit);
			} catch (error) {
				console.error('Error creating HitOffer:', error);
			}
		}, 0);

		return result;
	}
}
