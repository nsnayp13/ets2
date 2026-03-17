import { InputType, Field } from '@nestjs/graphql';
import { IsString, IsOptional } from 'class-validator';

@InputType()
export class ComponentCreateInput {
	@Field({ description: 'Ключ компонента (name)' })
	@IsString()
	name: string;

	@Field({ nullable: true, description: 'Название (лейбл) для отображения' })
	@IsOptional()
	@IsString()
	title?: string;

	@Field({ nullable: true, description: 'Описание' })
	@IsOptional()
	@IsString()
	desc?: string;
}

