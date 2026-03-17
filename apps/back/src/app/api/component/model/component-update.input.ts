import { InputType, Field, Int } from '@nestjs/graphql';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

@InputType()
export class ComponentUpdateInput {
	@Field(() => Int, { description: 'ID компонента для обновления' })
	@IsInt()
	@Min(1)
	id: number;

	@Field({ nullable: true, description: 'Ключ компонента (name)' })
	@IsOptional()
	@IsString()
	name?: string;

	@Field({ nullable: true, description: 'Название (лейбл) для отображения' })
	@IsOptional()
	@IsString()
	title?: string;

	@Field({ nullable: true, description: 'Описание' })
	@IsOptional()
	@IsString()
	desc?: string;
}
