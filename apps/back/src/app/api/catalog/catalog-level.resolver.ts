import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, CatalogLevelService } from '@ets/service';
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
		@AccountCtx() account: AccountEntity | null,
		@Args('productId', { nullable: true }) productId?: string,
		@Args('limit', { type: () => Int, nullable: true }) limit?: number,
	): Promise<CatalogLevelOutput[]> {
		// Если account null, передаем пустой объект как клиента
		const userAccount = account || ({} as AccountEntity);

		if (productId) {
			return this.catalogLevelService.getChainsByProductId(productId, limit, userAccount);
		}

		// Если productId не передан, возвращаем все уровни каталога
		return this.catalogLevelService.getAllCatalogLevels(limit, userAccount);
	}

	@Query(() => [CatalogLevelOutput])
	async catalogLevelsByIds(
		@AccountCtx() account: AccountEntity | null,
		@Args('ids', { type: () => [Int] }) ids: number[],
	): Promise<CatalogLevelOutput[]> {
		// Если account null, передаем пустой объект как клиента
		const userAccount = account || ({} as AccountEntity);

		return this.catalogLevelService.getOneChainByIds(ids, userAccount);
	}

	@Query(() => [CatalogLevelOutput])
	async catalogLevelsWithProducts(
		@AccountCtx() account: AccountEntity | null,
	): Promise<CatalogLevelOutput[]> {
		// Если account null, передаем пустой объект как клиента
		const userAccount = account || ({} as AccountEntity);

		return this.catalogLevelService.getCatalogLevelsWithProducts(userAccount);
	}
}
