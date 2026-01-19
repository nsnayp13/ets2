import { Field, Int, InputType } from '@nestjs/graphql';
import { BonusPersonCreateType } from '@ets/service';
import { IsInt, IsOptional, IsBoolean } from 'class-validator';

@InputType()
export class OzonCreateInput implements BonusPersonCreateType {
	@Field(() => Int)
	@IsInt()
	contactPersonId: number;

	@Field(() => Int)
	@IsInt()
	phoneId: number;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	approved?: boolean;
}
