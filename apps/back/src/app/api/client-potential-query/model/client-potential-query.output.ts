import { ClientPotentialQueryID } from '@ets/service';
import { Field, ObjectType, Int } from '@nestjs/graphql';

/**
 * ClientPotentialQuery Output
 *
 * @description GraphQL ObjectType модель для возврата данных клиенту.
 * Содержит ТОЛЬКО примитивы и ID полей (без вложенных объектов).
 * FK связи преобразуются в ID поля и разрешаются через @ResolveField в резолвере.
 */
@ObjectType()
export class ClientPotentialQueryOutput {
	@Field(() => Int)
	id: ClientPotentialQueryID;

	@Field(() => Int)
	companyDepartmentId: number;

	@Field(() => Int)
	value: number;

	@Field(() => Int)
	userId: number;

	@Field(() => Date)
	dateCreate: Date;

	@Field(() => Boolean, { nullable: true })
	accepted?: boolean | null;

	@Field(() => Int, { nullable: true })
	acceptedUserId?: number | null;

	@Field(() => Date, { nullable: true })
	acceptedDate?: Date | null;
}
