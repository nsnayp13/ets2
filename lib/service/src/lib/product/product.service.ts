import { Injectable, HttpException, NotFoundException } from '@nestjs/common';
import { EntityManager, EntityRepository, FindOptions } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ProductEntity } from './product.entity';
import { AccountEntity } from '../account/account.entity';
import { OfferQb } from '../offer/offer.qb';
import { ProductImageEntity } from './image/product-image.entity';
import { ProductOfferInterface } from './product-offer.interface';
import { BasketEntity } from '../order/basket.entity';
import { BasketService } from '../order/basket.service';
import { HitService } from '../hit/hit.service';
import { KitService } from '../kit/kit.service';
import { AlternativeService } from '../alternative/alternative.service';
import { ComplexReplaceService } from '../complex/complex-replace.service';
import { AssociatedService } from '../associated/associated.service';
import { OfferService } from '../offer/offer.service';
import { ProductStockService } from './stock/product-stock.service';
import { ProductTypeEntity } from '../testEntity/product-type.entity';
import { ProductParamEntity } from './product-param.entity';
import { ProductQb } from './product.qb';
import { HitEntity } from '../hit/hit.entity';
import { StockType } from './stock/stock-type.enum';

export interface ProductSearchResult {
	id: number;
	oem: string;
	brand: string;
	name: string;
	stockType?: StockType;
	hitId: number;
	hitKey?: string;
	total: number;
	department?: number;
}

