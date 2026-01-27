import { Field, Int, InputType } from '@nestjs/graphql';
import { DepartmentMapSaveDirectionsType } from '@ets/service';
import {
	IsInt,
	IsBoolean,
	IsOptional,
	IsArray,
	ValidateNested,
	ArrayMinSize,
	Min,
} from 'class-validator';
import { Type } from 'class-transformer';

@InputType()
export class DepartmentMapSaveDirectionsInput implements DepartmentMapSaveDirectionsType {
	@Field(() => Int)
	@IsInt()
	fromId!: number;

	@Field(() => [DepartmentMapDirectionInput])
	@IsArray()
	@ArrayMinSize(0)
	@ValidateNested({ each: true })
	@Type(() => DepartmentMapDirectionInput)
	directions!: DepartmentMapDirectionInput[];
}

@InputType()
export class DepartmentMapDirectionInput {
	@Field(() => Int)
	@IsInt()
	toId!: number;

	@Field(() => Int)
	@IsInt()
	@Min(0)
	srok!: number;

	@Field(() => Number, { nullable: true })
	@IsOptional()
	coef?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	airTimeframe?: number | null;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	airPrice?: number | null;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	active?: boolean;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	airActive?: boolean;
}
