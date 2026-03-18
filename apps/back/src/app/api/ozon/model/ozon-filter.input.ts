import { InputType, Field, Int } from '@nestjs/graphql';
import { BonusPersonFilterType } from '@ets/service';
import { IsOptional, IsArray, IsNumber, IsBoolean, IsInt } from 'class-validator';

@InputType()
export class OzonFilterInput implements BonusPersonFilterType {
	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	ids?: number[];

	@Field(() => [Number], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	contactPersonIds?: number[];

	@Field(() => [Number], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsNumber({}, { each: true })
	phoneIds?: number[];

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	approved?: boolean;
}
