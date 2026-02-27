import { CallID } from '@ets/service';
import { Field, Int, ObjectType, ID } from '@nestjs/graphql';

/**
 * Call Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class CallOutput {
	@Field(() => ID)
	id: CallID;

	@Field({ nullable: true })
	name?: string;

	@Field(() => Date, { nullable: true })
	dateCreate?: Date | null;

	@Field({ nullable: true })
	linkRecord?: string | null;

	@Field(() => Int, { nullable: true })
	clientId?: number | null;

	@Field(() => Int, { nullable: true })
	userId?: number | null;

	@Field(() => Int, { nullable: true })
	duration?: number | null;

	@Field({ nullable: true })
	incoming?: boolean | null;

	@Field({ nullable: true })
	phoneNumber?: string | null;

	@Field(() => Int, { nullable: true })
	ext?: number | null;

	@Field({ nullable: true })
	transcribe?: string | null;

	@Field({ nullable: true })
	bitrixId?: string | null;

	@Field(() => String, { nullable: true })
	mango?: string | null;

	@Field(() => Int, { nullable: true })
	providerId?: number | null;
}
