import { Field, Int, InputType } from '@nestjs/graphql';
import { DepartmentMapFilterType } from '@ets/service';
import { IsInt, IsBoolean, IsOptional, IsArray } from 'class-validator';

@InputType()
export class DepartmentMapFilterInput implements DepartmentMapFilterType {
	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	ids?: number[];

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	fromId?: number;

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	toId?: number;

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	fromIds?: number[];

	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	toIds?: number[];

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	active?: boolean;

	@Field(() => Boolean, { nullable: true })
	@IsOptional()
	@IsBoolean()
	airActive?: boolean;
}
