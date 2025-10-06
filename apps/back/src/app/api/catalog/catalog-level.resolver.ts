import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, CatalogLevelService } from '@ets/service';
import { CatalogLevelModel } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AccountCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';

@Resolver(() => CatalogLevelModel)
@UseGuards(AuthGuard)
export class CatalogLevelResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly catalogLevelService: CatalogLevelService,
	) {}

	@Query(() => [CatalogLevelModel])
	async catalogLevels(
		@AccountCtx() account: AccountEntity | null,
		@Args('productId', { nullable: true }) productId?: string,
		@Args('limit', { type: () => Int, nullable: true }) limit?: number,
	): Promise<CatalogLevelModel[]> {
		// Если account null, передаем пустой объект как клиента
		const userAccount = account || ({} as AccountEntity);

		if (productId) {
			return this.catalogLevelService.getChainsByProductId(productId, limit, userAccount);
		}

		// Если productId не передан, возвращаем все уровни каталога
		return this.catalogLevelService.getAllCatalogLevels(limit, userAccount);
	}

	@Query(() => [CatalogLevelModel])
	async catalogLevelsByIds(
		@AccountCtx() account: AccountEntity | null,
		@Args('ids', { type: () => [Int] }) ids: number[],
	): Promise<CatalogLevelModel[]> {
		// Если account null, передаем пустой объект как клиента
		const userAccount = account || ({} as AccountEntity);

		return this.catalogLevelService.getOneChainByIds(ids, userAccount);
	}

	@Query(() => [CatalogLevelModel])
	async catalogLevelsWithProducts(
		@AccountCtx() account: AccountEntity | null,
	): Promise<CatalogLevelModel[]> {
		// Если account null, передаем пустой объект как клиента
		const userAccount = account || ({} as AccountEntity);

		return this.catalogLevelService.getCatalogLevelsWithProducts(userAccount);
	}
}
