import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { MikroORM } from '@mikro-orm/core';
import { HitEntity } from './hit.entity';
import { HitQb } from './hit.qb';
import { AccountEntity } from '../account/account.entity';
import { Period } from '../utils/period.service';
import { HitOffer } from './hit-offer.entity';
import { OfferCalculatedType } from '../offer/offer-calculated.type';
import { OfferEntity } from '../offer/offer.entity';

@Injectable()
export class HitService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(HitEntity) private hitRepo: EntityRepository<HitEntity>,
		private hitQb: HitQb,
	) {}

	getRepo(): EntityRepository<HitEntity> {
		return this.hitRepo;
	}

	createQb(): HitQb {
		return this.hitQb.create();
	}

	async checkHitLimit(account: AccountEntity): Promise<boolean> {
		const hitsCount = await this.createQb()
			.filter({
				accountIds: [account.id],
				period: Period.LAST_24H,
			})
			.qb.count();

		return hitsCount < account.maxHitCount;
	}

	async createHitOffers(offers: OfferCalculatedType[], hit: HitEntity): Promise<HitOffer[]> {
		const hitOffers: HitOffer[] = [];

		for (const offer of offers) {
			const hitOffer = new HitOffer();
			hitOffer.hit = hit;
			hitOffer.price = offer.price;
			hitOffer.srok = offer.srok;
			hitOffer.rest = offer.rest;

			// Создаем и устанавливаем ProductEntity
			// if (offer.productId) {
			// 	const product = this.em.getReference(ProductEntity, offer.productId);
			// 	hitOffer.product = product;
			// }

			// Создаем и устанавливаем OfferEntity
			const offerEntity = this.em.getReference(OfferEntity, offer.id);
			hitOffer.offer = offerEntity;

			hitOffers.push(hitOffer);
		}

		await this.em.persistAndFlush(hitOffers);
		return hitOffers;
	}
}
