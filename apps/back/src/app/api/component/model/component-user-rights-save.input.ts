import { Field, Int, InputType } from '@nestjs/graphql';
import { ComponentUserRightsSaveType } from '@ets/service';
import { IsInt, IsBoolean, IsArray, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';

@InputType()
export class ComponentUserRightsSaveInput implements ComponentUserRightsSaveType {
	@Field(() => Int)
	@IsInt()
	userId!: number;

	@Field(() => [ComponentUserRightInput])
	@IsArray()
	@ArrayMinSize(0)
	@ValidateNested({ each: true })
	@Type(() => ComponentUserRightInput)
	componentRights!: ComponentUserRightInput[];
}

@InputType()
export class ComponentUserRightInput {
	@Field(() => Int)
	@IsInt()
	componentId!: number;

	@Field(() => Boolean)
	@IsBoolean()
	read!: boolean;

	@Field(() => Boolean)
	@IsBoolean()
	write!: boolean;
}
