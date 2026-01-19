import { Field, ID, Int, InputType } from '@nestjs/graphql';
import { BonusPersonUpdateType, BonusPersonID } from '@ets/service';
import { IsString, IsInt, IsOptional, IsBoolean } from 'class-validator';

@InputType()
export class OzonUpdateInput implements BonusPersonUpdateType {
	@Field(() => ID)
	@IsString()
	id: BonusPersonID;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	contactPersonId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	phoneId?: number;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	approved?: boolean;
}
