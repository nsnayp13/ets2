import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { HitEntity } from './hit.entity';
import { HitRepository } from './hit.repository';
import { HitQb } from './hit.qb';
import { AccountEntity } from '../account/account.entity';
import { Period } from '@ets/types/ts';
import { HitOfferEntity } from '../hit-offer/hit-offer.entity';
import { OfferCalculatedInterface } from '../offer/offer-calculated.interface';
import { OfferEntity } from '../offer/offer.entity';

@Injectable()
export class HitService {
	constructor(
		private readonly em: EntityManager,
		@InjectRepository(HitEntity) private hitRepo: EntityRepository<HitEntity>,
		@InjectRepository(HitOfferEntity) private hitOfferRepo: EntityRepository<HitOfferEntity>,
		private hitQb: HitQb,
	) {}

	getRepo(): HitRepository {
		return this.hitRepo as HitRepository;
	}

	/** Батч `MAX(dateCreate)` по `customer_id`; id без hit нет в `Map`. */
	findLastHitDateByAccountIds(accountIds: number[]): Promise<Map<number, Date | null>> {
		return this.getRepo().findLastHitDateByAccountIds(accountIds);
	}

	/** Батч `MAX(hit.dc)` по клиенту (все аккаунты портфеля); id без hit нет в `Map`. */
	findLastHitDateByClientIds(clientIds: number[]): Promise<Map<number, Date | null>> {
		return this.getRepo().findLastHitDateByClientIds(clientIds);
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

	async createHitOffers(
		offers: OfferCalculatedInterface[],
		hit: HitEntity,
	): Promise<HitOfferEntity[]> {
		const hitOffers: HitOfferEntity[] = [];

		for (const offer of offers) {
			const hitOffer = new HitOfferEntity();
			hitOffer.hit = hit;
			hitOffer.price = offer.prices.price;
			hitOffer.srok = offer.delivery.srok;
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

	async getBestHitOffer(hit: HitEntity): Promise<HitOfferEntity | null> {
		return await this.hitOfferRepo.findOne({ hit }, { orderBy: { id: 'asc' } });
	}

	async bestOfferTaskMatch(bestHitOffer: HitOfferEntity): Promise<boolean> {
		const minPrice = 3000;
		const brands = [
			'24',
			'2',
			'26',
			'3275',
			'48',
			'3136',
			'3011',
			'3187',
			'14',
			'344903',
			'10',
			'19037',
			'218',
			'43',
			'25',
			'3',
		];

		if (bestHitOffer) {
			const offer = await this.em.findOne(OfferEntity, bestHitOffer.offer.id, {
				populate: ['product.brand'],
			});
			if (offer && offer.product && offer.product.brand) {
				return (
					brands.includes(offer.product.brand.id.toString()) &&
					bestHitOffer.srok === 0 &&
					bestHitOffer.price >= minPrice
				);
			}
		}
		return false;
	}

	async getProductStock(hit: HitEntity): Promise<OfferEntity[]> {
		if (!hit.product) return [];

		return this.em.find(
			OfferEntity,
			{
				product: hit.product,
				rest: { $gt: 0 },
				isActual: true,
			},
			{
				populate: ['product.brand', 'priceList'],
			},
		);
	}

	async getHitOfferStock(hit: HitEntity): Promise<HitOfferEntity[]> {
		return this.hitOfferRepo.find(
			{ hit },
			{
				populate: ['offer.product.brand'],
				orderBy: { price: 'asc' },
			},
		);
	}
}
