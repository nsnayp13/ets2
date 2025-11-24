import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { AccountEntity, CatalogLevelService, CatalogProductOutput } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountCtx } from '../../decorators/context.decorator';

@Resolver(() => CatalogProductOutput)
@UseGuards(AuthGuard)
export class CatalogProductResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly catalogLevelService: CatalogLevelService,
	) {}

	@Query(() => [CatalogProductOutput])
	async catalogProducts(
		@AccountCtx() account: AccountEntity | null,
		@Args('catalogLevelId', { type: () => Int }) catalogLevelId: number,
		@Args('hitId', { type: () => Int, nullable: true }) hitId?: number,
	): Promise<CatalogProductOutput[]> {
		const departmentId = account?.client?.department?.id;
		return this.catalogLevelService.getCatalogProductsByLevelId(
			catalogLevelId,
			departmentId,
			hitId,
		);
	}
}
