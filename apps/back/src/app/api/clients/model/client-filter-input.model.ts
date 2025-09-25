import { InputType, Field, Int } from '@nestjs/graphql';

@InputType()
export class ClientFilterInput {
	@Field(() => [Int], { nullable: true, description: 'Filter by client IDs' })
	ids?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by department IDs' })
	departmentIds?: number[];

	@Field(() => [Int], { nullable: true, description: 'Filter by responsible user IDs' })
	responsibleIds?: number[];
}
