import { Field, ObjectType, Int } from '@nestjs/graphql';
import { CompanyInterface } from '@ets/service';

@ObjectType()
export class CompanyDto implements CompanyInterface {
	@Field(() => Int, { nullable: true })
	id?: number;

	@Field(() => String, { nullable: true })
	name?: string;

	@Field(() => Int, { nullable: true })
	responsibleId?: number;

	@Field(() => Int, { nullable: true })
	departmentId?: number;
}
