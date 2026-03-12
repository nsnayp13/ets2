import { Field, Int, InputType } from '@nestjs/graphql';
import { PartnerPeriodMapSaveDirectionsType } from '@ets/service';
import {
	IsInt,
	IsArray,
	ValidateNested,
	ArrayMinSize,
	Min,
} from 'class-validator';
import { Type } from 'class-transformer';

@InputType()
export class PartnerPeriodMapSaveDirectionsInput
	implements PartnerPeriodMapSaveDirectionsType
{
	@Field(() => Int)
	@IsInt()
	periodTypeId!: number;

	@Field(() => Int)
	@IsInt()
	fromId!: number;

	@Field(() => [PartnerPeriodMapDirectionInput])
	@IsArray()
	@ArrayMinSize(0)
	@ValidateNested({ each: true })
	@Type(() => PartnerPeriodMapDirectionInput)
	directions!: PartnerPeriodMapDirectionInput[];
}

@InputType()
export class PartnerPeriodMapDirectionInput {
	@Field(() => Int)
	@IsInt()
	toId!: number;

	@Field(() => Int)
	@IsInt()
	@Min(0)
	days!: number;
}
