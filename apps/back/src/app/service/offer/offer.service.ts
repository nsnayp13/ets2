import { HttpException, Injectable } from '@nestjs/common';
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
import { BasketService } from '../order/basket.service';
import { ItemEntity } from '../order/item.entity';
import { ProductEntity } from '../product/product.entity';
import { Period } from '../../utils/period.service';
import { HitEntity } from '../hit/hit.entity';
import { HitService } from '../hit/hit.service';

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
		// TODO Добавить поле в hit.realized - значчит что hitId уже был использован, чтобы посмотреть предложения по товару
		// TODO Добавить поле tokenId & ip в hit чтобы понимать кто колотил, а в токен ip

		const hitsCount = await this.hitService
			.createQb()
			.filter({
				accountIds: [account.id],
				period: Period.LAST_24H,
			})
			.qb.count();

		if (hitsCount > account.maxHitCount) {
			throw new HttpException(`Hit limit out of available range`, 405);
		}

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

			return {
				id: o.id,
				productId: o.product.id,
				name: o.name,
				brand: o.product.brand.code,
				crossGroupId: o.product?.crossGroup?.id,
				price: o.price,
				priceCalculated: Math.round(
					o.price * (vector?.coef ?? 1) * (discountBrand?.discount?.coef ?? 1),
				),
				srok: vector.srok ?? 0,
				rest: o.rest,
				priceListId: o.priceList.id,
				inSale: o.priceList.status === 'Wk' && o.isActual === true && o.rest > 0,
				basketPrice: basketItem?.price,
				multQtySale: o.multQtySale,
				delivery: {
					air: {
						priceSum: vector.airPrice,
						days: vector.airTimeframe,
					},
					days: vector.srok ?? 0,
				},
			};
		});
	}
}
