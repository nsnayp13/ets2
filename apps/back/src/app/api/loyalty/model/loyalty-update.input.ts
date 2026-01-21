import { Field, Int, InputType } from '@nestjs/graphql';
import { LoyaltyUpdateType, LoyaltyID } from '@ets/service';
import { IsInt, IsOptional, IsBoolean } from 'class-validator';

@InputType()
export class LoyaltyUpdateInput implements LoyaltyUpdateType {
	@Field(() => Int)
	@IsInt()
	id: LoyaltyID;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	companyId?: number;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	enabled?: boolean;
}
