import { InputType, Field, ID } from '@nestjs/graphql';
import { BonusPersonFilterType } from '@ets/service';
import { IsOptional, IsArray, IsNumber, IsBoolean, IsString } from 'class-validator';

@InputType()
export class OzonFilterInput implements BonusPersonFilterType {
	@Field(() => [ID], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	ids?: string[];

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
