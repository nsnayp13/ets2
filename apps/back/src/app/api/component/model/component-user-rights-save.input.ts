import { Field, Int, InputType } from '@nestjs/graphql';
import { ComponentUserRightsSaveType } from '@ets/service';
import { IsInt, IsArray } from 'class-validator';

@InputType()
export class ComponentUserRightsSaveInput implements ComponentUserRightsSaveType {
	@Field(() => Int)
	@IsInt()
	userId!: number;

	@Field(() => [Int], { description: 'ID компонентов, для которых должна быть связь (наличие записи = право)' })
	@IsArray()
	@IsInt({ each: true })
	componentIds!: number[];
}
