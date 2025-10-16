import { Field, Int, InputType } from '@nestjs/graphql';
import { ClientCreateType } from '@ets/service';
import { IsInt, IsOptional, IsNumber } from 'class-validator';

@InputType()
export class ClientCreateInput implements ClientCreateType {
	@Field(() => Int)
	@IsInt()
	companyId: number;

	@Field(() => Int)
	@IsInt()
	departmentId: number;

	@Field(() => Int)
	@IsInt()
	responsibleId: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	potential?: number | null;
}
