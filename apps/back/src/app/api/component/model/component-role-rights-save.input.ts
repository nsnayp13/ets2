import { Field, Int, InputType } from '@nestjs/graphql';
import { ComponentRoleRightsSaveType } from '@ets/service';
import { IsInt, IsArray } from 'class-validator';

@InputType()
export class ComponentRoleRightsSaveInput implements ComponentRoleRightsSaveType {
	@Field(() => Int)
	@IsInt()
	roleId!: number;

	@Field(() => [Int], { description: 'ID компонентов, для которых должна быть связь (наличие записи = право)' })
	@IsArray()
	@IsInt({ each: true })
	componentIds!: number[];
}
