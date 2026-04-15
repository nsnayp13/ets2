import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

@InputType()
export class RoleCreateInput {
	@Field({ description: 'Ключ роли (name)' })
	@IsString()
	name!: string;

	@Field({ nullable: true, description: 'Название (лейбл) для отображения' })
	@IsOptional()
	@IsString()
	title?: string;

	@Field({ nullable: true, description: 'Описание роли' })
	@IsOptional()
	@IsString()
	description?: string;

	@Field(() => Int, { nullable: true, description: 'Приоритет сортировки' })
	@IsOptional()
	@IsInt()
	@Min(0)
	priority?: number;
}
