import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { CatalogLevelService, CatalogProductOutput } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';

@Resolver(() => CatalogProductOutput)
@UseGuards(AuthGuard)
export class CatalogProductResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly catalogLevelService: CatalogLevelService,
	) {}

	@Query(() => [CatalogProductOutput])
	async catalogProducts(
		@Args('catalogLevelId', { type: () => Int }) catalogLevelId: number,
	): Promise<CatalogProductOutput[]> {
		return this.catalogLevelService.getCatalogProductsByLevelId(catalogLevelId);
	}
}
