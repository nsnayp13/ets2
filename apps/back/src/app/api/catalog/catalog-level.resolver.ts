import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserEntity, CatalogLevelService } from '@ets/service';
import { CatalogLevelOutput } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AccountCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';

@Resolver(() => CatalogLevelOutput)
@UseGuards(AuthGuard)
export class CatalogLevelResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly catalogLevelService: CatalogLevelService,
	) {}

	@Query(() => [CatalogLevelOutput])
	async catalogLevels(
		@AccountCtx() account: UserEntity | null,
		@Args('productId', { nullable: true }) productId?: string,
		@Args('ids', { type: () => [Int], nullable: true }) ids?: number[],
		@Args('limit', { type: () => Int, nullable: true }) limit?: number,
		@Args('hitId', { type: () => Int, nullable: true }) hitId?: number,
	): Promise<CatalogLevelOutput[]> {
		// Если account null, передаем пустой объект как клиента
		const userAccount = account || ({} as UserEntity);

		// Если переданы ID, используем getOneChainByIds
		if (ids && ids.length > 0) {
			return this.catalogLevelService.getOneChainByIds(ids, limit, userAccount);
		}

		// Если передан productId, ищем по продукту
		if (productId) {
			return this.catalogLevelService.getChainsByProductId(productId, limit, userAccount);
		}

		if (hitId !== undefined && hitId !== null) {
			return this.catalogLevelService.getChainsByHitId(hitId, limit, userAccount);
		}

		// По умолчанию возвращаем все уровни каталога
		return this.catalogLevelService.getAllCatalogLevels(limit, userAccount);
	}

	@Query(() => [Int])
	async catalogLevelIdsByProductId(@Args('productId') productId: string): Promise<number[]> {
		return this.catalogLevelService.getCatalogLevelIdsByProductId(productId);
	}
}
