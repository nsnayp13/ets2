import { Field, InputType, Int } from '@nestjs/graphql';
import { IsEnum, IsInt, IsOptional } from 'class-validator';
import { OfferRequestFilterType, OfferRequestStatus } from '@ets/service';

@InputType()
export class OfferRequestFilterInput implements OfferRequestFilterType {
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	id?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	accountId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	basketId?: number;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsEnum(OfferRequestStatus)
	status?: OfferRequestStatus;
}
