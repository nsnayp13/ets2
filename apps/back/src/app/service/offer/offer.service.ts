import { Injectable } from '@nestjs/common';
import { EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { OfferEntity } from './offer.entity';
import { PartnerMapEntity } from '../testEntity/partner-map.entity';
import { DiscountBrandEntity } from '../entity/discount-brand.entity';
import { AccountEntity } from '../entity/account.entity';
import { OfferQb } from '../offer/offer.qb';
import { OfferFilterType } from './offer-filter.type';
import { OfferCalculatedType } from './offer-calculated.type';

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

	async getCalculatedOffers(
		offers: OfferEntity[],
		acc: AccountEntity,
	): Promise<OfferCalculatedType[]> {
		const partnerMaps = await this.partnerMapRepo.findAll({ populate: ['to', 'from'] });
		const account = await this.accountRepo.findOneOrFail(acc.id, {
			populate: ['clientAccount.client.department'],
		});
		const accountDiscounts = await this.discountBrandRepo.find(
			{ account },
			{ populate: ['discount', 'discountNew'] },
		);

		return offers.map(o => {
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
			};
		});
	}
}
