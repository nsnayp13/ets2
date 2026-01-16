import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsOptional, IsPositive, Min } from 'class-validator';
import { UpdateOfferRequestItemType } from '@ets/service';

@InputType()
export class UpdateOfferRequestItemInput implements UpdateOfferRequestItemType {
	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	@IsPositive()
	@Min(1)
	quantity?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	order?: number;
}
