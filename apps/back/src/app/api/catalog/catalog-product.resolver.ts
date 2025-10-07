import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { EntityManager } from '@mikro-orm/postgresql';
import { CatalogLevelService, CatalogProductOutput } from '@ets/service';

@Resolver(() => CatalogProductOutput)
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
