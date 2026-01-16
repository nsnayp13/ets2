import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import { CreateOfferRequestType } from '@ets/service';

@InputType()
export class CreateOfferRequestInput implements CreateOfferRequestType {
	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(150)
	title?: string;

	@Field(() => Int)
	@IsInt()
	accountId: number;

	// userId будет взят из контекста (@UserCtx())
	userId: number;
}
