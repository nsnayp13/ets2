import { HttpException, NotFoundException, UseGuards } from '@nestjs/common';
import { Args, Context, Query, Resolver } from '@nestjs/graphql';
import { AuthGuard } from '../../guards/auth.guard';
import { OfferCalculated } from './offer-calculated.model';
import { EntityManager } from '@mikro-orm/postgresql';

import { CreateRequestContext } from '@mikro-orm/core';
import { HitService } from '../hit/hit.service';
import { AccountEntity } from '../entity/account.entity';
import { Period } from '../../utils/period.service';
import { OfferService } from './offer.service';
import { ProductService } from '../product/product.service';

@Resolver(() => OfferCalculated)
@UseGuards(AuthGuard)
export class OfferCalculatedResolver {
	constructor(
		private readonly em: EntityManager,
		private hitService: HitService,
		private offerService: OfferService,
		private productService: ProductService,
	) {}

	@Query(() => [OfferCalculated])
	@CreateRequestContext()
	async offers(
		@Context() ctx: { req: { user: { email: string; id: number } } },
		@Args('hitId') hitId: number,
		@Args('productId') productId: number,
	): Promise<OfferCalculated[]> {
		const account = await this.em.getRepository(AccountEntity).findOne(ctx.req.user.id);

		if (!account) {
			throw new NotFoundException(`Account with id ${account.id} not found`);
		}
		if (!account.active) {
			throw new HttpException(`Account has no access`, 405);
		}

		const hit = await this.hitService.getRepo().findOne(hitId, { populate: ['account'] });
		if (!hit) {
			throw new NotFoundException(`Hit with id ${hitId} not found`);
		}
		if (hit.account.id !== account.id) {
			throw new HttpException(`Access denied`, 406);
		}

		const product = await this.productService.getRepo().findOne(productId);
		if (!product) {
			throw new NotFoundException(`Product with id ${productId} not found`);
		}
		// TODO Добавить поле в hit.realized - значчит что hitId уже был использован, чтобы посмотреть предложения по товару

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

		const offers = await this.offerService.filter({
			inSale: true,
			crossGroupIdOld: product.crossGroupIdOld,
		});
		const offersCalculated = await this.offerService.getCalculatedOffers(offers, account);
		offersCalculated.sort((a, b) =>
			a.srok > b.srok && a.priceCalculated > b.priceCalculated ? 1 : -1,
		);
		return offersCalculated;

		//TODO Запись о пробое и задача в bull

		// Тут должна быть единственная точка входа - вынести в сервис (если для апи тот же поход)
		// Проверяем был ли  записан id пробоя ранее, если да то ошибка
		// Проверка доступа клиента , есть ли пробои
		// Получаем предложения
		// Записываем в бд инфу о пробое,
		// Ставим задачу в bull
	}
}
