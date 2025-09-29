import { InputType, Field, Int } from '@nestjs/graphql';
import { GroupBy } from '../../../enums/group-by.enum';

@InputType()
export class RealizationSummaryFilterInput {
	@Field(() => [GroupBy], { nullable: true })
	groupBy?: GroupBy[];

	@Field(() => [String], { nullable: true })
	period?: [string, string];

	@Field(() => [Int], { nullable: true })
	productIds?: number[];

	@Field(() => [Int], { nullable: true })
	brandIds?: number[];

	@Field(() => [Int], { nullable: true })
	groupIds?: number[];

	@Field(() => [Int], { nullable: true })
	departmentIds?: number[];

	@Field(() => [Int], { nullable: true })
	authorIds?: number[];

	@Field(() => [Int], { nullable: true })
	excludeContractorIds?: number[];

	@Field(() => [Int], { nullable: true })
	excludeCompanyIds?: number[];
}
