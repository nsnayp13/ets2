import { Injectable } from '@nestjs/common';
import { EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { OfferEntity } from './offer.entity';
import { PartnerMapEntity } from '../testEntity/partner-map.entity';
import { DiscountBrandEntity } from '../entity/discount-brand.entity';
import { AccountEntity } from '../account/account.entity';
import { OfferQb } from '../offer/offer.qb';
import { OfferFilterType } from './offer-filter.type';
import { OfferCalculatedType } from './offer-calculated.type';
import { BasketEntity } from '../order/basket.entity';
import { ItemEntity } from '../order/item.entity';
import { ProductEntity } from '../product/product.entity';
import { HitEntity } from '../hit/hit.entity';
import { HitService } from '../hit/hit.service';
import { LoyaltyService } from '../loyalty/loyalty.service';

@Injectable()
export class OfferService {
	constructor(
		@InjectRepository(OfferEntity) private offerRepo: EntityRepository<OfferEntity>,
		@InjectRepository(PartnerMapEntity)
		private partnerMapRepo: EntityRepository<PartnerMapEntity>,
		@InjectRepository(DiscountBrandEntity)
		private discountBrandRepo: EntityRepository<DiscountBrandEntity>,
		@InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
		private offerQb: OfferQb,
		@InjectRepository(ItemEntity) private itemRepo: EntityRepository<ItemEntity>,
		private hitService: HitService,
		private loyaltyService: LoyaltyService,
	) {}

	/**
	 * @description @description Поиск `OfferEntity`
	 * @return ids `number[]`
	 * */
	async filterIds(filter: OfferFilterType): Promise<number[]> {
		const offerQb = this.offerQb.create();
		const offerIds = (await offerQb.filter(filter).qb.select('id')).map(o => o.id);
		return offerIds;
	}

	async getCalculatedOffers(
		product: ProductEntity,
		account: AccountEntity,
		basket: BasketEntity,
		hit: HitEntity,
	): Promise<OfferCalculatedType[]> {
		console.log(hit);
		// TODO Добавить поле в hit.realized - значчит что hitId уже был использован, чтобы посмотреть предложения по товару
		// TODO Добавить поле tokenId & ip в hit чтобы понимать кто колотил, а в токен ip

		const offers = await this.filter({
			inSale: true,
			crossGroupIdOld: product.crossGroupIdOld,
		});
		const offersCalculated = await this.calculatedOffers(offers, account, basket);
		offersCalculated.sort((a, b) =>
			a.srok > b.srok && a.priceCalculated > b.priceCalculated ? 1 : -1,
		);
		return offersCalculated;

		//TODO Запись о пробое и задача в bull
	}

	/**
	 * @description @description Поиск OfferEntity
	 * */
	async filter(filter: OfferFilterType): Promise<OfferEntity[]> {
		const offerIds = await this.filterIds(filter);
		const offers = await this.offerRepo.find(
			{
				id: { $in: offerIds },
			},
			{
				populate: ['product.brand', 'priceList.department'],
			},
		);
		return offers;
	}

	async calculatedOffers(
		offers: OfferEntity[],
		acc: AccountEntity,
		basket: BasketEntity,
	): Promise<OfferCalculatedType[]> {
		const partnerMaps = await this.partnerMapRepo.findAll({ populate: ['to', 'from'] });
		const account = await this.accountRepo.findOneOrFail(acc.id, {
			populate: ['clientAccount.client.department'],
		});

		// Получаем информацию о бонусной программе
		const { loyalty, brandRates } = await this.loyaltyService.getLoyaltyInfo(account);

		const accountDiscounts = await this.discountBrandRepo.find(
			{ account },
			{ populate: ['discount', 'discountNew'] },
		);

		const itemsBasket = await this.itemRepo.find(
			{
				basket,
				offer: { id: { $in: offers.map(o => o.id) } },
				status: { code: 'B.' },
			},
			{ populate: ['offer'] },
		);

		return offers.map<OfferCalculatedType>(o => {
			const basketItem = itemsBasket.find(item => item.offer.id === o.id);

			const vector = partnerMaps.find(
				p =>
					p.to.id === account.clientAccount.client.department.id &&
					p.from.id === o.priceList.department.id,
			);
			const discountBrand = accountDiscounts.find(d => d.brand.id === o.product.brand.id);

			const priceCalculated = Math.round(
				o.price * (vector?.coef ?? 1) * (discountBrand?.discount?.coef ?? 1),
			);

			// Рассчитываем бонусные баллы
			const loyaltyScope = this.loyaltyService.calculateLoyaltyScope(
				priceCalculated,
				o.product.brand,
				loyalty,
				brandRates,
			);

			return {
				id: o.id,
				productId: o.product.id,
				name: o.name,
				brand: o.product.brand.code,
				crossGroupId: o.product?.crossGroup?.id,
				price: o.price,
				priceCalculated,
				srok: vector.srok ?? 0,
				rest: o.rest,
				priceListId: o.priceList.id,
				inSale: o.priceList.status === 'Wk' && o.isActual === true && o.rest > 0,
				loyaltyScope,
				basketItem: basketItem
					? {
							id: basketItem.id,
							quantity: basketItem.qty,
							productId: basketItem.offer.product.id.toString(),
							name: basketItem.offer.name,
							price: basketItem.price,
							sum: basketItem.price * (basketItem.qty || 0),
						}
					: undefined,
			};
		});
	}
}
