import { TaskID } from '@ets/service';
import { Field, ObjectType, ID, Int } from '@nestjs/graphql';

/**
 * Task Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class TaskOutput {
	@Field(() => ID)
	id: TaskID;

	@Field(() => Date)
	dateCreate: Date;

	@Field(() => Date, { nullable: true })
	dateCreateTz?: Date | null;

	@Field(() => Date, { nullable: true })
	dateDeadlineTz?: Date | null;

	@Field(() => Date)
	dateStart: Date;

	@Field(() => Date, { nullable: true })
	dateDeadline?: Date | null;

	@Field(() => Date, { nullable: true })
	dateClose?: Date | null;

	@Field(() => Int, { nullable: true })
	ownerId?: number | null;

	@Field(() => Int)
	userId: number;

	@Field(() => Int, { nullable: true })
	entityTypeId?: number | null;

	@Field({ nullable: true })
	entityId?: string | null;

	@Field()
	title: string;

	@Field({ nullable: true })
	shortDescription?: string | null;

	@Field({ nullable: true })
	content?: string | null;

	@Field(() => Int)
	typeId: number;

	@Field(() => Date)
	dateWaitEnd: Date;

	@Field({ nullable: true })
	groupId?: string | null;

	@Field(() => Int, { nullable: true })
	priorityId?: number | null;

	@Field(() => Boolean, { nullable: true })
	forEveryClient?: boolean | null;

	@Field({ nullable: true })
	type?: string | null;
}
