import { Field, Int, ObjectType } from '@nestjs/graphql';
import { GraphQLJSONObject } from 'graphql-type-json';

/**
 * ClientAnalys Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class ClientAnalysOutput {
	@Field(() => Int)
	id: number;

	@Field(() => Int)
	clientId: number;

	@Field()
	status: string;

	@Field(() => GraphQLJSONObject, { nullable: true })
	result?: Record<string, unknown> | null;

	@Field(() => Int, { nullable: true })
	scope?: number | null;

	@Field(() => Date)
	createdAt: Date;

	@Field(() => Date, { nullable: true })
	updatedAt?: Date | null;
}
