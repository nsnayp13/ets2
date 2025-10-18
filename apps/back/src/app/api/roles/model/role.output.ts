import { ObjectType, Field, Int } from '@nestjs/graphql';

/**
 * RoleOutput - GraphQL Output модель для ролей
 *
 * @description Output модель для возврата данных о ролях в GraphQL.
 * Содержит только примитивные поля без вложенных связей.
 * Связи разрешаются через ResolveField методы в резолвере.
 */
@ObjectType()
export class RoleOutput {
	@Field(() => Int)
	id!: number;

	@Field()
	name!: string;

	@Field({ nullable: true })
	description?: string;

	@Field({ nullable: true })
	title?: string;

	@Field(() => Int, { nullable: true })
	priority?: number;

	@Field(() => Int)
	moduleId!: number;
}
