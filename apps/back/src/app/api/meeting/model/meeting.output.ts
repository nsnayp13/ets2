import { MeetingID } from '@ets/service';
import { Field, Int, ObjectType, ID } from '@nestjs/graphql';

/**
 * Meeting Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class MeetingOutput {
	@Field(() => ID)
	id: MeetingID;

	@Field(() => Int)
	clientId: number;

	@Field()
	addressId: string;

	@Field(() => Int)
	userId: number;

	@Field({ nullable: true })
	text1?: string | null;

	@Field({ nullable: true })
	text2?: string | null;

	@Field({ nullable: true })
	text3?: string | null;

	@Field()
	date: string;

	@Field({ nullable: true })
	description?: string | null;

	@Field(() => Date)
	dateCreate: Date;

	@Field(() => Int, { nullable: true })
	potential?: number | null;

	@Field(() => Int, { nullable: true })
	wirksam?: number | null;

	@Field(() => Int, { nullable: true })
	aggregateId?: number | null;

	@Field(() => Int, { nullable: true })
	aggregate?: number | null;

	@Field(() => [Int], { nullable: true })
	fileIds?: number[] | null;
}
