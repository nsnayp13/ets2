import { Field, Int, InputType } from '@nestjs/graphql';
import { ComponentFilterType } from '@ets/service';
import { IsInt, IsString, IsOptional, IsArray } from 'class-validator';

@InputType()
export class ComponentFilterInput implements ComponentFilterType {
	@Field(() => [Int], { nullable: true })
	@IsOptional()
	@IsArray()
	@IsInt({ each: true })
	ids?: number[];

	@Field(() => Int, { nullable: true })
	@IsOptional()
	@IsInt()
	moduleId?: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	name?: string;
}
