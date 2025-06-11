import { Args, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';
import { AuthGuard } from '../../guards/auth.guard';
import { UseGuards } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductSearch } from './product-search.model';
import { AccountEntity } from '../account/account.entity';
import { OfferService } from '../offer/offer.service';
import { ProductHitHistory } from './product-hit-history.model';
import { HitService } from '../hit/hit.service';
import { OfferQb } from '../offer/offer.qb';
import { HitEntity } from '../hit/hit.entity';
import { ProductQb } from './product.qb';
import { ProductOffer } from './product-offer.model';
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
		return this.productService.productOffer(account, productId, hitId, basketId);
	}
}