@Injectable()
export class ProductService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(ProductEntity) private productRepo: EntityRepository<ProductEntity>,
		@InjectRepository(ProductTypeEntity)
		private productTypeRepo: EntityRepository<ProductTypeEntity>,
		private offerQb: OfferQb,
		private productQb: ProductQb,
		private basketService: BasketService,
		private hitService: HitService,
		private kitService: KitService,
		private alternativeService: AlternativeService,
		private complexService: ComplexReplaceService,
		private associatedService: AssociatedService,
		private offerService: OfferService,
		private productStockService: ProductStockService,
	) {}

	getRepo(): EntityRepository<ProductEntity> {
		return this.productRepo;
	}

	// Методы для работы со спец группами (аналог specialGroupRepo)
	async getSpecialGroupIsSale(): Promise<ProductTypeEntity> {
		return this.productTypeRepo.findOneOrFail(1);
	}

	async getSpecialGroupStar(): Promise<ProductTypeEntity> {
		return this.productTypeRepo.findOneOrFail(2);
	}

	// async searchByOem(oem: string): Promise<ProductEntity[]> {
	// 	return this.productRepo.find(
	// 		{
	// 			oem: oem.replace(/[^\p{L}\p{N}]/gu, ''),
	// 			brand: { id: { $ne: 19010 }, treated: true, markDeletion: false },
	// 		},
	// 		{ populate: ['crossGroup'] },
	// 	);
	// }

	async getImages(product: ProductEntity): Promise<ProductImageEntity[]> {
		return this.em
			.getRepository(ProductImageEntity)
			.find(
				{ product: { crossGroup: product.crossGroup } },
				{ populate: ['product', 'product.brand'] },
			);
	}

	async offersActualByProduct(product: ProductEntity) {
		const crosses = await this.crosses(product);
		const qb = this.offerQb.filter({
			productIds: crosses.map(c => c.id),
			inSale: true,
		});
		qb.qb.select('id');
		return qb.qb.getResult();
	}

	async crosses(
		product: ProductEntity | number,
		options?: FindOptions<ProductEntity, never, 'id', never>,
	) {
		if (typeof product === 'number') {
			product = await this.productRepo.findOneOrFail(product);
		}
		if (product.crossGroup) {
			return this.productRepo.find({ crossGroup: { products: product } }, { ...options });
		}
		return this.productRepo.find({ crossGroup: { products: product } }, { ...options });
	}

	getParamsByProduct(product: ProductEntity) {
		return this.em.getRepository(ProductParamEntity).find({ product, typeId: null });
	}

	async reportOffersOur() {
		const res = await this.em.getConnection().execute(`select *
                                                       from offer_stock_mv_3`);

		return res.map((i, index) => {
			i.id = index + 1;
			return i;
		});
	}

	/**
	 * Получает полную информацию о продукте, включая связанные данные
	 *
	 * @description
	 * Функция выполняет следующие действия:
	 * 1. Проверяет активность аккаунта
	 * 2. Получает данные о корзине, хите и продукте
	 * 3. Получает изображения продукта
	 * 4. Параллельно получает (только если запрошено):
	 *    - Комплекты (kits) через {@link KitService}
	 *    - Альтернативные продукты через {@link AlternativeService}
	 *    - Комплексные замены через {@link ComplexReplaceService}
	 *    - Связанные продукты через {@link AssociatedService}
	 *    - Предложения через {@link OfferService}
	 *    - Тех параметры через {@link ProductService}
	 * 5. Обновляет stockType для всех найденных продуктов через {@link ProductStockService}
	 * 6. Маппит все сущности в соответствующие модели
	 *
	 * @param account - Аккаунт пользователя {@link AccountEntity}
	 * @param productId - ID продукта
	 * @param hitId - ID хита
	 * @param basketId - ID корзины
	 * @param withKits - Загружать ли комплекты
	 * @param withAlternatives - Загружать ли альтернативы
	 * @param withComplexReplaces - Загружать ли комплексные замены
	 * @param withAssociated - Загружать ли связанные продукты
	 * @param withParams - Загружать ли тех инфо
	 *
	 * @returns {@link ProductOffer} Объект, содержащий:
	 * - Информацию о продукте (id, oem, brand)
	 * - Массив предложений (offers)
	 * - Массив комплектов (kits) - опционально
	 * - Массив альтернативных продуктов (alternatives) - опционально
	 * - Массив комплексных замен (complexReplaces) - опционально
	 * - Массив связанных продуктов (associated) - опционально
	 * - Массив изображений (images)
	 *
	 * @throws {HttpException} Если аккаунт неактивен
	 * @throws {NotFoundException} Если не найдены корзина, хит или продукт
	 */
	async productOffer(
		account: AccountEntity,
		productId: number,
		hitId: number | undefined,
		basketId?: number,
		withKits = false,
		withAlternatives = false,
		withComplexReplaces = false,
		withAssociated = false,
		withParams = false,
	): Promise<ProductOfferInterface> {
		if (!account.active) {
			throw new HttpException(`Account has no access`, 405);
		}

		const department = account.client?.department ?? account.branch;
		if (!department) {
			throw new HttpException('Account department not found', 400);
		}

		const product = await this.productRepo.findOne(productId, {
			populate: ['brand', ...(withKits ? (['crossGroup'] as const) : [])],
		});
		if (!product) {
			throw new NotFoundException(`Product with id ${productId} not found`);
		}

		let effectiveHitId: number;
		if (hitId != null && hitId !== undefined) {
			const hit = await this.hitService.getRepo().findOne({ id: hitId, account });
			if (!hit) {
				throw new NotFoundException(`Hit with id ${hitId} not found`);
			}
			effectiveHitId = hitId;
		} else {
			// По клику на комплект/связанный: hit создаётся по клику, без привязки к поиску
			const hit = this.em.create(HitEntity, {
				account,
				text: [product.brand?.code, product.oem].filter(Boolean).join(' ').trim() || String(productId),
				dateCreate: new Date(),
				type: 0,
				product: null,
				user: null,
				inStock: false,
				qtyBestOffer: null,
				priceBestOffer: null,
			});
			await this.em.persistAndFlush(hit);
			effectiveHitId = hit.id;
		}

		const canHit = await this.hitService.checkHitLimit(account);
		if (!canHit) {
			throw new HttpException(`Hit limit out of available range`, 405);
		}

		this.em.clear();

		// Подготавливаем промисы для условной загрузки
		const [offers, imageEntities, kits, alternatives, complexReplaces, associated, params] =
			await Promise.all([
				this.offerService.getCalculatedOffers({
					product,
					account,
					// basket, // Временно закомментировано: basketItem через overlay на фронте
					basket: undefined,
					hitId: effectiveHitId,
				}),
				this.getImages(product),
				withKits ? this.kitService.getKitsByProduct(product, true) : Promise.resolve([]),
				withAlternatives
					? this.alternativeService.getByProduct(product)
					: Promise.resolve([]),
				withComplexReplaces
					? this.complexService.getByProduct(product)
					: Promise.resolve([]),
				withAssociated ? this.associatedService.getByProduct(product) : Promise.resolve([]),
				withParams ? this.getParamsByProduct(product) : Promise.resolve([]),
			]);

		// Обновляем stockType для всех найденных продуктов
		const productsToUpdate: ProductEntity[] = [
			...kits.map(kit => kit.product),
			...kits.flatMap(kit => kit.parts.map(part => part.product)),
			...alternatives.map(alt => alt.product),
			...complexReplaces.flatMap(complex => complex.complexProducts.map(cp => cp.product)),
			...associated.map(assoc => assoc.product),
		];

		if (productsToUpdate.length > 0) {
			await this.productStockService.updateProductsStockType(productsToUpdate, department.id);
		}

		const result: ProductOfferInterface = {
			product: {
				id: product.id,
				oem: product.oem,
				brand: product.brand.code,
				name: product.name,
				groupId: product.groupId ?? undefined,
			},
			offers,
			images: imageEntities.map(image => ({
				id: image.id,
				path: image.path,
				productId: image.product.id,
				brand: image.product?.brand?.code ?? undefined,
				oem: image.product?.oem ?? undefined,
			})),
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
			params: params,
		};

		// setTimeout(async () => {
		// 	try {
		// 		await this.hitService.createHitOffers(offers, hit);
		// 	} catch (error) {
		// 		console.error('Error creating HitOffer:', error);
		// 	}
		// }, 0);

		return result;
	}

	/**
	 * Поиск товаров по артикулу с учетом stockTypes и других параметров
	 *
	 * @param departmentId - ID департамента для расчета stockTypes
	 * @param query - Артикул для поиска
	 * @param accountId - ID аккаунта для создания hit
	 * @param brand - Код бренда (опционально)
	 * @param type - Тип hit (опционально)
	 * @returns Promise<ProductSearchResult[]> - Массив найденных товаров
	 */
	async searchProducts(
		departmentId: number,
		query: string,
		accountId: number,
		brand?: string,
		type?: number,
	): Promise<ProductSearchResult[]> {
		// Получаем account для создания hit (без populate связей)
		const account = await this.em.findOne(AccountEntity, accountId);
		if (!account) {
			throw new NotFoundException(`Account with id ${accountId} not found`);
		}

		// Используем ProductQb с фильтрацией как в siteapi findByOem
		const qb = this.productQb
			.create()
			.withStockTypes(departmentId)
			.withBrand()
			.filterOem(query)
			.filterActiveBrand()
			.filterMainBrandOnly()
			.filterProductNotMakeDel();

		if (brand) {
			qb.filterBrand(brand);
		}

		const products = await qb.qb.getResult();

		// Создаем Hit для поиска (один hit для всех продуктов в запросе)
		const hit = this.em.create(HitEntity, {
			account,
			text: query,
			dateCreate: new Date(),
			type: type ?? 0,
			product: null,
			user: null,
			inStock: false,
			qtyBestOffer: null,
			priceBestOffer: null,
		});
		await this.em.persistAndFlush(hit);

		// Формируем результат с подсчетом количества offers для каждого продукта
		const result: ProductSearchResult[] = [];

		for await (const product of products.slice(0, 20)) {
			// Подсчитываем количество offers для продукта
			const total = await this.offerQb
				.create()
				.filter({
					productIds: [product.id],
					inSale: true,
				})
				.qb.select('id')
				.count();

			result.push({
				id: product.id,
				oem: product.oem || '',
				brand: product.brand?.code || '',
				name: product.name || '',
				stockType: product.stockType as StockType | undefined,
				hitId: hit.id,
				hitKey: 'Qwe123',
				total: total,
				department: departmentId,
			});
		}

		return result;
	}
}
