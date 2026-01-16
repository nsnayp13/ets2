import { Field, InputType } from '@nestjs/graphql';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { UpdateOfferRequestType, OfferRequestStatus } from '@ets/service';

@InputType()
export class UpdateOfferRequestInput implements UpdateOfferRequestType {
	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(150)
	title?: string;

	@Field(() => String, { nullable: true })
	@IsOptional()
	@IsEnum(OfferRequestStatus)
	status?: OfferRequestStatus;
}
