import { Resolver, Query, Args, ObjectType } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { FieldsGql } from '../../utils/fields-gql.decorator';
import { GroupBy, SaleSummary } from './realization-filter.output';
import { RealizationService } from './realization.service';

@Resolver()
export class RealizationResolver {
	constructor(private readonly realService: RealizationService) {}

	@Query(() => [SaleSummary])
	@CreateRequestContext()
	async partners(
		@FieldsGql() fields: Record<string, any>,
		@Args('groupBy', { type: () => GroupBy }) groupBy: GroupBy[],
	) {
		console.log(fields);
		return this.realService.summary({ groupBy });
	}
}
