import { Field, Int, InputType } from '@nestjs/graphql';
import { LoyaltyCreateType } from '@ets/service';
import { IsInt, IsBoolean } from 'class-validator';

@InputType()
export class LoyaltyCreateInput implements LoyaltyCreateType {
	@Field(() => Int)
	@IsInt()
	companyId: number;

	@Field(() => Boolean)
	@IsBoolean()
	enabled: boolean;
}
