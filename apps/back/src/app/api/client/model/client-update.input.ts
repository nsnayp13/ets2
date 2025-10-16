import { Field, Int, InputType } from '@nestjs/graphql';
import { ClientUpdateType, ClientID } from '@ets/service';
import { IsInt, IsOptional, IsNumber } from 'class-validator';

@InputType()
export class ClientUpdateInput implements ClientUpdateType {
	@Field(() => Int)
	@IsInt()
	id: ClientID;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	companyId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	departmentId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	responsibleId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsNumber()
	potential?: number | null;
}
